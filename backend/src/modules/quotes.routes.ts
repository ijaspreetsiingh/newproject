import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler, created, ok } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { requireModulePermission } from "../middlewares/rbac";
import { validate } from "../middlewares/validate";
import { BadRequestError } from "../lib/errors";
import {
  buildQuotePricingContext,
  canViewQuoteCosts,
  compareQuoteOptions,
  createQuoteOption,
  deleteQuoteOption,
  getRecordForQuote,
  listQuoteOptions,
  presentQuoteOption,
  redactOptionDto,
  stripLineCosts,
  updateQuoteOption,
} from "../services/quote-options";
import { prepareQuoteLines } from "../services/quote-lines";
import {
  priceQuoteLines,
  summarizePricedLines,
  type PricingLineInput,
} from "../services/quote-pricing";
import {
  createQuotationVersion,
  diffQuotationVersions,
  getQuotationVersion,
  listQuotationVersions,
  restoreQuotationVersion,
} from "../services/quote-versions";

const router = Router();
router.use(requireAuth);

const lineSchema = z
  .object({
    kind: z.enum(["item", "inclusion", "exclusion"]).optional(),
    description: z.string().max(300).optional(),
    quantity: z.coerce.number().min(0).max(100000).optional(),
    rate: z.coerce.number().min(0).max(1_000_000_000).optional(),
    taxRate: z.coerce.number().min(0).max(100).optional(),
    order: z.coerce.number().int().min(0).max(10000).optional(),
    productType: z.string().max(40).optional(),
    sourceType: z.string().max(40).optional(),
    sourceId: z.string().max(80).nullable().optional(),
    supplierId: z.string().max(80).nullable().optional(),
    hsn: z.string().max(20).optional(),
    currency: z.string().max(8).optional(),
    fxRate: z.coerce.number().min(0).max(1_000_000).optional(),
    supplierNetCost: z.coerce.number().min(0).max(1_000_000_000).nullable().optional(),
    markupType: z.enum(["NONE", "PERCENT", "FLAT", "PER_PAX"]).optional(),
    markupValue: z.coerce.number().min(0).max(1_000_000_000).optional(),
    discountPct: z.coerce.number().min(0).max(100).optional(),
    cabin: z.string().max(30).optional(),
    meta: z.record(z.unknown()).optional(),
    extraNetCost: z.coerce.number().min(0).max(1_000_000_000).optional(),
    warnings: z.array(z.string().max(300)).max(20).optional(),
  })
  .passthrough();

const previewSchema = z.object({
  recordId: z.string().max(80).optional(),
  lines: z.array(lineSchema).max(200),
  currency: z.string().max(8).optional(),
  scope: z.enum(["DOMESTIC", "INTERNATIONAL"]).optional(),
  taxMode: z.enum(["intra", "inter"]).optional(),
  buyerGstin: z.string().max(20).optional(),
  placeOfSupply: z.string().max(20).optional(),
  pax: z.coerce.number().int().min(1).max(500).optional(),
  cabin: z.string().max(30).optional(),
  tcsPercent: z.coerce.number().min(0).max(100).optional(),
  allowInvalidRates: z.boolean().optional(),
});

const optionSchema = z.object({
  name: z.string().min(1).max(80),
  description: z.string().max(2000).optional(),
  sortOrder: z.coerce.number().int().min(0).max(10000).optional(),
  isRecommended: z.boolean().optional(),
  currency: z.string().max(8).optional(),
  lines: z.array(lineSchema).max(200).optional(),
  allowInvalidRates: z.boolean().optional(),
});

function requireQuoteCosts(req: Parameters<typeof canViewQuoteCosts>[0]): boolean {
  return canViewQuoteCosts(req);
}

/**
 * Live server pricing preview for the composer. Never persists anything, but
 * runs the exact same rate lookup/validity/meal-supplement/pricing pipeline as
 * a save so the number on screen matches the number that will be stored.
 */
