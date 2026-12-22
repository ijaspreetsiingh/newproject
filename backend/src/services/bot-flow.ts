import { prisma } from "../lib/prisma";
import { parseJson, stringifyJson } from "../lib/utils";
import { emitToOrg } from "../lib/socket";
import { createNotification } from "./notifications";
import { nextReference } from "./records";
import { sendWhatsApp } from "./whatsapp";
import { MODULES } from "../domain/modules";

/**
 * WhatsApp chatbot runtime.
 *
 * The flow builder only stores a graph. This service is the part that actually
 * talks to a customer: it decides which flow (if any) a message belongs to,
 * keeps the current step in `BotFlowSession`, records every answer, and turns a
 * finished conversation into a real lead instead of a dead chat.
 *
 * Design notes:
 *  - State lives in the database, not in the last outbound message. An agent
 *    replying in between, a restart or a retried webhook no longer kills the
 *    flow.
 *  - Answers are stored against the question that asked them, so a lead's
 *    notes read like a conversation, not a bag of strings.
 *  - Sending is best effort: without WhatsApp credentials the message is
 *    queued (visible in the inbox) and the flow still advances, which is what
 *    a demo/test workspace needs.
 */

export type FlowStepType = "message" | "question" | "handoff" | "tag" | "delay";

export type FlowStep = {
  id: string;
  type: FlowStepType;
  text?: string;
  options?: string[];
  next?: string | null;
  delaySeconds?: number;
  tag?: string;
  meta?: Record<string, unknown>;
};

export type CapturedAnswer = {
  stepId: string;
  question: string;
  answer: string;
};

type FlowRow = {
  id: string;
  name: string;
  trigger: string;
  steps: string;
};

const MAX_STEPS_PER_TURN = 25;

const cleanText = (value: unknown, max = 2000) =>
  String(value ?? "")
    .replace(/\r\n/g, "\n")
    .trim()
    .slice(0, max);

/** Steps written by older builders did not always carry a `type`. */
export function parseFlowSteps(raw: string): FlowStep[] {
  const parsed = parseJson<unknown[]>(raw, []);
  return parsed
    .filter((step): step is Record<string, unknown> => Boolean(step) && typeof step === "object")
    .map((step, index) => {
      const type = String(step["type"] ?? "message");
      const safeType: FlowStepType = ["message", "question", "handoff", "tag", "delay"].includes(type)
        ? (type as FlowStepType)
        : "message";
      const options = Array.isArray(step["options"])
        ? (step["options"] as unknown[]).map((option) => cleanText(option, 200)).filter(Boolean)
        : [];
      return {
        id: cleanText(step["id"], 60) || String(index + 1),
        type: safeType,
        text: cleanText(step["text"]),
        ...(options.length ? { options } : {}),
        next:
          step["next"] === null
            ? null
            : step["next"] === undefined
              ? undefined
              : cleanText(step["next"], 60),
        ...(step["delaySeconds"] !== undefined
          ? { delaySeconds: Number(step["delaySeconds"]) || 0 }
          : {}),
        ...(step["tag"] ? { tag: cleanText(step["tag"], 60) } : {}),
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
    }))
    .filter((item) => item.answer);
}

/** The keyword that made a flow match, preferring the longest (most specific). */
function matchedKeyword(trigger: string, text: string): string | null {
  const words = trigger
    .split(",")
    .map((word) => word.trim().toLowerCase())
    .filter((word) => word.length >= 2);
  const lower = text.toLowerCase();
  let best: string | null = null;
  for (const word of words) {
    if (lower.includes(word) && (!best || word.length > best.length)) best = word;
  }
  return best;
}

function nextIndex(steps: FlowStep[], index: number, step: FlowStep): number {
  if (step.next === null) return -1;
  if (step.next) {
    const found = steps.findIndex((candidate) => candidate.id === step.next);
    if (found >= 0) return found;
  }
  return index + 1;
}

function stepBody(step: FlowStep): string {
  const text = cleanText(step.text);
  if (!text) return "";
  if (step.type !== "question" || !step.options?.length) return text;
  const choices = step.options.map((option, index) => `${index + 1}. ${option}`).join("\n");
  return `${text}\n\n${choices}`;
}

