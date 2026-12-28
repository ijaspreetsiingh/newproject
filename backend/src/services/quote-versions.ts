/**
 * Immutable quotation versions.
 *
 * Every meaningful save of a quotation writes a new row with a full JSON
 * snapshot (header, extra, priced line items, options, totals and FX). History
 * is append-only; restoring an old version creates a new version instead of
 * mutating or deleting the old one.
 */
import { prisma, lockOrganization, type Tx } from "../lib/prisma";
import { num, roundMoney } from "../lib/money";
import { parseJson, stringifyJson } from "../lib/utils";
import { BadRequestError, NotFoundError } from "../lib/errors";
import { fxContext, rateFor, type FxContext } from "../lib/fx";
import { summarizePricedLines, type QuoteTotals } from "./quote-pricing";

type Db = Tx | typeof prisma;

export type SerializedLineItem = {
  id?: string;
  kind: string;
  description: string;
  quantity: number;
  rate: number;
  taxRate: number;
  amount: number;
  order: number;
  productType: string;
  sourceType: string;
  sourceId: string | null;
  supplierId: string | null;
  hsn: string;
  currency: string;
  fxRate: number;
  supplierNetCost: number;
  markupType: string;
  markupValue: number;
  markupAmount: number;
  discountPct: number;
  taxableValue: number;
  cgst: number;
  sgst: number;
  igst: number;
  tcsRate: number;
  tcsAmount: number;
  totalAmount: number;
  taxMode: string;
  meta: Record<string, unknown>;
};

export type QuoteOptionSnapshot = {
  id?: string;
  name: string;
  description: string;
  sortOrder: number;
  currency: string;
  supplierNetTotal: number;
  markupTotal: number;
  taxableTotal: number;
  gstTotal: number;
  cgstTotal: number;
  sgstTotal: number;
  igstTotal: number;
  tcsTotal: number;
  total: number;
  isRecommended: boolean;
  status: string;
  meta: Record<string, unknown>;
  lines: SerializedLineItem[];
};

export type QuoteSnapshot = {
  record: {
    name: string;
    detail: string;
    destination: string;
    date: string;
    pax: number | null;
    currency: string;
    status: string;
    email: string;
    phone: string;
    notes: string;
    amount: number;
    extra: Record<string, unknown>;
  };
  lineItems: SerializedLineItem[];
  options: QuoteOptionSnapshot[];
  totals: QuoteTotals;
  fx: { currency: string; fxRate: number; baseTotal: number | null };
  capturedAt: string;
};

export type QuotationVersionDto = {
  id: string;
  recordId: string;
  version: number;
  label: string;
  total: number;
  currency: string;
  fxRate: number;
  baseTotal: number;
  isCurrent: boolean;
  createdById: string | null;
  createdByName: string;
  createdAt: string;
  snapshot?: QuoteSnapshot;
};

const ZERO_TOTALS: QuoteTotals = {
  supplierNet: 0,
  markup: 0,
  discount: 0,
  taxable: 0,
  gst: 0,
  cgst: 0,
  sgst: 0,
  igst: 0,
  tcs: 0,
  total: 0,
};

export function serializeLineItem(row: Record<string, unknown>): SerializedLineItem {
  const meta =
    typeof row["meta"] === "string"
      ? parseJson<Record<string, unknown>>(row["meta"] as string, {})
      : row["meta"] && typeof row["meta"] === "object"
        ? (row["meta"] as Record<string, unknown>)
        : {};
  return {
    ...(row["id"] ? { id: String(row["id"]) } : {}),
    kind: String(row["kind"] ?? "item"),
    description: String(row["description"] ?? ""),
    quantity: num(row["quantity"] ?? 1),
    rate: num(row["rate"] ?? 0),
    taxRate: num(row["taxRate"] ?? 0),
    amount: num(row["amount"] ?? 0),
    order: Number(row["order"] ?? 0),
    productType: String(row["productType"] ?? "OTHER"),
    sourceType: String(row["sourceType"] ?? "manual"),
    sourceId: row["sourceId"] ? String(row["sourceId"]) : null,
    supplierId: row["supplierId"] ? String(row["supplierId"]) : null,
    hsn: String(row["hsn"] ?? ""),
    currency: String(row["currency"] ?? "INR"),
    fxRate: num(row["fxRate"] ?? 1) || 1,
    supplierNetCost: num(row["supplierNetCost"] ?? 0),
    markupType: String(row["markupType"] ?? "NONE"),
    markupValue: num(row["markupValue"] ?? 0),
    markupAmount: num(row["markupAmount"] ?? 0),
    discountPct: num(row["discountPct"] ?? 0),
    taxableValue: num(row["taxableValue"] ?? 0),
    cgst: num(row["cgst"] ?? 0),
    sgst: num(row["sgst"] ?? 0),
    igst: num(row["igst"] ?? 0),
    tcsRate: num(row["tcsRate"] ?? 0),
    tcsAmount: num(row["tcsAmount"] ?? 0),
    totalAmount: num(row["totalAmount"] ?? row["amount"] ?? 0),
    taxMode: String(row["taxMode"] ?? "intra"),
    meta,
  };
}