router.post(
  "/pricing/preview",
  requireModulePermission("quotations", "view"),
  validate(previewSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof previewSchema>;
    const organizationId = req.auth!.organizationId;
    let record: { currency?: string | null; pax?: number | null; extra?: string | null };
    if (body.recordId) {
      record = await getRecordForQuote(prisma, organizationId, body.recordId);
    } else {
      record = {
        currency: body.currency ?? "",
        pax: body.pax ?? 1,
        extra: JSON.stringify({
          scope: body.scope,
          taxMode: body.taxMode,
          buyerGstin: body.buyerGstin,
          placeOfSupply: body.placeOfSupply,
        }),
      };
    }
    const { context } = await buildQuotePricingContext({
      organizationId,
      record: {
        ...record,
        currency: body.currency ?? record.currency,
        extra: JSON.stringify({
          ...JSON.parse(record.extra || "{}"),
          ...(body.scope ? { scope: body.scope } : {}),
          ...(body.taxMode ? { taxMode: body.taxMode } : {}),
          ...(body.buyerGstin !== undefined ? { buyerGstin: body.buyerGstin } : {}),
          ...(body.placeOfSupply !== undefined ? { placeOfSupply: body.placeOfSupply } : {}),
        }),
      },
    });
    if (body.pax) context.pax = body.pax;
    if (body.cabin) context.cabin = body.cabin;
    if (body.tcsPercent !== undefined) context.tcsPercent = body.tcsPercent;
    const prepared = await prepareQuoteLines({
      organizationId,
      lines: body.lines as PricingLineInput[],
      context,
      allowInvalidRates: body.allowInvalidRates ?? true,
    });
    const priced = priceQuoteLines(prepared, context);
    const totals = summarizePricedLines(priced);
    const includeCosts = requireQuoteCosts(req.auth!);
    const lines = priced.map((line, index) => {
      const merged = { ...line, order: prepared[index]?.order ?? index };
      const legacy = {
        label: merged.description,
        hsn: merged.hsn,
        qty: merged.quantity,
        rate: merged.rate,
        gstRate: merged.taxRate,
        productType: merged.productType,
        sourceType: merged.sourceType,
        sourceId: merged.sourceId ?? "",
        supplierId: merged.supplierId ?? "",
        taxableValue: merged.taxableValue,
        cgst: merged.cgst,
        sgst: merged.sgst,
        igst: merged.igst,
        tcs: merged.tcsAmount,
        total: merged.totalAmount,
      };
      return includeCosts
        ? { ...merged, legacy }
        : { ...stripLineCosts(merged as unknown as Record<string, unknown>), legacy };
    });
    return ok(res, {
      lines,
      totals: includeCosts
        ? totals
        : {
            taxable: totals.taxable,
            gst: totals.gst,
            cgst: totals.cgst,
            sgst: totals.sgst,
            igst: totals.igst,
            tcs: totals.tcs,
            total: totals.total,
          },
      context: {
        currency: context.currency,
        scope: context.scope,
        taxMode: context.taxMode,
      },
      includeCosts,
    });
  }),
);

/* ── Immutable versions ─────────────────────────────────────────────── */

router.get(
  "/:recordId/versions",
  requireModulePermission("quotations", "view"),
  asyncHandler(async (req, res) => {
    const items = await listQuotationVersions(req.auth!.organizationId, req.params.recordId);
    return ok(res, { items });
  }),
);

router.get(
  "/:recordId/versions/diff",
  requireModulePermission("quotations", "view"),
  asyncHandler(async (req, res) => {
    const from = Number(req.query.from);
    const to = Number(req.query.to);
    if (!Number.isFinite(from) || !Number.isFinite(to)) {
      throw new BadRequestError("Query params from and to are required version numbers");
    }
    const diff = await diffQuotationVersions(
      req.auth!.organizationId,
      req.params.recordId,
      Math.floor(from),
      Math.floor(to),
    );
    return ok(res, diff);
  }),
);

router.get(
  "/:recordId/versions/:version",
  requireModulePermission("quotations", "view"),
  asyncHandler(async (req, res) => {
    const version = await getQuotationVersion(
      req.auth!.organizationId,
      req.params.recordId,
      Number(req.params.version),
    );
    return ok(res, version);
  }),
);