/** Turns "2" into the second option, so a lead note reads "Couple", not "2". */
function resolveAnswer(step: FlowStep | undefined, text: string): string {
  const answer = cleanText(text);
  if (!step?.options?.length) return answer;
  const index = Number(answer);
  if (Number.isInteger(index) && index >= 1 && index <= step.options.length) {
    return step.options[index - 1] ?? answer;
  }
  const byLabel = step.options.find((option) => option.toLowerCase() === answer.toLowerCase());
  return byLabel ?? answer;
}

async function sendStepMessage(input: {
  organizationId: string;
  conversationId: string;
  phone: string;
  flowId: string;
  flowName: string;
  step: FlowStep;
  stepIndex: number;
  body: string;
}): Promise<void> {
  const delivery = await sendWhatsApp({
    organizationId: input.organizationId,
    to: input.phone,
    body: input.body,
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
      delivery: delivery.status,
    },
  });
}

async function sendFlowMessage(
  organizationId: string,
  conversationId: string,
  phone: string,
  flow: FlowRow,
  step: FlowStep,
  stepIndex: number,
): Promise<boolean> {
  const body = stepBody(step);
  if (!body) return false;
  await sendStepMessage({
    organizationId,
    conversationId,
    phone,
    flowId: flow.id,
    flowName: flow.name,
    step,
    stepIndex,
    body,
  });
  return true;
}

/**
 * Walks forward from `startIndex`, sending messages/questions until the flow
 * needs an answer (question), a human (handoff), or ends.
 */
