import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler, created, ok } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { requireModulePermission } from "../middlewares/rbac";
import { validate } from "../middlewares/validate";
import { NotFoundError } from "../lib/errors";
import { parseJson, stringifyJson } from "../lib/utils";

const router = Router();
router.use(requireAuth);

/**
 * WhatsApp chatbot flows — the data behind the visual flow builder.
 *
 * The builder stores a graph of steps (message / question / handoff / tag).
 * Storing the graph is the backend's job; executing it belongs to the worker
 * that receives inbound WhatsApp messages, which reads `match` below.
 */

const stepSchema = z.object({
  id: z.string().min(1).max(60),
  type: z.enum(["message", "question", "handoff", "tag", "delay"]),
  text: z.string().max(2000).optional(),
  /** Answer options for a question step. */
  options: z.array(z.string().max(200)).max(10).optional(),
  /** Next step id, or null to end the flow. */
  next: z.string().max(60).nullable().optional(),
  /** Seconds to wait for a delay step. */
  delaySeconds: z.coerce.number().int().min(0).max(604800).optional(),
  tag: z.string().max(60).optional(),
  /** UI-specific rule-builder fields are stored losslessly with the graph node. */
  meta: z.record(z.unknown()).optional(),
});

const flowSchema = z.object({
  name: z.string().min(2).max(120),
  channel: z.enum(["whatsapp", "instagram", "webchat"]).default("whatsapp"),
  /** Comma separated keywords that start the flow ("hi, hello, price"). */
  trigger: z.string().max(300).optional(),
  steps: z.array(stepSchema).max(60).default([]),
  isActive: z.boolean().optional(),
});

const dto = (flow: {
  id: string;
  name: string;
  channel: string;
  trigger: string;
  steps: string;
  isActive: boolean;
  runs: number;
  createdAt: Date;
  updatedAt: Date;
}) => ({
  id: flow.id,
  name: flow.name,
  channel: flow.channel,
  trigger: flow.trigger,
  triggers: flow.trigger
    .split(",")
    .map((word) => word.trim().toLowerCase())
    .filter(Boolean),
  steps: parseJson<unknown[]>(flow.steps, []),
  isActive: flow.isActive,
  runs: flow.runs,
  createdAt: flow.createdAt.toISOString(),
  updatedAt: flow.updatedAt.toISOString(),
});

async function withReplyMetrics(flow: Parameters<typeof dto>[0] & { organizationId: string }) {
  const outbound = await prisma.message.findMany({
    where: { direction: "out", conversation: { organizationId: flow.organizationId }, meta: { contains: `"botFlowId":"${flow.id}"` } },
    select: { conversationId: true, createdAt: true, meta: true },
  });
  const starts = outbound.filter((message) => message.meta.includes('"botStepIndex":0'));
  const repliedConversations = new Set<string>();
  for (const start of starts) {
    const reply = await prisma.message.findFirst({ where: { conversationId: start.conversationId, direction: "in", createdAt: { gt: start.createdAt } }, select: { id: true } });
    if (reply) repliedConversations.add(start.conversationId);
  }
  return { ...dto(flow), replies: repliedConversations.size, replyRate: starts.length ? Math.round((repliedConversations.size / starts.length) * 100) : 0 };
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
    return ok(res, await Promise.all(flows.map(withReplyMetrics)));
  }),
);

/**
 * Keyword match for the inbound webhook.
 *
 * Declared before `/:id` so "match" is not read as a flow id.
 * Returns the first active flow whose trigger list contains any word of the
 * incoming message. counted=true increments the run counter so the builder can
 * show which flows are actually doing work.
 */
router.get(
  "/match",
  asyncHandler(async (req, res) => {
    const text = String(req.query.text ?? "").toLowerCase();
    if (!text) return ok(res, { flow: null });
    const flows = await prisma.botFlow.findMany({
      where: { organizationId: req.auth!.organizationId, isActive: true },
      orderBy: { updatedAt: "desc" },
    });
    const match = flows.find((flow) =>
      flow.trigger
        .split(",")
        .map((word) => word.trim().toLowerCase())
        .filter(Boolean)
        .some((word) => text.includes(word)),
    );
    if (!match) return ok(res, { flow: null });
    if (req.query.count === "true") {
      await prisma.botFlow.update({ where: { id: match.id }, data: { runs: { increment: 1 } } });
    }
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
    const flow = await prisma.botFlow.create({
      data: {
        organizationId: req.auth!.organizationId,
        name: body.name,
        channel: body.channel,
        trigger: body.trigger ?? "",
        steps: stringifyJson(body.steps),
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
    const flow = await prisma.botFlow.update({
      where: { id: existing.id },
      data: {
        name: body.name,
        channel: body.channel,
        trigger: body.trigger,
        steps: body.steps === undefined ? undefined : stringifyJson(body.steps),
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
