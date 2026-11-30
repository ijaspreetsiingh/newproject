import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler, ok } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { requireModulePermission, requireRole } from "../middlewares/rbac";
import { validate } from "../middlewares/validate";
import { BadRequestError } from "../lib/errors";
import { parseJson } from "../lib/utils";
import {
  AI_PROVIDER_DEFAULTS,
  assertSafeProviderUrl,
  publicAiAgentConfig,
  readAiAgentConfig,
  resolveAiAgent,
  saveAiAgentConfig,
} from "../services/ai-config";
import { AiProviderError, testProvider } from "../services/ai-provider";
import { AI_TOOL_SPECS, TOOL_LABELS } from "../services/ai-tools";
import { confirmAiOperator, runAiOperator } from "../services/ai-operator";
import { recordAudit } from "../services/audit";

/**
 * Configure and operate the workspace's own AI agent.
 *
 * Reading the configuration is an admin concern; chatting is not, because any
 * signed-in member may use the assistant. What that assistant can *do* is still
 * bounded by that member's role permissions inside every tool.
 */
const router = Router();
router.use(requireAuth);

const configSchema = z.object({
  enabled: z.boolean().optional(),
  label: z.string().min(1).max(80).optional(),
  provider: z.enum(["openai", "anthropic", "google", "nvidia", "openrouter", "groq", "deepseek", "mistral", "together", "zenmux", "ollama", "custom"]).optional(),
  model: z.string().min(1).max(120).optional(),
  baseUrl: z.string().max(300).optional(),
  apiKey: z.string().max(4000).optional(),
  temperature: z.coerce.number().min(0).max(1.5).optional(),
  maxSteps: z.coerce.number().int().min(1).max(12).optional(),
  allowWrites: z.boolean().optional(),
  allowExternalMessages: z.boolean().optional(),
  clearApiKey: z.boolean().optional(),
});

const chatSchema = z.object({
  message: z.string().min(1).max(4000),
  conversationId: z.string().min(1).max(80).default("default"),
});

const confirmSchema = z.object({
  token: z.string().min(10).max(40_000),
  conversationId: z.string().min(1).max(80).default("default"),
});

/* A per-person budget: every message spends the workspace's own AI credits. */
const hits = new Map<string, number[]>();
function throttle(userId: string): void {
  const now = Date.now();
  const windowMs = 5 * 60_000;
  const recent = (hits.get(userId) ?? []).filter((at) => now - at < windowMs);
  if (recent.length >= 40) {
    throw new BadRequestError("You are sending messages too quickly. Wait a minute and try again.");
  }
  recent.push(now);
  hits.set(userId, recent);
  if (hits.size > 5_000) {
    for (const [key, value] of hits) {
      if (value.every((at) => now - at > windowMs)) hits.delete(key);
    }
  }
}

const toolList = AI_TOOL_SPECS.map((tool) => ({
  name: tool.name,
  label: TOOL_LABELS[tool.name] ?? tool.name,
  description: tool.description,
}));

/** What the chat bubble needs: is an agent connected, and whose is it? */
router.get(
  "/status",
  asyncHandler(async (req, res) => {
    const resolved = await resolveAiAgent(req.auth!.organizationId);
    return ok(res, {
      configured: resolved.configured,
      enabled: resolved.config.enabled,
      label: resolved.config.label,
      provider: resolved.config.provider,
      providerLabel: AI_PROVIDER_DEFAULTS[resolved.config.provider].label,
      model: resolved.config.model,
      source: resolved.source,
      allowWrites: resolved.config.allowWrites,
      allowExternalMessages: resolved.config.allowExternalMessages,
      tools: toolList,
    });
  }),
);

router.get(
  "/config",
  requireModulePermission("settings", "view"),
  asyncHandler(async (req, res) => {
    const config = await readAiAgentConfig(req.auth!.organizationId);
    const resolved = await resolveAiAgent(req.auth!.organizationId);
    return ok(res, {
      ...publicAiAgentConfig(config),
      source: resolved.source,
      providers: Object.entries(AI_PROVIDER_DEFAULTS).map(([key, value]) => ({
        key,
        label: value.label,
        baseUrl: value.baseUrl,
        model: value.model,
        docs: value.docs,
      })),
      tools: toolList,
    });
  }),
);