async function advanceFlow(input: {
  organizationId: string;
  conversationId: string;
  phone: string;
  flow: FlowRow;
  steps: FlowStep[];
  startIndex: number;
  answers: CapturedAnswer[];
}): Promise<void> {
  let index = input.startIndex;

  for (let guard = 0; guard < MAX_STEPS_PER_TURN; guard += 1) {
    if (index < 0 || index >= input.steps.length) {
      await finishFlow(input);
      return;
    }

    const step = input.steps[index];
    if (!step) {
      await finishFlow(input);
      return;
    }

    if (step.type === "message" || step.type === "question") {
      const sent = await sendFlowMessage(
        input.organizationId,
        input.conversationId,
        input.phone,
        input.flow,
        step,
        index,
      );
      if (step.type === "question") {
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
      index = sent ? nextIndex(input.steps, index, step) : nextIndex(input.steps, index, step);
      continue;
    }

    if (step.type === "handoff") {
      if (step.text?.trim()) {
        await sendFlowMessage(
          input.organizationId,
          input.conversationId,
          input.phone,
          input.flow,
          step,
          index,
        );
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
      index = nextIndex(input.steps, index, step);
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

function firstAnswer(
  answers: CapturedAnswer[],
  patterns: RegExp[],
): CapturedAnswer | undefined {
  return answers.find((answer) =>
    patterns.some((pattern) => pattern.test(answer.question)),
  );
}

function parseNumber(value: string | undefined): number | null {
  if (!value) return null;
  const match = value.replace(/,/g, "").match(/(\d+(?:\.\d+)?)\s*(k|lakh|lac|cr|crore)?/i);
  if (!match) return null;
  const base = Number(match[1]);
  if (!Number.isFinite(base)) return null;
  const unit = (match[2] ?? "").toLowerCase();
  if (unit === "k") return Math.round(base * 1_000);
  if (unit === "lakh" || unit === "lac") return Math.round(base * 100_000);
  if (unit === "cr" || unit === "crore") return Math.round(base * 10_000_000);
  return Math.round(base);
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

/**
 * A finished flow becomes a lead.
 *
 * If the same phone already has a lead, the flow enriches that row instead of
 * creating a duplicate. This is the difference between a demo and a CRM: two
 * conversations with one customer must not become two pipeline cards.
 */
async function finishFlow(input: {
  organizationId: string;
  conversationId: string;
  flow: FlowRow;
  answers: CapturedAnswer[];
  /** Handoff still creates a lead; it just marks the session differently. */
  finalStatus?: "Completed" | "Handoff";
  notify?: boolean;
}): Promise<string | null> {
  const conversation = await prisma.conversation.findFirst({
    where: { id: input.conversationId, organizationId: input.organizationId },
  });
  if (!conversation) return null;

  const nameAnswer = firstAnswer(input.answers, [/your name/i, /\bname\b/i, /call you/i]);
  const emailAnswer = firstAnswer(input.answers, [/e-?mail/i]);
  const destinationAnswer = firstAnswer(input.answers, [
    /destination/i,
    /\bcity\b/i,
    /\bwhere\b/i,
    /\bplace\b/i,
    /travel to/i,
    /going/i,
  ]);
  const paxAnswer = firstAnswer(input.answers, [
    /travell?er/i,
    /\bpax\b/i,
    /\bpeople\b/i,
    /\badult/i,
    /group size/i,
    /how many/i,
  ]);
  const budgetAnswer = firstAnswer(input.answers, [/budget/i, /\bprice\b/i, /spend/i, /\bcost\b/i]);
  const dateAnswer = firstAnswer(input.answers, [/date/i, /\bmonth\b/i, /\bwhen\b/i, /departure/i]);

  const name =
    cleanText(nameAnswer?.answer, 120) ||
    conversation.contactName ||
    conversation.contactPhone ||
    "WhatsApp lead";
  const email = cleanText(emailAnswer?.answer, 160) || conversation.contactEmail;
  const phone = conversation.contactPhone || "";
  const destination = cleanText(destinationAnswer?.answer, 120);
  const pax = parseNumber(paxAnswer?.answer);
  const budget = parseNumber(budgetAnswer?.answer);
  const notes = leadNotes(input.flow.name, input.answers);

  const digits = phone.replace(/\D/g, "").slice(-10);
  const existing =
    digits.length >= 10
      ? await prisma.record.findFirst({
          where: {
            organizationId: input.organizationId,
            moduleId: "leads",
            deletedAt: null,
            phone: { contains: digits },
          },
          orderBy: { createdAt: "desc" },
        })
      : null;

  const extra = {
    botFlowId: input.flow.id,
    botFlowName: input.flow.name,
    capturedAnswers: input.answers,
    ...(dateAnswer?.answer ? { travelDate: dateAnswer.answer } : {}),
    ...(budgetAnswer?.answer ? { budgetRaw: budgetAnswer.answer } : {}),
  };

  let leadId: string;
  if (existing) {
    const mergedNotes = existing.notes
      ? `${existing.notes}\n\n${notes}`.slice(0, 8000)
      : notes;
    const updated = await prisma.record.update({
      where: { id: existing.id },
      data: {
        name: existing.name || name,
        email: existing.email || email,
        destination: existing.destination || destination,
        pax: existing.pax ?? pax ?? null,
        amount: Number(existing.amount) > 0 ? existing.amount : (budget ?? 0),
        notes: mergedNotes,
        // A re-engaged lost lead is an enquiry again.
        status: existing.status === "Lost" ? "New" : existing.status,
        extra: stringifyJson({ ...parseJson<Record<string, unknown>>(existing.extra, {}), ...extra }),
      },
    });
    leadId = updated.id;
  } else {
    const leadModule = MODULES.find((module) => module.id === "leads");
    if (!leadModule) return null;
    const reference = await nextReference(input.organizationId, leadModule);
    const created = await prisma.record.create({
      data: {
        organizationId: input.organizationId,
        moduleId: "leads",
        tab: "All leads",
        reference,
        name,
        detail: "WhatsApp qualification flow",
        destination,
        date: new Date().toISOString().slice(0, 10),
        amount: budget ?? 0,
        status: "New",
        stage: "Warm",
        pax: pax ?? null,
        email,
        phone,
        source: "WhatsApp",
        notes,
        extra: stringifyJson(extra),
        meta: stringifyJson({ source: "whatsapp-flow", flowId: input.flow.id }),
      },
    });
    leadId = created.id;
  }

  const sideEffects: Array<Promise<unknown>> = [
    prisma.botFlowSession.update({
      where: { conversationId: input.conversationId },
      data: {
        status: input.finalStatus ?? "Completed",
        stepId: "",
        answers: stringifyJson(input.answers),
        leadId,
      },
    }),
    prisma.conversation.update({
      where: { id: input.conversationId },
      data: { recordId: leadId, status: "Open" },
    }),
  ];
  if (input.notify !== false) {
    sideEffects.push(
      createNotification({
        organizationId: input.organizationId,
        title: `New lead from WhatsApp flow "${input.flow.name}"`,
        body: `${name}${destination ? ` · ${destination}` : ""}${pax ? ` · ${pax} travellers` : ""}`,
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
    recordId: leadId,
  });

  return leadId;
}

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
}): Promise<void> {
  const conversation = await prisma.conversation.findFirst({
    where: { id: input.conversationId, organizationId: input.organizationId },
    select: { id: true, status: true, contactName: true, contactPhone: true },
  });
  if (!conversation || conversation.status === "Blocked") return;
  if (!input.text.trim()) return;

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

    // A delay is owned by the scheduler. Customer replies during the wait do
    // not skip it or reset its clock.
    if (current?.type === "delay") return;

    // Only a question consumes the customer's message. A message step can be
    // re-run safely if a webhook retried before the session advanced.
    if (current?.type === "question") {
      answers.push({
        stepId: current.id,
        question: cleanText(current.text, 500) || `Step ${session.stepIndex + 1}`,
        answer: resolveAnswer(current, input.text),
      });
      await advanceFlow({
        organizationId: input.organizationId,
        conversationId: input.conversationId,
        phone: input.phone,
        flow,
        steps,
        startIndex: nextIndex(steps, session.stepIndex, current),
        answers,
      });
      return;
    }

    await advanceFlow({
      organizationId: input.organizationId,
      conversationId: input.conversationId,
      phone: input.phone,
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
    select: { id: true, status: true, contactPhone: true },
  });
  const conversationById = new Map(conversations.map((conversation) => [conversation.id, conversation]));
  let resumed = 0;
  for (const session of sessions) {
    const conversation = conversationById.get(session.conversationId);
    if (!conversation) {
      await prisma.botFlowSession.updateMany({ where: { id: session.id, status: { in: ["Active", "Running"] } }, data: { status: "Stopped" } });
      continue;
    }
    const step = parseFlowSteps(session.flow.steps)[session.stepIndex];
    if (!step || step.type !== "delay") continue;
    if (!session.flow.isActive || conversation.status === "Blocked") {
      await prisma.botFlowSession.updateMany({ where: { id: session.id, status: { in: ["Active", "Running"] } }, data: { status: "Stopped" } });
      continue;
    }
    const delaySeconds = Math.max(0, Math.min(30 * 86_400, Math.floor(step.delaySeconds ?? 0)));
    const dueAt = new Date(session.updatedAt.getTime() + delaySeconds * 1000);
    // A crashed worker's claim can be reclaimed after five minutes.
    const claimable = session.status === "Active" ? now >= dueAt : now.getTime() - session.updatedAt.getTime() >= 5 * 60_000;
    if (!claimable) continue;
    const claimed = await prisma.botFlowSession.updateMany({
      where: { id: session.id, status: session.status, updatedAt: session.updatedAt },
      data: { status: "Running" },
    });
    if (claimed.count !== 1) continue;
    try {
      await advanceFlow({
        organizationId: session.organizationId,
        conversationId: session.conversationId,
        phone: conversation.contactPhone ?? "",
        flow: session.flow,
        steps: parseFlowSteps(session.flow.steps),
        startIndex: nextIndex(parseFlowSteps(session.flow.steps), session.stepIndex, step),
        answers: parseCapturedAnswers(session.answers),
      });
      resumed += 1;
    } catch (error) {
      // Retry after the same delay rather than spinning and flooding the
      // provider. Keep the session visible to the scheduler for recovery.
      await prisma.botFlowSession.updateMany({ where: { id: session.id, status: "Running" }, data: { status: "Active" } });
      throw error;
    }
  }
  return resumed;
}

let botFlowDelayTimer: ReturnType<typeof setInterval> | undefined;
export function startBotFlowDelayScheduler(): void {
  if (botFlowDelayTimer) return;
  const run = () => void runBotFlowDelays().catch((error) => console.error("Bot flow delay scheduler failed", error));
  run();
  botFlowDelayTimer = setInterval(run, 15_000);
  botFlowDelayTimer.unref?.();
}
export function stopBotFlowDelayScheduler(): void {
  if (botFlowDelayTimer) clearInterval(botFlowDelayTimer);
  botFlowDelayTimer = undefined;
}

/**
 * Re-runs a flow from the beginning for a conversation. Used by the builder's
 * "Restart for this chat" action so a test conversation is not stuck on an old
 * step after the graph was edited.
 */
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
    flow,
    steps,
    startIndex: 0,
    answers: [],
  });
}
