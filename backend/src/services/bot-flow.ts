import { prisma } from "../lib/prisma";
import { parseJson, stringifyJson } from "../lib/utils";
import { emitToOrg } from "../lib/socket";
import { createNotification } from "./notifications";
import { nextReference } from "./records";
import { sendWhatsApp, type WhatsAppInteractive } from "./whatsapp";
import { generateAndSendWhatsAppDocument } from "./whatsapp-documents";
import { MODULES } from "../domain/modules";
import { fireWorkflows } from "./automation";
import {
  compileBotGraph,
  optionValue,
  type FlowOption,
  type FlowStep,
  type FlowStepType,
} from "./bot-flow-graph";

export type { FlowOption, FlowStep, FlowStepType } from "./bot-flow-graph";

/**
 * WhatsApp chatbot runtime.
 *
 * The visual builder stores a graph (nodes + edges). Saving compiles it into
 * `FlowStep[]`; this service walks those steps, sends interactive WhatsApp
 * buttons/lists where possible, validates answers, follows each branch edge,
 * saves captured fields to the lead, and hands the chat to a human when asked.
 */

export type CapturedAnswer = {
  stepId: string;
  question: string;
  answer: string;
  /** Lead field the answer belongs to, when the step saves to the lead. */
  field?: string;
};

export type FlowContact = {
  name?: string | null;
  email?: string | null;
  phone?: string | null;
};

type FlowRow = {
  id: string;
  name: string;
  trigger: string;
  steps: string;
};

const MAX_STEPS_PER_TURN = 25;
const KNOWN_FIELDS = new Set([
  "name",
  "email",
  "phone",
  "destination",
  "source",
  "pax",
  "adults",
  "children",
  "budget",
  "tripstartdate",
  "tripenddate",
  "traveldate",
  "travelertype",
  "notes",
]);

const cleanText = (value: unknown, max = 2000) =>
  String(value ?? "")
    .replace(/\r\n/g, "\n")
    .trim()
    .slice(0, max);

const normalizeOptions = (raw: unknown): FlowOption[] => {
  if (!Array.isArray(raw)) return [];
  const out: FlowOption[] = [];
  for (const item of raw) {
    if (typeof item === "string") {
      const label = cleanText(item, 200);
      if (label) out.push({ label, value: optionValue(label) });
      continue;
    }
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    const label = cleanText(record["label"], 200);
    if (!label) continue;
    const explicit = typeof record["value"] === "string" ? record["value"] : undefined;
    const description = cleanText(record["description"], 200);
    out.push({
      label,
      value: optionValue(label, explicit),
      ...(description ? { description } : {}),
    });
  }
  return out;
};

/** Reads stored steps (old flat format and new graph-compiled format). */
export function parseFlowSteps(raw: string): FlowStep[] {
  const parsed = parseJson<unknown[]>(raw, []);
  const types: FlowStepType[] = [
    "message",
    "question",
    "quick_replies",
    "list_menu",
    "condition",
    "handoff",
    "tag",
    "delay",
    "document",
  ];
  return parsed
    .filter((step): step is Record<string, unknown> => Boolean(step) && typeof step === "object")
    .map((step, index) => {
      const type = String(step["type"] ?? "message");
      const safeType: FlowStepType = types.includes(type as FlowStepType)
        ? (type as FlowStepType)
        : "message";
      const options = normalizeOptions(step["options"]);
      const branchesRaw =
        step["branches"] && typeof step["branches"] === "object"
          ? (step["branches"] as Record<string, unknown>)
          : {};
      const branches: Record<string, string> = {};
      for (const [key, value] of Object.entries(branchesRaw)) {
        const target = cleanText(value, 60);
        if (target) branches[cleanText(key, 20)] = target;
      }
      const fieldRaw = cleanText(step["field"], 40);
      return {
        id: cleanText(step["id"], 60) || String(index + 1),
        type: safeType,
        text: cleanText(step["text"]),
        ...(options.length ? { options } : {}),
        ...(Object.keys(branches).length ? { branches } : {}),
        next:
          step["next"] === null
            ? null
            : step["next"] === undefined
              ? undefined
              : cleanText(step["next"], 60),
        ...(step["delaySeconds"] !== undefined
          ? { delaySeconds: Number(step["delaySeconds"]) || 0 }
          : {}),
        ...(step["documentType"] === "quotation" ||
        step["documentType"] === "invoice" ||
        step["documentType"] === "itinerary" ||
        step["documentType"] === "package"
          ? { documentType: step["documentType"] }
          : {}),
        ...(step["tag"] ? { tag: cleanText(step["tag"], 60) } : {}),
        ...(fieldRaw ? { field: fieldRaw } : {}),
        ...(step["validation"] ? { validation: cleanText(step["validation"], 20) } : {}),
        ...(step["meta"] && typeof step["meta"] === "object"
          ? { meta: step["meta"] as Record<string, unknown> }
          : {}),
      };
    });
}

export function parseCapturedAnswers(raw: string): CapturedAnswer[] {
  const parsed = parseJson<unknown[]>(raw, []);
  return parsed
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object")
    .map((item) => ({
      stepId: cleanText(item["stepId"], 60),
      question: cleanText(item["question"], 500),
      answer: cleanText(item["answer"], 2000),
      ...(item["field"] ? { field: cleanText(item["field"], 40) } : {}),
    }))
    .filter((item) => item.answer);
}

/**
 * Whole-word matcher for trigger keywords. Short keywords such as "hi" must
 * not fire on "this" or "which"; non-Latin keywords (for example Devanagari)
 * fall back to plain substring matching because ASCII word boundaries do not
 * apply to them.
 */
function keywordPattern(word: string): RegExp {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const prefix = /^[a-z0-9]/i.test(word) ? "\\b" : "";
  const suffix = /[a-z0-9]$/i.test(word) ? "\\b" : "";
  return new RegExp(`${prefix}${escaped}${suffix}`, "i");
}

/** The keyword that made a flow match, preferring the longest (most specific). */
export function matchedKeyword(trigger: string, text: string): string | null {
  const words = trigger
    .split(",")
    .map((word) => word.trim())
    .filter((word) => word.length >= 2);
  let best: string | null = null;
  for (const word of words) {
    if (keywordPattern(word).test(text) && (!best || word.length > best.length)) best = word;
  }
  return best;
}

/* ------------------------------------------------------------------ *
 * Numbers, dates and answer validation
 * ------------------------------------------------------------------ */