function serializeOption(option: Record<string, unknown>, lines: SerializedLineItem[]): QuoteOptionSnapshot {
  const meta =
    typeof option["meta"] === "string"
      ? parseJson<Record<string, unknown>>(option["meta"] as string, {})
      : option["meta"] && typeof option["meta"] === "object"
        ? (option["meta"] as Record<string, unknown>)
        : {};
  return {
    ...(option["id"] ? { id: String(option["id"]) } : {}),
    name: String(option["name"] ?? ""),
    description: String(option["description"] ?? ""),
    sortOrder: Number(option["sortOrder"] ?? 0),
    currency: String(option["currency"] ?? "INR"),
    supplierNetTotal: num(option["supplierNetTotal"] ?? 0),
    markupTotal: num(option["markupTotal"] ?? 0),
    taxableTotal: num(option["taxableTotal"] ?? 0),
    gstTotal: num(option["gstTotal"] ?? 0),
    cgstTotal: num(option["cgstTotal"] ?? 0),
    sgstTotal: num(option["sgstTotal"] ?? 0),
    igstTotal: num(option["igstTotal"] ?? 0),
    tcsTotal: num(option["tcsTotal"] ?? 0),
    total: num(option["total"] ?? 0),
    isRecommended: Boolean(option["isRecommended"]),
    status: String(option["status"] ?? "draft"),
    meta,
    lines,
  };
}

async function localFxContext(db: Db, organizationId: string): Promise<FxContext> {
  const organization = await db.organization.findUnique({
    where: { id: organizationId },
    select: { currency: true, settings: true },
  });
  const settings = parseJson<{ fxRates?: Record<string, number> }>(
    organization?.settings ?? "{}",
    {},
  );
  const rates: Record<string, number> = { ...DEFAULT_FX_PLACEHOLDER };
  for (const [code, value] of Object.entries(settings.fxRates ?? {})) {
    const rate = Number(value);
    if (Number.isFinite(rate) && rate > 0) rates[code.toUpperCase()] = rate;
  }
  const baseCurrency = (organization?.currency || "INR").toUpperCase();
  rates[baseCurrency] = 1;
  return { baseCurrency, rates };
}

// Static fallback table kept local to avoid an import cycle through fx-live.
const DEFAULT_FX_PLACEHOLDER: Record<string, number> = {
  INR: 1,
  USD: 84,
  EUR: 91,
  GBP: 108,
  AED: 23,
  SGD: 63,
};

