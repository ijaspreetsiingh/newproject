/**
 * Quote options (Budget / Standard / Luxury), server-side persistence and the
 * customer's public accept/decline decision with FX lock.
 */
import type { Request } from "express";
import { prisma, lockOrganization, type Tx } from "../lib/prisma";
import { num, roundMoney } from "../lib/money";
import { parseJson, stringifyJson } from "../lib/utils";
import { BadRequestError, ConflictError, NotFoundError } from "../lib/errors";
import { hasPermission } from "../domain/rbac";
import { fxContext, rateFor } from "../lib/fx";
import { stateCodeFromGstin } from "./gst";
import { recordAudit } from "./audit";
import { recordEvent } from "./timeline";
import { prepareQuoteLines } from "./quote-lines";
import {
  normalizeLegacyQuoteItems,
  priceQuoteLines,
  pricedLineToLegacyQuoteItem,
  readPricingSettings,
  resolveQuoteScope,
  resolveQuoteTaxMode,
  summarizePricedLines,
  type PricedLine,
  type PricingLineInput,
  type QuotePricingContext,
  type QuoteTotals,
} from "./quote-pricing";
import {
  createQuotationVersionInTx,
  serializeLineItem,
  type QuotationVersionDto,
  type SerializedLineItem,
} from "./quote-versions";

type Db = Tx | typeof prisma;
type RecordLike = { currency?: string | null; pax?: number | null; extra?: string | null };

export type QuoteOptionInput = {
  name: string;
  description?: string;
  sortOrder?: number;
  isRecommended?: boolean;
  currency?: string;
  lines?: PricingLineInput[];
  allowInvalidRates?: boolean;
};

/** Whether the caller is allowed to see supplier net cost / markup fields. */
export function canViewQuoteCosts(auth: Request["auth"]): boolean {
  if (!auth) return false;
  if (auth.roleKey === "company_admin" || auth.roleKey === "branch_manager") return true;
  return (
    hasPermission(auth.permissions, "hotels", "view") ||
    hasPermission(auth.permissions, "finance", "view")
  );
}

export function stripLineCosts<T extends Record<string, unknown>>(line: T): Record<string, unknown> {
  const cloned: Record<string, unknown> = { ...line };
  delete cloned["supplierNetCost"];
  delete cloned["supplierNetTotal"];
  delete cloned["markupType"];
  delete cloned["markupValue"];
  delete cloned["markupAmount"];
  delete cloned["supplierId"];
  delete cloned["discountAmount"];
  const meta =
    cloned["meta"] && typeof cloned["meta"] === "object"
      ? { ...(cloned["meta"] as Record<string, unknown>) }
      : {};
  delete meta["mealSupplement"];
  delete meta["mealSupplementTotal"];
  delete meta["extraNetCost"];
  delete meta["discountAmount"];
  cloned["meta"] = meta;
  return cloned;
}

export function stripOptionCosts<T extends Record<string, unknown>>(option: T): Record<string, unknown> {
  const cloned: Record<string, unknown> = { ...option };
  delete cloned["supplierNetTotal"];
  delete cloned["markupTotal"];
  return cloned;
}

export async function buildQuotePricingContext(args: {
  db?: Db;
  organizationId: string;
  record: RecordLike;
}): Promise<{
  context: QuotePricingContext;
  extra: Record<string, unknown>;
  organization: { currency: string; gstin: string; settings: string };
}> {
  const db = args.db ?? prisma;
  const organization = await db.organization.findUnique({
    where: { id: args.organizationId },
    select: { currency: true, gstin: true, settings: true },
  });
  const settings = readPricingSettings(organization?.settings ?? "{}");
  const extra = parseJson<Record<string, unknown>>(args.record.extra ?? "{}", {});
  const sellerState = settings.stateCode || stateCodeFromGstin(organization?.gstin ?? "");
  const buyerGstin = String(extra["buyerGstin"] ?? extra["customerGstin"] ?? "").trim();
  const placeOfSupply = String(extra["placeOfSupply"] ?? extra["buyerState"] ?? "").trim();
  const forcedMode =
    extra["taxMode"] === "inter" || extra["taxMode"] === "intra"
      ? (extra["taxMode"] as "intra" | "inter")
      : undefined;
  const taxMode = resolveQuoteTaxMode({
    sellerState,
    settings,
    buyerGstin,
    placeOfSupply,
    forced: forcedMode,
  });
  const paxFromExtra = Number(extra["pax"]);
  const currency = String(args.record.currency || organization?.currency || "INR").toUpperCase();
  return {
    context: {
      currency,
      scope: resolveQuoteScope(extra),
      taxMode,
      sellerState,
      buyerGstin,
      placeOfSupply,
      pax: args.record.pax ?? (Number.isFinite(paxFromExtra) && paxFromExtra > 0 ? paxFromExtra : 1),
      settings: { ...settings, stateCode: sellerState },
    },
    extra,
    organization: {
      currency: organization?.currency ?? "INR",
      gstin: organization?.gstin ?? "",
      settings: organization?.settings ?? "{}",
    },
  };
}