export function parseNumber(value: string | undefined): number | null {
  if (!value) return null;
  const text = value.replace(/,/g, "").trim();
  const match = text.match(/(\d+(?:\.\d+)?)\s*(k|lakh|lac|cr|crore)?/i);
  if (!match) return null;
  const base = Number(match[1]);
  if (!Number.isFinite(base)) return null;
  const unit = (match[2] ?? "").toLowerCase();
  if (unit === "k") return Math.round(base * 1_000);
  if (unit === "lakh" || unit === "lac") return Math.round(base * 100_000);
  if (unit === "cr" || unit === "crore") return Math.round(base * 10_000_000);
  return Math.round(base);
}

const MONTHS: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

function utcToday(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

function safeUtcDate(year: number, month: number, day: number): Date | null {
  if (!Number.isInteger(year) || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date;
}

/**
 * Flexible date parser for chat answers: "15 Jan", "15/03/2027", "2027-03-15",
 * "next month", "tomorrow", "in 2 weeks". Returns a UTC midnight date.
 */
export function parseFlexibleDate(input: string): Date | null {
  const text = input.trim().toLowerCase();
  if (!text) return null;
  const today = utcToday();

  if (text === "today" || text === "aaj") return today;
  if (text === "tomorrow" || text === "kal") {
    const next = new Date(today);
    next.setUTCDate(next.getUTCDate() + 1);
    return next;
  }
  if (text === "day after tomorrow") {
    const next = new Date(today);
    next.setUTCDate(next.getUTCDate() + 2);
    return next;
  }
  const relative = text.match(/^(?:in\s+)?(\d+)\s*(day|week|month)s?$/);
  if (relative) {
    const amount = Number(relative[1]);
    const unit = relative[2];
    const next = new Date(today);
    if (unit === "day") next.setUTCDate(next.getUTCDate() + amount);
    if (unit === "week") next.setUTCDate(next.getUTCDate() + amount * 7);
    if (unit === "month") next.setUTCMonth(next.getUTCMonth() + amount);
    return next;
  }
  if (text === "next week" || text === "next month") {
    const next = new Date(today);
    if (text === "next week") next.setUTCDate(next.getUTCDate() + 7);
    else next.setUTCMonth(next.getUTCMonth() + 1);
    return next;
  }

  // YYYY-MM-DD
  let match = text.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (match) return safeUtcDate(Number(match[1]), Number(match[2]), Number(match[3]));

  // DD/MM/YYYY (Indian day-first; falls back to month-first when day > 12)
  match = text.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/);
  if (match) {
    let day = Number(match[1]);
    let month = Number(match[2]);
    let year = Number(match[3]);
    if (year < 100) year += 2000;
    if (day > 12 && month > 12) return null;
    if (month > 12 && day <= 12) {
      const swap = day;
      day = month;
      month = swap;
    }
    return safeUtcDate(year, month, day);
  }

  // 15 Jan 2027 / 15 Jan / 15th January
  match = text.match(/^(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]+)\.?(?:\s+(\d{4}))?$/);
  if (match) {
    const day = Number(match[1]);
    const month = MONTHS[match[2]!];
    if (!month) return null;
    if (match[3]) return safeUtcDate(Number(match[3]), month, day);
    let candidate = safeUtcDate(today.getUTCFullYear(), month, day);
    if (candidate && candidate.getTime() < today.getTime()) {
      candidate = safeUtcDate(today.getUTCFullYear() + 1, month, day);
    }
    return candidate;
  }

  // Jan 15, 2027 / January 15
  match = text.match(/^([a-z]+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:\s*,?\s*(\d{4}))?$/);
  if (match) {
    const month = MONTHS[match[1]!];
    const day = Number(match[2]);
    if (!month) return null;
    if (match[3]) return safeUtcDate(Number(match[3]), month, day);
    let candidate = safeUtcDate(today.getUTCFullYear(), month, day);
    if (candidate && candidate.getTime() < today.getTime()) {
      candidate = safeUtcDate(today.getUTCFullYear() + 1, month, day);
    }
    return candidate;
  }

  return null;
}

export function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function validationError(validation: string | undefined, raw: string): string | null {
  const text = cleanText(raw);
  if (!text) return "Please send an answer so I can continue.";
  switch ((validation || "text").toLowerCase()) {
    case "number":
    case "amount":
      return parseNumber(text) === null
        ? "Please enter a valid number, for example 2 or 50000."
        : null;
    case "date":
      return parseFlexibleDate(text) === null
        ? "Please enter a valid date, for example 15 Jan, 15/03/2027 or next month."
        : null;
    case "email":
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)
        ? null
        : "Please enter a valid email address, for example name@example.com.";
    case "phone": {
      const digits = text.replace(/\D/g, "");
      return digits.length >= 8 && digits.length <= 15
        ? null
        : "Please enter a valid phone number with country code, for example +91 98765 43210.";
    }
    case "name":
      return text.length >= 2 ? null : "Please enter a valid name.";
    default:
      return null;
  }
}

/* ------------------------------------------------------------------ *
 * Placeholders and conditions
 * ------------------------------------------------------------------ */

function buildContext(
  answers: CapturedAnswer[],
  contact?: FlowContact | null,
): Record<string, string> {
  const ctx: Record<string, string> = {};
  for (const answer of answers) {
    const key = (answer.field ?? "").toLowerCase();
    if (key && answer.answer) ctx[key] = answer.answer;
  }
  const get = (field: string) => ctx[field] ?? "";
  const name = get("name") || cleanText(contact?.name, 120) || "there";
  const email = get("email") || cleanText(contact?.email, 160);
  const phone = get("phone") || cleanText(contact?.phone, 40);
  const destination = get("destination");
  const adults = parseNumber(get("adults"));
  const children = parseNumber(get("children"));
  const computedPax =
    parseNumber(get("pax")) ??
    (adults !== null || children !== null ? (adults ?? 0) + (children ?? 0) : null);
  const pax = computedPax !== null ? String(computedPax) : get("pax");
  const budget = get("budget");
  const startDate = get("tripstartdate") || get("traveldate");
  const endDate = get("tripenddate") || get("traveldate");
  const travelerType = get("travelertype");

  ctx["name"] = name;
  ctx["email"] = email;
  ctx["phone"] = phone;
  ctx["destination"] = destination;
  ctx["pax"] = pax;
  if (computedPax !== null) ctx["pax"] = String(computedPax);
  ctx["lead.name"] = name;
  ctx["lead.email"] = email;
  ctx["lead.phone"] = phone;
  ctx["lead.destination"] = destination;
  ctx["trip.destination"] = destination || "your destination";
  ctx["trip.startdate"] = startDate;
  ctx["trip.enddate"] = endDate;
  ctx["trip.pax"] = pax || "your group";
  ctx["trip.budget"] = budget;
  ctx["trip.travelertype"] = travelerType || "trip";
  ctx["travelertype"] = travelerType || "trip";
  return ctx;
}

