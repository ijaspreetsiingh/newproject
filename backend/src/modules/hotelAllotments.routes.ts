import { Router } from "express";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { asyncHandler, created, ok } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { requirePermission } from "../middlewares/rbac";
import { validate } from "../middlewares/validate";
import { BadRequestError, NotFoundError } from "../lib/errors";
import { recordAudit } from "../services/audit";
import { releaseAllotment, reserveAllotment } from "../services/allotment-hold";
import { resolveSupplierId } from "../services/supplier-directory";

/**
 * Room allotments — the rooms actually held under a hotel contract.
 *
 * A rate plan answers "what does a room cost". This answers "how many rooms do
 * we still have", which is the question that decides whether a booking can be
 * promised to a customer. Availability is always derived (total - used), never
 * typed in, so it cannot drift away from the truth.
 */
const router = Router();
router.use(requireAuth);

const bodySchema = z.object({
  hotelName: z.string().min(2).max(160),
  city: z.string().max(120).optional(),
  roomType: z.string().max(60).optional(),
  mealPlan: z.enum(["EP", "CP", "MAP", "AP"]).optional(),
  supplierName: z.string().max(160).optional(),
  supplierId: z.string().max(80).nullable().optional(),
  hotelRateId: z.string().max(80).nullable().optional(),
  contractFrom: z.string().max(20).optional(),
  contractTo: z.string().max(20).optional(),
  totalRooms: z.coerce.number().int().min(0).max(10000),
  costPrice: z.coerce.number().min(0).max(1_000_000_000).optional(),
  sellingPrice: z.coerce.number().min(0).max(1_000_000_000).optional(),
  currency: z.string().max(6).optional(),
  releaseDays: z.coerce.number().int().min(0).max(365).optional(),
  status: z.enum(["Open", "Released", "Closed"]).optional(),
  notes: z.string().max(2000).optional(),
});

const dto = (row: {
  id: string;
  hotelName: string;
  city: string;
  roomType: string;
  mealPlan: string;
  supplierName: string;
  supplierId?: string | null;
  hotelRateId?: string | null;
  contractFrom: string;
  contractTo: string;
  totalRooms: number;
  usedRooms: number;
  costPrice: number;
  sellingPrice: number;
  currency: string;
  releaseDays: number;
  status: string;
  notes: string;
  updatedAt: Date;
}) => ({
  ...row,
  supplierId: row.supplierId ?? null,
  hotelRateId: row.hotelRateId ?? null,
  availableRooms: Math.max(0, row.totalRooms - row.usedRooms),
  occupancy: row.totalRooms > 0 ? Math.round((row.usedRooms / row.totalRooms) * 1000) / 10 : 0,
  margin: Math.round((row.sellingPrice - row.costPrice) * 100) / 100,
  updatedAt: row.updatedAt.toISOString(),
});

/** List allotments, optionally narrowed to one hotel/city or a date window. */
router.get(
  "/",
  requirePermission("view"),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const { q, city, status, from, to } = req.query as Record<string, string | undefined>;
    // Every condition goes into one AND list: a top-level `OR` can only exist
    // once, so spreading two of them would silently drop the search box.
    const and: Prisma.HotelAllotmentWhereInput[] = [];
    if (q) {
      and.push({
        OR: [
          { hotelName: { contains: q } },
          { roomType: { contains: q } },
          { supplierName: { contains: q } },
        ],
      });
    }
    if (city && city !== "all") and.push({ city });
    if (status && status !== "all") and.push({ status });
    // Contract window overlaps the requested stay.
    if (from) and.push({ OR: [{ contractTo: "" }, { contractTo: { gte: from } }] });
    if (to) and.push({ contractFrom: { lte: to } });

    const rows = await prisma.hotelAllotment.findMany({
      where: { organizationId, deletedAt: null, ...(and.length ? { AND: and } : {}) },
      orderBy: [{ hotelName: "asc" }, { roomType: "asc" }],
      take: 500,
    });

    const cities = Array.from(new Set(rows.map((row) => row.city).filter(Boolean))).sort();
    return ok(res, {
      items: rows.map(dto),
      cities,
      totals: {
        rooms: rows.reduce((sum, row) => sum + row.totalRooms, 0),
        held: rows.reduce((sum, row) => sum + row.usedRooms, 0),
        free: rows.reduce((sum, row) => sum + Math.max(0, row.totalRooms - row.usedRooms), 0),
      },
    });
  }),
);

