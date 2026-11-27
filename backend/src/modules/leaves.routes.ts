import { Router } from "express";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { asyncHandler, created, ok } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { requireRole } from "../middlewares/rbac";
import { validate } from "../middlewares/validate";
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from "../lib/errors";
import { getPagination, paginated } from "../lib/pagination";
import { recordAudit } from "../services/audit";
import { isBranchScoped } from "../domain/rbac";
import { parseJson } from "../lib/utils";

const router = Router();
router.use(requireAuth);

/**
 * Leave management.
 *
 * Leave is the one attendance fact a person cannot record for themselves: they
 * *book* it, a manager *decides* it, and only then does it appear on the
 * attendance calendar. Approving a request therefore writes the matching
 * `Attendance` rows (status "Leave"), so the calendar and the payroll summary
 * never disagree with the leave register.
 */

const LEAVE_TYPES = ["Casual", "Sick", "Earned", "Unpaid", "Maternity", "Comp off"] as const;
const LEAVE_STATUSES = ["Pending", "Approved", "Rejected", "Cancelled"] as const;

const DAY_MS = 24 * 60 * 60 * 1000;

const requestSchema = z
  .object({
    type: z.enum(LEAVE_TYPES).default("Casual"),
    fromDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD"),
    toDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD"),
    reason: z.string().max(1000).optional(),
    /** Someone else's leave, booked by an admin on their behalf. */
    membershipId: z.string().optional(),
  })
  .refine((body) => body.toDate >= body.fromDate, {
    message: "The end date cannot be before the start date",
    path: ["toDate"],
  });

const decisionSchema = z.object({
  status: z.enum(["Approved", "Rejected"]),
  note: z.string().max(1000).optional(),
});

const dto = (row: {
  id: string;
  userId: string;
  userName: string;
  type: string;
  fromDate: string;
  toDate: string;
  days: number;
  reason: string;
  status: string;
  appliedAt: Date;
  decidedByName: string;
  decidedAt: Date | null;
  decisionNote: string;
}) => ({
  id: row.id,
  userId: row.userId,
  employee: row.userName,
  type: row.type,
  from: row.fromDate,
  to: row.toDate,
  days: row.days,
  reason: row.reason,
  status: row.status,
  applied: row.appliedAt.toISOString(),
  decidedBy: row.decidedByName || null,
  decidedAt: row.decidedAt?.toISOString() ?? null,
  decisionNote: row.decisionNote,
});

/** Inclusive day count between two YYYY-MM-DD strings. */
function daysBetween(fromDate: string, toDate: string): number {
  const from = new Date(`${fromDate}T00:00:00.000Z`).getTime();
  const to = new Date(`${toDate}T00:00:00.000Z`).getTime();
  return Math.round((to - from) / DAY_MS) + 1;
}

function eachDay(fromDate: string, toDate: string): string[] {
  const start = new Date(`${fromDate}T00:00:00.000Z`).getTime();
  const end = new Date(`${toDate}T00:00:00.000Z`).getTime();
  const days: string[] = [];
  for (let time = start; time <= end; time += DAY_MS) {
    days.push(new Date(time).toISOString().slice(0, 10));
  }
  return days;
}

const isManager = (roleKey: string) =>
  ["company_admin", "branch_manager", "operations"].includes(roleKey);

/** Yearly entitlement, overridable per organisation in settings.attendance. */
async function leaveAllowance(organizationId: string): Promise<Record<string, number>> {
  const organization = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: { settings: true },
  });
  const settings = parseJson<Record<string, unknown>>(organization?.settings ?? "", {});
  const attendance = (settings.attendance ?? {}) as Record<string, unknown>;
  const configured = (attendance.leaveAllowance ?? {}) as Record<string, unknown>;
  const fallback: Record<string, number> = { Casual: 12, Sick: 8, Earned: 15, Unpaid: 0 };
  const merged: Record<string, number> = { ...fallback };
  for (const [type, value] of Object.entries(configured)) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) merged[type] = parsed;
  }
  return merged;
}