async function buildSnapshot(
  db: Db,
  organizationId: string,
  recordId: string,
): Promise<{ snapshot: QuoteSnapshot; record: Record<string, unknown> }> {
  const record = await db.record.findFirst({
    where: { id: recordId, organizationId, moduleId: "quotations", deletedAt: null },
    include: {
      lineItems: { orderBy: [{ order: "asc" }, { createdAt: "asc" }] },
      quoteOptions: {
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        include: { lines: { orderBy: [{ order: "asc" }, { createdAt: "asc" }] } },
      },
    },
  });
  if (!record) throw new NotFoundError("Quotation");

  const allLines = record.lineItems as unknown as Record<string, unknown>[];
  const baseLines = allLines
    .filter((line) => !line["optionId"])
    .map(serializeLineItem);
  const options = (record.quoteOptions as unknown as Record<string, unknown>[]).map((option) =>
    serializeOption(
      option,
      allLines
        .filter((line) => line["optionId"] === option["id"])
        .map(serializeLineItem),
    ),
  );

  const extra = parseJson<Record<string, unknown>>(record.extra as string, {});
  // Legacy browser-written versions are superseded by QuotationVersion rows.
  delete extra["versions"];

  const currency = (record.currency || "").trim().toUpperCase();
  const fx = await localFxContext(db, organizationId);
  const quoteCurrency = currency || fx.baseCurrency;
  const fxRate = rateFor(quoteCurrency, fx) ?? 1;
  const computed = summarizePricedLines(baseLines);
  const totals: QuoteTotals = baseLines.some((line) => line.kind === "item")
    ? computed
    : { ...ZERO_TOTALS, taxable: roundMoney(num(record.amount)), total: roundMoney(num(record.amount)) };

  const snapshot: QuoteSnapshot = {
    record: {
      name: record.name,
      detail: record.detail,
      destination: record.destination,
      date: record.date,
      pax: record.pax ?? null,
      currency: record.currency,
      status: record.status,
      email: record.email,
      phone: record.phone,
      notes: record.notes,
      amount: roundMoney(num(record.amount)),
      extra,
    },
    lineItems: baseLines,
    options,
    totals,
    fx: {
      currency: quoteCurrency,
      fxRate,
      baseTotal: roundMoney(totals.total * fxRate),
    },
    capturedAt: new Date().toISOString(),
  };
  return { snapshot, record: record as unknown as Record<string, unknown> };
}

export function versionDto(row: Record<string, unknown>, includeSnapshot = false): QuotationVersionDto {
  const dto: QuotationVersionDto = {
    id: String(row["id"]),
    recordId: String(row["recordId"]),
    version: Number(row["version"]),
    label: String(row["label"] ?? ""),
    total: num(row["total"]),
    currency: String(row["currency"] ?? "INR"),
    fxRate: num(row["fxRate"] ?? 1) || 1,
    baseTotal: num(row["baseTotal"]),
    isCurrent: Boolean(row["isCurrent"]),
    createdById: row["createdById"] ? String(row["createdById"]) : null,
    createdByName: String(row["createdByName"] ?? "System"),
    createdAt:
      row["createdAt"] instanceof Date
        ? row["createdAt"].toISOString()
        : String(row["createdAt"] ?? ""),
  };
  if (includeSnapshot) {
    const raw = row["snapshot"];
    dto.snapshot =
      typeof raw === "string"
        ? parseJson<QuoteSnapshot>(raw, {} as QuoteSnapshot)
        : (raw as QuoteSnapshot);
  }
  return dto;
}

/** Creates a new immutable version inside an existing transaction. */
export async function createQuotationVersionInTx(
  tx: Tx,
  args: {
    organizationId: string;
    recordId: string;
    label?: string;
    createdById?: string | null;
    createdByName?: string;
  },
): Promise<QuotationVersionDto> {
  await lockOrganization(tx, args.organizationId);
  const { snapshot } = await buildSnapshot(tx, args.organizationId, args.recordId);
  const latest = await tx.quotationVersion.findFirst({
    where: { organizationId: args.organizationId, recordId: args.recordId },
    orderBy: { version: "desc" },
    select: { version: true },
  });
  const nextVersion = (latest?.version ?? 0) + 1;
  await tx.quotationVersion.updateMany({
    where: { organizationId: args.organizationId, recordId: args.recordId, isCurrent: true },
    data: { isCurrent: false },
  });
  const row = await tx.quotationVersion.create({
    data: {
      organizationId: args.organizationId,
      recordId: args.recordId,
      version: nextVersion,
      snapshot: stringifyJson(snapshot),
      total: snapshot.totals.total,
      currency: snapshot.fx.currency,
      fxRate: snapshot.fx.fxRate,
      baseTotal: snapshot.fx.baseTotal ?? 0,
      label: args.label ?? "",
      isCurrent: true,
      createdById: args.createdById ?? null,
      createdByName: args.createdByName ?? "System",
    },
  });
  return versionDto(row as unknown as Record<string, unknown>);
}

