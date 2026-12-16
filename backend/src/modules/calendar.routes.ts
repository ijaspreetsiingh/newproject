import { Router } from "express";
import { prisma } from "../lib/prisma";
import { asyncHandler, ok } from "../lib/http";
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
  kind: "task" | "meeting" | "booking" | "leave" | "departure" | "deadline";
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

    const [tasks, records, leaves] = await Promise.all([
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

    const [tasks, meetings, leaves] = await Promise.all([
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
    });
  }),
);

export default router;
