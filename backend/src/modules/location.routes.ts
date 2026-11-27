import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler, created, ok } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { requireRole } from "../middlewares/rbac";
import { validate } from "../middlewares/validate";
import { ForbiddenError, NotFoundError } from "../lib/errors";

const router = Router();
router.use(requireAuth);

/**
 * Field-staff location tracking.
 *
 * Every ping is stored (that is the route history the map replays); the newest
 * row per user is the live position. A ping is always written for the caller —
 * the API never accepts a different `userId` from the body, so one agent cannot
 * move another agent's pin.
 */

const pingSchema = z.object({
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  accuracyM: z.coerce.number().min(0).max(100000).optional(),
  battery: z.coerce.number().int().min(0).max(100).optional(),
  status: z.enum(["On field", "Office", "Offline"]).optional(),
  address: z.string().max(300).optional(),
});

const dto = (row: {
  id: string;
  userId: string;
  userName: string;
  latitude: number;
  longitude: number;
  accuracyM: number | null;
  battery: number | null;
  status: string;
  address: string;
  recordedAt: Date;
}) => ({
  id: row.id,
  userId: row.userId,
  name: row.userName,
  latitude: row.latitude,
  longitude: row.longitude,
  accuracyM: row.accuracyM,
  battery: row.battery,
  status: row.status,
  address: row.address,
  ping: row.recordedAt.toISOString(),
  recordedAt: row.recordedAt.toISOString(),
});

const isSupervisor = (roleKey: string) =>
  ["company_admin", "branch_manager", "operations"].includes(roleKey);

/** Records a location ping for the signed-in agent's phone. */
router.post(
  "/ping",
  validate(pingSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof pingSchema>;
    const ping = await prisma.staffLocation.create({
      data: {
        organizationId: req.auth!.organizationId,
        userId: req.auth!.userId,
        userName: req.auth!.name,
        latitude: body.latitude,
        longitude: body.longitude,
        accuracyM: body.accuracyM ?? null,
        battery: body.battery ?? null,
        status: body.status ?? "On field",
        address: body.address ?? "",
      },
    });
    return created(res, dto(ping));
  }),
);

/** My own ping history (the "my route" view on the phone). */
router.get(
  "/me",
  asyncHandler(async (req, res) => {
    const limit = Math.min(Math.max(Number(req.query.limit) || 100, 1), 500);
    const rows = await prisma.staffLocation.findMany({
      where: { organizationId: req.auth!.organizationId, userId: req.auth!.userId },
      orderBy: { recordedAt: "desc" },
      take: limit,
    });
    return ok(res, rows.map(dto));
  }),
);

/**
 * Live team map: the most recent ping per person.
 *
 * A person with no ping in the last 30 minutes is reported as "Offline" even if
 * their last stored status said they were on the field — a stale pin is worse
 * than an honest gap, because dispatch will send work to a location nobody is
 * standing in.
 */
router.get(
  "/live",
  asyncHandler(async (req, res) => {
    if (!isSupervisor(req.auth!.roleKey)) {
      throw new ForbiddenError("Only a manager can see the team's live locations");
    }
    const organizationId = req.auth!.organizationId;
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const rows = await prisma.staffLocation.findMany({
      where: { organizationId, recordedAt: { gte: since } },
      orderBy: { recordedAt: "desc" },
      take: 1000,
    });

    const latest = new Map<string, (typeof rows)[number]>();
    for (const row of rows) {
      if (!latest.has(row.userId)) latest.set(row.userId, row);
    }

    const staleAfter = Date.now() - 30 * 60 * 1000;
    return ok(
      res,
      [...latest.values()].map((row) => ({
        ...dto(row),
        status: row.recordedAt.getTime() < staleAfter ? "Offline" : row.status,
        stale: row.recordedAt.getTime() < staleAfter,
        lastPingAt: row.recordedAt.toISOString(),
      })),
    );
  }),
);

/** One agent's route for a day (defaults to today). */
router.get(
  "/:userId/history",
  asyncHandler(async (req, res) => {
    if (req.params.userId !== req.auth!.userId && !isSupervisor(req.auth!.roleKey)) {
      throw new ForbiddenError("You can only see your own route");
    }
    const organizationId = req.auth!.organizationId;
    const membership = await prisma.membership.findFirst({
      where: { organizationId, userId: req.params.userId },
      select: { id: true },
    });
    if (!membership) throw new NotFoundError("Team member");

    const from = typeof req.query.from === "string" ? req.query.from : null;
    const to = typeof req.query.to === "string" ? req.query.to : null;
    const gte = from ? new Date(`${from}T00:00:00.000Z`) : new Date(new Date().setUTCHours(0, 0, 0, 0));
    const lte = to
      ? new Date(`${to}T23:59:59.999Z`)
      : new Date(gte.getTime() + 24 * 60 * 60 * 1000 - 1);

    const rows = await prisma.staffLocation.findMany({
      where: {
        organizationId,
        userId: req.params.userId,
        recordedAt: { gte, lte },
      },
      orderBy: { recordedAt: "asc" },
      take: 2000,
    });
    return ok(res, rows.map(dto));
  }),
);

/** Retention: pings older than the window are not route history, they are a
 * liability, so operations can clear them explicitly. */
router.delete(
  "/purge",
  requireRole("company_admin"),
  asyncHandler(async (req, res) => {
    const days = Math.min(Math.max(Number(req.query.days) || 90, 1), 3650);
    const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const result = await prisma.staffLocation.deleteMany({
      where: { organizationId: req.auth!.organizationId, recordedAt: { lt: cutoff } },
    });
    return ok(res, { deleted: result.count, before: cutoff.toISOString() });
  }),
);

export default router;