export async function createQuotationVersion(args: {
  organizationId: string;
  recordId: string;
  label?: string;
  createdById?: string | null;
  createdByName?: string;
}): Promise<QuotationVersionDto> {
  return prisma.$transaction((tx) => createQuotationVersionInTx(tx, args));
}

export async function listQuotationVersions(organizationId: string, recordId: string) {
  const record = await prisma.record.findFirst({
    where: { id: recordId, organizationId, moduleId: "quotations", deletedAt: null },
    select: { id: true },
  });
  if (!record) throw new NotFoundError("Quotation");
  const rows = await prisma.quotationVersion.findMany({
    where: { organizationId, recordId },
    orderBy: { version: "desc" },
  });
  return rows.map((row) => versionDto(row as unknown as Record<string, unknown>, false));
}

export async function getQuotationVersion(
  organizationId: string,
  recordId: string,
  version: number,
): Promise<QuotationVersionDto> {
  if (!Number.isFinite(version) || version < 1) throw new BadRequestError("Invalid version number");
  const row = await prisma.quotationVersion.findUnique({
    where: { organizationId_recordId_version: { organizationId, recordId, version } },
  });
  if (!row) throw new NotFoundError("Quotation version");
  return versionDto(row as unknown as Record<string, unknown>, true);
}

type FieldDelta = { from: unknown; to: unknown };

export type VersionDiff = {
  fromVersion: number;
  toVersion: number;
  header: Record<string, FieldDelta>;
  extra: Record<string, FieldDelta>;
  lineItems: {
    added: SerializedLineItem[];
    removed: SerializedLineItem[];
    changed: Array<{ index: number; description: string; fields: Record<string, FieldDelta> }>;
  };
  totals: Record<string, FieldDelta & { delta: number }>;
  options: {
    added: string[];
    removed: string[];
    changed: Array<{ name: string; fields: Record<string, FieldDelta> }>;
  };
};

const sameValue = (a: unknown, b: unknown): boolean => {
  if (a === b) return true;
  if (typeof a === "number" && typeof b === "number") return Math.abs(a - b) < 0.005;
  if (a && b && typeof a === "object" && typeof b === "object") {
    return JSON.stringify(a) === JSON.stringify(b);
  }
  return false;
};

/** Structured diff between two snapshots (pure). */
export function diffQuoteSnapshots(
  from: QuoteSnapshot,
  to: QuoteSnapshot,
): Omit<VersionDiff, "fromVersion" | "toVersion"> {
  const header: Record<string, FieldDelta> = {};
  for (const key of [
    "name",
    "detail",
    "destination",
    "date",
    "pax",
    "currency",
    "status",
    "email",
    "phone",
    "notes",
    "amount",
  ] as const) {
    if (!sameValue(from.record[key], to.record[key])) {
      header[key] = { from: from.record[key], to: to.record[key] };
    }
  }

  const extra: Record<string, FieldDelta> = {};
  const extraKeys = new Set([
    ...Object.keys(from.record.extra ?? {}),
    ...Object.keys(to.record.extra ?? {}),
  ]);
  for (const key of [...extraKeys].sort()) {
    if (key === "versions") continue;
    const a = from.record.extra?.[key];
    const b = to.record.extra?.[key];
    if (!sameValue(a, b)) extra[key] = { from: a, to: b };
  }

  const lineFields = [
    "description",
    "quantity",
    "rate",
    "taxRate",
    "amount",
    "taxableValue",
    "supplierNetCost",
    "markupAmount",
    "cgst",
    "sgst",
    "igst",
    "tcsAmount",
    "totalAmount",
    "productType",
    "sourceType",
    "sourceId",
  ] as const;
  const maxLines = Math.max(from.lineItems.length, to.lineItems.length);
  const lineItems: VersionDiff["lineItems"] = { added: [], removed: [], changed: [] };
  for (let index = 0; index < maxLines; index += 1) {
    const before = from.lineItems[index];
    const after = to.lineItems[index];
    if (!before && after) {
      lineItems.added.push(after);
      continue;
    }
    if (before && !after) {
      lineItems.removed.push(before);
      continue;
    }
    if (!before || !after) continue;
    const fields: Record<string, FieldDelta> = {};
    for (const field of lineFields) {
      if (!sameValue(before[field], after[field])) {
        fields[field] = { from: before[field], to: after[field] };
      }
    }
    if (Object.keys(fields).length > 0) {
      lineItems.changed.push({
        index,
        description: after.description || before.description,
        fields,
      });
    }
  }

  const totals: VersionDiff["totals"] = {};
  for (const key of Object.keys(ZERO_TOTALS) as Array<keyof QuoteTotals>) {
    const a = from.totals?.[key] ?? 0;
    const b = to.totals?.[key] ?? 0;
    if (!sameValue(a, b)) totals[key] = { from: a, to: b, delta: roundMoney(b - a) };
  }

  const options: VersionDiff["options"] = { added: [], removed: [], changed: [] };
  const fromOptions = new Map((from.options ?? []).map((option) => [option.name, option]));
  const toOptions = new Map((to.options ?? []).map((option) => [option.name, option]));
  for (const [name, option] of toOptions) {
    const before = fromOptions.get(name);
    if (!before) {
      options.added.push(name);
      continue;
    }
    const fields: Record<string, FieldDelta> = {};
    for (const key of ["description", "total", "isRecommended", "status"] as const) {
      if (!sameValue(before[key], option[key])) {
        fields[key] = { from: before[key], to: option[key] };
      }
    }
    if (!sameValue(before.lines, option.lines)) {
      fields["lines"] = { from: before.lines.length, to: option.lines.length };
    }
    if (Object.keys(fields).length > 0) options.changed.push({ name, fields });
  }
  for (const name of fromOptions.keys()) {
    if (!toOptions.has(name)) options.removed.push(name);
  }

  return { header, extra, lineItems, totals, options };
}

