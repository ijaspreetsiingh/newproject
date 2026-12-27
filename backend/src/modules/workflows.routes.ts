import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler, created, ok } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { requireModulePermission } from "../middlewares/rbac";
import { validate } from "../middlewares/validate";
import { BadRequestError, NotFoundError } from "../lib/errors";
import { getPagination, paginated } from "../lib/pagination";
import { recordAudit } from "../services/audit";
import { parseGraph, runWorkflowGraph, validateWorkflowGraph } from "../services/workflow-graph";
import {
  discardWorkflowRunById,
  retryWorkflowRunById,
  runWorkflowNow,
} from "../services/workflow-runs";
import {
  TRIGGER_KINDS,
  TRIGGER_KIND_LABELS,
  TRIGGER_LABEL_TO_KIND,
} from "../services/automation";

const router = Router();
router.use(requireAuth);
router.use(requireModulePermission("automation", "view"));

/**
 * Triggers that only receive events from one module. Saving one against a
 * different module would activate an automation that can never fire.
 */
const TRIGGER_MODULE: Record<string, string> = {
  lead_created: "leads",
  whatsapp_reply: "leads",
  booking_confirmed: "bookings",
  invoice_overdue: "finance",
  meeting_scheduled: "meetings",
};

function assertTriggerModuleMatch(moduleId: string, graph?: string | null): void {
  const parsed = parseGraph(graph ?? "");
  const trigger = parsed?.nodes.find((node) => node.type === "trigger");
  if (!trigger) return;
  const required = TRIGGER_MODULE[trigger.kind];
  if (required && required !== moduleId) {
    throw new BadRequestError(
      `Trigger "${trigger.label || trigger.kind}" only fires for the "${required}" module. Set the workflow module to ${required} or pick another trigger.`,
    );
  }
}

const workflowSchema = z.object({
  name: z.string().min(2).max(120),
  moduleId: z.string().max(40).default("leads"),
  /**
   * Trigger stored as a canonical TriggerKind value ("lead_created") or a
   * canonical label ("New lead created"). Both are accepted on write; on read
   * the row always stores the enum value so matching is an equality check.
   */
  trigger: z.string().min(2).max(120).transform((v) => {
    // Normalise label → enum value on the way in so the DB always stores the key.
    if ((TRIGGER_KINDS as readonly string[]).includes(v)) return v;
    if (v in TRIGGER_LABEL_TO_KIND) return TRIGGER_LABEL_TO_KIND[v];
    return v; // legacy free-text — kept as-is for backward compat
  }),
  condition: z.string().max(160).default("All records"),
  action: z.string().min(2).max(160),
  /** Canvas graph as JSON: { nodes: [...], edges: [...] }. */
  graph: z.string().max(200_000).optional(),
  status: z.enum(["Active", "Paused"]).default("Active"),
});

const workflowDto = (w: {
  id: string;
  name: string;
  moduleId: string;
  trigger: string;
  condition: string;
  action: string;
  graph?: string;
  status: string;
  runCount: number;
  lastRunAt: Date | null;
  createdAt: Date;
}) => ({
  id: w.id,
  name: w.name,
  moduleId: w.moduleId,
  trigger: w.trigger,
  condition: w.condition,
  action: w.action,
  graph: w.graph ?? "",
  status: w.status,
  runCount: w.runCount,
  lastRunAt: w.lastRunAt?.toISOString() ?? null,
  createdAt: w.createdAt.toISOString(),
});

/** Workflow list (automation → workflows tab). */
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const { status, moduleId } = req.query as Record<string, string | undefined>;
    const workflows = await prisma.workflow.findMany({
      where: {
        organizationId: req.auth!.organizationId,
        ...(status ? { status } : {}),
        ...(moduleId ? { moduleId } : {}),
      },
      orderBy: { createdAt: "desc" },
    });
    return ok(res, workflows.map(workflowDto));
  }),
);

/** Available trigger types for the UI picker — no more free-text entry. */
router.get(
  "/trigger-kinds",
  asyncHandler(async (_req, res) => {
    const kinds = (TRIGGER_KINDS as readonly string[]).map((kind) => ({
      value: kind,
      label: TRIGGER_KIND_LABELS[kind as keyof typeof TRIGGER_KIND_LABELS] ?? kind,
    }));
    return ok(res, kinds);
  }),
);

