import { prisma } from "../lib/prisma";
import { createNotification } from "./notifications";
import { sendEmail } from "./email";
import { sendWhatsApp } from "./whatsapp";

/**
 * Visual workflow execution.
 *
 * The canvas saves a small graph (nodes + edges). Running it walks from the
 * trigger along the wires, checks each condition against a real record in the
 * chosen module, and performs the actions. A dry run tells you exactly what
 * would happen before anything is created or messaged.
 */

export type GraphNode = {
  id: string;
  type: "trigger" | "condition" | "action";
  kind: string;
  label: string;
  config?: Record<string, string | number | boolean>;
  x: number;
  y: number;
};

export type GraphEdge = { from: string; to: string };
export type WorkflowGraph = { nodes: GraphNode[]; edges: GraphEdge[] };

export type GraphNodeResult = {
  id: string;
  label: string;
  status: "done" | "skipped" | "failed";
  detail: string;
};

export type WorkflowResumeState = {
  queue: string[];
  visited: string[];
  results: GraphNodeResult[];
};

export type GraphRunResult = {
  status: "success" | "failed" | "skipped" | "scheduled";
  log: string;
  nodes: GraphNodeResult[];
  dryRun: boolean;
  scheduledFor?: string;
  resume?: WorkflowResumeState;
};

/**
 * Turns a wait/delay config into milliseconds. `amount`/`unit` is used by the
 * Wait step; trigger delays use `delayAmount`/`delayUnit`.
 */
export function delayMsFrom(
  config: Record<string, unknown> | undefined,
  amountKey = "amount",
  unitKey = "unit",
): number {
  const amount = Number(config?.[amountKey] ?? 0);
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  const unit = String(config?.[unitKey] ?? "minutes").toLowerCase();
  const multiplier =
    unit === "days" ? 86_400_000 : unit === "hours" ? 3_600_000 : unit === "seconds" ? 1_000 : 60_000;
  return Math.min(Math.round(amount * multiplier), 90 * 86_400_000);
}

export function parseGraph(raw: string | null | undefined): WorkflowGraph | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as WorkflowGraph;
    if (!Array.isArray(parsed.nodes) || parsed.nodes.length === 0) return null;
    return { nodes: parsed.nodes, edges: Array.isArray(parsed.edges) ? parsed.edges : [] };
  } catch {
    return null;
  }
}

type RuntimeContext = {
  organizationId: string;
  moduleId: string;
  userId: string;
  userName: string;
  dryRun: boolean;
  recordName: string;
  amount: number;
  status: string;
  owner: string;
  email: string;
  phone: string;
  destination: string;
  source: string;
  recordId: string | null;
  /** Which Form Builder form created this lead, when it came from a form. */
  formSlug: string;
  formId: string;
  /** Where the record came from: manual | form | import | api. */
  origin: string;
  /** Inbound WhatsApp text for a reply trigger. */
  message: string;
  conversationId: string;
  firstInbound: boolean;
};

const text = (value: unknown, fallback = "") =>
  value === undefined || value === null ? fallback : String(value);

