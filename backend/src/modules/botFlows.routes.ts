import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler, created, ok } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { requireModulePermission } from "../middlewares/rbac";
import { validate } from "../middlewares/validate";
import { BadRequestError, NotFoundError } from "../lib/errors";
import { parseJson, stringifyJson } from "../lib/utils";
import { compileBotGraph, matchedKeyword } from "../services/bot-flow";

const router = Router();
router.use(requireAuth);

/**
 * WhatsApp chatbot flows — the data behind the visual flow builder.
 *
 * The builder stores a canvas graph (nodes, edges). Saving compiles it into
 * ordered steps on the server so a broken edge or unreachable node cannot be
 * persisted as a half-working bot.
 */

const optionSchema = z.union([
  z.string().max(200),
  z.object({
    label: z.string().min(1).max(120),
    value: z.string().max(60).optional(),
    description: z.string().max(200).optional(),
  }),
]);

const stepSchema = z.object({
  id: z.string().min(1).max(60),
  type: z.enum([
    "message",
    "question",
    "quick_replies",
    "list_menu",
    "condition",
    "handoff",
    "tag",
    "delay",
  ]),
  text: z.string().max(2000).optional(),
  /** Reply buttons / list rows. */
  options: z.array(optionSchema).max(10).optional(),
  /** Branch targets keyed by option index (0, 1...) or "true"/"false". */
  branches: z.record(z.string().max(20), z.string().max(60)).optional(),
  /** Next step id, or null to end the flow. */
  next: z.string().max(60).nullable().optional(),
  /** Seconds to wait for a delay step. */
  delaySeconds: z.coerce.number().int().min(0).max(2_592_000).optional(),
  tag: z.string().max(60).optional(),
  /** Lead field the answer is saved to. */
  field: z.string().max(40).optional(),
  /** Validation for a question answer. */
  validation: z.string().max(20).optional(),
  meta: z.record(z.unknown()).optional(),
});

const flowSchema = z.object({
  name: z.string().min(2).max(120),
  description: z.string().max(500).optional(),
  // Runtime execution is WhatsApp-only, but older flows and the builder still
  // use the other channels — accept them so existing flows stay editable.
  channel: z.enum(["whatsapp", "instagram", "webchat"]).default("whatsapp"),
  /** Comma separated keywords that start the flow ("hi, hello, price"). */
  trigger: z.string().max(300).optional(),
  /** Visual canvas JSON: { nodes, edges, viewport }. */
  graph: z.unknown().optional(),
  steps: z
    .array(stepSchema)
    .max(120)
    .default([])
    .superRefine((steps, ctx) => {
      const ids = new Set(steps.map((step) => step.id));
      steps.forEach((step, index) => {
        if (step.next && !ids.has(step.next)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [index, "next"],
            message: `Step ${index + 1} points to a missing next step "${step.next}"`,
          });
        }
        for (const [branch, target] of Object.entries(step.branches ?? {})) {
          if (!ids.has(target)) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: [index, "branches", branch],
              message: `Step ${index + 1} branch "${branch}" points to a missing step "${target}"`,
            });
          }
        }
      });
    }),
  isActive: z.boolean().optional(),
});

/** A flow only starts when a trigger has at least one keyword of 2+ characters. */
function hasUsableTrigger(trigger: string | undefined | null): boolean {
  return (trigger ?? "")
    .split(",")
    .map((word) => word.trim())
    .some((word) => word.length >= 2);
}

type FlowForDto = {
  id: string;
  name: string;
  description?: string;
  channel: string;
  trigger: string;
  steps: string;
  graph?: string;
  isActive: boolean;
  runs: number;
  createdAt: Date;
  updatedAt: Date;
};

const dto = (flow: FlowForDto) => ({
  id: flow.id,
  name: flow.name,
  description: flow.description ?? "",
  channel: flow.channel,
  trigger: flow.trigger,
  triggers: flow.trigger
    .split(",")
    .map((word) => word.trim().toLowerCase())
    .filter(Boolean),
  steps: parseJson<unknown[]>(flow.steps, []),
  graph: flow.graph ? parseJson<unknown>(flow.graph, null) : null,
  isActive: flow.isActive,
  runs: flow.runs,
  createdAt: flow.createdAt.toISOString(),
  updatedAt: flow.updatedAt.toISOString(),
});

