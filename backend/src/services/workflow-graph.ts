import { lookup } from "node:dns/promises";
import net from "node:net";
import { prisma } from "../lib/prisma";
import { BadRequestError } from "../lib/errors";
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

/**
 * Structural validation for a workflow graph. Throws BadRequestError when the
 * canvas cannot run: missing trigger, no action, unreachable steps, duplicate
 * connections or self-loops. Called on save so a broken graph never persists.
 */
export function validateWorkflowGraph(graph: WorkflowGraph): void {
  const nodes = graph.nodes ?? [];
  const edges = graph.edges ?? [];
  if (nodes.length === 0) throw new BadRequestError("Add at least one step before saving.");
  if (nodes.length > 150) throw new BadRequestError("A workflow can have at most 150 steps.");
  if (edges.length > 300) throw new BadRequestError("A workflow can have at most 300 connections.");

  const ids = new Set<string>();
  for (const node of nodes) {
    if (!node.id) throw new BadRequestError("Every step needs an id.");
    if (ids.has(node.id)) throw new BadRequestError(`Duplicate step id "${node.id}".`);
    ids.add(node.id);
    if (node.type !== "trigger" && node.type !== "condition" && node.type !== "action") {
      throw new BadRequestError(`Unknown step type "${node.type}".`);
    }
  }

  const triggers = nodes.filter((node) => node.type === "trigger");
  if (triggers.length > 1) throw new BadRequestError("A workflow can have only one trigger.");
  if (triggers.length === 0) throw new BadRequestError("Add a trigger before saving.");
  const trigger = triggers[0]!;

  const actions = nodes.filter((node) => node.type === "action");
  if (actions.length === 0) throw new BadRequestError("Add at least one action step — a trigger alone does nothing.");

  const seenEdges = new Set<string>();
  for (const edge of edges) {
    if (!edge.from || !edge.to) throw new BadRequestError("A connection is missing its source or target.");
    if (!ids.has(edge.from) || !ids.has(edge.to)) {
      throw new BadRequestError("A connection points to a step that does not exist.");
    }
    if (edge.from === edge.to) throw new BadRequestError("A step cannot connect to itself.");
    const key = `${edge.from}->${edge.to}`;
    if (seenEdges.has(key)) throw new BadRequestError("Duplicate connection between the same two steps.");
    seenEdges.add(key);
  }

  // Reachability from the trigger.
  const adjacency = new Map<string, string[]>();
  for (const node of nodes) adjacency.set(node.id, []);
  for (const edge of edges) adjacency.get(edge.from)?.push(edge.to);
  const visited = new Set<string>();
  const queue: string[] = [trigger.id];
  while (queue.length) {
    const id = queue.shift()!;
    if (visited.has(id)) continue;
    visited.add(id);
    for (const next of adjacency.get(id) ?? []) {
      if (!visited.has(next)) queue.push(next);
    }
  }
  const unreachable = nodes.filter((node) => node.id !== trigger.id && !visited.has(node.id));
  if (unreachable.length) {
    const names = unreachable
      .slice(0, 3)
      .map((node) => node.label || node.id)
      .join(", ");
    throw new BadRequestError(
      `These steps are not connected to the trigger: ${names}${unreachable.length > 3 ? "…" : ""}. Connect them or delete them before saving.`,
    );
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

function isPrivateAddress(address: string): boolean {
  const lower = address.toLowerCase();
  if (net.isIPv4(lower)) {
    const [a, b] = lower.split(".").map(Number);
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b !== undefined && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b !== undefined && b >= 64 && b <= 127) ||
      a >= 224
    );
  }
  if (net.isIPv6(lower)) {
    const [head, tail] = lower.split("::");
    const parse = (part: string | undefined) =>
      part ? part.split(":").map((group) => parseInt(group, 16)) : [];
    const left = parse(head);
    const right = tail === undefined ? [] : parse(tail);
    const fill = 8 - left.length - right.length;
    const groups =
      tail === undefined
        ? left
        : fill >= 0
          ? [...left, ...Array(fill).fill(0), ...right]
          : [];
    if (groups.length !== 8 || groups.some((group) => Number.isNaN(group))) return true;
    const first = groups[0]!;
    // fc00::/7 unique local, fe80::/10 link local, ff00::/8 multicast.
    if (
      (first & 0xfe00) === 0xfc00 ||
      (first & 0xffc0) === 0xfe80 ||
      (first & 0xff00) === 0xff00
    ) {
      return true;
    }
    // ::, ::1 and IPv4-mapped / IPv4-compatible forms like ::ffff:127.0.0.1.
    if (groups.slice(0, 5).every((group) => group === 0)) {
      if (groups[5] === 0 && groups[6] === 0 && (groups[7] === 0 || groups[7] === 1)) return true;
      if (groups[5] === 0 || groups[5] === 0xffff) {
        const ipv4 = `${groups[6]! >> 8}.${groups[6]! & 255}.${groups[7]! >> 8}.${groups[7]! & 255}`;
        return isPrivateAddress(ipv4);
      }
    }
    return false;
  }
  return true;
}

