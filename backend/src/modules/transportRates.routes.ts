import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler, created, ok } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { requirePermission, requireModulePermission } from "../middlewares/rbac";
import { validate } from "../middlewares/validate";
import { BadRequestError, NotFoundError } from "../lib/errors";
import { recordAudit } from "../services/audit";
import { parseJson } from "../lib/utils";
import { evaluateRateValidity } from "../services/rate-validity";
import { resolveSupplierId } from "../services/supplier-directory";

/** Normalized transport / cab rate master (replaces `cityTransport` + `vehicleTypes`). */
const router = Router();
router.use(requireAuth);

const TRANSPORT_BASIS = ["Per km", "Per day", "Per trip", "Per person"] as const;
const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");

const rateSchema = z.object({
  city: z.string().max(120).optional(),
  vehicleType: z.string().min(1).max(120),
  vehicleCode: z.string().max(40).optional(),
  capacity: z.coerce.number().int().min(1).max(200).optional(),
  ac: z.boolean().optional(),
  basis: z.enum(TRANSPORT_BASIS).optional(),
  costPrice: z.coerce.number().min(0).max(100_000_000),
  sellingPrice: z.coerce.number().min(0).max(100_000_000),
  minKmPerDay: z.coerce.number().min(0).max(100_000).optional(),
  driverAllowance: z.coerce.number().min(0).max(10_000_000).optional(),
  nightHalt: z.coerce.number().min(0).max(10_000_000).optional(),
  tollParking: z.coerce.number().min(0).max(10_000_000).optional(),
  currency: z.string().max(8).optional(),
  season: z.string().max(80).optional(),
  validFrom: dateString.optional().or(z.literal("")),
  validTo: dateString.optional().or(z.literal("")),
  supplierId: z.string().max(80).nullable().optional(),
  active: z.boolean().optional(),
  notes: z.string().max(2000).optional(),
});