/** Leave taken (approved) this calendar year, by type. */
router.get(
  "/balance",
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const year = new Date().getUTCFullYear();
    const fromDate = `${year}-01-01`;

    const rows = await prisma.leaveRequest.groupBy({
      by: ["type"],
      where: {
        organizationId,
        userId: req.auth!.userId,
        status: "Approved",
        fromDate: { gte: fromDate },
      },
      _sum: { days: true },
    });

    const allowance = await leaveAllowance(organizationId);
    const used = Object.fromEntries(rows.map((row) => [row.type, row._sum.days ?? 0]));
    const types = [...new Set([...Object.keys(allowance), ...Object.keys(used)])];
    return ok(res, {
      year,
      balance: types.map((type) => ({
        type,
        allowance: allowance[type] ?? 0,
        used: used[type] ?? 0,
        remaining:
          type === "Unpaid" ? null : Math.max(0, (allowance[type] ?? 0) - (used[type] ?? 0)),
      })),
    });
  }),
);

/**
 * Leave register.
 *
 * `scope=team` is what the Leave Management screen shows; everyone else sees
 * only their own applications. Branch-scoped managers stay inside their branch.
 */
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const { scope, status, type, from, to, search } = req.query as Record<
      string,
      string | undefined
    >;
    const team = scope === "team" && isManager(req.auth!.roleKey);

    const where: Prisma.LeaveRequestWhereInput = { organizationId };
    if (team) {
      if (isBranchScoped(req.auth!.roleKey) && req.auth!.branchId) {
        const teammates = await prisma.membership.findMany({
          where: { organizationId, branchId: req.auth!.branchId },
          select: { userId: true },
        });
        where.userId = { in: teammates.map((row) => row.userId) };
      }
    } else {
      where.userId = req.auth!.userId;
    }
    if (status) where.status = status;
    if (type) where.type = type;
    if (from) where.toDate = { gte: from };
    if (to) where.fromDate = { lte: to };
    if (search) where.userName = { contains: search };

    const p = getPagination(req.query as Record<string, unknown>, 50);
    const [rows, total, counts] = await Promise.all([
      prisma.leaveRequest.findMany({
        where,
        orderBy: [{ status: "asc" }, { fromDate: "desc" }],
        skip: p.skip,
        take: p.take,
      }),
      prisma.leaveRequest.count({ where }),
      prisma.leaveRequest.groupBy({
        by: ["status"],
        where: { ...where, status: undefined },
        _count: { _all: true },
      }),
    ]);

    return ok(res, {
      ...paginated(rows.map(dto), total, p),
      counts: Object.fromEntries(counts.map((row) => [row.status, row._count._all])),
    });
  }),
);

/** Applies for leave (own, or for a teammate when an admin is booking it). */
router.post(
  "/",
  validate(requestSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof requestSchema>;
    const organizationId = req.auth!.organizationId;

    let userId = req.auth!.userId;
    let userName = req.auth!.name;
    if (body.membershipId) {
      if (!isManager(req.auth!.roleKey)) {
        throw new ForbiddenError("Only a manager can book leave for someone else");
      }
      const membership = await prisma.membership.findFirst({
        where: { id: body.membershipId, organizationId },
        include: { user: { select: { id: true, name: true } } },
      });
      if (!membership) throw new NotFoundError("Team member");
      userId = membership.userId;
      userName = membership.user.name;
    }

    const overlap = await prisma.leaveRequest.findFirst({
      where: {
        organizationId,
        userId,
        status: { in: ["Pending", "Approved"] },
        fromDate: { lte: body.toDate },
        toDate: { gte: body.fromDate },
      },
    });
    if (overlap) {
      throw new ConflictError(
        `This person already has a ${overlap.status.toLowerCase()} leave request for those dates`,
      );
    }

    const request = await prisma.leaveRequest.create({
      data: {
        organizationId,
        userId,
        userName,
        type: body.type,
        fromDate: body.fromDate,
        toDate: body.toDate,
        days: daysBetween(body.fromDate, body.toDate),
        reason: body.reason ?? "",
      },
    });

    await recordAudit({
      organizationId,
      action: "Created",
      moduleId: "attendance",
      recordId: request.id,
      label: `${request.type} leave requested for ${userName} (${request.fromDate} → ${request.toDate})`,
      req,
    });

    return created(res, dto(request));
  }),
);