router.post(
  "/:recordId/versions",
  requireModulePermission("quotations", "edit"),
  validate(z.object({ label: z.string().max(160).optional() })),
  asyncHandler(async (req, res) => {
    const version = await createQuotationVersion({
      organizationId: req.auth!.organizationId,
      recordId: req.params.recordId,
      label: (req.body as { label?: string }).label ?? "",
      createdById: req.auth!.userId,
      createdByName: req.auth!.name ?? "System",
    });
    return created(res, { version });
  }),
);

router.post(
  "/:recordId/versions/:version/restore",
  requireModulePermission("quotations", "edit"),
  asyncHandler(async (req, res) => {
    const result = await restoreQuotationVersion({
      organizationId: req.auth!.organizationId,
      recordId: req.params.recordId,
      version: Number(req.params.version),
      createdById: req.auth!.userId,
      createdByName: req.auth!.name ?? "System",
    });
    return ok(res, result);
  }),
);

/* ── Quote options (Budget / Standard / Luxury) ─────────────────────── */

router.get(
  "/:recordId/options",
  requireModulePermission("quotations", "view"),
  asyncHandler(async (req, res) => {
    const includeCosts = requireQuoteCosts(req.auth!);
    const items = await listQuoteOptions(
      req.auth!.organizationId,
      req.params.recordId,
      includeCosts,
    );
    return ok(res, { items, includeCosts });
  }),
);

router.get(
  "/:recordId/options/compare",
  requireModulePermission("quotations", "view"),
  asyncHandler(async (req, res) => {
    const includeCosts = requireQuoteCosts(req.auth!);
    const result = await compareQuoteOptions({
      organizationId: req.auth!.organizationId,
      recordId: req.params.recordId,
      includeCosts,
    });
    return ok(res, result);
  }),
);

router.post(
  "/:recordId/options",
  requireModulePermission("quotations", "edit"),
  validate(optionSchema),
  asyncHandler(async (req, res) => {
    const option = await createQuoteOption({
      organizationId: req.auth!.organizationId,
      recordId: req.params.recordId,
      input: req.body as z.infer<typeof optionSchema>,
      createdById: req.auth!.userId,
      createdByName: req.auth!.name ?? "System",
    });
    const includeCosts = requireQuoteCosts(req.auth!);
    return created(res, {
      option: redactOptionDto(option, includeCosts),
    });
  }),
);

router.patch(
  "/:recordId/options/:optionId",
  requireModulePermission("quotations", "edit"),
  validate(
    optionSchema.partial().extend({
      status: z.enum(["draft", "presented", "accepted", "declined"]).optional(),
    }),
  ),
  asyncHandler(async (req, res) => {
    const option = await updateQuoteOption({
      organizationId: req.auth!.organizationId,
      recordId: req.params.recordId,
      optionId: req.params.optionId,
      patch: req.body,
      createdById: req.auth!.userId,
      createdByName: req.auth!.name ?? "System",
    });
    const includeCosts = requireQuoteCosts(req.auth!);
    return ok(res, { option: redactOptionDto(option, includeCosts) });
  }),
);

router.delete(
  "/:recordId/options/:optionId",
  requireModulePermission("quotations", "edit"),
  asyncHandler(async (req, res) => {
    const result = await deleteQuoteOption({
      organizationId: req.auth!.organizationId,
      recordId: req.params.recordId,
      optionId: req.params.optionId,
      createdById: req.auth!.userId,
      createdByName: req.auth!.name ?? "System",
    });
    return ok(res, result);
  }),
);

router.post(
  "/:recordId/options/:optionId/present",
  requireModulePermission("quotations", "edit"),
  asyncHandler(async (req, res) => {
    const option = await presentQuoteOption({
      organizationId: req.auth!.organizationId,
      recordId: req.params.recordId,
      optionId: req.params.optionId,
      actorId: req.auth!.userId,
      actorName: req.auth!.name ?? "System",
    });
    return ok(res, { option });
  }),
);

export default router;