type RateRow = {
  id: string;
  supplierId: string | null;
  city: string;
  vehicleType: string;
  vehicleCode: string;
  capacity: number;
  ac: boolean;
  basis: string;
  costPrice: number;
  sellingPrice: number;
  minKmPerDay: number;
  driverAllowance: number;
  nightHalt: number;
  tollParking: number;
  currency: string;
  season: string;
  validFrom: string | null;
  validTo: string | null;
  active: boolean;
  notes: string;
  sourceMeta: string;
  legacyExternalId: string | null;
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
    const rows = await prisma.transportRate.findMany({
      where: {
        organizationId,
        deletedAt: null,
        ...(includeInactive ? {} : { active: true }),
        ...(city ? { city } : {}),
      },
      orderBy: [{ city: "asc" }, { vehicleType: "asc" }],
      take: 500,
    });
    let items = rows.map((row) => mapRate(row as unknown as RateRow));
    if (q) {
      items = items.filter((item) =>
        [item.vehicleType, item.vehicleCode, item.city].join(" ").toLowerCase().includes(q),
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
    const rows = await prisma.transportRate.findMany({
      where: {
        organizationId,
        deletedAt: null,
        active: true,
        ...(city ? { city } : {}),
        ...(q
          ? {
              OR: [
                { vehicleType: { contains: q } },
                { vehicleCode: { contains: q } },
              ],
            }
          : {}),
      },
      orderBy: [{ city: "asc" }, { vehicleType: "asc" }],
      take: 300,
    });
    const options = rows.map((row) => {
      const validity = evaluateRateValidity(
        { validFrom: row.validFrom, validTo: row.validTo, season: row.season },
        { checkIn: checkIn || undefined, checkOut: checkOut || undefined },
      );
      return {
        id: row.id,
        city: row.city,
        vehicleType: row.vehicleType,
        vehicleCode: row.vehicleCode,
        capacity: row.capacity,
        ac: row.ac,
        basis: row.basis,
        sellingPrice: row.sellingPrice,
        minKmPerDay: row.minKmPerDay,
        driverAllowance: row.driverAllowance,
        nightHalt: row.nightHalt,
        tollParking: row.tollParking,
        currency: row.currency,
        season: row.season,
        validFrom: row.validFrom,
        validTo: row.validTo,
        supplierId: row.supplierId ?? null,
        validForStay: validity.validForStay,
        validityStatus: validity.status,
        warnings: validity.warnings,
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
    const row = await prisma.transportRate.create({
      data: {
        organizationId: req.auth!.organizationId,
        city: body.city?.trim() ?? "",
        vehicleType: body.vehicleType.trim(),
        vehicleCode: body.vehicleCode?.trim() ?? "",
        capacity: body.capacity ?? 4,
        ac: body.ac ?? true,
        basis: body.basis ?? "Per km",
        costPrice: body.costPrice,
        sellingPrice: body.sellingPrice,
        minKmPerDay: body.minKmPerDay ?? 0,
        driverAllowance: body.driverAllowance ?? 0,
        nightHalt: body.nightHalt ?? 0,
        tollParking: body.tollParking ?? 0,
        currency: (body.currency || "INR").toUpperCase(),
        season: body.season?.trim() || "All year",
        validFrom: body.validFrom || null,
        validTo: body.validTo || null,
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
      label: `Transport rate added: ${row.vehicleType}`,
      meta: { transportRateId: row.id },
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
    const existing = await prisma.transportRate.findFirst({
      where: { id: req.params.id, organizationId: req.auth!.organizationId, deletedAt: null },
    });
    if (!existing) throw new NotFoundError("Transport rate");
    const body = req.body as Partial<z.infer<typeof rateSchema>>;
    const nextFrom = body.validFrom !== undefined ? body.validFrom || null : existing.validFrom;
    const nextTo = body.validTo !== undefined ? body.validTo || null : existing.validTo;
    assertRange(nextFrom, nextTo);
    const supplierId =
      body.supplierId !== undefined
        ? await resolveSupplierId(prisma, req.auth!.organizationId, body.supplierId)
        : undefined;
    const row = await prisma.transportRate.update({
      where: { id: existing.id },
      data: {
        ...(body.city !== undefined ? { city: body.city.trim() } : {}),
        ...(body.vehicleType !== undefined ? { vehicleType: body.vehicleType.trim() } : {}),
        ...(body.vehicleCode !== undefined ? { vehicleCode: body.vehicleCode.trim() } : {}),
        ...(body.capacity !== undefined ? { capacity: body.capacity } : {}),
        ...(body.ac !== undefined ? { ac: body.ac } : {}),
        ...(body.basis !== undefined ? { basis: body.basis } : {}),
        ...(body.costPrice !== undefined ? { costPrice: body.costPrice } : {}),
        ...(body.sellingPrice !== undefined ? { sellingPrice: body.sellingPrice } : {}),
        ...(body.minKmPerDay !== undefined ? { minKmPerDay: body.minKmPerDay } : {}),
        ...(body.driverAllowance !== undefined ? { driverAllowance: body.driverAllowance } : {}),
        ...(body.nightHalt !== undefined ? { nightHalt: body.nightHalt } : {}),
        ...(body.tollParking !== undefined ? { tollParking: body.tollParking } : {}),
        ...(body.currency !== undefined ? { currency: body.currency.toUpperCase() } : {}),
        ...(body.season !== undefined ? { season: body.season.trim() || "All year" } : {}),
        ...(body.validFrom !== undefined ? { validFrom: body.validFrom || null } : {}),
        ...(body.validTo !== undefined ? { validTo: body.validTo || null } : {}),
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
      label: `Transport rate updated: ${row.vehicleType}`,
      meta: { transportRateId: row.id, fields: Object.keys(body) },
      req,
    });
    return ok(res, { rate: mapRate(row as unknown as RateRow) });
  }),
);

router.delete(
  "/:id",
  requirePermission("edit"),
  asyncHandler(async (req, res) => {
    const existing = await prisma.transportRate.findFirst({
      where: { id: req.params.id, organizationId: req.auth!.organizationId, deletedAt: null },
    });
    if (!existing) throw new NotFoundError("Transport rate");
    await prisma.transportRate.update({
      where: { id: existing.id },
      data: { deletedAt: new Date(), active: false },
    });
    return ok(res, { deleted: true });
  }),
);

export default router;