/** Webhook steps must not be usable to probe internal networks / cloud metadata. */
async function publicWebhookUrl(raw: string): Promise<URL> {
  const url = new URL(raw);
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error("Webhook URL must use http or https");
  }
  // WHATWG URL wraps IPv6 hostnames in brackets; strip them before net.isIP.
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) {
    throw new Error("Webhook URL cannot point to a private/internal host");
  }
  if (net.isIP(host)) {
    if (isPrivateAddress(host)) throw new Error("Webhook URL cannot point to a private IP address");
    return url;
  }
  const addresses = await lookup(host, { all: true, verbatim: true });
  if (addresses.length === 0 || addresses.some((entry) => isPrivateAddress(entry.address))) {
    throw new Error("Webhook URL resolves to a private IP address");
  }
  return url;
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
      const wanted = value.trim().toLowerCase();
      if (!wanted) return { ok: false, why: "No status chosen on this condition — blocked" };
      return {
        ok: context.status.toLowerCase() === wanted,
        why: `status is "${context.status}", looking for "${value}"`,
      };
    }
    case "status_not": {
      const unwanted = value.trim().toLowerCase();
      if (!unwanted) return { ok: false, why: "No status chosen on this condition — blocked" };
      return {
        ok: context.status.toLowerCase() !== unwanted,
        why: `status is "${context.status}", excluding "${value}" — ${
          context.status.toLowerCase() !== unwanted ? "passed" : "excluded"
        }`,
      };
    }
    case "owner_is": {
      const wanted = value.trim().toLowerCase();
      if (!wanted) return { ok: false, why: "No owner chosen on this condition — blocked" };
      return {
        ok: context.owner.toLowerCase().includes(wanted),
        why: `owner is "${context.owner}", looking for "${value}"`,
      };
    }
    case "owner_empty":
      return {
        ok: !context.owner,
        why: context.owner ? `owned by ${context.owner}` : "no owner yet",
      };
    case "destination_is": {
      const wanted = value.trim().toLowerCase();
      if (!wanted) return { ok: false, why: "No destination chosen on this condition — blocked" };
      const dest = context.destination.toLowerCase();
      const matches = dest.includes(wanted);
      return {
        ok: matches,
        why: `destination is "${context.destination}" — ${
          matches ? `contains "${value}"` : `does not contain "${value}"`
        }`,
      };
    }
    case "source_is": {
      const wanted = value.trim().toLowerCase();
      if (!wanted) return { ok: false, why: "No source chosen on this condition — blocked" };
      return {
        ok: context.source.toLowerCase() === wanted,
        why: `source is "${context.source}", looking for "${value}"`,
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
      if (!wanted) return { ok: false, why: "No origin chosen on this condition — blocked" };
      const matches = context.origin === wanted;
      return {
        ok: matches,
        why: `origin is "${context.origin}", looking for "${wanted}"`,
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
      // Fail closed: a typo or an old node kind must never let an automation
      // send messages to the wrong records.
      return { ok: false, why: `Unknown condition "${node.kind}" — blocked` };
  }
}

/**
 * Values for `{{1}}`, `{{2}}` … in an approved WhatsApp template.
 * 1 = customer/record name, 2 = destination, 3 = phone, 4 = email.
 */
function templateParameterValues(templateBody: string, context: RuntimeContext): string[] {
  const numbers = [...templateBody.matchAll(/\{\{\s*(\d+)\s*\}\}/g)].map((match) => Number(match[1]));
  const count = numbers.length ? Math.max(...numbers) : 0;
  if (!count) return [];
  const known: Record<number, string> = {
    1: context.recordName,
    2: context.destination,
    3: context.phone,
    4: context.email,
  };
  return Array.from({ length: count }, (_, index) => {
    const value = known[index + 1]?.trim();
    return value || "—";
  });
}

function renderTemplateBody(templateBody: string, params: string[]): string {
  return templateBody.replace(/\{\{\s*(\d+)\s*\}\}/g, (_match, number: string) => params[Number(number) - 1] ?? "—");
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
      if (result.status === "failed") throw new Error(`Email to ${to} failed — check the outbox`);
      return result.status === "sent"
        ? `Email sent to ${to}`
        : `Email to ${to} queued — connect SMTP to deliver`;
    }
    case "send_whatsapp": {
      const to = text(config["to"], context.phone);
      if (!to) return "Skipped — no phone number on this record";
      const templateKey = text(config["template"]).trim();
      let templateName: string | undefined;
      let templateLanguage: string | undefined;
      let templateParameters: string[] | undefined;
      let body = text(config["body"]).trim() ? render(text(config["body"]), context) : "";
      if (templateKey) {
        // Business-initiated WhatsApp messages must use a template that Meta
        // has approved. Refuse an unapproved template instead of letting the
        // provider reject it silently in the outbox.
        const template = await prisma.messageTemplate.findFirst({
          where: {
            organizationId: context.organizationId,
            channel: "WhatsApp",
            OR: [{ id: templateKey }, { name: templateKey }],
          },
        });
        if (!template) {
          return "Skipped — the selected WhatsApp template was deleted; pick another template";
        }
        if (template.status.toLowerCase() !== "approved") {
          throw new Error(
            `WhatsApp template "${template.name}" is ${template.status || "draft"} — only Meta-approved templates can be sent`,
          );
        }
        templateName = template.name;
        templateLanguage = template.language || "en";
        const params = templateParameterValues(template.body, context);
        if (params.length) templateParameters = params;
        body = render(renderTemplateBody(template.body, params), context);
        if (!body) body = render(text(config["body"], node.label), context);
      }
      if (!body && !templateName) return "Skipped — add a message or choose a WhatsApp template";
      if (context.dryRun) {
        return templateName
          ? `Would send WhatsApp template "${templateName}" to ${to}`
          : `Would WhatsApp ${to}`;
      }
      const result = await sendWhatsApp({
        organizationId: context.organizationId,
        to,
        body: body || templateName || "",
        template: "automation",
        ...(templateName ? { templateName, templateLanguage, templateParameters } : {}),
        userId: context.userId || null,
        relatedReference: context.recordName,
      });
      if (result.status === "failed") throw new Error(`WhatsApp to ${to} failed — check the outbox`);
      return result.status === "sent"
        ? `${templateName ? `WhatsApp template "${templateName}"` : "WhatsApp"} sent to ${to}`
        : `WhatsApp to ${to} queued — connect WhatsApp in Setup → Integrations`;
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
        const result = await sendWhatsApp({
          organizationId: context.organizationId,
          to: context.phone,
          body: message,
          template: "alert",
          userId: context.userId || null,
          relatedReference: context.recordName,
        });
        if (result.status === "failed") {
          throw new Error(`WhatsApp alert to ${context.phone} failed — check the outbox`);
        }
        return result.status === "sent"
          ? `WhatsApp alert sent to ${context.phone}`
          : `WhatsApp alert queued for ${context.phone} — connect WhatsApp in Setup → Integrations`;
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
      const result = await sendEmail({
        organizationId: context.organizationId,
        to: context.email,
        subject: "Travel alert",
        body: message,
        template: "alert",
        userId: context.userId || null,
        relatedModule: context.moduleId,
        relatedReference: context.recordName,
      });
      if (result.status === "failed") {
        throw new Error(`Email alert to ${context.email} failed — check the outbox`);
      }
      return result.status === "sent"
        ? `Email alert sent to ${context.email}`
        : `Email alert queued for ${context.email} — connect SMTP to deliver`;
    }
    case "webhook": {
      const url = text(config["url"]);
      if (!url) return "Skipped — no webhook URL configured";
      if (context.dryRun) return `Would POST to ${url}`;
      const target = await publicWebhookUrl(url);
      let response: Response;
      try {
        response = await fetch(target, {
          method: "POST",
          redirect: "manual",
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
      } catch {
        // Throw so the run is marked failed and the retry loop tries again.
        throw new Error(`Webhook failed: could not reach ${target.origin}`);
      }
      if (!response.ok) {
        throw new Error(`Webhook returned HTTP ${response.status} from ${target.origin}`);
      }
      return `Webhook called: ${target.origin}`;
    }
    default:
      throw new Error(`Unknown action "${node.kind}" — blocked`);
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
      const skipped = detail.startsWith("Skipped");
      if (!skipped) executed += 1;
      results.push({
        id: node.id,
        label: node.label || node.kind,
        status: skipped ? "skipped" : "done",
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
