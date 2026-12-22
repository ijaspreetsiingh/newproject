import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler, ok, created } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { requireModulePermission } from "../middlewares/rbac";
import { applyBranchScope } from "../services/records";
import { parseJson } from "../lib/utils";

const router = Router();
router.use(requireAuth);

/**
 * Unified calendar.
 *
 * The month view used to be built in the browser from whatever the page had
 * loaded, so a meeting that lived outside that slice simply vanished. One
 * endpoint merges every dated thing the workspace already stores — tasks,
 * meetings, trip start/end dates and approved leave — so the same day reads the
 * same on every screen.
 */

type CalendarEvent = {
  id: string;
  kind: "task" | "meeting" | "booking" | "leave" | "departure" | "deadline" | "custom";
  title: string;
  date: string;
  time: string | null;
  status: string;
  owner: string;
  moduleId: string | null;
  recordId: string | null;
  allDay: boolean;
  meta: Record<string, unknown>;
};

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Accepts the seed's `YYYY-MM-DD` as well as a full ISO timestamp. */
function toDay(value: string | null | undefined): string | null {
  if (!value) return null;
  if (DAY.test(value)) return value;
  if (/^\d{4}-\d{2}-\d{2}[T ]/.test(value)) return value.slice(0, 10);
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString().slice(0, 10);
}

function toTime(value: string | null | undefined): string | null {
  if (!value || DAY.test(value)) return null;
  if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(value)) return value.slice(11, 16);
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString().slice(11, 16);
}

const customEventSchema = z.object({
  title: z.string().min(1).max(200),
  date: z.string().regex(DAY),
  time: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
  endTime: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
  endDate: z.string().regex(DAY).nullable().optional(),
  description: z.string().max(2000).optional().default(""),
  scope: z.enum(["personal", "team", "branch", "organization"]).default("personal"),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default("#3B82F6"),
});

/**
 * Dated work between two days (inclusive).
 *
 * `modules=` narrows which record modules are read; without it the calendar
 * shows meetings and trips, which is what the shell's month grid asks for.
 */
