import { prisma } from "../lib/prisma";
import { logger } from "../lib/logger";
import { delayMsFrom, parseGraph } from "./workflow-graph";
import { runWorkflowNow, type StoredContext } from "./workflow-runs";

/**
 * Live automation triggers.
 *
 * Until now a workflow only ran when someone pressed "Run" — the canvas was a
 * demo. This module is the missing half: the API calls `fireWorkflows` after a
 * record is created, its status moves, or a payment is recorded, and every
 * active workflow whose trigger matches runs right then, against that record.
 *
 * Matching is done on the trigger *node* of the saved canvas graph when there
 * is one, so what the person drew is what actually fires. Workflows saved
 * through the plain API (text trigger only) fall back to reading the words.
 */

export type AutomationEvent = "record.created" | "record.status_changed" | "payment.received";

export const TRIGGER_KINDS = [
  "lead_created",
  "record_created",
  "status_changed",
  "booking_confirmed",
  "invoice_overdue",
  "payment_received",
  "whatsapp_reply",
  "meeting_scheduled",
  "manual",
] as const;

export type TriggerKind = (typeof TRIGGER_KINDS)[number];

/**
 * Canonical trigger-kind labels stored in the `trigger` column.
 *
 * Legacy rows may carry free-text descriptions ("When a new lead is created").
 * New rows written by the canvas or the API store one of these exact strings,
 * so matching is a simple equality check instead of fragile keyword scanning.
 * The keyword fallback below is kept only for older rows.
 */
export const TRIGGER_KIND_LABELS: Record<TriggerKind, string> = {
  lead_created: "New lead created",
  record_created: "Record created",
  status_changed: "Status changed",
  booking_confirmed: "Booking confirmed",
  invoice_overdue: "Invoice overdue",
  payment_received: "Payment received",
  whatsapp_reply: "WhatsApp reply received",
  meeting_scheduled: "Meeting scheduled",
  manual: "Manual / on demand",
};

/** Reverse map: canonical label → kind (for the UI save path). */
export const TRIGGER_LABEL_TO_KIND: Record<string, TriggerKind> = Object.fromEntries(
  Object.entries(TRIGGER_KIND_LABELS).map(([k, v]) => [v, k as TriggerKind]),
) as Record<string, TriggerKind>;

/**
 * Resolves a workflow's effective trigger kind.
 *
 * Priority:
 *  1. Canvas graph — the trigger node's `kind` field is authoritative.
 *  2. Exact match against TRIGGER_KINDS enum values (e.g. "lead_created").
 *  3. Exact match against canonical label strings (e.g. "New lead created").
 *  4. Keyword fallback for older free-text rows — preserved for backward compat.
 */
export function triggerKindOf(workflow: { trigger: string; graph?: string | null }): TriggerKind {
  // 1. Canvas graph is the authoritative source when present.
  const graph = parseGraph(workflow.graph ?? "");
  const node = graph?.nodes.find((entry) => entry.type === "trigger");
  if (node && (TRIGGER_KINDS as readonly string[]).includes(node.kind)) {
    return node.kind as TriggerKind;
  }

  const raw = workflow.trigger?.trim() ?? "";

  // 2. Direct enum value stored by the API (e.g. "booking_confirmed").
  if ((TRIGGER_KINDS as readonly string[]).includes(raw)) {
    return raw as TriggerKind;
  }

  // 3. Canonical label stored by the UI picker (e.g. "Booking confirmed").
  if (raw in TRIGGER_LABEL_TO_KIND) {
    return TRIGGER_LABEL_TO_KIND[raw];
  }

  // 4. Keyword fallback for legacy free-text descriptions.
  const text = raw.toLowerCase();
  if (text.includes("lead")) return "lead_created";
  if (text.includes("booking") || text.includes("confirm")) return "booking_confirmed";
  if (text.includes("meeting")) return "meeting_scheduled";
  if (text.includes("overdue")) return "invoice_overdue";
  if (text.includes("payment")) return "payment_received";
  if (text.includes("status")) return "status_changed";
  // Match WhatsApp reply triggers narrowly so a phrase like "no reply in 48h"
  // on a record-created rule is not misread as an inbound WhatsApp reply.
  if (text.includes("whatsapp") && /(reply|replied|replies|response|inbound)/.test(text)) {
    return "whatsapp_reply";
  }
  if (text.includes("manual")) return "manual";
  if (text.includes("created") || text.includes("new")) return "record_created";
  return "manual";
}

/** Which trigger kinds should run for an event on a given module/status. */
function kindsFor(event: AutomationEvent, moduleId: string, status?: string): Set<TriggerKind> {
  const kinds = new Set<TriggerKind>();
  if (event === "record.created") {
    kinds.add("record_created");
    if (moduleId === "leads") kinds.add("lead_created");
    if (moduleId === "meetings") kinds.add("meeting_scheduled");
  }
  if (event === "record.status_changed") {
    kinds.add("status_changed");
    if (moduleId === "bookings" && (status === "Confirmed" || status === "Completed")) {
      kinds.add("booking_confirmed");
    }
    if (moduleId === "finance" && status === "Overdue") kinds.add("invoice_overdue");
  }
  if (event === "payment.received") kinds.add("payment_received");
  return kinds;
}

