import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler, created, ok } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { requirePermission, requireModulePermission } from "../middlewares/rbac";
import { validate } from "../middlewares/validate";
import { BadRequestError, NotFoundError } from "../lib/errors";
import { recordAudit } from "../services/audit";
import { parseJson, stringifyJson } from "../lib/utils";
import { evaluateRateValidity } from "../services/rate-validity";
import { resolveSupplierId } from "../services/supplier-directory";

/** Normalized activity / sightseeing rate master (replaces legacy `sightseeing` dataset). */
const router = Router();
router.use(requireAuth);

const ACTIVITY_BASIS = ["Per person", "Per vehicle", "Per group", "Per day"] as const;
const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");

const rateSchema = z.object({
  name: z.string().min(1).max(160),
  city: z.string().max(120).optional(),
  country: z.string().max(120).optional(),
  category: z.string().max(80).optional(),
  description: z.string().max(2000).optional(),
  durationHours: z.coerce.number().int().min(0).max(240).nullable().optional(),
  basis: z.enum(ACTIVITY_BASIS).optional(),
  costPrice: z.coerce.number().min(0).max(100_000_000),
  sellingPrice: z.coerce.number().min(0).max(100_000_000),
  currency: z.string().max(8).optional(),
  minPax: z.coerce.number().int().min(1).max(10000).optional(),
  guideIncluded: z.boolean().optional(),
  season: z.string().max(80).optional(),
  validFrom: dateString.optional().or(z.literal("")),
  validTo: dateString.optional().or(z.literal("")),
  cancellation: z.string().max(600).optional(),
  supplierId: z.string().max(80).nullable().optional(),
  notes: z.string().max(2000).optional(),
  active: z.boolean().optional(),
});

type RateRow = {
  id: string;
  name: string;
  city: string;
  country: string;
  category: string;
  description: string;
  durationHours: number | null;
  basis: string;
  costPrice: number;
  sellingPrice: number;
  currency: string;
  minPax: number;
  guideIncluded: boolean;
  season: string;
  validFrom: string | null;
  validTo: string | null;
  cancellation: string;
  supplierId?: string | null;
  notes: string;
  active: boolean;
  sourceMeta?: string;
  legacyExternalId?: string | null;
  createdAt: Date;
  updatedAt: Date;
};

const mapRate = (row: RateRow) => ({
  ...row,
  supplierId: row.supplierId ?? null,
  sourceMeta: parseJson<Record<string, unknown>>(row.sourceMeta ?? "{}", {}),
  legacyExternalId: row.legacyExternalId ?? null,
  margin: Math.round((row.sellingPrice - row.costPrice) * 100) / 100,
  marginPercent:
    row.sellingPrice > 0
      ? Math.round(((row.sellingPrice - row.costPrice) / row.sellingPrice) * 1000) / 10
      : null,
  createdAt: row.createdAt.toISOString(),
  updatedAt: row.updatedAt.toISOString(),
});

function assertRange(from?: string | null, to?: string | null) {
  if (from && to && to < from) throw new BadRequestError("validTo must be on or after validFrom");
}

router.get(
  "/",
  requirePermission("view"),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const q = String(req.query.q ?? "").trim().toLowerCase();
    const city = String(req.query.city ?? "").trim();
    const includeInactive = String(req.query.inactive ?? "") === "true";
    const rows = await prisma.activityRate.findMany({
      where: {
        organizationId,
        deletedAt: null,
        ...(includeInactive ? {} : { active: true }),
        ...(city ? { city } : {}),
      },
      orderBy: [{ city: "asc" }, { name: "asc" }],
      take: 500,
    });
    let items = rows.map((row) => mapRate(row as unknown as RateRow));
    if (q) {
      items = items.filter((item) =>
        [item.name, item.city, item.category].join(" ").toLowerCase().includes(q),
      );
    }
    return ok(res, {
      items,
      cities: [...new Set(rows.map((row) => row.city).filter(Boolean))].sort(),
      totals: { count: items.length },
    });
  }),
);

/** Sell-side options for the quotation composer (no cost/margin leak). */
router.get(
  "/quote-options",
  requireModulePermission("quotations", "view"),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const q = String(req.query.q ?? "").trim();
    const city = String(req.query.city ?? "").trim();
    const checkIn = String(req.query.checkIn ?? "").trim();
    const checkOut = String(req.query.checkOut ?? "").trim();
    const includeInvalid =
      String(req.query.includeInvalid ?? "").toLowerCase() === "true" ||
      String(req.query.includeInvalid ?? "") === "1";
    const rows = await prisma.activityRate.findMany({
      where: {
        organizationId,
        deletedAt: null,
        active: true,
        ...(city ? { city } : {}),
        ...(q ? { name: { contains: q } } : {}),
      },
      orderBy: [{ city: "asc" }, { name: "asc" }],
      take: 300,
    });
    const options = rows.map((row) => {
      const validity = evaluateRateValidity(
        {
          validFrom: row.validFrom,
          validTo: row.validTo,
          season: row.season,
          cancellation: row.cancellation,
        },
        { checkIn: checkIn || undefined, checkOut: checkOut || undefined },
      );
      const warnings = [...validity.warnings];
      if (!row.cancellation.trim()) warnings.push("Cancellation policy not specified on this rate");
      return {
        id: row.id,
        name: row.name,
        city: row.city,
        country: row.country,
        category: row.category,
        description: row.description,
        durationHours: row.durationHours,
        basis: row.basis,
        sellingPrice: row.sellingPrice,
        currency: row.currency,
        minPax: row.minPax,
        guideIncluded: row.guideIncluded,
        season: row.season,
        validFrom: row.validFrom,
        validTo: row.validTo,
        cancellation: row.cancellation,
        supplierId: row.supplierId ?? null,
        validForStay: validity.validForStay,
        validityStatus: validity.status,
        warnings,
      };
    });
    return ok(res, {
      items: includeInvalid ? options : options.filter((item) => item.validForStay !== false),
      filters: { checkIn: checkIn || null, checkOut: checkOut || null, includeInvalid },
    });
  }),
);