/**
 * Adds real reply stats for every flow in two queries instead of 2N queries.
 * The previous per-flow implementation ran a findFirst per bot start message on
 * every 30-second poll.
 */
async function withReplyMetricsBatch(
  flows: Array<FlowForDto & { organizationId: string }>,
) {
  if (flows.length === 0) return [];
  const organizationId = flows[0]!.organizationId;
  const flowIds = new Set(flows.map((flow) => flow.id));
  const outbound = await prisma.message.findMany({
    where: {
      direction: "out",
      conversation: { organizationId },
      meta: { contains: '"botFlowId"' },
    },
    select: { conversationId: true, createdAt: true, meta: true },
  });

  const startsByFlow = new Map<string, Array<{ conversationId: string; createdAt: Date }>>();
  const conversations = new Set<string>();
  for (const message of outbound) {
    let meta: Record<string, unknown> = {};
    try {
      meta = JSON.parse(message.meta) as Record<string, unknown>;
    } catch {
      continue;
    }
    const flowId = typeof meta["botFlowId"] === "string" ? meta["botFlowId"] : "";
    if (!flowIds.has(flowId)) continue;
    conversations.add(message.conversationId);
    if (meta["botStepIndex"] === 0) {
      const list = startsByFlow.get(flowId) ?? [];
      list.push({ conversationId: message.conversationId, createdAt: message.createdAt });
      startsByFlow.set(flowId, list);
    }
  }

  const inbound = conversations.size
    ? await prisma.message.findMany({
        where: { direction: "in", conversationId: { in: [...conversations] } },
        select: { conversationId: true, createdAt: true },
      })
    : [];
  const inboundByConversation = new Map<string, Date[]>();
  for (const message of inbound) {
    const list = inboundByConversation.get(message.conversationId) ?? [];
    list.push(message.createdAt);
    inboundByConversation.set(message.conversationId, list);
  }

  return flows.map((flow) => {
    const starts = startsByFlow.get(flow.id) ?? [];
    let replied = 0;
    for (const start of starts) {
      const times = inboundByConversation.get(start.conversationId) ?? [];
      if (times.some((time) => time.getTime() > start.createdAt.getTime())) replied += 1;
    }
    return {
      ...dto(flow),
      replies: replied,
      replyRate: starts.length ? Math.round((replied / starts.length) * 100) : 0,
    };
  });
}

router.get(
  "/",
  requireModulePermission("automation", "view"),
  asyncHandler(async (req, res) => {
    const { active } = req.query as Record<string, string | undefined>;
    const flows = await prisma.botFlow.findMany({
      where: {
        organizationId: req.auth!.organizationId,
        ...(active === "true" ? { isActive: true } : active === "false" ? { isActive: false } : {}),
      },
      orderBy: { updatedAt: "desc" },
    });
    return ok(res, await withReplyMetricsBatch(flows));
  }),
);

/**
 * Keyword match for the inbound webhook.
 *
 * Declared before `/:id` so "match" is not read as a flow id.
 * Returns the first active flow whose trigger list contains any word of the
 * incoming message. Read-only — never bumps counters.
 */
router.get(
  "/match",
  requireModulePermission("automation", "view"),
  asyncHandler(async (req, res) => {
    const text = String(req.query.text ?? "").toLowerCase();
    if (!text) return ok(res, { flow: null });
    const flows = await prisma.botFlow.findMany({
      where: { organizationId: req.auth!.organizationId, channel: "whatsapp", isActive: true },
      orderBy: { updatedAt: "desc" },
    });
    let match: (typeof flows)[number] | null = null;
    let bestLength = 0;
    for (const flow of flows) {
      const word = matchedKeyword(flow.trigger, text);
      if (word && word.length > bestLength) {
        match = flow;
        bestLength = word.length;
      }
    }
    if (!match) return ok(res, { flow: null });
    return ok(res, { flow: dto(match) });
  }),
);