router.get(
  "/events",
  requireModulePermission("reports", "view"),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const today = new Date().toISOString().slice(0, 10);
    const from = toDay(typeof req.query.from === "string" ? req.query.from : today) ?? today;
    const fallbackTo = new Date(`${from}T00:00:00.000Z`);
    fallbackTo.setUTCDate(fallbackTo.getUTCDate() + 30);
    const to =
      toDay(typeof req.query.to === "string" ? req.query.to : null) ??
      fallbackTo.toISOString().slice(0, 10);

    const requested = typeof req.query.modules === "string" ? req.query.modules.split(",") : [];
    const modules = requested.length > 0 ? requested : ["meetings", "bookings", "deadlines"];

    const [tasks, records, leaves, customEvents] = await Promise.all([
      prisma.task.findMany({
        where: {
          organizationId,
          date: { gte: from, lte: `${to}\uFFFF` },
        },
        orderBy: { date: "asc" },
        take: 500,
      }),
      prisma.record.findMany({
        where: applyBranchScope(
          {
            organizationId,
            moduleId: { in: modules },
            deletedAt: null,
            date: { gte: from, lte: `${to}\uFFFF` },
          },
          req.auth!,
        ),
        orderBy: { date: "asc" },
        take: 1000,
      }),
      prisma.leaveRequest.findMany({
        where: {
          organizationId,
          status: "Approved",
          fromDate: { lte: to },
          toDate: { gte: from },
        },
        take: 500,
      }),
      prisma.calendarEvent.findMany({
        where: {
          organizationId,
          date: { gte: from, lte: `${to}\uFFFF` },
          OR: [
            { scope: "organization" },
            { scope: "branch" },
            { scope: "team" },
            { userId: req.auth!.userId },
          ],
        },
        orderBy: { date: "asc" },
        take: 500,
      }),
    ]);

    const events: CalendarEvent[] = [];

    for (const task of tasks) {
      const day = toDay(task.date);
      if (!day) continue;
      events.push({
        id: `task-${task.id}`,
        kind: "task",
        title: task.title,
        date: day,
        time: toTime(task.date),
        status: task.done ? "Completed" : "Open",
        owner: task.ownerName,
        moduleId: task.relatedModule,
        recordId: task.relatedRecordId,
        allDay: !toTime(task.date),
        meta: { type: task.type, priority: task.priority, outcome: task.outcome },
      });
    }

    for (const record of records) {
      const meta = parseJson<Record<string, unknown>>(record.meta, {});
      const extra = parseJson<Record<string, unknown>>(record.extra, {});

      /* Deadlines are workspace records now. Their real due date lives in
       * `extra.due` (so a deadline can have a time), and a Pending row past
       * that instant is shown as Overdue without mutating the stored status. */
      if (record.moduleId === "deadlines") {
        const due = typeof extra["due"] === "string" ? extra["due"] : record.date;
        const day = toDay(due);
        if (!day || day < from || day > to) continue;
        const storedStatus = record.status || "Pending";
        if (storedStatus === "Completed" || storedStatus === "Cancelled") continue;
        const dueInstant = due && due.length > 10 ? new Date(due.replace(" ", "T")).getTime() : null;
        const status =
          storedStatus === "Pending" &&
          dueInstant != null &&
          Number.isFinite(dueInstant) &&
          dueInstant < Date.now()
            ? "Overdue"
            : storedStatus;
        const title = record.detail || record.name || "Deadline";
        events.push({
          id: `record-${record.id}`,
          kind: "deadline",
          title: record.detail && record.name ? `${record.detail} · ${record.name}` : title,
          date: day,
          time: toTime(due),
          status,
          owner: record.ownerName || "Unassigned",
          moduleId: "deadlines",
          recordId: record.id,
          allDay: !toTime(due),
          meta: {
            lead: record.name,
            reason: record.source || extra["reason"] || null,
            notes: record.notes || extra["notes"] || null,
            reference: record.reference,
            due,
          },
        });
        continue;
      }

      const day = toDay(record.date);
      if (!day) continue;
      events.push({
        id: `record-${record.id}`,
        kind: record.moduleId === "bookings" ? "booking" : "meeting",
        title: record.name,
        date: day,
        time: toTime(record.date),
        status: record.status,
        owner: record.ownerName,
        moduleId: record.moduleId,
        recordId: record.id,
        allDay: !toTime(record.date),
        meta: {
          reference: record.reference,
          destination: record.destination,
          ...(typeof meta.endDate === "string" ? { endDate: meta.endDate } : {}),
          ...(typeof meta.mode === "string" ? { mode: meta.mode } : {}),
        },
      });
    }

    /* Approved leave is drawn as a single bar per request, not once per day —
     * a ten-day holiday should not flood the month grid. */
    for (const leave of leaves) {
      events.push({
        id: `leave-${leave.id}`,
        kind: "leave",
        title: `${leave.userName} · ${leave.type} leave`,
        date: leave.fromDate,
        time: null,
        status: leave.status,
        owner: leave.userName,
        moduleId: "attendance",
        recordId: null,
        allDay: true,
        meta: { toDate: leave.toDate, days: leave.days },
      });
    }

    // Custom calendar events
    for (const evt of customEvents) {
      const day = toDay(evt.date);
      if (!day) continue;
      events.push({
        id: `custom-${evt.id}`,
        kind: "custom",
        title: evt.title,
        date: day,
        time: evt.time,
        status: "Open",
        owner: evt.userName,
        moduleId: "calendar",
        recordId: evt.id,
        allDay: !evt.time,
        meta: {
          description: evt.description,
          scope: evt.scope,
          color: evt.color,
          endDate: evt.endDate,
          endTime: evt.endTime,
        },
      });
    }

    events.sort((a, b) => (a.date === b.date ? (a.time ?? "").localeCompare(b.time ?? "") : a.date.localeCompare(b.date)));

    const byKind: Record<string, number> = {};
    for (const event of events) byKind[event.kind] = (byKind[event.kind] ?? 0) + 1;

    return ok(res, {
      from,
      to,
      modules,
      counts: byKind,
      events,
    });
  }),
);