export function pricedLineCreateData(
  line: PricedLine,
  organizationId: string,
  recordId: string,
  optionId: string | null,
) {
  return {
    organizationId,
    recordId,
    optionId,
    kind: line.kind,
    description: line.description || "Item",
    quantity: line.quantity,
    rate: line.rate,
    taxRate: line.taxRate,
    amount: line.amount,
    order: line.order,
    productType: line.productType,
    sourceType: line.sourceType,
    sourceId: line.sourceId,
    supplierId: line.supplierId,
    hsn: line.hsn,
    currency: line.currency,
    fxRate: line.fxRate,
    supplierNetCost: line.supplierNetCost,
    markupType: line.markupType,
    markupValue: line.markupValue,
    markupAmount: line.markupAmount,
    discountPct: line.discountPct,
    taxableValue: line.taxableValue,
    cgst: line.cgst,
    sgst: line.sgst,
    igst: line.igst,
    tcsRate: line.tcsRate,
    tcsAmount: line.tcsAmount,
    totalAmount: line.totalAmount,
    taxMode: line.taxMode,
    meta: stringifyJson(line.meta ?? {}),
  };
}

function optionTotalsData(totals: QuoteTotals) {
  return {
    supplierNetTotal: totals.supplierNet,
    markupTotal: totals.markup,
    taxableTotal: totals.taxable,
    gstTotal: totals.gst,
    cgstTotal: totals.cgst,
    sgstTotal: totals.sgst,
    igstTotal: totals.igst,
    tcsTotal: totals.tcs,
    total: totals.total,
  };
}

export function quoteOptionDto(
  option: Record<string, unknown>,
  lines: SerializedLineItem[],
  includeCosts: boolean,
) {
  const meta =
    typeof option["meta"] === "string"
      ? parseJson<Record<string, unknown>>(option["meta"] as string, {})
      : ((option["meta"] as Record<string, unknown> | undefined) ?? {});
  const base: Record<string, unknown> = {
    id: option["id"],
    recordId: option["recordId"],
    name: option["name"],
    description: option["description"] ?? "",
    sortOrder: Number(option["sortOrder"] ?? 0),
    currency: option["currency"] ?? "INR",
    supplierNetTotal: num(option["supplierNetTotal"]),
    markupTotal: num(option["markupTotal"]),
    taxableTotal: num(option["taxableTotal"]),
    gstTotal: num(option["gstTotal"]),
    cgstTotal: num(option["cgstTotal"]),
    sgstTotal: num(option["sgstTotal"]),
    igstTotal: num(option["igstTotal"]),
    tcsTotal: num(option["tcsTotal"]),
    total: num(option["total"]),
    isRecommended: Boolean(option["isRecommended"]),
    status: String(option["status"] ?? "draft"),
    meta,
    createdAt:
      option["createdAt"] instanceof Date
        ? (option["createdAt"] as Date).toISOString()
        : String(option["createdAt"] ?? ""),
    updatedAt:
      option["updatedAt"] instanceof Date
        ? (option["updatedAt"] as Date).toISOString()
        : String(option["updatedAt"] ?? ""),
    lines: lines.map((line) =>
      includeCosts ? (line as unknown as Record<string, unknown>) : stripLineCosts(line as unknown as Record<string, unknown>),
    ),
  };
  return includeCosts ? base : stripOptionCosts(base);
}