/** Execution history across all workflows. */
router.get(
  "/runs",
  asyncHandler(async (req, res) => {
    const p = getPagination(req.query as Record<string, unknown>, 30);
    const where = { workflow: { organizationId: req.auth!.organizationId } };
    const [items, total] = await Promise.all([
      prisma.workflowRun.findMany({
        where,
        orderBy: { startedAt: "desc" },
        skip: p.skip,
        take: p.take,
        include: { workflow: { select: { name: true } } },
      }),
      prisma.workflowRun.count({ where }),
    ]);
    return ok(
      res,
      paginated(
        items.map((run) => ({
          id: run.id,
          workflow: run.workflow.name,
          workflowId: run.workflowId,
          status: run.status,
          trigger: run.trigger,
          log: run.log,
          attempts: run.attempts,
          nextAttemptAt: run.nextAttemptAt?.toISOString() ?? null,
          scheduledFor: run.scheduledFor?.toISOString() ?? null,
          deadLetteredAt: run.deadLetteredAt?.toISOString() ?? null,
          startedAt: run.startedAt.toISOString(),
          finishedAt: run.finishedAt?.toISOString() ?? null,
        })),
        total,
        p,
      ),
    );
  }),
);

router.post(
  "/",
  requireModulePermission("automation", "create"),
  validate(workflowSchema),
  asyncHandler(async (req, res) => {
    const input = req.body as z.infer<typeof workflowSchema>;
    if (input.graph) {
      const parsed = parseGraph(input.graph);
      if (!parsed) throw new BadRequestError("Workflow graph is invalid JSON — save it from the canvas editor");
      validateWorkflowGraph(parsed);
    }
    assertTriggerModuleMatch(input.moduleId, input.graph);
    const workflow = await prisma.workflow.create({
      data: {
        organizationId: req.auth!.organizationId,
        ...(req.body as z.infer<typeof workflowSchema>),
        createdById: req.auth!.userId,
      },
    });
    await recordAudit({
      organizationId: req.auth!.organizationId,
      action: "Created",
      moduleId: "automation",
      recordId: workflow.id,
      label: `Workflow "${workflow.name}" created`,
      req,
    });
    return created(res, workflowDto(workflow));
  }),
);

router.patch(
  "/:id",
  requireModulePermission("automation", "edit"),
  validate(workflowSchema.partial()),
  asyncHandler(async (req, res) => {
    const existing = await prisma.workflow.findFirst({
      where: { id: req.params.id, organizationId: req.auth!.organizationId },
    });
    if (!existing) throw new NotFoundError("Workflow");
    const body = req.body as Partial<z.infer<typeof workflowSchema>>;
    if (body.graph !== undefined && body.graph) {
      const parsed = parseGraph(body.graph);
      if (!parsed) throw new BadRequestError("Workflow graph is invalid JSON — save it from the canvas editor");
      validateWorkflowGraph(parsed);
    }
    const nextStatus = body.status ?? existing.status;
    const nextGraph = body.graph ?? existing.graph;
    if (nextStatus === "Active" && nextGraph && !parseGraph(nextGraph)) {
      throw new BadRequestError(
        "Workflow graph is invalid JSON — fix the canvas before activating this workflow",
      );
    }
    if (body.graph !== undefined || body.moduleId !== undefined) {
      assertTriggerModuleMatch(body.moduleId ?? existing.moduleId, nextGraph);
    }
    const workflow = await prisma.workflow.update({ where: { id: existing.id }, data: body });
    await recordAudit({
      organizationId: req.auth!.organizationId,
      action: "Updated",
      moduleId: "automation",
      recordId: workflow.id,
      label: `Workflow "${workflow.name}" updated`,
      req,
    });
    return ok(res, workflowDto(workflow));
  }),
);

router.delete(
  "/:id",
  requireModulePermission("automation", "delete"),
  asyncHandler(async (req, res) => {
    const existing = await prisma.workflow.findFirst({
      where: { id: req.params.id, organizationId: req.auth!.organizationId },
    });
    if (!existing) throw new NotFoundError("Workflow");
    await prisma.workflow.delete({ where: { id: existing.id } });
    await recordAudit({
      organizationId: req.auth!.organizationId,
      action: "Deleted",
      moduleId: "automation",
      recordId: existing.id,
      label: `Workflow "${existing.name}" deleted`,
      req,
    });
    return ok(res, { deleted: true });
  }),
);