/** Today's agenda: the same events, scoped to one day, for the home screen. */
router.get(
  "/today",
  requireModulePermission("reports", "view"),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const day = toDay(typeof req.query.date === "string" ? req.query.date : null) ??
      new Date().toISOString().slice(0, 10);

    const [tasks, meetings, leaves, customEvents] = await Promise.all([
      prisma.task.findMany({
        where: { organizationId, done: false, date: { gte: day, lte: `${day}\uFFFF` } },
        orderBy: { date: "asc" },
        take: 100,
      }),
      prisma.record.findMany({
        where: applyBranchScope(
          {
            organizationId,
            moduleId: "meetings",
            deletedAt: null,
            date: { gte: day, lte: `${day}\uFFFF` },
          },
          req.auth!,
        ),
        orderBy: { date: "asc" },
        take: 100,
      }),
      prisma.leaveRequest.findMany({
        where: { organizationId, status: "Approved", fromDate: { lte: day }, toDate: { gte: day } },
        take: 100,
      }),
      prisma.calendarEvent.findMany({
        where: {
          organizationId,
          date: day,
          OR: [
            { scope: "organization" },
            { scope: "branch" },
            { scope: "team" },
            { userId: req.auth!.userId },
          ],
        },
        orderBy: { date: "asc" },
        take: 100,
      }),
    ]);

    return ok(res, {
      date: day,
      tasks: tasks.map((task) => ({
        id: task.id,
        title: task.title,
        time: toTime(task.date),
        owner: task.ownerName,
        priority: task.priority,
        type: task.type,
        relatedModule: task.relatedModule,
        relatedRecordId: task.relatedRecordId,
      })),
      meetings: meetings.map((record) => ({
        id: record.id,
        reference: record.reference,
        title: record.name,
        time: toTime(record.date),
        status: record.status,
        owner: record.ownerName,
        destination: record.destination,
      })),
      onLeave: leaves.map((leave) => ({
        id: leave.id,
        name: leave.userName,
        type: leave.type,
        until: leave.toDate,
      })),
      custom: customEvents.map((evt) => ({
        id: evt.id,
        title: evt.title,
        time: evt.time,
        color: evt.color,
        description: evt.description,
        scope: evt.scope,
      })),
    });
  }),
);

// CRUD for custom calendar events

/** List custom calendar events for the authenticated user (or all if admin). */
router.get(
  "/custom",
  requireModulePermission("reports", "view"),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const from = typeof req.query.from === "string" ? req.query.from : null;
    const to = typeof req.query.to === "string" ? req.query.to : null;

    const where: Record<string, unknown> = { organizationId };
    if (from || to) {
      where.date = {};
      if (from) (where.date as Record<string, string>).gte = from;
      if (to) (where.date as Record<string, string>).lte = `${to}\uFFFF`;
    }

    // Non-admins see only their own + shared events
    const isAdmin = req.auth!.roleKey === "company_admin" || req.auth!.roleKey === "branch_manager";
    if (!isAdmin) {
      where.OR = [
        { userId: req.auth!.userId },
        { scope: { in: ["team", "branch", "organization"] } },
      ];
    }

    const events = await prisma.calendarEvent.findMany({
      where,
      orderBy: [{ date: "asc" }, { time: "asc" }],
      take: 500,
    });

    return ok(res, events);
  }),
);

/** Create a custom calendar event. */
router.post(
  "/custom",
  requireModulePermission("reports", "edit"),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const userId = req.auth!.userId;
    const userName = req.auth!.name;

    const data = customEventSchema.parse(req.body);
    const event = await prisma.calendarEvent.create({
      data: {
        organizationId,
        userId,
        userName,
        title: data.title,
        date: data.date,
        time: data.time ?? null,
        endTime: data.endTime ?? null,
        endDate: data.endDate ?? null,
        description: data.description,
        scope: data.scope,
        color: data.color,
      },
    });

    return created(res, event);
  }),
);

/** Update a custom calendar event. */
router.patch(
  "/custom/:id",
  requireModulePermission("reports", "edit"),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const userId = req.auth!.userId;
    const isAdmin = req.auth!.roleKey === "company_admin" || req.auth!.roleKey === "branch_manager";

    const existing = await prisma.calendarEvent.findFirst({
      where: { id: req.params.id, organizationId },
    });

    if (!existing) {
      return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Calendar event not found" } });
    }

    // Users can only edit their own events unless admin
    if (!isAdmin && existing.userId !== userId) {
      return res.status(403).json({ success: false, error: { code: "FORBIDDEN", message: "You can only edit your own calendar events" } });
    }

    const data = customEventSchema.partial().parse(req.body);
    const event = await prisma.calendarEvent.update({
      where: { id: req.params.id },
      data,
    });

    return ok(res, event);
  }),
);

/** Delete a custom calendar event. */
router.delete(
  "/custom/:id",
  requireModulePermission("reports", "delete"),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const userId = req.auth!.userId;
    const isAdmin = req.auth!.roleKey === "company_admin" || req.auth!.roleKey === "branch_manager";

    const existing = await prisma.calendarEvent.findFirst({
      where: { id: req.params.id, organizationId },
    });

    if (!existing) {
      return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Calendar event not found" } });
    }

    // Users can only delete their own events unless admin
    if (!isAdmin && existing.userId !== userId) {
      return res.status(403).json({ success: false, error: { code: "FORBIDDEN", message: "You can only delete your own calendar events" } });
    }

    await prisma.calendarEvent.delete({ where: { id: req.params.id } });

    return ok(res, { deleted: true });
  }),
);

export default router;