/** Redacts an already-built option DTO (with lines) when costs are hidden. */
export function redactOptionDto(
  option: Record<string, unknown>,
  includeCosts: boolean,
): Record<string, unknown> {
  if (includeCosts) return option;
  const stripped = stripOptionCosts(option);
  stripped["lines"] = Array.isArray(option["lines"])
    ? (option["lines"] as Record<string, unknown>[]).map((line) => stripLineCosts(line))
    : [];
  return stripped;
}

export async function getRecordForQuote(
  db: Db,
  organizationId: string,
  recordId: string,
) {
  const record = await db.record.findFirst({
    where: { id: recordId, organizationId, moduleId: "quotations", deletedAt: null },
  });
  if (!record) throw new NotFoundError("Quotation");
  return record;
}

export async function listQuoteOptions(
  organizationId: string,
  recordId: string,
  includeCosts: boolean,
) {
  await getRecordForQuote(prisma, organizationId, recordId);
  const options = await prisma.quoteOption.findMany({
    where: { organizationId, recordId },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: { lines: { orderBy: [{ order: "asc" }, { createdAt: "asc" }] } },
  });
  return options.map((option) =>
    quoteOptionDto(
      option as unknown as Record<string, unknown>,
      (option.lines as unknown as Record<string, unknown>[]).map(serializeLineItem),
      includeCosts,
    ),
  );
}

async function priceOptionLines(args: {
  db: Db;
  organizationId: string;
  record: RecordLike;
  lines: PricingLineInput[];
  allowInvalidRates?: boolean;
}) {
  const { context } = await buildQuotePricingContext({
    db: args.db,
    organizationId: args.organizationId,
    record: args.record,
  });
  const prepared = await prepareQuoteLines({
    db: args.db,
    organizationId: args.organizationId,
    lines: args.lines,
    context,
    allowInvalidRates: args.allowInvalidRates,
  });
  const priced = priceQuoteLines(prepared, context);
  return { priced, totals: summarizePricedLines(priced), context };
}

export async function createQuoteOption(args: {
  organizationId: string;
  recordId: string;
  input: QuoteOptionInput;
  createdById?: string | null;
  createdByName?: string;
}) {
  const name = args.input.name.trim();
  if (!name) throw new BadRequestError("Option name is required");
  return prisma.$transaction(async (tx) => {
    await lockOrganization(tx, args.organizationId);
    const record = await getRecordForQuote(tx, args.organizationId, args.recordId);
    const existing = await tx.quoteOption.findFirst({
      where: { organizationId: args.organizationId, recordId: args.recordId, name },
      select: { id: true },
    });
    if (existing) throw new ConflictError(`An option named "${name}" already exists on this quote`);

    const count = await tx.quoteOption.count({
      where: { organizationId: args.organizationId, recordId: args.recordId },
    });
    const lines = args.input.lines ?? [];
    const pricedResult =
      lines.length > 0
        ? await priceOptionLines({
            db: tx,
            organizationId: args.organizationId,
            record,
            lines,
            allowInvalidRates: args.input.allowInvalidRates,
          })
        : { priced: [] as PricedLine[], totals: summarizePricedLines([]), context: null };

    const option = await tx.quoteOption.create({
      data: {
        organizationId: args.organizationId,
        recordId: args.recordId,
        name,
        description: args.input.description?.trim() ?? "",
        sortOrder: args.input.sortOrder ?? count,
        currency:
          args.input.currency?.toUpperCase() ||
          pricedResult.priced[0]?.currency ||
          record.currency ||
          "INR",
        ...optionTotalsData(pricedResult.totals),
        isRecommended: args.input.isRecommended ?? false,
        status: "draft",
        createdById: args.createdById ?? null,
      },
    });
    for (let index = 0; index < pricedResult.priced.length; index += 1) {
      const line = pricedResult.priced[index];
      await tx.recordLineItem.create({
        data: pricedLineCreateData(
          { ...line, order: lines[index]?.order ?? index },
          args.organizationId,
          record.id,
          option.id,
        ),
      });
    }
    await createQuotationVersionInTx(tx, {
      organizationId: args.organizationId,
      recordId: args.recordId,
      label: `Option added: ${name}`,
      createdById: args.createdById,
      createdByName: args.createdByName,
    });
    const created = await tx.quoteOption.findUniqueOrThrow({
      where: { id: option.id },
      include: { lines: { orderBy: { order: "asc" } } },
    });
    return quoteOptionDto(
      created as unknown as Record<string, unknown>,
      (created.lines as unknown as Record<string, unknown>[]).map(serializeLineItem),
      true,
    );
  });
}