/**
 * Executes a workflow once and records the outcome. Actions are deliberately
 * workspace-internal (tasks, notifications, assignments) — nothing is sent to
 * external suppliers or payment providers.
 *
 * A failure is recorded with the attempt count and the record it was about, so
 * the retry loop can try it again and a person can replay it later.
 */
router.post(
  "/:id/run",
  requireModulePermission("automation", "edit"),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const workflow = await prisma.workflow.findFirst({
      where: { id: req.params.id, organizationId },
    });
    if (!workflow) throw new NotFoundError("Workflow");

    const dryRun = String(req.query.dryRun ?? "") === "1";
    if (dryRun) {
      // A test must work on a paused workflow too — that is when people test.
      // It never writes a run row, so testing does not pollute run history.
      const graph = parseGraph(workflow.graph);
      const result = graph
        ? await runWorkflowGraph({
            organizationId,
            moduleId: workflow.moduleId,
            userId: req.auth!.userId,
            userName: req.auth!.name,
            graph,
            dryRun: true,
          })
        : {
            status: "skipped" as const,
            log: "Nothing to test: this rule has no canvas graph, so a test would create a real task.",
            nodes: [],
            dryRun: true,
          };
      await recordAudit({
        organizationId,
        action: "WorkflowRun",
        moduleId: "automation",
        recordId: workflow.id,
        label: `Tested "${workflow.name}" without saving changes`,
        req,
      });
      return ok(res, result);
    }

    if (workflow.status !== "Active") {
      return ok(res, {
        status: "skipped",
        log: "Workflow is paused — activate it before running for real",
        nodes: [],
        dryRun: false,
      });
    }

    const run = await runWorkflowNow({
      workflow,
      actor: { organizationId, userId: req.auth!.userId, userName: req.auth!.name },
      trigger: workflow.trigger || "manual",
      context: { event: "manual" },
    });

    await recordAudit({
      organizationId,
      action: "WorkflowRun",
      moduleId: "automation",
      recordId: workflow.id,
      label: `Ran "${workflow.name}" — ${run.status}`,
      req,
    });

    return ok(res, {
      status: run.status,
      log: run.log,
      nodes: run.nodes ?? [],
      dryRun: false,
      runId: run.runId,
      attempts: run.attempts,
      nextAttemptAt: run.nextAttemptAt,
      scheduledFor: run.scheduledFor,
    });
  }),
);

/** Try a failed or dead-lettered run again, right now. */
router.post(
  "/runs/:runId/retry",
  requireModulePermission("automation", "edit"),
  asyncHandler(async (req, res) => {
    const run = await retryWorkflowRunById(req.params.runId, req.auth!.organizationId);
    if (!run) throw new NotFoundError("Workflow run");

    await recordAudit({
      organizationId: req.auth!.organizationId,
      action: "WorkflowRun",
      moduleId: "automation",
      recordId: req.params.runId,
      label: `Retried a failed automation by hand — ${run.status}`,
      req,
    });

    return ok(res, run);
  }),
);

/** Accept that a run will not be retried, and stop it coming back. */
router.post(
  "/runs/:runId/discard",
  requireModulePermission("automation", "edit"),
  asyncHandler(async (req, res) => {
    const discarded = await discardWorkflowRunById(req.params.runId, req.auth!.organizationId);
    if (!discarded) throw new NotFoundError("Workflow run");
    return ok(res, { discarded: true });
  }),
);

router.get(
  "/:id/runs",
  asyncHandler(async (req, res) => {
    const workflow = await prisma.workflow.findFirst({
      where: { id: req.params.id, organizationId: req.auth!.organizationId },
    });
    if (!workflow) throw new NotFoundError("Workflow");

    const runs = await prisma.workflowRun.findMany({
      where: { workflowId: workflow.id },
      orderBy: { startedAt: "desc" },
      take: 50,
    });
    return ok(
      res,
      runs.map((r) => ({
        id: r.id,
        workflowId: r.workflowId,
        status: r.status,
        trigger: r.trigger,
        log: r.log,
        attempts: r.attempts,
        nextAttemptAt: r.nextAttemptAt?.toISOString() ?? null,
        scheduledFor: r.scheduledFor?.toISOString() ?? null,
        deadLetteredAt: r.deadLetteredAt?.toISOString() ?? null,
        startedAt: r.startedAt.toISOString(),
        finishedAt: r.finishedAt?.toISOString() ?? null,
      })),
    );
  }),
);

export default router;