export async function diffQuotationVersions(
  organizationId: string,
  recordId: string,
  fromVersion: number,
  toVersion: number,
): Promise<VersionDiff> {
  const [from, to] = await Promise.all([
    getQuotationVersion(organizationId, recordId, fromVersion),
    getQuotationVersion(organizationId, recordId, toVersion),
  ]);
  return {
    fromVersion,
    toVersion,
    ...diffQuoteSnapshots(from.snapshot as QuoteSnapshot, to.snapshot as QuoteSnapshot),
  };
}

function lineCreateData(line: SerializedLineItem, organizationId: string, recordId: string, optionId: string | null) {
  return {
    organizationId,
    recordId,
    optionId,
    kind: line.kind || "item",
    description: line.description || "Item",
    quantity: num(line.quantity ?? 1),
    rate: num(line.rate ?? 0),
    taxRate: num(line.taxRate ?? 0),
    amount: num(line.amount ?? 0),
    order: Number(line.order ?? 0),
    productType: line.productType || "OTHER",
    sourceType: line.sourceType || "manual",
    sourceId: line.sourceId ?? null,
    supplierId: line.supplierId ?? null,
    hsn: line.hsn ?? "",
    currency: line.currency || "INR",
    fxRate: num(line.fxRate ?? 1) || 1,
    supplierNetCost: num(line.supplierNetCost ?? 0),
    markupType: line.markupType || "NONE",
    markupValue: num(line.markupValue ?? 0),
    markupAmount: num(line.markupAmount ?? 0),
    discountPct: num(line.discountPct ?? 0),
    taxableValue: num(line.taxableValue ?? 0),
    cgst: num(line.cgst ?? 0),
    sgst: num(line.sgst ?? 0),
    igst: num(line.igst ?? 0),
    tcsRate: num(line.tcsRate ?? 0),
    tcsAmount: num(line.tcsAmount ?? 0),
    totalAmount: num(line.totalAmount ?? line.amount ?? 0),
    taxMode: line.taxMode || "intra",
    meta: stringifyJson(line.meta ?? {}),
  };
}