export async function updateQuoteOption(args: {
  organizationId: string;
  recordId: string;
  optionId: string;
  patch: Partial<QuoteOptionInput> & { status?: string };
  createdById?: string | null;
  createdByName?: string;
}) {
  return prisma.$transaction(async (tx) => {
    await lockOrganization(tx, args.organizationId);
    const record = await getRecordForQuote(tx, args.organizationId, args.recordId);
    const existing = await tx.quoteOption.findFirst({
      where: { id: args.optionId, organizationId: args.organizationId, recordId: record.id },
    });
    if (!existing) throw new NotFoundError("Quote option");
    if (existing.status === "accepted") {
      throw new BadRequestError("An accepted option is locked and cannot be edited");
    }

    const nextName = args.patch.name !== undefined ? args.patch.name.trim() : existing.name;
    if (!nextName) throw new BadRequestError("Option name is required");
    if (nextName !== existing.name) {
      const clash = await tx.quoteOption.findFirst({
        where: {
          organizationId: args.organizationId,
          recordId: record.id,
          name: nextName,
          id: { not: existing.id },
        },
        select: { id: true },
      });
      if (clash) throw new ConflictError(`An option named "${nextName}" already exists on this quote`);
    }

    let totalsData = optionTotalsData(summarizePricedLines([]));
    const existingLines = await tx.recordLineItem.findMany({
      where: { organizationId: args.organizationId, recordId: record.id, optionId: existing.id },
    });
    if (args.patch.lines === undefined) {
      totalsData = {
        supplierNetTotal: existing.supplierNetTotal,
        markupTotal: existing.markupTotal,
        taxableTotal: existing.taxableTotal,
        gstTotal: existing.gstTotal,
        cgstTotal: existing.cgstTotal,
        sgstTotal: existing.sgstTotal,
        igstTotal: existing.igstTotal,
        tcsTotal: existing.tcsTotal,
        total: existing.total,
      };
    }
    if (args.patch.lines !== undefined) {
      await tx.recordLineItem.deleteMany({
        where: { organizationId: args.organizationId, recordId: record.id, optionId: existing.id },
      });
      const pricedResult = await priceOptionLines({
        db: tx,
        organizationId: args.organizationId,
        record,
        lines: args.patch.lines,
        allowInvalidRates: args.patch.allowInvalidRates,
      });
      totalsData = optionTotalsData(pricedResult.totals);
      for (let index = 0; index < pricedResult.priced.length; index += 1) {
        const line = pricedResult.priced[index];
        await tx.recordLineItem.create({
          data: pricedLineCreateData(
            { ...line, order: args.patch.lines[index]?.order ?? index },
            args.organizationId,
            record.id,
            existing.id,
          ),
        });
      }
    } else if (existingLines.length > 0) {
      totalsData = {
        supplierNetTotal: existing.supplierNetTotal,
        markupTotal: existing.markupTotal,
        taxableTotal: existing.taxableTotal,
        gstTotal: existing.gstTotal,
        cgstTotal: existing.cgstTotal,
        sgstTotal: existing.sgstTotal,
        igstTotal: existing.igstTotal,
        tcsTotal: existing.tcsTotal,
        total: existing.total,
      };
    }

    const nextStatus =
      args.patch.status !== undefined
        ? ["draft", "presented", "accepted", "declined"].includes(args.patch.status)
          ? args.patch.status
          : existing.status
        : existing.status;

    await tx.quoteOption.update({
      where: { id: existing.id },
      data: {
        name: nextName,
        ...(args.patch.description !== undefined
          ? { description: args.patch.description.trim() }
          : {}),
        ...(args.patch.sortOrder !== undefined ? { sortOrder: args.patch.sortOrder } : {}),
        ...(args.patch.isRecommended !== undefined
          ? { isRecommended: args.patch.isRecommended }
          : {}),
        ...(args.patch.currency ? { currency: args.patch.currency.toUpperCase() } : {}),
        status: nextStatus,
        ...totalsData,
      },
    });
    await createQuotationVersionInTx(tx, {
      organizationId: args.organizationId,
      recordId: record.id,
      label: `Option updated: ${nextName}`,
      createdById: args.createdById,
      createdByName: args.createdByName,
    });
    const updated = await tx.quoteOption.findUniqueOrThrow({
      where: { id: existing.id },
      include: { lines: { orderBy: { order: "asc" } } },
    });
    return quoteOptionDto(
      updated as unknown as Record<string, unknown>,
      (updated.lines as unknown as Record<string, unknown>[]).map(serializeLineItem),
      true,
    );
  });
}