export type FireInput = {
  organizationId: string;
  moduleId: string;
  recordId: string;
  event: AutomationEvent;
  /** New status, for status changes. */
  status?: string;
  previousStatus?: string;
  /** Who caused the change — used as the run's actor. */
  userId?: string | null;
  userName?: string;
  /** Idempotency key so a retried provider webhook cannot run twice. */
  eventKey?: string;
};

export type FireResult = {
  fired: number;
  skipped: number;
  failed: number;
  scheduled: number;
};

/** A trigger can wait before its steps run; the canvas stores the delay on the trigger node. */
export function triggerDelayMs(workflow: { graph?: string | null }): number {
  const graph = parseGraph(workflow.graph ?? "");
  const trigger = graph?.nodes.find((node) => node.type === "trigger");
  return trigger ? delayMsFrom(trigger.config, "delayAmount", "delayUnit") : 0;
}

/** The date/time of a meeting record, used for "send before the meeting" triggers. */
function meetingStartAt(date: string | null | undefined, extraRaw: string | null | undefined): Date | null {
  const raw = String(date ?? "").trim();
  if (!raw) return null;
  let value = raw;
  // A date-only value may store its time separately in extra JSON.
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    try {
      const extra = JSON.parse(extraRaw ?? "{}") as Record<string, unknown>;
      const time = extra["startTime"] ?? extra["time"] ?? extra["startAt"];
      if (typeof time === "string" && time.trim()) {
        const clean = time.trim();
        value = `${raw}T${clean.length === 5 ? `${clean}:00` : clean}`;
      }
    } catch {
      /* keep the date-only value */
    }
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/** The person actions should be attributed to, falling back to the workspace admin. */
async function resolveActor(
  organizationId: string,
  preferredId?: string | null,
): Promise<{ id: string; name: string }> {
  if (preferredId) {
    const user = await prisma.user.findUnique({ where: { id: preferredId }, select: { id: true, name: true } });
    if (user) return user;
  }
  const admin = await prisma.membership.findFirst({
    where: { organizationId, roleKey: "company_admin", active: true },
    orderBy: { createdAt: "asc" },
    include: { user: { select: { id: true, name: true } } },
  });
  return admin ? { id: admin.user.id, name: admin.user.name } : { id: "", name: "Automation" };
}

/**
 * Runs every matching automation. Never throws: a broken workflow must not
 * fail the save the person just made, so failures are written into the run
 * history where they can be seen and fixed.
 */
export async function fireWorkflows(input: FireInput): Promise<FireResult> {
  const result: FireResult = { fired: 0, skipped: 0, failed: 0, scheduled: 0 };
  try {
    const workflows = await prisma.workflow.findMany({
      where: {
        organizationId: input.organizationId,
        status: "Active",
        moduleId: input.moduleId,
      },
    });
    if (workflows.length === 0) return result;

    const kinds = kindsFor(input.event, input.moduleId, input.status);
    const record = await prisma.record.findUnique({
      where: { id: input.recordId },
      select: { updatedById: true, createdById: true, date: true, extra: true },
    });
    let actorId = input.userId ?? record?.updatedById ?? record?.createdById ?? null;
    let actorName: string | undefined;
    if (actorId) {
      actorName = (
        await prisma.user.findUnique({ where: { id: actorId }, select: { name: true } })
      )?.name;
    } else {
      /*
       * Public forms and API-created records have no signed-in user. Actions
       * still need a real owner (a task or an outbox row with an empty foreign
       * key fails), so fall back to the workspace's first admin.
       */
      const admin = await prisma.membership.findFirst({
        where: { organizationId: input.organizationId, roleKey: "company_admin", active: true },
        orderBy: { createdAt: "asc" },
        include: { user: { select: { id: true, name: true } } },
      });
      if (admin) {
        actorId = admin.user.id;
        actorName = admin.user.name;
      }
    }
    const userName = input.userName ?? actorName ?? "Automation";
    const now = Date.now();

    for (const workflow of workflows) {
      const kind = triggerKindOf(workflow);
      if (!kinds.has(kind)) continue;
      // A canvas with only a trigger does nothing; running it writes a
      // meaningless "skipped" row on every lead. Skip it silently.
      const canvas = parseGraph(workflow.graph ?? "");
      if (canvas && !canvas.nodes.some((node) => node.type === "action")) continue;

      // A meeting reminder is timed against the meeting itself ("30 minutes
      // before"), not a fixed offset from when it was booked.
      let delayMs = triggerDelayMs(workflow);
      if (kind === "meeting_scheduled" && canvas) {
        const triggerNode = canvas.nodes.find((node) => node.type === "trigger");
        const beforeMs = delayMsFrom(triggerNode?.config, "beforeAmount", "beforeUnit");
        const meetingAt = meetingStartAt(record?.date, record?.extra);
        if (meetingAt) {
          if (meetingAt.getTime() <= now) {
            result.skipped += 1;
            continue;
          }
          if (beforeMs > 0) delayMs = Math.max(0, meetingAt.getTime() - beforeMs - now);
        }
      }

      // A status-change trigger that names no filter still fires on any move;
      // when the graph has a `status_is` condition it filters for real inside
      // the executor.
      const reason =
        input.event === "record.status_changed" && input.previousStatus !== undefined
          ? `status ${input.previousStatus || "(none)"} → ${input.status ?? "(none)"}`
          : input.event;
      const detailTrigger = `${workflow.trigger || kind} · ${reason}`;

      const context = {
        userId: actorId ?? "",
        userName,
        moduleId: input.moduleId,
        recordId: input.recordId,
        event: input.event,
        status: input.status,
        previousStatus: input.previousStatus,
      };

      try {
        // Failed runs are recorded with their trigger context and picked up by
        // the retry loop; a rule that fails at 3am is not silently forgotten.
        const run = await runWorkflowNow({
          workflow,
          actor: {
            organizationId: input.organizationId,
            userId: actorId ?? "",
            userName,
            recordId: input.recordId,
          },
          trigger: detailTrigger,
          context,
          ...(delayMs > 0 ? { delayMs } : {}),
          ...(input.eventKey ? { eventKey: `${input.eventKey}:${workflow.id}` } : {}),
        });
        if (run.status === "skipped") result.skipped += 1;
        else if (run.status === "scheduled") result.scheduled += 1;
        else if (run.status === "success") result.fired += 1;
        else result.failed += 1;
      } catch (error) {
        logger.error({ err: error, workflowId: workflow.id }, "Automation run threw");
        result.failed += 1;
      }
    }
  } catch (error) {
    // Never break the caller: automation is a side effect, not the save.
    logger.error({ err: error, event: input.event, recordId: input.recordId }, "Automation dispatch failed");
  }
  return result;
}

export type WhatsAppReplyInput = {
  organizationId: string;
  conversationId: string;
  recordId?: string | null;
  contactName?: string;
  phone: string;
  text: string;
  /** Provider message id, used to ignore a retried webhook. */
  messageId?: string;
  firstInbound: boolean;
};

/**
 * A customer replied on WhatsApp. This is separate from record events because
 * the message is the event: it may not belong to a lead yet, and the text is
 * what a keyword condition reads.
 */
export async function fireWhatsAppReply(input: WhatsAppReplyInput): Promise<FireResult> {
  const result: FireResult = { fired: 0, skipped: 0, failed: 0, scheduled: 0 };
  try {
    const workflows = await prisma.workflow.findMany({
      where: { organizationId: input.organizationId, status: "Active", moduleId: "leads" },
    });
    if (workflows.length === 0) return result;

    const digits = input.phone.replace(/[^0-9]/g, "");
    const matchedRecord = input.recordId
      ? await prisma.record.findFirst({
          where: { id: input.recordId, organizationId: input.organizationId, deletedAt: null },
          select: { id: true, ownerId: true },
        })
      : digits
        ? await prisma.record.findFirst({
            where: {
              organizationId: input.organizationId,
              moduleId: "leads",
              deletedAt: null,
              phone: { contains: digits.slice(-10) },
            },
            orderBy: { createdAt: "desc" },
            select: { id: true, ownerId: true },
          })
        : null;
    const linked = matchedRecord?.id ?? null;

    // Attribute the run to the lead's owner so tasks/assignments land on the
    // person who actually owns the customer, not always the workspace admin.
    const actor = await resolveActor(input.organizationId, matchedRecord?.ownerId ?? null);
    for (const workflow of workflows) {
      if (triggerKindOf(workflow) !== "whatsapp_reply") continue;
      const canvas = parseGraph(workflow.graph ?? "");
      if (canvas && !canvas.nodes.some((node) => node.type === "action")) continue;

      const context: StoredContext = {
        userId: actor.id,
        userName: actor.name,
        moduleId: "leads",
        recordId: linked,
        event: "whatsapp.received",
        message: input.text,
        phone: digits,
        conversationId: input.conversationId,
        firstInbound: input.firstInbound,
        ...(input.contactName ? { recordName: input.contactName } : {}),
      };
      const delayMs = triggerDelayMs(workflow);

      try {
        const run = await runWorkflowNow({
          workflow,
          actor: {
            organizationId: input.organizationId,
            userId: actor.id,
            userName: actor.name,
            recordId: linked,
          },
          trigger: `WhatsApp reply · ${input.phone}`,
          context,
          recordless: true,
          ...(delayMs > 0 ? { delayMs } : {}),
          ...(input.messageId ? { eventKey: `wa:${input.messageId}` } : {}),
        });
        if (run.status === "scheduled") result.scheduled += 1;
        else if (run.status === "success") result.fired += 1;
        else if (run.status === "skipped") result.skipped += 1;
        else result.failed += 1;
      } catch (error) {
        logger.error({ err: error, workflowId: workflow.id }, "WhatsApp automation run threw");
        result.failed += 1;
      }
    }
  } catch (error) {
    // The inbox must still save the message even if automation is broken.
    logger.error({ err: error, conversationId: input.conversationId }, "WhatsApp automation dispatch failed");
  }
  return result;
}