/** Availability for one hotel and a date window — the checkout question. */
router.get(
  "/availability",
  requirePermission("view"),
  asyncHandler(async (req, res) => {
    const { hotelName, from, to } = req.query as Record<string, string | undefined>;
    if (!hotelName) throw new BadRequestError("Tell us which hotel to check");
    const rows = await prisma.hotelAllotment.findMany({
      where: {
        organizationId: req.auth!.organizationId,
        deletedAt: null,
        hotelName,
        status: "Open",
        ...(from ? { OR: [{ contractTo: "" }, { contractTo: { gte: from } }] } : {}),
        ...(to ? { AND: [{ contractFrom: { lte: to } }] } : {}),
      },
      orderBy: { roomType: "asc" },
    });
    return ok(res, {
      hotelName,
      from: from ?? null,
      to: to ?? null,
      items: rows.map((row) => ({
        id: row.id,
        roomType: row.roomType,
        mealPlan: row.mealPlan,
        availableRooms: Math.max(0, row.totalRooms - row.usedRooms),
        totalRooms: row.totalRooms,
        usedRooms: row.usedRooms,
        sellingPrice: row.sellingPrice,
        currency: row.currency,
        releaseDays: row.releaseDays,
      })),
    });
  }),
);

router.post(
  "/",
  requirePermission("create"),
  validate(bodySchema),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof bodySchema>;
    const supplierId = await resolveSupplierId(
      prisma,
      req.auth!.organizationId,
      body.supplierId,
    );
    if (body.hotelRateId) {
      const linkedRate = await prisma.hotelRate.findFirst({
        where: {
          id: body.hotelRateId,
          organizationId: req.auth!.organizationId,
          deletedAt: null,
        },
        select: { id: true },
      });
      if (!linkedRate) throw new BadRequestError("The selected hotel rate does not exist");
    }
    const row = await prisma.hotelAllotment.create({
      data: {
        organizationId: req.auth!.organizationId,
        hotelName: body.hotelName,
        city: body.city ?? "",
        roomType: body.roomType ?? "Deluxe",
        mealPlan: body.mealPlan ?? "CP",
        supplierName: body.supplierName ?? "",
        supplierId,
        hotelRateId: body.hotelRateId || null,
        contractFrom: body.contractFrom ?? "",
        contractTo: body.contractTo ?? "",
        totalRooms: body.totalRooms,
        costPrice: body.costPrice ?? 0,
        sellingPrice: body.sellingPrice ?? 0,
        currency: body.currency || "INR",
        releaseDays: body.releaseDays ?? 7,
        status: body.status ?? "Open",
        notes: body.notes ?? "",
        createdById: req.auth!.userId,
      },
    });
    await recordAudit({
      organizationId: req.auth!.organizationId,
      action: "Created",
      moduleId: "hotels",
      recordId: row.id,
      label: `Allotment: ${row.hotelName} ${row.roomType} · ${row.totalRooms} rooms`,
      req,
    });
    return created(res, dto(row));
  }),
);

router.patch(
  "/:id",
  requirePermission("edit"),
  validate(bodySchema.partial()),
  asyncHandler(async (req, res) => {
    const existing = await prisma.hotelAllotment.findFirst({
      where: { id: req.params.id, organizationId: req.auth!.organizationId, deletedAt: null },
    });
    if (!existing) throw new NotFoundError("Allotment");
    const body = req.body as Partial<z.infer<typeof bodySchema>>;
    if (body.totalRooms !== undefined && body.totalRooms < existing.usedRooms) {
      throw new BadRequestError(
        `${existing.usedRooms} room(s) are already sold — reduce them first or raise the total`,
      );
    }
    const bodyObj = req.body as Partial<z.infer<typeof bodySchema>>;
    const supplierId =
      bodyObj.supplierId !== undefined
        ? await resolveSupplierId(prisma, req.auth!.organizationId, bodyObj.supplierId)
        : undefined;
    if (bodyObj.hotelRateId) {
      const linkedRate = await prisma.hotelRate.findFirst({
        where: {
          id: bodyObj.hotelRateId,
          organizationId: req.auth!.organizationId,
          deletedAt: null,
        },
        select: { id: true },
      });
      if (!linkedRate) throw new BadRequestError("The selected hotel rate does not exist");
    }
    const row = await prisma.hotelAllotment.update({
      where: { id: existing.id },
      data: {
        ...bodyObj,
        ...(bodyObj.hotelRateId === null ? { hotelRateId: null } : {}),
        ...(supplierId !== undefined ? { supplierId } : {}),
      },
    });
    return ok(res, dto(row));
  }),
);