export async function deleteQuoteOption(args: {
  organizationId: string;
  recordId: string;
  optionId: string;
  createdById?: string | null;
  createdByName?: string;
}) {
  return prisma.$transaction(async (tx) => {
    await lockOrganization(tx, args.organizationId);
    await getRecordForQuote(tx, args.organizationId, args.recordId);
    const existing = await tx.quoteOption.findFirst({
      where: { id: args.optionId, organizationId: args.organizationId, recordId: args.recordId },
    });
    if (!existing) throw new NotFoundError("Quote option");
    if (existing.status === "accepted") {
      throw new BadRequestError("An accepted option is locked and cannot be deleted");
    }
    await tx.recordLineItem.deleteMany({
      where: { organizationId: args.organizationId, recordId: args.recordId, optionId: existing.id },
    });
    await tx.quoteOption.delete({ where: { id: existing.id } });
    await createQuotationVersionInTx(tx, {
      organizationId: args.organizationId,
      recordId: args.recordId,
      label: `Option removed: ${existing.name}`,
      createdById: args.createdById,
      createdByName: args.createdByName,
    });
    return { deleted: true, id: existing.id };
  });
}

export async function presentQuoteOption(args: {
  organizationId: string;
  recordId: string;
  optionId: string;
  actorId?: string | null;
  actorName?: string;
}) {
  const existing = await prisma.quoteOption.findFirst({
    where: { id: args.optionId, organizationId: args.organizationId, recordId: args.recordId },
  });
  if (!existing) throw new NotFoundError("Quote option");
  if (existing.status === "accepted" || existing.status === "declined") {
    throw new BadRequestError(`This option is already ${existing.status}`);
  }
  const meta = parseJson<Record<string, unknown>>(existing.meta, {});
  const updated = await prisma.quoteOption.update({
    where: { id: existing.id },
    data: {
      status: "presented",
      meta: stringifyJson({ ...meta, presentedAt: new Date().toISOString() }),
    },
    include: { lines: { orderBy: { order: "asc" } } },
  });
  return quoteOptionDto(
    updated as unknown as Record<string, unknown>,
    (updated.lines as unknown as Record<string, unknown>[]).map(serializeLineItem),
    true,
  );
}

export async function compareQuoteOptions(args: {
  organizationId: string;
  recordId: string;
  includeCosts: boolean;
}) {
  const options = await listQuoteOptions(args.organizationId, args.recordId, args.includeCosts);
  const sorted = [...options].sort(
    (a, b) => Number((a as { total?: number }).total ?? 0) - Number((b as { total?: number }).total ?? 0),
  );
  const recommended = options.find((option) => (option as { isRecommended?: boolean }).isRecommended);
  return {
    options,
    cheapestOptionId: sorted[0] ? (sorted[0] as { id?: string }).id ?? null : null,
    recommendedOptionId: recommended ? (recommended as { id?: string }).id ?? null : null,
  };
}

/* ── Base quotation line pricing & persistence (used by workspace routes) ── */