/**
 * Approve or reject. Approval also stamps the attendance calendar so the leave
 * is visible where the rest of the team's days are, and the summary counts it.
 */
router.patch(
  "/:id/decision",
  requireRole("company_admin", "branch_manager", "operations"),
  validate(decisionSchema),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const body = req.body as z.infer<typeof decisionSchema>;

    const existing = await prisma.leaveRequest.findFirst({
      where: { id: req.params.id, organizationId },
    });
    if (!existing) throw new NotFoundError("Leave request");
    if (existing.status !== "Pending") {
      throw new BadRequestError(`This request is already ${existing.status.toLowerCase()}`);
    }

    const request = await prisma.leaveRequest.update({
      where: { id: existing.id },
      data: {
        status: body.status,
        decidedById: req.auth!.userId,
        decidedByName: req.auth!.name,
        decidedAt: new Date(),
        decisionNote: body.note ?? "",
      },
    });

    if (body.status === "Approved") {
      await Promise.all(
        eachDay(request.fromDate, request.toDate).map((date) =>
          prisma.attendance.upsert({
            where: {
              organizationId_userId_date: {
                organizationId,
                userId: request.userId,
                date,
              },
            },
            create: {
              organizationId,
              userId: request.userId,
              userName: request.userName,
              date,
              status: "Leave",
              notes: `${request.type} leave approved by ${req.auth!.name}`,
            },
            update: {
              status: "Leave",
              notes: `${request.type} leave approved by ${req.auth!.name}`,
            },
          }),
        ),
      );
    }

    await recordAudit({
      organizationId,
      action: body.status === "Approved" ? "Approved" : "Rejected",
      moduleId: "attendance",
      recordId: request.id,
      label: `${request.type} leave for ${request.userName} ${body.status.toLowerCase()}`,
      req,
    });

    return ok(res, dto(request));
  }),
);

/** The applicant can withdraw a request that has not been decided yet. */
router.post(
  "/:id/cancel",
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const existing = await prisma.leaveRequest.findFirst({
      where: { id: req.params.id, organizationId },
    });
    if (!existing) throw new NotFoundError("Leave request");
    if (existing.userId !== req.auth!.userId && !isManager(req.auth!.roleKey)) {
      throw new ForbiddenError("Only the applicant or a manager can cancel this leave");
    }
    if (existing.status === "Cancelled" || existing.status === "Rejected") {
      throw new BadRequestError(`This request is already ${existing.status.toLowerCase()}`);
    }

    const request = await prisma.leaveRequest.update({
      where: { id: existing.id },
      data: { status: "Cancelled" },
    });

    // Give the days back to the calendar if they had been stamped.
    if (existing.status === "Approved") {
      await prisma.attendance.deleteMany({
        where: {
          organizationId,
          userId: existing.userId,
          date: { in: eachDay(existing.fromDate, existing.toDate) },
          status: "Leave",
        },
      });
    }

    return ok(res, dto(request));
  }),
);

router.delete(
  "/:id",
  requireRole("company_admin", "branch_manager"),
  asyncHandler(async (req, res) => {
    const existing = await prisma.leaveRequest.findFirst({
      where: { id: req.params.id, organizationId: req.auth!.organizationId },
    });
    if (!existing) throw new NotFoundError("Leave request");
    await prisma.leaveRequest.delete({ where: { id: existing.id } });
    return ok(res, { deleted: true });
  }),
);

export default router;
