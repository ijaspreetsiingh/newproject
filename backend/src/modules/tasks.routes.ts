import { Router } from "express";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { asyncHandler, created, ok } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { validate } from "../middlewares/validate";
import { ForbiddenError, NotFoundError } from "../lib/errors";
import { getPagination, paginated } from "../lib/pagination";
import { applyBranchScope, resolveOwnerBranch } from "../services/records";
import { recordAudit } from "../services/audit";

const router = Router();
router.use(requireAuth);

const taskSchema = z.object({
  title: z.string().min(2).max(200),
  type: z.string().max(60).default("Sales follow-up"),
  owner: z.string().max(120).optional(),
  date: z.string().min(4).max(40),
  priority: z.enum(["Low", "Normal", "High", "Urgent"]).default("Normal"),
  done: z.boolean().default(false),
  relatedModule: z.string().max(40).optional(),
  relatedRecordId: z.string().max(60).optional(),
  /** What the call achieved: Connected, No answer, Busy, Callback, Not interested. */
  outcome: z.string().max(120).optional(),
  notes: z.string().max(4000).optional(),
  contactPhone: z.string().max(40).optional(),
});

const callOutcomeSchema = z.object({
  outcome: z.enum(["Connected", "No answer", "Busy", "Switch Off", "Wrong Number"]),
  notes: z.string().max(4000).optional(),
  durationMinutes: z.coerce.number().int().min(0).max(1440).default(0),
  nextDate: z.string().min(4).max(40).optional(),
});

/**
 * Anyone may see the shared task list, but only the owner, the creator or a
 * manager may change or delete someone else's task.
 */
const canManageTask = (
  auth: { userId: string; roleKey: string },
  task: { ownerId: string | null; createdById: string | null },
) =>
  auth.roleKey === "company_admin" ||
  auth.roleKey === "branch_manager" ||
  task.ownerId === auth.userId ||
  task.createdById === auth.userId;

const dto = (task: {
  id: string;
  title: string;
  type: string;
  ownerName: string;
  ownerId: string | null;
  date: string;
  priority: string;
  done: boolean;
  relatedModule: string | null;
  relatedRecordId: string | null;
  createdAt: Date;
  outcome: string;
  notes: string;
  contactPhone: string;
}) => {
  /*
   * Follow-ups are shown as Overdue / Due today / Upcoming / Completed from the
   * date and the tick, so the screen never has to guess from a status string
   * that a "completed" task can also carry.
   */
  const today = new Date().toISOString().slice(0, 10);
  const day = task.date.slice(0, 10);
  const state = task.done
    ? "Completed"
    : day < today
      ? "Overdue"
      : day === today
        ? "Due Today"
        : "Upcoming";
  return {
    id: task.id,
    title: task.title,
    type: task.type,
    owner: task.ownerName,
    ownerId: task.ownerId,
    date: task.date,
    priority: task.priority,
    done: task.done,
    state,
    relatedModule: task.relatedModule,
    relatedRecordId: task.relatedRecordId,
    outcome: task.outcome,
    notes: task.notes,
    contactPhone: task.contactPhone,
    createdAt: task.createdAt.toISOString(),
  };
};

/** Task list with owner / completion / date filters. */
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const { owner, done, from, to, relatedModule, search } = req.query as Record<
      string,
      string | undefined
    >;
    const where: Prisma.TaskWhereInput = { organizationId: req.auth!.organizationId };

    if (owner) where.ownerName = { contains: owner };
    if (done === "true") where.done = true;
    if (done === "false") where.done = false;
    if (relatedModule) where.relatedModule = relatedModule;
    if (from || to) where.date = { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) };
    if (search) where.title = { contains: search };

    const p = getPagination(req.query as Record<string, unknown>, 50);
    const [items, total] = await Promise.all([
      prisma.task.findMany({
        where,
        orderBy: [{ done: "asc" }, { date: "asc" }],
        skip: p.skip,
        take: p.take,
      }),
      prisma.task.count({ where }),
    ]);

    return ok(res, paginated(items.map(dto), total, p));
  }),
);

router.get(
  "/summary",
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const today = new Date().toISOString().slice(0, 10);
    const [open, overdue, todayCount, done] = await Promise.all([
      prisma.task.count({ where: { organizationId, done: false } }),
      prisma.task.count({ where: { organizationId, done: false, date: { lt: today } } }),
      prisma.task.count({ where: { organizationId, done: false, date: today } }),
      prisma.task.count({ where: { organizationId, done: true } }),
    ]);
    return ok(res, { open, overdue, today: todayCount, done });
  }),
);

/** Creates a task from the tasks panel or a record's activity timeline. */
router.post(
  "/",
  validate(taskSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof taskSchema>;
    const organizationId = req.auth!.organizationId;
    const resolved = await resolveOwnerBranch(
      organizationId,
      body.owner ?? req.auth!.name,
      undefined,
    );

    const task = await prisma.task.create({
      data: {
        organizationId,
        title: body.title,
        type: body.type,
        date: body.date,
        priority: body.priority,
        done: body.done,
        relatedModule: body.relatedModule,
        relatedRecordId: body.relatedRecordId,
        outcome: body.outcome ?? "",
        notes: body.notes ?? "",
        contactPhone: body.contactPhone ?? "",
        ownerId: resolved.ownerId,
        ownerName: resolved.ownerName,
        createdById: req.auth!.userId,
      },
    });

    await recordAudit({
      organizationId,
      action: "Created",
      moduleId: "operations",
      recordId: task.id,
      label: `Task "${task.title}" created`,
      req,
    });

    return created(res, dto(task));
  }),
);