function readJson<T>(value: string | null | undefined, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

/**
 * Fills `{{name}}`, `{{destination}}` and friends from the record the run is
 * about. Without this a template's placeholder text was sent to the customer
 * verbatim, which looked broken in a real WhatsApp thread.
 */
function render(value: string, context: RuntimeContext): string {
  // Function replacements, not strings: a name containing `$&` must not be
  // read as a replacement pattern.
  return value
    .replace(/\{\{\s*name\s*\}\}/gi, () => context.recordName)
    .replace(/\{\{\s*destination\s*\}\}/gi, () => context.destination)
    .replace(/\{\{\s*status\s*\}\}/gi, () => context.status)
    .replace(/\{\{\s*amount\s*\}\}/gi, () => (context.amount ? String(context.amount) : ""))
    .replace(/\{\{\s*owner\s*\}\}/gi, () => context.owner)
    .replace(/\{\{\s*source\s*\}\}/gi, () => context.source)
    .replace(/\{\{\s*message\s*\}\}/gi, () => context.message)
    .replace(/\{\{\s*phone\s*\}\}/gi, () => context.phone);
}

function conditionHolds(node: GraphNode, context: RuntimeContext): { ok: boolean; why: string } {
  const value = text(node.config?.["value"]);
  switch (node.kind) {
    case "amount_above": {
      const threshold = Number(value) || 0;
      return {
        ok: context.amount > threshold,
        why: `${context.recordName || "record"} is ${context.amount} — ${
          context.amount > threshold ? "above" : "not above"
        } ${threshold}`,
      };
    }
    case "amount_below": {
      const threshold = Number(value) || 0;
      return {
        ok: context.amount < threshold,
        why: `${context.recordName || "record"} is ${context.amount} — ${
          context.amount < threshold ? "below" : "not below"
        } ${threshold}`,
      };
    }
    case "status_is": {
      const wanted = value.toLowerCase();
      return {
        ok: context.status.toLowerCase() === wanted,
        why: `status is "${context.status}"${wanted ? `, looking for "${value}"` : ""}`,
      };
    }
    case "status_not": {
      const unwanted = value.toLowerCase();
      return {
        ok: context.status.toLowerCase() !== unwanted,
        why: `status is "${context.status}", excluding "${value}" — ${
          context.status.toLowerCase() !== unwanted ? "passed" : "excluded"
        }`,
      };
    }
    case "owner_is": {
      const wanted = value.toLowerCase();
      return {
        ok: context.owner.toLowerCase().includes(wanted),
        why: `owner is "${context.owner}"${wanted ? `, looking for "${value}"` : ""}`,
      };
    }
    case "owner_empty":
      return {
        ok: !context.owner,
        why: context.owner ? `owned by ${context.owner}` : "no owner yet",
      };
    case "destination_is": {
      const wanted = value.toLowerCase();
      // destination_is is evaluated by the record's context — we need the
      // destination field, which we didn't capture in the context. Fall back
      // to checking recordName if destination is empty.
      const dest = text((context as unknown as Record<string, string>)["destination"], "");
      return {
        ok: dest.toLowerCase().includes(wanted) || context.recordName.toLowerCase().includes(wanted),
        why: `destination contains "${value}" — ${
          dest.toLowerCase().includes(wanted) ? "found" : "not found"
        }`,
      };
    }
    case "source_is": {
      const source = text((context as unknown as Record<string, string>)["source"], "");
      return {
        ok: source.toLowerCase() === value.toLowerCase(),
        why: `source is "${source}", looking for "${value}"`,
      };
    }
    case "form_is": {
      const wanted = value.trim().toLowerCase();
      const slug = context.formSlug.toLowerCase();
      const id = context.formId.toLowerCase();
      const matches = Boolean(wanted) && (slug === wanted || id === wanted);
      return {
        ok: matches,
        why: matches
          ? `lead came from form "${context.formSlug || context.formId}"`
          : `lead did not come from this form (form: ${context.formSlug || "none"})`,
      };
    }
    case "origin_is": {
      const wanted = value.trim().toLowerCase();
      const matches = context.origin === wanted;
      return {
        ok: matches,
        why: `origin is "${context.origin}"${wanted ? `, looking for "${wanted}"` : ""}`,
      };
    }
    case "message_contains": {
      const wanted = value.trim().toLowerCase();
      const has = Boolean(wanted) && context.message.toLowerCase().includes(wanted);
      return {
        ok: has,
        why: has
          ? `message contains "${value}"`
          : `message does not contain "${value}" (received: "${context.message.slice(0, 80)}")`,
      };
    }
    case "message_not_contains": {
      const unwanted = value.trim().toLowerCase();
      const has = Boolean(unwanted) && context.message.toLowerCase().includes(unwanted);
      return {
        ok: !has,
        why: has ? `message contains "${value}" — excluded` : `message does not contain "${value}"`,
      };
    }
    case "is_first_inbound":
      return {
        ok: context.firstInbound,
        why: context.firstInbound ? "this is the customer's first reply" : "the customer has written before",
      };
    case "always":
      return { ok: true, why: "always runs" };
    default:
      return { ok: true, why: `unknown condition "${node.kind}" treated as true` };
  }
}

async function runAction(node: GraphNode, context: RuntimeContext): Promise<string> {
  const config = node.config ?? {};
  switch (node.kind) {
    case "create_task": {
      const title = render(text(config["title"], `Follow up: ${context.recordName || node.label}`), context);
      if (context.dryRun) return `Would create task "${title}"`;
      const task = await prisma.task.create({
        data: {
          organizationId: context.organizationId,
          title,
          type: "Automation",
          ownerName: context.userName,
          ownerId: context.userId || undefined,
          date: new Date().toISOString().slice(0, 10),
          priority: "Normal",
          // Link the task to the lead, so clicking it opens the record the
          // automation was about instead of a detached to-do.
          relatedModule: context.moduleId,
          relatedRecordId: context.recordId ?? undefined,
        },
      });
      return `Created task ${task.title}`;
    }
    case "notify": {
      const message = render(text(config["message"], node.label), context);
      if (context.dryRun) return `Would notify the team: "${message}"`;
      await createNotification({
        organizationId: context.organizationId,
        title: "Automation",
        body: message,
        moduleId: context.moduleId,
        level: "info",
      });
      return "Team notified";
    }
    case "send_email": {
      const to = text(config["to"], context.email);
      if (!to) return "Skipped — no email on this record";
      const subject = render(text(config["subject"], "A note from your travel consultant"), context);
      const body = render(text(config["body"], node.label), context);
      if (context.dryRun) return `Would email ${to} — "${subject}"`;
      const result = await sendEmail({
        organizationId: context.organizationId,
        to,
        subject,
        body,
        template: "automation",
        userId: context.userId || null,
        relatedModule: context.moduleId,
        relatedReference: context.recordName,
      });
      return result.status === "sent"
        ? `Email sent to ${to}`
        : result.status === "failed"
          ? `Email to ${to} failed — check the outbox`
          : `Email to ${to} queued — connect SMTP to deliver`;
    }
    case "send_whatsapp": {
      const to = text(config["to"], context.phone);
      if (!to) return "Skipped — no phone number on this record";
      const body = render(text(config["body"], node.label), context);
      if (context.dryRun) return `Would WhatsApp ${to}`;
      const result = await sendWhatsApp({
        organizationId: context.organizationId,
        to,
        body,
        template: "automation",
        userId: context.userId || null,
        relatedReference: context.recordName,
      });
      return result.status === "sent"
        ? `WhatsApp sent to ${to}`
        : result.status === "failed"
          ? `WhatsApp to ${to} failed`
          : `WhatsApp to ${to} queued — link a number in Settings`;
    }
    case "assign_owner": {
      if (context.dryRun)
        return `Would assign ${context.recordName || "matching records"} to ${context.userName}`;
      if (!context.userId) return "Skipped — no user available to own this record";
      // A WhatsApp reply may not have a linked lead yet; never bulk-assign
      // every unowned record because the trigger had no record.
      if (!context.recordId) return "Skipped — no linked record to assign";
      const updated = await prisma.record.updateMany({
        where: { organizationId: context.organizationId, id: context.recordId },
        data: { ownerId: context.userId, ownerName: context.userName },
      });
      return `Assigned ${updated.count} record${updated.count === 1 ? "" : "s"} to ${context.userName}`;
    }
    case "update_status": {
      const status = text(config["value"]);
      if (!status) return "Skipped — choose a status on this step";
      if (context.dryRun) return `Would set status to "${status}"`;
      if (!context.recordId) return "Skipped — no record to update";
      await prisma.record.update({
        where: { id: context.recordId },
        data: { status },
      });
      return `Status set to "${status}"`;
    }
    case "send_alert": {
      const message = render(text(config["message"], "Alert: review this record"), context);
      const channel = text(config["channel"], "email");
      if (context.dryRun) return `Would send ${channel} alert: "${message}"`;
      // Send via the right channel based on config.
      if (channel === "whatsapp" && context.phone) {
        await sendWhatsApp({
          organizationId: context.organizationId,
          to: context.phone,
          body: message,
          template: "alert",
          userId: context.userId || null,
          relatedReference: context.recordName,
        });
        return `WhatsApp alert sent to ${context.phone}`;
      }
      if (channel === "notification" || !context.email) {
        await createNotification({
          organizationId: context.organizationId,
          title: "Automation alert",
          body: message,
          moduleId: context.moduleId,
          level: "warning",
        });
        return "In-app alert sent to the team";
      }
      // Default: email alert.
      await sendEmail({
        organizationId: context.organizationId,
        to: context.email,
        subject: "Travel alert",
        body: message,
        template: "alert",
        userId: context.userId || null,
        relatedModule: context.moduleId,
        relatedReference: context.recordName,
      });
      return `Email alert sent to ${context.email}`;
    }
    case "webhook": {
      const url = text(config["url"]);
      if (!url) return "Skipped — no webhook URL configured";
      if (context.dryRun) return `Would POST to ${url}`;
      try {
        await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            recordId: context.recordId,
            module: context.moduleId,
            name: context.recordName,
            status: context.status,
            amount: context.amount,
            triggeredBy: context.userName,
          }),
          signal: AbortSignal.timeout(5000),
        });
        return `Webhook called: ${url}`;
      } catch {
        return `Webhook failed: could not reach ${url}`;
      }
    }
    default:
      return `Unknown action "${node.kind}" — nothing done`;
  }
}