router.put(
  "/config",
  requireRole("company_admin"),
  validate(configSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof configSchema>;
    const provider = body.provider ?? (await readAiAgentConfig(req.auth!.organizationId)).provider;
    const baseUrl = body.baseUrl?.trim();

    if (provider === "custom" && (!baseUrl || baseUrl.length < 8)) {
      throw new BadRequestError("A custom provider needs the full chat-completions base URL.");
    }
    if (baseUrl) {
      try {
        assertSafeProviderUrl(baseUrl);
      } catch (error) {
        throw new BadRequestError(error instanceof Error ? error.message : "Invalid provider URL");
      }
    }

    const saved = await saveAiAgentConfig(req.auth!.organizationId, body);
    const resolved = await resolveAiAgent(req.auth!.organizationId);
    await recordAudit({
      organizationId: req.auth!.organizationId,
      action: "Updated",
      moduleId: "settings",
      label: `AI agent configuration updated (${AI_PROVIDER_DEFAULTS[saved.provider].label}, ${saved.model})`,
      req,
    });

    return ok(res, {
      ...publicAiAgentConfig(saved),
      source: resolved.source,
      providers: Object.entries(AI_PROVIDER_DEFAULTS).map(([key, value]) => ({
        key,
        label: value.label,
        baseUrl: value.baseUrl,
        model: value.model,
        docs: value.docs,
      })),
      tools: toolList,
    });
  }),
);

/** A real round trip to the provider so a bad key is found here, not mid-task. */
router.post(
  "/test",
  requireRole("company_admin"),
  asyncHandler(async (req, res) => {
    const resolved = await resolveAiAgent(req.auth!.organizationId);
    if (!resolved.configured) {
      throw new BadRequestError("Connect an API key first, then test the connection.");
    }
    try {
      const started = Date.now();
      const result = await testProvider(resolved.config);
      return ok(res, {
        ok: true,
        latencyMs: Date.now() - started,
        model: result.model,
        reply: result.reply,
      });
    } catch (error) {
      if (error instanceof AiProviderError) throw new BadRequestError(error.message);
      throw error;
    }
  }),
);

/** Talk to the operating assistant. */
router.post(
  "/chat",
  validate(chatSchema),
  asyncHandler(async (req, res) => {
    const auth = req.auth!;
    const { message, conversationId } = req.body as z.infer<typeof chatSchema>;
    throttle(auth.userId);

    const history = await prisma.aiMessage.findMany({
      where: { organizationId: auth.organizationId, userId: auth.userId, conversationId },
      orderBy: { createdAt: "asc" },
      take: 16,
      select: { role: true, content: true },
    });

    await prisma.aiMessage.create({
      data: {
        organizationId: auth.organizationId,
        userId: auth.userId,
        conversationId,
        role: "user",
        content: message,
      },
    });

    const resolved = await resolveAiAgent(auth.organizationId);
    const outcome = await runAiOperator({
      auth,
      resolved,
      message,
      conversationId,
      history: history
        .filter((turn) => turn.role === "user" || turn.role === "assistant")
        .map((turn) => ({ role: turn.role as "user" | "assistant", content: turn.content })),
    });

    await prisma.aiMessage.create({
      data: {
        organizationId: auth.organizationId,
        userId: auth.userId,
        conversationId,
        role: "assistant",
        content: outcome.reply,
        model: outcome.model,
      },
    });

    return ok(res, { conversationId, ...outcome });
  }),
);

/**
 * Same operator, streamed as Server-Sent Events.
 *
 * The bubble uses this so a person watches “reading records → creating the
 * lead → opening the lead” happen instead of staring at a spinner. Each event
 * is a real step the backend just completed.
 */