/** Saves a follow-up outcome and its call log as one workspace transaction. */
router.post(
  "/:id/call-outcome",
  validate(callOutcomeSchema),
  asyncHandler(async (req, res) => {
    const auth = req.auth!;
    const existing = await prisma.task.findFirst({
      where: { id: req.params.id, organizationId: auth.organizationId },
    });
    if (!existing) throw new NotFoundError("Task");
    if (!canManageTask(auth, existing)) {
      throw new ForbiddenError("Only the owner or a manager can log a call for this task");
    }
    if (existing.type !== "Call") {
      throw new ForbiddenError("Call outcomes can only be logged on call follow-ups");
    }

    const body = req.body as z.infer<typeof callOutcomeSchema>;
      const relatedRecord = existing.relatedRecordId
        ? await prisma.record.findFirst({
            where: applyBranchScope({ id: existing.relatedRecordId, organizationId: auth.organizationId, deletedAt: null }, auth),
            select: { name: true },
          })
        : null;
    const saved = await prisma.$transaction(async (tx) => {
      const task = await tx.task.update({
        where: { id: existing.id },
        data: {
          outcome: body.outcome,
          ...(body.notes !== undefined ? { notes: body.notes } : {}),
          ...(body.nextDate ? { date: body.nextDate } : {}),
        },
      });
      const call = await tx.callLog.create({
        data: {
          organizationId: auth.organizationId,
            contactName: relatedRecord?.name || existing.title,
          contactPhone: existing.contactPhone,
          direction: "Outbound",
          outcome: body.outcome,
          durationMinutes: body.durationMinutes,
          notes: body.notes ?? existing.notes,
          recordId: existing.relatedRecordId,
          ownerName: auth.name ?? existing.ownerName,
          calledById: auth.userId,
        },
      });
      if (existing.relatedModule && existing.relatedRecordId) {
        await tx.recordEvent.create({
          data: {
            organizationId: auth.organizationId,
            recordId: existing.relatedRecordId,
            actorId: auth.userId,
            actorName: auth.name ?? "Team member",
            type: "call",
            body: `${body.outcome}${body.notes ? ` · ${body.notes}` : ""}`,
            meta: JSON.stringify({ taskId: existing.id, outcome: body.outcome, durationMinutes: body.durationMinutes }),
          },
        });
      }
      return { task, call };
    });

    await recordAudit({
      organizationId: auth.organizationId,
      action: "Created",
      moduleId: "calls",
      recordId: saved.call.id,
      label: `Call logged — ${saved.call.contactName} (${saved.call.outcome})`,
      req,
    });
    return created(res, { task: dto(saved.task), call: { id: saved.call.id, outcome: saved.call.outcome } });
  }),
);

router.patch(
  "/:id",
  validate(taskSchema.partial()),
  asyncHandler(async (req, res) => {
    const existing = await prisma.task.findFirst({
      where: { id: req.params.id, organizationId: req.auth!.organizationId },
    });
    if (!existing) throw new NotFoundError("Task");
    if (!canManageTask(req.auth!, existing)) {
      throw new ForbiddenError("Only the owner or a manager can change this task");
    }

    const body = req.body as Partial<z.infer<typeof taskSchema>>;
    const resolved =
      body.owner === undefined
        ? null
        : await resolveOwnerBranch(req.auth!.organizationId, body.owner, undefined);

    const task = await prisma.task.update({
      where: { id: existing.id },
      data: {
        title: body.title,
        type: body.type,
        date: body.date,
        priority: body.priority,
        done: body.done,
        relatedModule: body.relatedModule,
        relatedRecordId: body.relatedRecordId,
        outcome: body.outcome,
        notes: body.notes,
        contactPhone: body.contactPhone,
        ownerId: resolved?.ownerId,
        ownerName: resolved?.ownerName,
      },
    });

    return ok(res, dto(task));
  }),
);

/** Quick completion toggle from the checkbox in the UI. */
router.patch(
  "/:id/toggle",
  asyncHandler(async (req, res) => {
    const existing = await prisma.task.findFirst({
      where: { id: req.params.id, organizationId: req.auth!.organizationId },
    });
    if (!existing) throw new NotFoundError("Task");
    if (!canManageTask(req.auth!, existing)) {
      throw new ForbiddenError("Only the owner or a manager can complete this task");
    }

    const task = await prisma.task.update({
      where: { id: existing.id },
      data: { done: !existing.done },
    });
    return ok(res, dto(task));
  }),
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const existing = await prisma.task.findFirst({
      where: { id: req.params.id, organizationId: req.auth!.organizationId },
    });
    if (!existing) throw new NotFoundError("Task");
    if (!canManageTask(req.auth!, existing)) {
      throw new ForbiddenError("Only the owner or a manager can delete this task");
    }
    await prisma.task.delete({ where: { id: existing.id } });
    return ok(res, { deleted: true });
  }),
);

export default router;