export async function priceQuotationItems(args: {
  db?: Db;
  organizationId: string;
  record: RecordLike;
  rawItems: unknown;
  allowInvalidRates?: boolean;
}): Promise<{
  priced: PricedLine[];
  totals: QuoteTotals;
  legacyItems: Record<string, unknown>[];
  extraPatch: Record<string, unknown>;
} | null> {
  let raw = args.rawItems;
  if (typeof raw === "string") raw = parseJson<unknown>(raw, null);
  if (!Array.isArray(raw)) return null;

  const normalized = normalizeLegacyQuoteItems(raw);
  const { context } = await buildQuotePricingContext({
    db: args.db,
    organizationId: args.organizationId,
    record: args.record,
  });
  const prepared = await prepareQuoteLines({
    db: args.db,
    organizationId: args.organizationId,
    lines: normalized,
    context,
    allowInvalidRates: args.allowInvalidRates,
  });
  const priced = priceQuoteLines(prepared, context);
  const totals = summarizePricedLines(priced);
  return {
    priced,
    totals,
    legacyItems: priced.map(pricedLineToLegacyQuoteItem),
    extraPatch: {
      quoteItems: priced.map(pricedLineToLegacyQuoteItem),
      pricing: {
        supplierNet: totals.supplierNet,
        markup: totals.markup,
        discount: totals.discount,
        taxable: totals.taxable,
        gst: totals.gst,
        cgst: totals.cgst,
        sgst: totals.sgst,
        igst: totals.igst,
        tcs: totals.tcs,
        total: totals.total,
        currency: context.currency ?? "INR",
        taxMode: context.taxMode ?? "intra",
        scope: context.scope ?? "DOMESTIC",
      },
      pricedAt: new Date().toISOString(),
    },
  };
}

export async function replaceBaseLineItemsInTx(
  tx: Tx,
  args: { organizationId: string; recordId: string; priced: PricedLine[] },
) {
  await tx.recordLineItem.deleteMany({
    where: {
      organizationId: args.organizationId,
      recordId: args.recordId,
      optionId: null,
      kind: "item",
    },
  });
  for (let index = 0; index < args.priced.length; index += 1) {
    const line = args.priced[index];
    await tx.recordLineItem.create({
      data: pricedLineCreateData(
        { ...line, kind: "item", order: line.order ?? index },
        args.organizationId,
        args.recordId,
        null,
      ),
    });
  }
}

/* ── Public accept / decline with FX lock ── */

export type PublicDecisionInput = {
  decision: "accept" | "decline" | "comment";
  optionId?: string | null;
  comment?: string;
};

export type PublicDecisionResult = {
  status: string;
  decision: "accept" | "decline" | "comment";
  optionId: string | null;
  optionName: string | null;
  comment: string;
  acceptedAt: string | null;
  quoteFxRate: number | null;
  baseCurrencyTotal: number | null;
  currency: string;
  total: number;
  version: QuotationVersionDto | null;
  idempotent: boolean;
};

function isQuoteExpired(extra: Record<string, unknown>): boolean {
  const raw = String(extra["validUntil"] ?? "").trim();
  if (!raw) return false;
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(raw);
  if (!match) return false;
  const today = new Date().toISOString().slice(0, 10);
  return match[1] < today;
}