/** Holds rooms for a booking. Refuses rather than overbooking. */
router.post(
  "/:id/hold",
  requirePermission("edit"),
  validate(
    z.object({
      rooms: z.coerce.number().int().min(1).max(1000),
      recordId: z.string().max(80).nullable().optional(),
      moduleId: z.string().max(40).optional(),
      checkIn: z.string().max(20).optional(),
      checkOut: z.string().max(20).optional(),
      idempotencyKey: z.string().max(160).nullable().optional(),
    }),
  ),
  asyncHandler(async (req, res) => {
    const body = req.body as {
      rooms: number;
      recordId?: string | null;
      moduleId?: string;
      checkIn?: string;
      checkOut?: string;
      idempotencyKey?: string | null;
    };
    const headerKey =
      typeof req.header("idempotency-key") === "string"
        ? req.header("idempotency-key")
        : undefined;
    const result = await reserveAllotment({
      organizationId: req.auth!.organizationId,
      allotmentId: req.params.id,
      rooms: body.rooms,
      recordId: body.recordId ?? null,
      moduleId: body.moduleId ?? "",
      checkIn: body.checkIn ?? "",
      checkOut: body.checkOut ?? "",
      idempotencyKey: body.idempotencyKey ?? headerKey ?? null,
      createdById: req.auth!.userId,
    });
    await recordAudit({
      organizationId: req.auth!.organizationId,
      action: "Updated",
      moduleId: "hotels",
      recordId: result.allotment.id,
      label: `Allotment hold: ${body.rooms} room(s) at ${result.allotment.hotelName}`,
      meta: { holdId: result.hold.id, replayed: result.replayed },
      req,
    });
    return ok(res, {
      ...dto(result.allotment as unknown as Parameters<typeof dto>[0]),
      hold: {
        id: result.hold.id,
        allotmentId: result.hold.allotmentId,
        rooms: result.hold.rooms,
        status: result.hold.status,
        idempotencyKey: result.hold.idempotencyKey,
        createdAt: result.hold.createdAt.toISOString(),
      },
      replayed: result.replayed,
    });
  }),
);

/** Releases held rooms (cancellation, or rooms going back to the hotel). */
router.post(
  "/:id/release",
  requirePermission("edit"),
  validate(
    z.object({
      rooms: z.coerce.number().int().min(1).max(1000).optional(),
      holdId: z.string().max(80).nullable().optional(),
      recordId: z.string().max(80).nullable().optional(),
    }),
  ),
  asyncHandler(async (req, res) => {
    const body = req.body as { rooms?: number; holdId?: string | null; recordId?: string | null };
    if (body.rooms === undefined && !body.holdId) {
      throw new BadRequestError("Specify rooms or holdId to release");
    }
    const result = await releaseAllotment({
      organizationId: req.auth!.organizationId,
      allotmentId: req.params.id,
      rooms: body.rooms,
      holdId: body.holdId ?? null,
      recordId: body.recordId ?? null,
    });
    await recordAudit({
      organizationId: req.auth!.organizationId,
      action: "Updated",
      moduleId: "hotels",
      recordId: result.allotment.id,
      label: `Allotment release at ${result.allotment.hotelName}`,
      meta: { holdId: result.hold?.id ?? null },
      req,
    });
    return ok(res, {
      ...dto(result.allotment as unknown as Parameters<typeof dto>[0]),
      hold: result.hold
        ? {
            id: result.hold.id,
            allotmentId: result.hold.allotmentId,
            rooms: result.hold.rooms,
            status: result.hold.status,
            releasedAt: result.hold.releasedAt?.toISOString() ?? null,
          }
        : null,
      replayed: result.replayed,
    });
  }),
);

/** Audit trail of holds taken against one allotment. */
router.get(
  "/:id/holds",
  requirePermission("view"),
  asyncHandler(async (req, res) => {
    const existing = await prisma.hotelAllotment.findFirst({
      where: { id: req.params.id, organizationId: req.auth!.organizationId, deletedAt: null },
      select: { id: true },
    });
    if (!existing) throw new NotFoundError("Allotment");
    const holds = await prisma.hotelAllotmentHold.findMany({
      where: { organizationId: req.auth!.organizationId, allotmentId: existing.id },
      orderBy: { createdAt: "desc" },
      take: 200,
    });
    return ok(res, {
      items: holds.map((hold) => ({
        id: hold.id,
        allotmentId: hold.allotmentId,
        recordId: hold.recordId,
        moduleId: hold.moduleId,
        rooms: hold.rooms,
        checkIn: hold.checkIn,
        checkOut: hold.checkOut,
        status: hold.status,
        idempotencyKey: hold.idempotencyKey,
        createdAt: hold.createdAt.toISOString(),
        releasedAt: hold.releasedAt?.toISOString() ?? null,
      })),
    });
  }),
);

router.delete(
  "/:id",
  requirePermission("delete"),
  asyncHandler(async (req, res) => {
    const existing = await prisma.hotelAllotment.findFirst({
      where: { id: req.params.id, organizationId: req.auth!.organizationId, deletedAt: null },
    });
    if (!existing) throw new NotFoundError("Allotment");
    await prisma.hotelAllotment.update({
      where: { id: existing.id },
      data: { deletedAt: new Date() },
    });
    return ok(res, { deleted: true });
  }),
);

export default router;