export async function runWorkflowGraph(input: {
  organizationId: string;
  moduleId: string;
  userId: string;
  userName: string;
  graph: WorkflowGraph;
  dryRun: boolean;
  /**
   * The record the run is about. A live trigger passes the record that just
   * changed, so a condition reads *that* lead and not whichever record happens
   * to be newest. A manual test leaves it out and falls back to the latest row.
   */
  recordId?: string | null;
  /** A WhatsApp reply may have no linked lead; never fall back to the newest one. */
  recordless?: boolean;
  /** Extra values a conversation message supplies when there is no record. */
  overrides?: {
    recordName?: string;
    phone?: string;
    email?: string;
    message?: string;
    conversationId?: string;
    firstInbound?: boolean;
    source?: string;
    destination?: string;
  };
  /** Continue a run paused at a Wait step instead of starting from the trigger. */
  resume?: WorkflowResumeState | null;
}): Promise<GraphRunResult> {
  const trigger = input.graph.nodes.find((node) => node.type === "trigger");
  if (!trigger) {
    return {
      status: "failed",
      log: "No trigger node — add one and connect the steps",
      nodes: [],
      dryRun: input.dryRun,
    };
  }

  // A real record makes the test honest: the conditions read actual values.
  const record = input.recordId
    ? await prisma.record.findFirst({
        where: { id: input.recordId, organizationId: input.organizationId, deletedAt: null },
      })
    : input.recordless
      ? null
      : await prisma.record.findFirst({
          where: { organizationId: input.organizationId, moduleId: input.moduleId, deletedAt: null },
          orderBy: { createdAt: "desc" },
        });

  const extra = readJson<Record<string, unknown>>(record?.extra, {});
  const meta = readJson<Record<string, unknown>>(record?.meta, {});
  const via = text(extra["via"]);
  const origin =
    via === "public_form" || meta["publicForm"] === true
      ? "form"
      : via === "import" || meta["importedAt"] !== undefined || meta["source"] === "csv"
        ? "import"
        : via === "api"
          ? "api"
          : "manual";

  const context: RuntimeContext = {
    organizationId: input.organizationId,
    moduleId: input.moduleId,
    userId: input.userId,
    userName: input.userName,
    dryRun: input.dryRun,
    recordName: input.overrides?.recordName ?? record?.name ?? "",
    amount: record?.amount ?? 0,
    status: record?.status ?? "",
    owner: record?.ownerName ?? "",
    email: input.overrides?.email || record?.email || "",
    phone: input.overrides?.phone || record?.phone || "",
    destination: input.overrides?.destination ?? record?.destination ?? "",
    source: input.overrides?.source ?? record?.source ?? "",
    recordId: record?.id ?? null,
    formSlug: text(extra["formSlug"] ?? meta["formSlug"]),
    formId: text(extra["formId"] ?? meta["formId"]),
    origin,
    message: input.overrides?.message ?? "",
    conversationId: input.overrides?.conversationId ?? "",
    firstInbound: input.overrides?.firstInbound ?? false,
  };

  const results: GraphNodeResult[] = input.resume ? [...input.resume.results] : [];
  const byId = new Map(input.graph.nodes.map((node) => [node.id, node]));
  const nextOf = (id: string) =>
    input.graph.edges.filter((edge) => edge.from === id).map((edge) => edge.to);

  if (!input.resume) {
    results.push({
      id: trigger.id,
      label: trigger.label || "Trigger",
      status: "done",
      detail: `Watching ${input.moduleId} for "${trigger.kind}"`,
    });
  }

  const queue = input.resume ? [...input.resume.queue] : [...nextOf(trigger.id)];
  const visited = new Set<string>(input.resume ? input.resume.visited : [trigger.id]);
  let executed = 0;

  while (queue.length > 0) {
    const id = queue.shift()!;
    if (visited.has(id)) continue;
    visited.add(id);
    const node = byId.get(id);
    if (!node) continue;

    if (node.type === "action" && node.kind === "wait") {
      const wait = delayMsFrom(node.config);
      const remaining = [...queue, ...nextOf(node.id)];
      if (wait <= 0 || input.dryRun || remaining.length === 0) {
        results.push({
          id: node.id,
          label: node.label || "Wait",
          status: "done",
          detail:
            wait <= 0
              ? "Skipped — choose how long to wait"
              : input.dryRun
                ? `Would wait ${text(node.config?.["amount"])} ${text(node.config?.["unit"], "minutes")}`
                : "Nothing follows this wait",
        });
        if (!input.dryRun && remaining.length > 0) queue.push(...nextOf(node.id));
        continue;
      }
      const runAt = new Date(Date.now() + wait);
      results.push({
        id: node.id,
        label: node.label || "Wait",
        status: "done",
        detail: `Paused until ${runAt.toISOString()} — the next steps resume automatically`,
      });
      return {
        status: "scheduled",
        dryRun: false,
        nodes: results,
        scheduledFor: runAt.toISOString(),
        resume: { queue: remaining, visited: [...visited], results },
        log: results.map((result) => `${result.label}: ${result.detail}`).join(" · "),
      };
    }

    if (node.type === "condition") {
      const check = conditionHolds(node, context);
      results.push({
        id: node.id,
        label: node.label || "Condition",
        status: check.ok ? "done" : "skipped",
        detail: check.why,
      });
      if (check.ok) queue.push(...nextOf(node.id));
      continue;
    }

    try {
      const detail = await runAction(node, context);
      executed += 1;
      results.push({
        id: node.id,
        label: node.label || node.kind,
        status: detail.startsWith("Skipped") ? "skipped" : "done",
        detail,
      });
      queue.push(...nextOf(node.id));
    } catch (error) {
      results.push({
        id: node.id,
        label: node.label || node.kind,
        status: "failed",
        detail: error instanceof Error ? error.message : "Action failed",
      });
    }
  }

  const failed = results.some((result) => result.status === "failed");
  const status = failed ? "failed" : executed === 0 ? "skipped" : "success";
  const prefix = input.dryRun ? "Dry run: " : "";
  return {
    status,
    dryRun: input.dryRun,
    nodes: results,
    log: `${prefix}${results.map((result) => `${result.label}: ${result.detail}`).join(" · ")}`,
  };
}