export function interpolate(text: string, ctx: Record<string, string>): string {
  return cleanText(text)
    .replace(/\{\{\s*([a-zA-Z0-9_.]+)\s*\}\}/g, (_match, key: string) => {
      const value = ctx[key.toLowerCase()];
      return value === undefined ? "" : value;
    })
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function conditionValue(field: string, ctx: Record<string, string>): string {
  const key = field.toLowerCase();
  return ctx[key] ?? ctx[`trip.${key}`] ?? ctx[`lead.${key}`] ?? "";
}

function evaluateCondition(step: FlowStep, ctx: Record<string, string>): boolean {
  const actual = conditionValue(step.field ?? "", ctx).trim().toLowerCase();
  const expected = cleanText(step.text, 200).trim().toLowerCase();
  switch ((step.validation ?? "equals").toLowerCase()) {
    case "exists":
      return actual.length > 0;
    case "equals":
      return actual === expected;
    case "not_equals":
      return actual !== expected;
    case "contains":
      return actual.includes(expected);
    case "greater_than":
    case "less_than": {
      const left = parseNumber(actual);
      const right = parseNumber(expected);
      if (left === null || right === null) return false;
      return step.validation === "greater_than" ? left > right : left < right;
    }
    default:
      return false;
  }
}

/* ------------------------------------------------------------------ *
 * Sending messages
 * ------------------------------------------------------------------ */

async function sendStepMessage(input: {
  organizationId: string;
  conversationId: string;
  phone: string;
  flowId: string;
  flowName: string;
  step: FlowStep;
  stepIndex: number;
  body: string;
  interactive?: WhatsAppInteractive;
}): Promise<void> {
  const delivery = await sendWhatsApp({
    organizationId: input.organizationId,
    to: input.phone,
    body: input.body,
    ...(input.interactive ? { interactive: input.interactive } : {}),
    template: "bot-flow",
    relatedReference: input.flowId,
  });

  const message = await prisma.message.create({
    data: {
      conversationId: input.conversationId,
      direction: "out",
      channel: "WhatsApp",
      body: input.body,
      sentByName: "Automation",
      meta: JSON.stringify({
        botFlowId: input.flowId,
        botFlowName: input.flowName,
        botStepId: input.step.id,
        botStepIndex: input.stepIndex,
        botStepType: input.step.type,
        interactive: input.interactive?.type ?? null,
        providerRef: delivery.providerRef ?? null,
        delivery: delivery.status,
      }),
    },
  });

  await prisma.conversation.update({
    where: { id: input.conversationId },
    data: { lastMessageAt: new Date() },
  });

  emitToOrg(input.organizationId, "message:new", {
    id: message.id,
    conversationId: input.conversationId,
    direction: "out",
    channel: "WhatsApp",
    body: input.body,
    sentBy: "Automation",
    createdAt: message.createdAt.toISOString(),
    delivery: delivery.status,
    meta: {
      botFlowId: input.flowId,
      botStepId: input.step.id,
      botStepType: input.step.type,
      interactive: input.interactive?.type ?? null,
      delivery: delivery.status,
    },
  });
}

function choiceText(step: FlowStep, body: string): string {
  const options = step.options ?? [];
  if (step.type === "quick_replies") return body;
  if (!options.length) return body;
  return `${body}\n\n${options.map((option, index) => `${index + 1}. ${option.label}`).join("\n")}`;
}

async function sendChoiceStep(input: {
  organizationId: string;
  conversationId: string;
  phone: string;
  flow: FlowRow;
  steps: FlowStep[];
  step: FlowStep;
  stepIndex: number;
  answers: CapturedAnswer[];
  contact: FlowContact;
}): Promise<void> {
  const options = input.step.options ?? [];
  const ctx = buildContext(input.answers, input.contact);
  const bodyText = interpolate(input.step.text ?? "", ctx);
  const formatted = choiceText(input.step, bodyText);
  const interactive: WhatsAppInteractive =
    input.step.type === "quick_replies"
      ? {
          type: "buttons",
          body: bodyText,
          buttons: options.map((option, index) => ({
            id: `bf:${input.step.id}:${index}`,
            title: option.label,
          })),
        }
      : {
          type: "list",
          body: bodyText,
          buttonText:
            cleanText(input.step.meta?.["buttonText"], 20) || "Select one",
          options: options.map((option, index) => ({
            id: `bf:${input.step.id}:${index}`,
            title: option.label,
            ...(option.description ? { description: option.description } : {}),
          })),
        };
  await sendStepMessage({
    organizationId: input.organizationId,
    conversationId: input.conversationId,
    phone: input.phone,
    flowId: input.flow.id,
    flowName: input.flow.name,
    step: input.step,
    stepIndex: input.stepIndex,
    body: formatted,
    interactive,
  });
}

function resolveNext(
  steps: FlowStep[],
  index: number,
  step: FlowStep,
  branchKey?: string | null,
): number {
  if (branchKey !== undefined && branchKey !== null) {
    const targetId = step.branches?.[branchKey];
    if (targetId) {
      const found = steps.findIndex((candidate) => candidate.id === targetId);
      if (found >= 0) return found;
    }
    // A branch without an edge ends the flow instead of falling into an
    // unrelated step.
    if (step.branches && step.branches[branchKey] === undefined) return -1;
  }
  if (step.next === null) return -1;
  if (step.next) {
    const found = steps.findIndex((candidate) => candidate.id === step.next);
    if (found >= 0) return found;
  }
  return index + 1;
}

/**
 * Walks forward from `startIndex`, sending messages/questions until the flow
 * needs an answer, a human (handoff), a delay, or ends.
 */
async function advanceFlow(input: {
  organizationId: string;
  conversationId: string;
  phone: string;
  contact: FlowContact;
  flow: FlowRow;
  steps: FlowStep[];
  startIndex: number;
  answers: CapturedAnswer[];
}): Promise<void> {
  let index = input.startIndex;

  for (let guard = 0; guard < MAX_STEPS_PER_TURN; guard += 1) {
    if (index < 0 || index >= input.steps.length) {
      await finishFlow({
        organizationId: input.organizationId,
        conversationId: input.conversationId,
        contact: input.contact,
        flow: input.flow,
        answers: input.answers,
      });
      return;
    }

    const step = input.steps[index];
    if (!step) {
      await finishFlow({
        organizationId: input.organizationId,
        conversationId: input.conversationId,
        contact: input.contact,
        flow: input.flow,
        answers: input.answers,
      });
      return;
    }

    const ctx = buildContext(input.answers, input.contact);

    if (step.type === "condition") {
      const passed = evaluateCondition(step, ctx);
      index = resolveNext(input.steps, index, step, passed ? "true" : "false");
      continue;
    }

    if (step.type === "message") {
      const body = interpolate(step.text ?? "", ctx);
      if (body) {
        await sendStepMessage({
          organizationId: input.organizationId,
          conversationId: input.conversationId,
          phone: input.phone,
          flowId: input.flow.id,
          flowName: input.flow.name,
          step,
          stepIndex: index,
          body,
        });
      }
      index = resolveNext(input.steps, index, step);
      continue;
    }

    if (step.type === "question") {
      const body = interpolate(step.text ?? "", ctx) || cleanText(step.text);
      if (body) {
        await sendStepMessage({
          organizationId: input.organizationId,
          conversationId: input.conversationId,
          phone: input.phone,
          flowId: input.flow.id,
          flowName: input.flow.name,
          step,
          stepIndex: index,
          body,
        });
      }
      await prisma.botFlowSession.update({
        where: { conversationId: input.conversationId },
        data: {
          stepId: step.id,
          stepIndex: index,
          answers: stringifyJson(input.answers),
          status: "Active",
        },
      });
      return;
    }

    if (step.type === "quick_replies" || step.type === "list_menu") {
      await sendChoiceStep({
        organizationId: input.organizationId,
        conversationId: input.conversationId,
        phone: input.phone,
        flow: input.flow,
        steps: input.steps,
        step,
        stepIndex: index,
        answers: input.answers,
        contact: input.contact,
      });
      await prisma.botFlowSession.update({
        where: { conversationId: input.conversationId },
        data: {
          stepId: step.id,
          stepIndex: index,
          answers: stringifyJson(input.answers),
          status: "Active",
        },
      });
      return;
    }

    if (step.type === "handoff") {
      const body = interpolate(step.text ?? "", ctx);
      if (body) {
        await sendStepMessage({
          organizationId: input.organizationId,
          conversationId: input.conversationId,
          phone: input.phone,
          flowId: input.flow.id,
          flowName: input.flow.name,
          step,
          stepIndex: index,
          body,
        });
      }
      await prisma.botFlowSession.update({
        where: { conversationId: input.conversationId },
        data: {
          stepId: step.id,
          stepIndex: index,
          answers: stringifyJson(input.answers),
          status: "Handoff",
        },
      });
      await createNotification({
        organizationId: input.organizationId,
        title: `WhatsApp flow "${input.flow.name}" needs a human`,
        body: `${input.phone || "A customer"} reached a handoff step. Open the conversation and take over.`,
        moduleId: "inbox",
        recordId: input.conversationId,
        level: "warning",
      }).catch(() => undefined);
      // A handoff ends the automated part of the chat, but the answers captured
      // so far are still a real enquiry. Create/link the lead so the agent who
      // takes over sees the full context instead of a blank conversation.
      await finishFlow({
        organizationId: input.organizationId,
        conversationId: input.conversationId,
        contact: input.contact,
        flow: input.flow,
        answers: input.answers,
        finalStatus: "Handoff",
        notify: false,
      }).catch(() => undefined);
      return;
    }

    if (step.type === "tag") {
      if (step.tag) {
        input.answers.push({ stepId: step.id, question: "Tag", answer: step.tag });
      }
      index = resolveNext(input.steps, index, step);
      continue;
    }

    if (step.type === "document") {
      let synced: { leadId: string | null; data: LeadData } | null = null;
      try {
        synced = await syncLead({
          organizationId: input.organizationId,
          conversationId: input.conversationId,
          contact: input.contact,
          flow: input.flow,
          answers: input.answers,
        });
      } catch (error) {
        console.error("WhatsApp document lead sync failed", error);
      }
      const leadId = synced?.leadId ?? null;
      if (leadId) {
        await prisma.conversation
          .update({ where: { id: input.conversationId }, data: { recordId: leadId } })
          .catch(() => undefined);
      }
      const data = synced?.data;
      await generateAndSendWhatsAppDocument({
        organizationId: input.organizationId,
        conversationId: input.conversationId,
        phone: input.phone,
        flowId: input.flow.id,
        flowName: input.flow.name,
        stepId: step.id,
        stepIndex: index,
        documentType: step.documentType ?? "quotation",
        caption: interpolate(step.text ?? "", ctx),
        answers: input.answers,
        lead: {
          id: leadId,
          name: data?.name || ctx["name"] || cleanText(input.contact.name, 120) || "",
          email: data?.email || ctx["email"] || cleanText(input.contact.email, 160) || "",
          phone: data?.phone || ctx["phone"] || cleanText(input.contact.phone, 40) || input.phone,
          destination: data?.destination || ctx["destination"] || "",
          pax: data?.pax ?? parseNumber(ctx["pax"]),
          adults: data?.adults ?? parseNumber(ctx["adults"]),
          children: data?.children ?? parseNumber(ctx["children"]),
          budget: data?.budget ?? parseNumber(ctx["trip.budget"]),
          startDate: data?.startDate || ctx["trip.startdate"] || "",
          endDate: data?.endDate || ctx["trip.enddate"] || "",
          travelerType: data?.travelerType || ctx["travelertype"] || "",
        },
      }).catch((error) => {
        console.error("WhatsApp document step failed", error);
      });
      index = resolveNext(input.steps, index, step);
      continue;
    }

    // Persist the delay step. The elected scheduler resumes it after the
    // configured interval; an inbound message cannot accidentally skip it.
    await prisma.botFlowSession.update({
      where: { conversationId: input.conversationId },
      data: {
        stepId: step.id,
        stepIndex: index,
        answers: stringifyJson(input.answers),
        status: "Active",
      },
    });
    return;
  }
}

/* ------------------------------------------------------------------ *
 * Lead capture
 * ------------------------------------------------------------------ */

/** Returns the customer's choice index for a button/list reply, or -1. */
function resolveChoice(step: FlowStep, text: string, replyId?: string): number {
  const options = step.options ?? [];
  if (!options.length) return -1;
  if (replyId) {
    const match = /^bf:([^:]+):(\d+)$/.exec(replyId.trim());
    if (match && match[1] === step.id) {
      const index = Number(match[2]);
      if (Number.isInteger(index) && index >= 0 && index < options.length) return index;
    }
  }
  const answer = cleanText(text).toLowerCase();
  const numeric = Number(answer);
  if (Number.isInteger(numeric) && numeric >= 1 && numeric <= options.length) {
    return numeric - 1;
  }
  const byLabel = options.findIndex(
    (option) =>
      option.label.toLowerCase() === answer || option.value.toLowerCase() === answer,
  );
  if (byLabel >= 0) return byLabel;
  // Fall back to the reply id sent with a text-style button payload, or the
  // option keyword contained in a short reply.
  if (replyId && matchStepId(replyId, step.id)) return numericIndex(replyId, options.length);
  return -1;
}

function matchStepId(replyId: string, stepId: string): boolean {
  return replyId.startsWith(`bf:${stepId}:`);
}
function numericIndex(replyId: string, length: number): number {
  const parts = replyId.split(":");
  const index = Number(parts[parts.length - 1]);
  return Number.isInteger(index) && index >= 0 && index < length ? index : -1;
}

function answerByField(answers: CapturedAnswer[], ...fields: string[]): CapturedAnswer | undefined {
  const wanted = new Set(fields.map((field) => field.toLowerCase()));
  for (let index = answers.length - 1; index >= 0; index -= 1) {
    const answer = answers[index]!;
    if (answer.field && wanted.has(answer.field.toLowerCase())) return answer;
  }
  return undefined;
}

function firstAnswer(answers: CapturedAnswer[], patterns: RegExp[]): CapturedAnswer | undefined {
  return answers.find(
    (answer) =>
      answer.question !== "Tag" &&
      patterns.some((pattern) => pattern.test(answer.question)),
  );
}

function leadNotes(flowName: string, answers: CapturedAnswer[]): string {
  const lines = answers
    .filter((answer) => answer.question !== "Tag")
    .map((answer) => `• ${answer.question}: ${answer.answer}`);
  const tags = answers
    .filter((answer) => answer.question === "Tag" && answer.answer)
    .map((answer) => answer.answer);
  return [
    `Captured by WhatsApp flow "${flowName}".`,
    tags.length ? `Tags: ${tags.join(", ")}` : "",
    ...lines,
  ]
    .filter(Boolean)
    .join("\n")
    .slice(0, 4000);
}

type LeadData = {
  name: string;
  email: string;
  phone: string;
  destination: string;
  source: string;
  pax: number | null;
  adults: number | null;
  children: number | null;
  budget: number | null;
  budgetRaw: string;
  startDate: string;
  endDate: string;
  travelerType: string;
  tags: string[];
  flowExtra: Record<string, unknown>;
  notes: string;
};

function extractLeadData(
  flowName: string,
  answers: CapturedAnswer[],
  contact: FlowContact,
): LeadData {
  const nameAnswer =
    answerByField(answers, "name") ??
    firstAnswer(answers, [/your name/i, /\bname\b/i, /call you/i]);
  const emailAnswer = answerByField(answers, "email") ?? firstAnswer(answers, [/e-?mail/i]);
  const destinationAnswer =
    answerByField(answers, "destination") ??
    firstAnswer(answers, [/destination/i, /\bcity\b/i, /\bwhere\b/i, /\bplace\b/i, /travel to/i]);
  const paxAnswer =
    answerByField(answers, "pax", "travellers", "travellers") ??
    firstAnswer(answers, [/travell?er/i, /\bpax\b/i, /\bpeople\b/i, /\badult/i, /how many/i]);
  const adultsAnswer = answerByField(answers, "adults");
  const childrenAnswer = answerByField(answers, "children");
  const budgetAnswer =
    answerByField(answers, "budget") ??
    firstAnswer(answers, [/budget/i, /\bprice\b/i, /spend/i, /\bcost\b/i]);
  const startAnswer =
    answerByField(answers, "tripStartDate", "travelDate") ??
    firstAnswer(answers, [/start date/i, /departure/i, /travel date/i, /\bwhen\b/i, /\bdate\b/i]);
  const endAnswer = answerByField(answers, "tripEndDate");
  const travelerTypeAnswer = answerByField(answers, "travelerType");
  const sourceAnswer = answerByField(answers, "source");

  const adults = parseNumber(adultsAnswer?.answer);
  const children = parseNumber(childrenAnswer?.answer);
  let pax = parseNumber(paxAnswer?.answer);
  if (pax === null && (adults !== null || children !== null)) {
    pax = (adults ?? 0) + (children ?? 0);
  }
  const budgetRaw = cleanText(budgetAnswer?.answer, 80);
  const budget = parseNumber(budgetRaw);

  const parseDate = (raw: string | undefined): string => {
    if (!raw) return "";
    const parsed = parseFlexibleDate(raw);
    return parsed ? toIsoDate(parsed) : "";
  };
  const startDate = parseDate(startAnswer?.answer);
  const endDate = parseDate(endAnswer?.answer);

  const tagNames = Array.from(
    new Set(
      answers
        .filter((answer) => answer.question === "Tag")
        .map((answer) => cleanText(answer.answer, 60))
        .filter(Boolean),
    ),
  );

  const flowExtra: Record<string, unknown> = {};
  const put = (key: string, value: unknown) => {
    if (value !== "" && value !== null && value !== undefined) flowExtra[key] = value;
  };
  put("adults", adults);
  put("children", children);
  put("travelerType", cleanText(travelerTypeAnswer?.answer, 60));
  put("tripStartDate", startDate);
  put("tripEndDate", endDate);
  put("budgetRaw", budgetRaw);
  // Any other custom field answers are kept as extra keys too.
  for (const answer of answers) {
    const field = (answer.field ?? "").toLowerCase();
    if (!field || KNOWN_FIELDS.has(field)) continue;
    put(field, cleanText(answer.answer, 500));
  }

  return {
    name:
      cleanText(nameAnswer?.answer, 120) ||
      cleanText(contact.name, 120) ||
      cleanText(contact.phone, 40) ||
      "WhatsApp lead",
    email: cleanText(emailAnswer?.answer, 160) || cleanText(contact.email, 160),
    phone: cleanText(contact.phone, 40) || cleanText(answerByField(answers, "phone")?.answer, 40),
    destination: cleanText(destinationAnswer?.answer, 120),
    source: cleanText(sourceAnswer?.answer, 80) || "WhatsApp",
    pax,
    adults,
    children,
    budget,
    budgetRaw,
    startDate,
    endDate,
    travelerType: cleanText(travelerTypeAnswer?.answer, 60),
    tags: tagNames,
    flowExtra,
    notes: leadNotes(flowName, answers),
  };
}

/**
 * A finished flow becomes a lead. Called after every captured answer too, so
 * an agent sees the lead even if the customer stops replying half-way.
 *
 * If the same phone (or the session's existing lead) already has a lead, the
 * flow enriches that row instead of creating a duplicate.
 */
async function syncLead(input: {
  organizationId: string;
  conversationId: string;
  contact: FlowContact;
  flow: FlowRow;
  answers: CapturedAnswer[];
}): Promise<{ leadId: string | null; data: LeadData }> {
  const data = extractLeadData(input.flow.name, input.answers, input.contact);
  const session = await prisma.botFlowSession.findUnique({
    where: { conversationId: input.conversationId },
    select: { leadId: true },
  });

  let existing = session?.leadId
    ? await prisma.record.findFirst({
        where: {
          id: session.leadId,
          organizationId: input.organizationId,
          moduleId: "leads",
          deletedAt: null,
        },
      })
    : null;

  if (!existing) {
    const digits = data.phone.replace(/\D/g, "").slice(-10);
    if (digits.length >= 10) {
      existing = await prisma.record.findFirst({
        where: {
          organizationId: input.organizationId,
          moduleId: "leads",
          deletedAt: null,
          phone: { contains: digits },
        },
        orderBy: { createdAt: "desc" },
      });
    }
  }

  const flowExtra: Record<string, unknown> = {
    botFlowId: input.flow.id,
    botFlowName: input.flow.name,
    capturedAnswers: input.answers,
    ...data.flowExtra,
  };

  let leadId = existing?.id ?? null;

  if (existing) {
    const existingExtra = parseJson<Record<string, unknown>>(existing.extra, {});
    const baseNotes =
      typeof existingExtra["__botBaseNotes"] === "string"
        ? (existingExtra["__botBaseNotes"] as string)
        : existing.notes || "";
    const mergedNotes = [baseNotes, data.notes].filter(Boolean).join("\n\n").slice(0, 8000);
    const existingTags = Array.isArray(existingExtra["tags"])
      ? (existingExtra["tags"] as unknown[]).filter(
          (tag): tag is string => typeof tag === "string",
        )
      : [];
    const mergedTags = Array.from(new Set([...existingTags, ...data.tags]));
    const updated = await prisma.record.update({
      where: { id: existing.id },
      data: {
        name: data.name && data.name !== "WhatsApp lead" ? data.name : existing.name || data.name,
        email: data.email || existing.email,
        destination: data.destination || existing.destination,
        pax: data.pax ?? existing.pax,
        amount: data.budget !== null ? data.budget : existing.amount,
        date: data.startDate || existing.date,
        phone: existing.phone || data.phone,
        source: existing.source || data.source,
        notes: mergedNotes,
        // A re-engaged lost lead is an enquiry again.
        status: existing.status === "Lost" ? "New" : existing.status,
        extra: stringifyJson({
          ...existingExtra,
          ...flowExtra,
          __botBaseNotes: baseNotes,
          ...(mergedTags.length ? { tags: mergedTags } : {}),
        }),
      },
    });
    leadId = updated.id;
  } else {
    const leadModule = MODULES.find((module) => module.id === "leads");
    if (!leadModule) return { leadId: null, data };
    const reference = await nextReference(input.organizationId, leadModule);
    const created = await prisma.record.create({
      data: {
        organizationId: input.organizationId,
        moduleId: "leads",
        tab: "All leads",
        reference,
        name: data.name,
        detail: "WhatsApp qualification flow",
        destination: data.destination,
        date: data.startDate || new Date().toISOString().slice(0, 10),
        amount: data.budget ?? 0,
        status: "New",
        stage: "Warm",
        pax: data.pax ?? null,
        email: data.email,
        phone: data.phone,
        source: data.source,
        notes: data.notes,
        extra: stringifyJson({
          ...flowExtra,
          __botBaseNotes: "",
          ...(data.tags.length ? { tags: data.tags } : {}),
        }),
        meta: stringifyJson({ source: "whatsapp-flow", flowId: input.flow.id }),
      },
    });
    leadId = created.id;
    // A lead qualified by the chatbot is a new lead for automation purposes.
    await fireWorkflows({
      organizationId: input.organizationId,
      moduleId: "leads",
      recordId: created.id,
      event: "record.created",
      eventKey: `whatsapp-flow:${created.id}`,
    }).catch(() => undefined);
  }

  await prisma.botFlowSession.update({
    where: { conversationId: input.conversationId },
    data: { leadId },
  });
  return { leadId, data };
}

async function finishFlow(input: {
  organizationId: string;
  conversationId: string;
  contact: FlowContact;
  flow: FlowRow;
  answers: CapturedAnswer[];
  /** Handoff still creates a lead; it just marks the session differently. */
  finalStatus?: "Completed" | "Handoff";
  notify?: boolean;
}): Promise<string | null> {
  const conversation = await prisma.conversation.findFirst({
    where: { id: input.conversationId, organizationId: input.organizationId },
    select: { id: true, contactName: true, contactPhone: true, contactEmail: true },
  });
  if (!conversation) return null;

  let synced: { leadId: string | null; data: LeadData } | null = null;
  try {
    synced = await syncLead({
      organizationId: input.organizationId,
      conversationId: input.conversationId,
      contact: input.contact,
      flow: input.flow,
      answers: input.answers,
    });
  } catch (error) {
    console.error("WhatsApp flow lead sync failed", error);
  }
  const leadId = synced?.leadId ?? null;
  const data = synced?.data;

  const sideEffects: Array<Promise<unknown>> = [
    prisma.botFlowSession.update({
      where: { conversationId: input.conversationId },
      data: {
        status: input.finalStatus ?? "Completed",
        stepId: "",
        answers: stringifyJson(input.answers),
        ...(leadId ? { leadId } : {}),
      },
    }),
    prisma.conversation.update({
      where: { id: input.conversationId },
      data: { ...(leadId ? { recordId: leadId } : {}), status: "Open" },
    }),
  ];
  if (input.notify !== false && leadId) {
    sideEffects.push(
      createNotification({
        organizationId: input.organizationId,
        title: `New lead from WhatsApp flow "${input.flow.name}"`,
        body: `${data?.name ?? conversation.contactName}${data?.destination ? ` · ${data.destination}` : ""}${data?.pax ? ` · ${data.pax} travellers` : ""}`,
        moduleId: "leads",
        recordId: leadId,
        level: "success",
      }).catch(() => undefined),
    );
  }
  await Promise.all(sideEffects);

  emitToOrg(input.organizationId, "conversation:updated", {
    id: input.conversationId,
    status: "Open",
    lastMessageAt: new Date().toISOString(),
    ...(leadId ? { recordId: leadId } : {}),
  });

  return leadId;
}

/* ------------------------------------------------------------------ *
 * Inbound entry point
 * ------------------------------------------------------------------ */

/**
 * Entry point used by the WhatsApp webhook.
 *
 * Starts a flow for a new conversation, or continues the active one. Safe to
 * call for every inbound message: it does nothing when no flow matches.
 */
export async function handleInboundFlow(input: {
  organizationId: string;
  conversationId: string;
  phone: string;
  text: string;
  /** WhatsApp interactive reply id (`bf:<step>:<index>`) when tapped. */
  replyId?: string;
}): Promise<void> {
  const conversation = await prisma.conversation.findFirst({
    where: { id: input.conversationId, organizationId: input.organizationId },
    select: {
      id: true,
      status: true,
      contactName: true,
      contactPhone: true,
      contactEmail: true,
    },
  });
  if (!conversation || conversation.status === "Blocked") return;
  if (!input.text.trim() && !input.replyId) return;
  const contact: FlowContact = {
    name: conversation.contactName,
    email: conversation.contactEmail,
    phone: input.phone || conversation.contactPhone,
  };

  const session = await prisma.botFlowSession.findUnique({
    where: { conversationId: input.conversationId },
  });

  // A scheduler may currently own this session while a delayed send resumes.
  // Never let a concurrently arriving webhook reset that in-flight state.
  if (session?.status === "Running") return;

  // Continue an in-flight conversation.
  if (session && session.status === "Active") {
    const flow = await prisma.botFlow.findFirst({
      where: { id: session.flowId, organizationId: input.organizationId, isActive: true },
      select: { id: true, name: true, trigger: true, steps: true },
    });
    if (!flow) {
      await prisma.botFlowSession.update({
        where: { id: session.id },
        data: { status: "Stopped" },
      });
      return;
    }

    const steps = parseFlowSteps(flow.steps);
    const current = steps[session.stepIndex];
    const answers = parseCapturedAnswers(session.answers);

    if (!current) {
      await finishFlow({
        organizationId: input.organizationId,
        conversationId: input.conversationId,
        contact,
        flow,
        answers,
      });
      return;
    }

    // A delay is owned by the scheduler. Customer replies during the wait do
    // not skip it or reset its clock.
    if (current.type === "delay") return;

    if (current.type === "condition") {
      await advanceFlow({
        organizationId: input.organizationId,
        conversationId: input.conversationId,
        phone: input.phone,
        contact,
        flow,
        steps,
        startIndex: session.stepIndex,
        answers,
      });
      return;
    }

    if (current.type === "question") {
      const ctx = buildContext(answers, contact);
      const questionText = interpolate(current.text ?? "", ctx) || cleanText(current.text);
      const error = validationError(current.validation, input.text);
      if (error) {
        // Keep the customer on the same step and explain what is wrong.
        await sendStepMessage({
          organizationId: input.organizationId,
          conversationId: input.conversationId,
          phone: input.phone,
          flowId: flow.id,
          flowName: flow.name,
          step: current,
          stepIndex: session.stepIndex,
          body: error,
        });
        if (questionText) {
          await sendStepMessage({
            organizationId: input.organizationId,
            conversationId: input.conversationId,
            phone: input.phone,
            flowId: flow.id,
            flowName: flow.name,
            step: current,
            stepIndex: session.stepIndex,
            body: questionText,
          });
        }
        return;
      }
      answers.push({
        stepId: current.id,
        question: questionText || `Step ${session.stepIndex + 1}`,
        answer: cleanText(input.text),
        ...(current.field ? { field: current.field } : {}),
      });
      await prisma.botFlowSession.update({
        where: { conversationId: input.conversationId },
        data: { answers: stringifyJson(answers) },
      });
      // Save progressively so the lead is visible even before the flow ends.
      if (current.field) {
        await syncLead({
          organizationId: input.organizationId,
          conversationId: input.conversationId,
          contact,
          flow,
          answers,
        }).catch((syncError) => console.error("WhatsApp partial lead sync failed", syncError));
      }
      await advanceFlow({
        organizationId: input.organizationId,
        conversationId: input.conversationId,
        phone: input.phone,
        contact,
        flow,
        steps,
        startIndex: resolveNext(steps, session.stepIndex, current),
        answers,
      });
      return;
    }

    if (current.type === "quick_replies" || current.type === "list_menu") {
      const options = current.options ?? [];
      const chosenIndex = resolveChoice(current, input.text, input.replyId);
      if (chosenIndex < 0) {
        await sendStepMessage({
          organizationId: input.organizationId,
          conversationId: input.conversationId,
          phone: input.phone,
          flowId: flow.id,
          flowName: flow.name,
          step: current,
          stepIndex: session.stepIndex,
          body: "Please choose one of the options.",
        });
        await sendChoiceStep({
          organizationId: input.organizationId,
          conversationId: input.conversationId,
          phone: input.phone,
          flow,
          steps,
          step: current,
          stepIndex: session.stepIndex,
          answers,
          contact,
        });
        return;
      }
      const chosen = options[chosenIndex]!;
      const ctx = buildContext(answers, contact);
      answers.push({
        stepId: current.id,
        question: interpolate(current.text ?? "", ctx) || `Step ${session.stepIndex + 1}`,
        answer: chosen.label,
        ...(current.field ? { field: current.field } : {}),
      });
      await prisma.botFlowSession.update({
        where: { conversationId: input.conversationId },
        data: { answers: stringifyJson(answers) },
      });
      if (current.field) {
        await syncLead({
          organizationId: input.organizationId,
          conversationId: input.conversationId,
          contact,
          flow,
          answers,
        }).catch((syncError) => console.error("WhatsApp partial lead sync failed", syncError));
      }
      await advanceFlow({
        organizationId: input.organizationId,
        conversationId: input.conversationId,
        phone: input.phone,
        contact,
        flow,
        steps,
        startIndex: resolveNext(steps, session.stepIndex, current, String(chosenIndex)),
        answers,
      });
      return;
    }

    await advanceFlow({
      organizationId: input.organizationId,
      conversationId: input.conversationId,
      phone: input.phone,
      contact,
      flow,
      steps,
      startIndex: session.stepIndex,
      answers,
    });
    return;
  }

  // Start a new flow when a keyword matches.
  const flows = await prisma.botFlow.findMany({
    where: {
      organizationId: input.organizationId,
      channel: "whatsapp",
      isActive: true,
    },
    orderBy: { updatedAt: "desc" },
    select: { id: true, name: true, trigger: true, steps: true },
  });

  let matched: { flow: FlowRow; keyword: string } | null = null;
  for (const flow of flows) {
    const keyword = matchedKeyword(flow.trigger, input.text);
    if (keyword && (!matched || keyword.length > matched.keyword.length)) {
      matched = { flow, keyword };
    }
  }
  if (!matched) return;

  const steps = parseFlowSteps(matched.flow.steps);
  if (!steps.length) return;

  await prisma.botFlowSession.upsert({
    where: { conversationId: input.conversationId },
    create: {
      organizationId: input.organizationId,
      conversationId: input.conversationId,
      flowId: matched.flow.id,
      stepId: "",
      stepIndex: 0,
      status: "Active",
      answers: "[]",
    },
    update: {
      flowId: matched.flow.id,
      stepId: "",
      stepIndex: 0,
      status: "Active",
      answers: "[]",
      leadId: null,
    },
  });
  await prisma.botFlow.update({
    where: { id: matched.flow.id },
    data: { runs: { increment: 1 } },
  });

  await advanceFlow({
    organizationId: input.organizationId,
    conversationId: input.conversationId,
    phone: input.phone,
    contact,
    flow: matched.flow,
    steps,
    startIndex: 0,
    answers: [],
  });
}

/** Run due flow delay steps. Atomic session claims prevent two app nodes from
 * sending the same scheduled message when scheduler leadership is mis-set. */
export async function runBotFlowDelays(now = new Date()): Promise<number> {
  const sessions = await prisma.botFlowSession.findMany({
    where: { status: { in: ["Active", "Running"] } },
    orderBy: { updatedAt: "asc" },
    take: 200,
    include: { flow: { select: { id: true, name: true, trigger: true, steps: true, isActive: true } } },
  });
  const conversations = await prisma.conversation.findMany({
    where: { id: { in: sessions.map((session) => session.conversationId) } },
    select: {
      id: true,
      status: true,
      contactPhone: true,
      contactName: true,
      contactEmail: true,
    },
  });
  const conversationById = new Map(conversations.map((conversation) => [conversation.id, conversation]));
  let resumed = 0;
  for (const session of sessions) {
    const conversation = conversationById.get(session.conversationId);
    if (!conversation) {
      await prisma.botFlowSession.updateMany({
        where: { id: session.id, status: { in: ["Active", "Running"] } },
        data: { status: "Stopped" },
      });
      continue;
    }
    const step = parseFlowSteps(session.flow.steps)[session.stepIndex];
    if (!step || step.type !== "delay") continue;
    if (!session.flow.isActive || conversation.status === "Blocked") {
      await prisma.botFlowSession.updateMany({
        where: { id: session.id, status: { in: ["Active", "Running"] } },
        data: { status: "Stopped" },
      });
      continue;
    }
    const delaySeconds = Math.max(0, Math.min(30 * 86_400, Math.floor(step.delaySeconds ?? 0)));
    const dueAt = new Date(session.updatedAt.getTime() + delaySeconds * 1000);
    // A crashed worker's claim can be reclaimed after five minutes.
    const claimable =
      session.status === "Active"
        ? now >= dueAt
        : now.getTime() - session.updatedAt.getTime() >= 5 * 60_000;
    if (!claimable) continue;
    const claimed = await prisma.botFlowSession.updateMany({
      where: { id: session.id, status: session.status, updatedAt: session.updatedAt },
      data: { status: "Running" },
    });
    if (claimed.count !== 1) continue;
    try {
      const steps = parseFlowSteps(session.flow.steps);
      await advanceFlow({
        organizationId: session.organizationId,
        conversationId: session.conversationId,
        phone: conversation.contactPhone ?? "",
        contact: {
          name: conversation.contactName,
          email: conversation.contactEmail,
          phone: conversation.contactPhone,
        },
        flow: session.flow,
        steps,
        startIndex: resolveNext(steps, session.stepIndex, step),
        answers: parseCapturedAnswers(session.answers),
      });
      resumed += 1;
    } catch (error) {
      // Retry after the same delay rather than spinning and flooding the
      // provider. Keep the session visible to the scheduler for recovery.
      await prisma.botFlowSession.updateMany({
        where: { id: session.id, status: "Running" },
        data: { status: "Active" },
      });
      throw error;
    }
  }
  return resumed;
}

let botFlowDelayTimer: ReturnType<typeof setInterval> | undefined;
export function startBotFlowDelayScheduler(): void {
  if (botFlowDelayTimer) return;
  const run = () =>
    void runBotFlowDelays().catch((error) => console.error("Bot flow delay scheduler failed", error));
  run();
  botFlowDelayTimer = setInterval(run, 15_000);
  botFlowDelayTimer.unref?.();
}
export function stopBotFlowDelayScheduler(): void {
  if (botFlowDelayTimer) clearInterval(botFlowDelayTimer);
  botFlowDelayTimer = undefined;
}

/** Re-runs a flow from the beginning for a conversation. */
export async function restartFlowForConversation(input: {
  organizationId: string;
  conversationId: string;
  flowId: string;
}): Promise<void> {
  const conversation = await prisma.conversation.findFirst({
    where: { id: input.conversationId, organizationId: input.organizationId },
  });
  if (!conversation) return;
  const flow = await prisma.botFlow.findFirst({
    where: { id: input.flowId, organizationId: input.organizationId, isActive: true },
    select: { id: true, name: true, trigger: true, steps: true },
  });
  if (!flow) return;
  const steps = parseFlowSteps(flow.steps);
  if (!steps.length) return;

  await prisma.botFlowSession.upsert({
    where: { conversationId: input.conversationId },
    create: {
      organizationId: input.organizationId,
      conversationId: input.conversationId,
      flowId: flow.id,
      stepId: "",
      stepIndex: 0,
      status: "Active",
      answers: "[]",
    },
    update: {
      flowId: flow.id,
      stepId: "",
      stepIndex: 0,
      status: "Active",
      answers: "[]",
      leadId: null,
    },
  });

  await advanceFlow({
    organizationId: input.organizationId,
    conversationId: input.conversationId,
    phone: conversation.contactPhone,
    contact: {
      name: conversation.contactName,
      email: conversation.contactEmail,
      phone: conversation.contactPhone,
    },
    flow,
    steps,
    startIndex: 0,
    answers: [],
  });
}

/** Exposed for tests/tools: compile a graph the same way saving does. */
export { compileBotGraph };
