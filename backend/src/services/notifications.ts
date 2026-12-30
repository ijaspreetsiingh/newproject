import type { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { broadcastNotification } from "../modules/notifications.routes";
import { inferNotificationEvent, type NotificationEventKey } from "./org-settings";

type NotificationInput = {
  organizationId: string;
  title: string;
  body?: string;
  moduleId?: string;
  recordId?: string;
  level?: "info" | "warning" | "danger" | "success";
  userId?: string | null;
  /** Configurable CRM event (Settings → Notification Settings), when known. */
  event?: NotificationEventKey;
};

export async function createNotification(input: NotificationInput) {
  const created = await prisma.notification.create({
    data: {
      organizationId: input.organizationId,
      title: input.title,
      body: input.body ?? "",
      moduleId: input.moduleId,
      recordId: input.recordId,
      level: input.level ?? "info",
      userId: input.userId ?? null,
    },
  });

  const event = input.event ?? inferNotificationEvent(created.moduleId, created.title);

  // Push to Socket.IO rooms and open SSE streams so the frontend sees it live.
  broadcastNotification(input.organizationId, {
    id: created.id,
    title: created.title,
    body: created.body,
    moduleId: created.moduleId ?? undefined,
    recordId: created.recordId ?? undefined,
    level: created.level,
    ...(event ? { event } : {}),
    createdAt: created.createdAt.toISOString(),
  });

  return created;
}

/**
 * Derives live workspace notifications from real records — the same signals the
 * sidebar/notification tray surfaces in the UI.
 */
export async function deriveNotifications(organizationId: string) {
  const base: Prisma.RecordWhereInput = { organizationId, deletedAt: null };
  const [newLead, overdue, pendingBooking, pendingVisa, unticketed] = await Promise.all([
    prisma.record.findFirst({
      where: { ...base, moduleId: "leads", status: "New" },
      orderBy: { createdAt: "desc" },
    }),
    prisma.record.findFirst({
      where: { ...base, moduleId: "finance", status: "Overdue" },
      orderBy: { createdAt: "desc" },
    }),
    prisma.record.findFirst({
      where: { ...base, moduleId: "bookings", status: { in: ["Pending", "On hold"] } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.record.findFirst({
      where: { ...base, moduleId: "visa", status: "Documents pending" },
      orderBy: { createdAt: "desc" },
    }),
    prisma.record.count({
      where: { ...base, moduleId: "flights", status: { in: ["Held", "Queued"] } },
    }),
  ]);

  const list: Array<{
    title: string;
    body: string;
    moduleId: string;
    level: "info" | "warning" | "danger" | "success";
  }> = [];

  if (newLead)
    list.push({
      title: "New lead assigned to you",
      body: `${newLead.name} · ${newLead.destination}`,
      moduleId: "leads",
      level: "info",
    });
  if (overdue)
    list.push({
      title: "Payment is overdue",
      body: `${overdue.reference} · ${overdue.name}`,
      moduleId: "finance",
      level: "danger",
    });
  if (pendingBooking)
    list.push({
      title: "Booking awaiting confirmation",
      body: `${pendingBooking.reference} · ${pendingBooking.destination}`,
      moduleId: "bookings",
      level: "warning",
    });
  if (pendingVisa)
    list.push({
      title: "Visa documents pending",
      body: `${pendingVisa.name} · ${pendingVisa.destination}`,
      moduleId: "visa",
      level: "warning",
    });

  // Held and queued reservations are money on the table: the airline releases
  // the seat if nobody tickets it. Only say so when the queue really has some,
  // instead of always showing an invented deadline.
  if (unticketed > 0)
    list.push({
      title: "Flight reservations awaiting ticketing",
      body: `${unticketed} reservation${unticketed === 1 ? "" : "s"} still held in the queue`,
      moduleId: "flights",
      level: "warning",
    });

  return list.slice(0, 5);
}