router.get(
  "/:id",
  requireModulePermission("automation", "view"),
  asyncHandler(async (req, res) => {
    const flow = await prisma.botFlow.findFirst({
      where: { id: req.params.id, organizationId: req.auth!.organizationId },
    });
    if (!flow) throw new NotFoundError("Bot flow");
    return ok(res, dto(flow));
  }),
);

router.post(
  "/",
  requireModulePermission("automation", "create"),
  validate(flowSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof flowSchema>;
    if ((body.isActive ?? true) && !hasUsableTrigger(body.trigger)) {
      throw new BadRequestError(
        "Add at least one trigger keyword of 2 or more characters before activating the flow",
      );
    }
    // When the canvas graph is sent, it is the single source of truth for steps.
    const compiledSteps =
      body.graph !== undefined && body.graph !== null ? compileBotGraph(body.graph) : body.steps;
    const flow = await prisma.botFlow.create({
      data: {
        organizationId: req.auth!.organizationId,
        name: body.name,
        description: body.description ?? "",
        channel: body.channel,
        trigger: body.trigger ?? "",
        steps: stringifyJson(compiledSteps),
        graph: body.graph !== undefined && body.graph !== null ? stringifyJson(body.graph) : "",
        isActive: body.isActive ?? true,
      },
    });
    return created(res, dto(flow));
  }),
);

router.patch(
  "/:id",
  requireModulePermission("automation", "edit"),
  validate(flowSchema.partial()),
  asyncHandler(async (req, res) => {
    const existing = await prisma.botFlow.findFirst({
      where: { id: req.params.id, organizationId: req.auth!.organizationId },
    });
    if (!existing) throw new NotFoundError("Bot flow");

    const body = req.body as Partial<z.infer<typeof flowSchema>>;
    const nextActive = body.isActive ?? existing.isActive;
    const nextTrigger = body.trigger ?? existing.trigger;
    if (nextActive && !hasUsableTrigger(nextTrigger)) {
      throw new BadRequestError(
        "Add at least one trigger keyword of 2 or more characters before activating the flow",
      );
    }
    const compiledSteps =
      body.graph !== undefined && body.graph !== null
        ? compileBotGraph(body.graph)
        : body.steps;
    const flow = await prisma.botFlow.update({
      where: { id: existing.id },
      data: {
        name: body.name,
        description: body.description,
        channel: body.channel,
        trigger: body.trigger,
        steps: compiledSteps === undefined ? undefined : stringifyJson(compiledSteps),
        graph:
          body.graph === undefined
            ? undefined
            : body.graph === null
              ? ""
              : stringifyJson(body.graph),
        isActive: body.isActive,
      },
    });
    return ok(res, dto(flow));
  }),
);

/** Publish / pause from the list's switch. */
router.post(
  "/:id/toggle",
  requireModulePermission("automation", "edit"),
  asyncHandler(async (req, res) => {
    const existing = await prisma.botFlow.findFirst({
      where: { id: req.params.id, organizationId: req.auth!.organizationId },
    });
    if (!existing) throw new NotFoundError("Bot flow");
    if (!existing.isActive && !hasUsableTrigger(existing.trigger)) {
      throw new BadRequestError(
        "Add at least one trigger keyword of 2 or more characters before activating the flow",
      );
    }
    const flow = await prisma.botFlow.update({
      where: { id: existing.id },
      data: { isActive: !existing.isActive },
    });
    return ok(res, dto(flow));
  }),
);

router.delete(
  "/:id",
  requireModulePermission("automation", "delete"),
  asyncHandler(async (req, res) => {
    const existing = await prisma.botFlow.findFirst({
      where: { id: req.params.id, organizationId: req.auth!.organizationId },
    });
    if (!existing) throw new NotFoundError("Bot flow");
    await prisma.botFlow.delete({ where: { id: existing.id } });
    return ok(res, { deleted: true });
  }),
);

export default router;