router.post(
  "/chat/stream",
  validate(chatSchema),
  asyncHandler(async (req, res) => {
    const auth = req.auth!;
    const { message, conversationId } = req.body as z.infer<typeof chatSchema>;

    res.status(200);
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders?.();

    // `req` emits "close" as soon as the body is consumed, which would drop
    // every event. The response's own close (client disconnect) is the signal
    // that matters, and it also stops the model call.
    const controller = new AbortController();
    let closed = false;
    res.on("close", () => {
      if (!res.writableEnded) {
        closed = true;
        controller.abort();
      }
    });
    const send = (event: string, data: unknown) => {
      if (closed || res.writableEnded) return;
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };
    // A model turn can take a while; the heartbeat keeps proxies from closing it.
    const heartbeat = setInterval(() => {
      if (!closed && !res.writableEnded) res.write(": ping\n\n");
    }, 15_000);

    try {
      throttle(auth.userId);
      const history = await prisma.aiMessage.findMany({
        where: { organizationId: auth.organizationId, userId: auth.userId, conversationId },
        orderBy: { createdAt: "asc" },
        take: 16,
        select: { role: true, content: true },
      });

      await prisma.aiMessage.create({
        data: {
          organizationId: auth.organizationId,
          userId: auth.userId,
          conversationId,
          role: "user",
          content: message,
        },
      });

      send("start", { conversationId });

      const resolved = await resolveAiAgent(auth.organizationId);
      const outcome = await runAiOperator({
        auth,
        resolved,
        message,
        conversationId,
        history: history
          .filter((turn) => turn.role === "user" || turn.role === "assistant")
          .map((turn) => ({ role: turn.role as "user" | "assistant", content: turn.content })),
        onStep: (step) => send("step", step),
        onAction: (action) => send("action", action),
        signal: controller.signal,
      });

      await prisma.aiMessage.create({
        data: {
          organizationId: auth.organizationId,
          userId: auth.userId,
          conversationId,
          role: "assistant",
          content: outcome.reply,
          model: outcome.model,
        },
      });

      send("done", { conversationId, ...outcome });
    } catch (error) {
      send("error", {
        message:
          error instanceof Error
            ? error.message
            : "The assistant could not finish that request. Please try again.",
      });
    } finally {
      clearInterval(heartbeat);
      if (!res.writableEnded) res.end();
    }
  }),
);

/** Approve the WhatsApp/email/automation the assistant prepared. */
router.post(
  "/confirm",
  validate(confirmSchema),
  asyncHandler(async (req, res) => {
    const auth = req.auth!;
    const { token, conversationId } = req.body as z.infer<typeof confirmSchema>;
    throttle(auth.userId);

    const resolved = await resolveAiAgent(auth.organizationId);
    const outcome = await confirmAiOperator({ auth, resolved, token });

    await prisma.aiMessage.create({
      data: {
        organizationId: auth.organizationId,
        userId: auth.userId,
        conversationId,
        role: "assistant",
        content: outcome.reply,
        model: outcome.model,
      },
    });

    await recordAudit({
      organizationId: auth.organizationId,
      action: "Approved",
      moduleId: "assistant",
      label: "A prepared AI action was approved and executed",
      req,
    });

    return ok(res, { conversationId, ...outcome });
  }),
);

/** Restores the visible conversation when the bubble is reopened. */
router.get(
  "/messages",
  asyncHandler(async (req, res) => {
    const conversationId = String(req.query["conversationId"] ?? "default").slice(0, 80);
    const messages = await prisma.aiMessage.findMany({
      where: {
        organizationId: req.auth!.organizationId,
        userId: req.auth!.userId,
        conversationId,
      },
      orderBy: { createdAt: "asc" },
      take: 100,
    });
    return ok(
      res,
      messages.map((message) => ({
        id: message.id,
        role: message.role,
        content: message.content,
        model: message.model,
        createdAt: message.createdAt.toISOString(),
      })),
    );
  }),
);

router.delete(
  "/conversation/:conversationId",
  asyncHandler(async (req, res) => {
    const result = await prisma.aiMessage.deleteMany({
      where: {
        organizationId: req.auth!.organizationId,
        userId: req.auth!.userId,
        conversationId: req.params.conversationId,
      },
    });
    return ok(res, { cleared: result.count });
  }),
);

/**
 * Recent AI actions, so an owner can audit what the assistant did on its own.
 * Read from the immutable audit trail rather than a second bookkeeping table.
 */
router.get(
  "/activity",
  requireModulePermission("assistant", "view"),
  asyncHandler(async (req, res) => {
    const rows = await prisma.auditLog.findMany({
      where: {
        organizationId: req.auth!.organizationId,
        OR: [
          { label: { contains: "AI assistant" } },
          { label: { contains: "AI agent" } },
          { moduleId: "assistant" },
        ],
      },
      orderBy: { createdAt: "desc" },
      take: 40,
    });
    return ok(
      res,
      rows.map((row) => ({
        id: row.id,
        action: row.action,
        moduleId: row.moduleId,
        label: row.label,
        actor: row.actorName,
        at: row.createdAt.toISOString(),
        meta: parseJson<Record<string, unknown>>(row.meta, {}),
      })),
    );
  }),
);

export default router;