/** Restores a snapshot as a new version (append-only history). */
export async function restoreQuotationVersion(args: {
  organizationId: string;
  recordId: string;
  version: number;
  createdById?: string | null;
  createdByName?: string;
}): Promise<{ version: QuotationVersionDto; restoredFrom: number }> {
  return prisma.$transaction(async (tx) => {
    await lockOrganization(tx, args.organizationId);
    const record = await tx.record.findFirst({
      where: {
        id: args.recordId,
        organizationId: args.organizationId,
        moduleId: "quotations",
        deletedAt: null,
      },
      select: { id: true },
    });
    if (!record) throw new NotFoundError("Quotation");

    const source = await tx.quotationVersion.findUnique({
      where: {
        organizationId_recordId_version: {
          organizationId: args.organizationId,
          recordId: args.recordId,
          version: args.version,
        },
      },
    });
    if (!source) throw new NotFoundError("Quotation version");
    const snapshot = parseJson<QuoteSnapshot>(source.snapshot, {} as QuoteSnapshot);
    if (!snapshot.record) throw new BadRequestError("Version snapshot is empty");

    // Remove current options (their lines cascade) and base priced lines.
    const existingOptions = await tx.quoteOption.findMany({
      where: { organizationId: args.organizationId, recordId: args.recordId },
      select: { id: true },
    });
    if (existingOptions.length > 0) {
      await tx.recordLineItem.deleteMany({
        where: {
          organizationId: args.organizationId,
          recordId: args.recordId,
          optionId: { in: existingOptions.map((row) => row.id) },
        },
      });
      await tx.quoteOption.deleteMany({
        where: { organizationId: args.organizationId, recordId: args.recordId },
      });
    }
    await tx.recordLineItem.deleteMany({
      where: { organizationId: args.organizationId, recordId: args.recordId, optionId: null },
    });

    for (const line of snapshot.lineItems ?? []) {
      await tx.recordLineItem.create({
        data: lineCreateData(line, args.organizationId, args.recordId, null),
      });
    }
    for (const option of snapshot.options ?? []) {
      const created = await tx.quoteOption.create({
        data: {
          organizationId: args.organizationId,
          recordId: args.recordId,
          name: option.name,
          description: option.description ?? "",
          sortOrder: Number(option.sortOrder ?? 0),
          currency: option.currency || snapshot.record.currency || "INR",
          supplierNetTotal: num(option.supplierNetTotal ?? 0),
          markupTotal: num(option.markupTotal ?? 0),
          taxableTotal: num(option.taxableTotal ?? 0),
          gstTotal: num(option.gstTotal ?? 0),
          cgstTotal: num(option.cgstTotal ?? 0),
          sgstTotal: num(option.sgstTotal ?? 0),
          igstTotal: num(option.igstTotal ?? 0),
          tcsTotal: num(option.tcsTotal ?? 0),
          total: num(option.total ?? 0),
          isRecommended: Boolean(option.isRecommended),
          status: option.status || "draft",
          meta: stringifyJson(option.meta ?? {}),
          createdById: args.createdById ?? null,
        },
      });
      for (const line of option.lines ?? []) {
        await tx.recordLineItem.create({
          data: lineCreateData(line, args.organizationId, args.recordId, created.id),
        });
      }
    }

    const extra = { ...(snapshot.record.extra ?? {}) };
    delete extra["versions"];
    const amount = snapshot.record.amount ?? snapshot.totals?.total ?? 0;
    await tx.record.update({
      where: { id: args.recordId },
      data: {
        name: snapshot.record.name,
        detail: snapshot.record.detail ?? "",
        destination: snapshot.record.destination ?? "",
        date: snapshot.record.date ?? "",
        pax: snapshot.record.pax ?? null,
        currency: snapshot.record.currency ?? "",
        email: snapshot.record.email ?? "",
        phone: snapshot.record.phone ?? "",
        notes: snapshot.record.notes ?? "",
        amount: roundMoney(num(amount)),
        extra: stringifyJson(extra),
        updatedById: args.createdById ?? null,
      },
    });

    const version = await createQuotationVersionInTx(tx, {
      organizationId: args.organizationId,
      recordId: args.recordId,
      label: `Restored from v${args.version}`,
      createdById: args.createdById,
      createdByName: args.createdByName,
    });
    return { version, restoredFrom: args.version };
  });
}

/** Uses the workspace FX context when acceptance locks a rate. */
export async function acceptanceFxRate(organizationId: string, currency: string) {
  const ctx = await fxContext(organizationId);
  return rateFor(currency || ctx.baseCurrency, ctx);
}