router.post(
  "/",
  requirePermission("edit"),
  validate(rateSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof rateSchema>;
    assertRange(body.validFrom || null, body.validTo || null);
    const supplierId = await resolveSupplierId(
      prisma,
      req.auth!.organizationId,
      body.supplierId,
    );
    const row = await prisma.activityRate.create({
      data: {
        organizationId: req.auth!.organizationId,
        name: body.name.trim(),
        city: body.city?.trim() ?? "",
        country: body.country?.trim() ?? "",
        category: body.category?.trim() || "Sightseeing",
        description: body.description?.trim() ?? "",
        durationHours: body.durationHours ?? null,
        basis: body.basis ?? "Per person",
        costPrice: body.costPrice,
        sellingPrice: body.sellingPrice,
        currency: (body.currency || "INR").toUpperCase(),
        minPax: body.minPax ?? 1,
        guideIncluded: body.guideIncluded ?? false,
        season: body.season?.trim() || "All year",
        validFrom: body.validFrom || null,
        validTo: body.validTo || null,
        cancellation: body.cancellation?.trim() ?? "",
        supplierId,
        notes: body.notes?.trim() ?? "",
        active: body.active ?? true,
        createdById: req.auth!.userId,
      },
    });
    await recordAudit({
      organizationId: req.auth!.organizationId,
      action: "Created",
      moduleId: "hotels",
      recordId: row.id,
      label: `Activity rate added: ${row.name}`,
      meta: { activityRateId: row.id },
      req,
    });
    return created(res, { rate: mapRate(row as unknown as RateRow) });
  }),
);

router.patch(
  "/:id",
  requirePermission("edit"),
  validate(rateSchema.partial()),
  asyncHandler(async (req, res) => {
    const existing = await prisma.activityRate.findFirst({
      where: { id: req.params.id, organizationId: req.auth!.organizationId, deletedAt: null },
    });
    if (!existing) throw new NotFoundError("Activity rate");
    const body = req.body as Partial<z.infer<typeof rateSchema>>;
    const nextFrom = body.validFrom !== undefined ? body.validFrom || null : existing.validFrom;
    const nextTo = body.validTo !== undefined ? body.validTo || null : existing.validTo;
    assertRange(nextFrom, nextTo);
    const supplierId =
      body.supplierId !== undefined
        ? await resolveSupplierId(prisma, req.auth!.organizationId, body.supplierId)
        : undefined;
    const row = await prisma.activityRate.update({
      where: { id: existing.id },
      data: {
        ...(body.name !== undefined ? { name: body.name.trim() } : {}),
        ...(body.city !== undefined ? { city: body.city.trim() } : {}),
        ...(body.country !== undefined ? { country: body.country.trim() } : {}),
        ...(body.category !== undefined ? { category: body.category.trim() || "Sightseeing" } : {}),
        ...(body.description !== undefined ? { description: body.description.trim() } : {}),
        ...(body.durationHours !== undefined ? { durationHours: body.durationHours } : {}),
        ...(body.basis !== undefined ? { basis: body.basis } : {}),
        ...(body.costPrice !== undefined ? { costPrice: body.costPrice } : {}),
        ...(body.sellingPrice !== undefined ? { sellingPrice: body.sellingPrice } : {}),
        ...(body.currency !== undefined ? { currency: body.currency.toUpperCase() } : {}),
        ...(body.minPax !== undefined ? { minPax: body.minPax } : {}),
        ...(body.guideIncluded !== undefined ? { guideIncluded: body.guideIncluded } : {}),
        ...(body.season !== undefined ? { season: body.season.trim() || "All year" } : {}),
        ...(body.validFrom !== undefined ? { validFrom: body.validFrom || null } : {}),
        ...(body.validTo !== undefined ? { validTo: body.validTo || null } : {}),
        ...(body.cancellation !== undefined ? { cancellation: body.cancellation.trim() } : {}),
        ...(supplierId !== undefined ? { supplierId } : {}),
        ...(body.notes !== undefined ? { notes: body.notes.trim() } : {}),
        ...(body.active !== undefined ? { active: body.active } : {}),
      },
    });
    await recordAudit({
      organizationId: req.auth!.organizationId,
      action: "Updated",
      moduleId: "hotels",
      recordId: row.id,
      label: `Activity rate updated: ${row.name}`,
      meta: { activityRateId: row.id, fields: Object.keys(body) },
      req,
    });
    return ok(res, { rate: mapRate(row as unknown as RateRow) });
  }),
);

router.delete(
  "/:id",
  requirePermission("edit"),
  asyncHandler(async (req, res) => {
    const existing = await prisma.activityRate.findFirst({
      where: { id: req.params.id, organizationId: req.auth!.organizationId, deletedAt: null },
    });
    if (!existing) throw new NotFoundError("Activity rate");
    await prisma.activityRate.update({
      where: { id: existing.id },
      data: { deletedAt: new Date(), active: false },
    });
    return ok(res, { deleted: true });
  }),
);

export default router;