export async function respondToPublicQuote(args: {
  organizationId: string;
  reference: string;
  input: PublicDecisionInput;
}): Promise<PublicDecisionResult> {
  const decision = args.input.decision;
  const comment = String(args.input.comment ?? "").trim().slice(0, 2000);
  const requestedOptionId = args.input.optionId?.trim() || null;

  const result = await prisma.$transaction(async (tx) => {
    await lockOrganization(tx, args.organizationId);
    const record = await tx.record.findFirst({
      where: {
        organizationId: args.organizationId,
        reference: args.reference,
        moduleId: "quotations",
        deletedAt: null,
      },
      include: {
        quoteOptions: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] },
      },
    });
    if (!record) throw new NotFoundError("This quotation is no longer available");
    const extra = parseJson<Record<string, unknown>>(record.extra, {});
    const options = record.quoteOptions as unknown as Array<{
      id: string;
      name: string;
      status: string;
      total: unknown;
      currency: string;
      isRecommended: boolean;
    }>;

    // Idempotent repeats of the same decision.
    if (record.status === "Accepted" || record.status === "Declined") {
      const sameDecision = (decision === "accept" && record.status === "Accepted") ||
        (decision === "decline" && record.status === "Declined");
      if (!sameDecision) {
        throw new ConflictError(
          record.status === "Accepted"
            ? "This quotation has already been accepted"
            : "This quotation has already been declined",
        );
      }
      if (
        decision === "accept" &&
        requestedOptionId &&
        record.acceptedOptionId &&
        requestedOptionId !== record.acceptedOptionId
      ) {
        throw new ConflictError("A different option was already accepted on this quotation");
      }
      const acceptedOption = options.find((option) => option.id === record.acceptedOptionId);
      return {
        status: record.status,
        decision,
        optionId: record.acceptedOptionId ?? null,
        optionName: acceptedOption?.name ?? null,
        comment: record.customerDecisionNote || comment,
        acceptedAt: record.acceptedAt ? record.acceptedAt.toISOString() : null,
        quoteFxRate: record.quoteFxRate !== null && record.quoteFxRate !== undefined ? num(record.quoteFxRate) : null,
        baseCurrencyTotal:
          record.baseCurrencyTotal !== null && record.baseCurrencyTotal !== undefined
            ? num(record.baseCurrencyTotal)
            : null,
        currency: record.currency || "INR",
        total: num(record.amount),
        version: null as QuotationVersionDto | null,
        idempotent: true,
      } satisfies PublicDecisionResult;
    }

    if (record.status === "Expired") {
      throw new BadRequestError("This quotation has expired. Ask the travel desk for a revised quote.");
    }
    if (record.status !== "Draft" && record.status !== "Sent") {
      throw new ConflictError(`This quotation is ${record.status} and cannot be responded to`);
    }
    if (isQuoteExpired(extra)) {
      throw new BadRequestError("This quotation has expired. Ask the travel desk for a revised quote.");
    }

    // A comment asks the travel desk a question / requests a change; it does
    // not accept or decline and keeps the quotation status untouched.
    if (decision === "comment") {
      if (!comment) throw new BadRequestError("Please write a comment before sending");
      const now = new Date();
      const at = now.toISOString();
      const prior = Array.isArray(extra["customerComments"])
        ? (extra["customerComments"] as unknown[])
        : [];
      const nextExtra: Record<string, unknown> = {
        ...extra,
        customerComment: { comment, at },
        customerComments: [...prior, { comment, at }].slice(-20),
      };
      delete nextExtra["versions"];
      await tx.record.update({
        where: { id: record.id },
        data: {
          customerDecisionNote: comment,
          extra: stringifyJson(nextExtra),
        },
      });
      await recordAudit({
        organizationId: args.organizationId,
        action: "Updated",
        moduleId: "quotations",
        recordId: record.id,
        label: `Customer commented on quotation ${record.reference}`,
        actorName: "Customer",
        meta: { decision: "comment", comment },
        tx,
      });
      return {
        status: record.status,
        decision: "comment",
        optionId: null,
        optionName: null,
        comment,
        acceptedAt: record.acceptedAt ? record.acceptedAt.toISOString() : null,
        quoteFxRate: null,
        baseCurrencyTotal: null,
        currency: record.currency || "INR",
        total: num(record.amount),
        version: null as QuotationVersionDto | null,
        idempotent: false,
      } satisfies PublicDecisionResult;
    }

    let chosenOption: (typeof options)[number] | null = null;
    if (decision === "accept" && options.length > 0) {
      if (requestedOptionId) {
        chosenOption = options.find((option) => option.id === requestedOptionId) ?? null;
        if (!chosenOption) throw new BadRequestError("The selected option does not belong to this quotation");
      } else {
        const recommended = options.find((option) => option.isRecommended);
        if (recommended) chosenOption = recommended;
        else if (options.length === 1) chosenOption = options[0];
        else throw new BadRequestError("Choose one of the quoted options before accepting");
      }
    } else if (requestedOptionId && decision === "accept") {
      throw new BadRequestError("The selected option does not belong to this quotation");
    }

    const now = new Date();
    const currency = (
      chosenOption?.currency ||
      record.currency ||
      (await tx.organization.findUnique({
        where: { id: args.organizationId },
        select: { currency: true },
      }))?.currency ||
      "INR"
    ).toUpperCase();
    const total = roundMoney(chosenOption ? num(chosenOption.total) : num(record.amount));

    let fxRate: number | null = null;
    let baseCurrencyTotal: number | null = null;
    if (decision === "accept") {
      const ctx = await fxContext(args.organizationId);
      const rate = rateFor(currency, ctx);
      if (rate === null) {
        throw new BadRequestError(`No exchange rate is configured for ${currency} to lock this quote`);
      }
      fxRate = rate;
      baseCurrencyTotal = roundMoney(total * rate);
    }

    // Option statuses.
    if (chosenOption) {
      await tx.quoteOption.update({
        where: { id: chosenOption.id },
        data: { status: "accepted" },
      });
      await tx.quoteOption.updateMany({
        where: {
          organizationId: args.organizationId,
          recordId: record.id,
          id: { not: chosenOption.id },
          status: { in: ["draft", "presented"] },
        },
        data: { status: "declined" },
      });
    } else if (decision === "decline" && options.length > 0) {
      await tx.quoteOption.updateMany({
        where: {
          organizationId: args.organizationId,
          recordId: record.id,
          status: { in: ["draft", "presented"] },
        },
        data: { status: "declined" },
      });
    }

    const at = now.toISOString();
    const nextExtra: Record<string, unknown> = {
      ...extra,
      customerDecision: {
        decision,
        optionId: chosenOption?.id ?? null,
        optionName: chosenOption?.name ?? null,
        comment,
        at,
        ...(decision === "accept" ? { fxRate, baseCurrencyTotal, currency } : {}),
      },
    };
    delete nextExtra["versions"];

    await tx.record.update({
      where: { id: record.id },
      data: {
        status: decision === "accept" ? "Accepted" : "Declined",
        acceptedOptionId: decision === "accept" ? chosenOption?.id ?? null : null,
        acceptedAt: decision === "accept" ? now : null,
        quoteFxRate: decision === "accept" ? fxRate : null,
        baseCurrencyTotal: decision === "accept" ? baseCurrencyTotal : null,
        customerDecisionNote: comment,
        extra: stringifyJson(nextExtra),
      },
    });

    const version = await createQuotationVersionInTx(tx, {
      organizationId: args.organizationId,
      recordId: record.id,
      label: decision === "accept" ? "Accepted by customer" : "Declined by customer",
      createdById: null,
      createdByName: "Customer",
    });
    if (decision === "accept") {
      await tx.record.update({
        where: { id: record.id },
        data: { acceptedVersionId: version.id },
      });
    }

    await recordAudit({
      organizationId: args.organizationId,
      action: decision === "accept" ? "Approved" : "Declined",
      moduleId: "quotations",
      recordId: record.id,
      label:
        decision === "accept"
          ? `Customer accepted quotation ${record.reference}${chosenOption ? ` (${chosenOption.name})` : ""}`
          : `Customer declined quotation ${record.reference}`,
      actorName: "Customer",
      meta: {
        decision,
        optionId: chosenOption?.id ?? null,
        comment,
        quoteFxRate: fxRate,
        baseCurrencyTotal,
      },
      tx,
    });

    return {
      status: decision === "accept" ? "Accepted" : "Declined",
      decision,
      optionId: chosenOption?.id ?? null,
      optionName: chosenOption?.name ?? null,
      comment,
      acceptedAt: decision === "accept" ? at : null,
      quoteFxRate: fxRate,
      baseCurrencyTotal,
      currency,
      total,
      version,
      idempotent: false,
    } satisfies PublicDecisionResult;
  });

  if (!result.idempotent) {
    void recordEvent({
      organizationId: args.organizationId,
      recordId: (await prisma.record.findFirst({
        where: { organizationId: args.organizationId, reference: args.reference },
        select: { id: true },
      }))?.id ?? "",
      type: "status_change",
      body:
        result.decision === "accept"
          ? `Customer accepted the quotation${result.optionName ? ` (${result.optionName})` : ""}${result.comment ? ` — ${result.comment}` : ""}`
          : result.decision === "decline"
            ? `Customer declined the quotation${result.comment ? ` — ${result.comment}` : ""}`
            : `Customer commented on the quotation${result.comment ? ` — ${result.comment}` : ""}`,
      meta: {
        decision: result.decision,
        optionId: result.optionId,
        comment: result.comment,
        quoteFxRate: result.quoteFxRate,
        baseCurrencyTotal: result.baseCurrencyTotal,
      },
      actorId: null,
      actorName: "Customer",
    });
  }
  return result;
}
