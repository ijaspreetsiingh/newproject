import { prisma } from "../lib/prisma";
import { logger } from "../lib/logger";
import { createNotification } from "./notifications";
import {
  executeWorkflow,
  type WorkflowActor,
  type WorkflowOutcome,
  type WorkflowShape,
} from "./workflow-exec";
import { parseGraph, type GraphNodeResult, type WorkflowResumeState } from "./workflow-graph";

/**
 * Runs, retries and scheduled continuations for automations.
 *
 * A workflow used to execute once, synchronously. Now it can also be scheduled
 * before it starts (a trigger delay) or paused in the middle (a Wait step), so
 * this file owns three kinds of rows: normal runs, failed runs waiting for a
 * retry, and scheduled runs waiting for their due time. All three are claimed
 * atomically so two API nodes can never execute the same run.
 */

export const MAX_ATTEMPTS = 3;

/** Backoff before attempt 2, 3 … — minutes, capped by MAX_ATTEMPTS. */
export function retryDelayMs(attempts: number): number {
  const minutes = [1, 5, 15][Math.min(Math.max(attempts, 1) - 1, 2)]!;
  return minutes * 60_000;
}

/** When the next attempt is due, or null when the attempts are used up. */
export function nextAttemptAtFor(attempts: number, now = new Date()): Date | null {
  if (attempts >= MAX_ATTEMPTS) return null;
  return new Date(now.getTime() + retryDelayMs(attempts));
}

export type StoredContext = {
  userId?: string;
  userName?: string;
  moduleId?: string;
  recordId?: string | null;
  event?: string;
  /** Idempotency key for provider/webhook events. */
  status?: string;
  previousStatus?: string;
  /** WhatsApp reply context, so a delayed run still has the message. */
  message?: string;
  phone?: string;
  email?: string;
  conversationId?: string;
  firstInbound?: boolean;
  recordName?: string;
  source?: string;
  destination?: string;
};

export function parseStoredContext(raw: string): StoredContext {
  try {
    const value: unknown = JSON.parse(raw);
    return value && typeof value === "object" ? (value as StoredContext) : {};
  } catch {
    return {};
  }
}

/** The extra values a run needs when it was started by a conversation. */
export function overridesFromContext(context: StoredContext) {
  return {
    ...(context.recordName ? { recordName: context.recordName } : {}),
    ...(context.phone ? { phone: context.phone } : {}),
    ...(context.email ? { email: context.email } : {}),
    ...(context.message ? { message: context.message } : {}),
    ...(context.conversationId ? { conversationId: context.conversationId } : {}),
    ...(context.firstInbound !== undefined ? { firstInbound: context.firstInbound } : {}),
    ...(context.source ? { source: context.source } : {}),
    ...(context.destination ? { destination: context.destination } : {}),
  };
}

function parseResume(raw: string | null | undefined): WorkflowResumeState | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as WorkflowResumeState;
    if (!Array.isArray(value.queue) || !Array.isArray(value.visited) || !Array.isArray(value.results)) {
      return null;
    }
    return value;
  } catch {
    return null;
  }
}

const isUniqueViolation = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  (error as { code?: string }).code === "P2002";

export type RunRecord = {
  runId: string;
  status: string;
  log: string;
  attempts: number;
  nextAttemptAt: string | null;
  scheduledFor: string | null;
  nodes?: GraphNodeResult[];
};

function recordFromRow(run: {
  id: string;
  status: string;
  log: string;
  attempts: number;
  nextAttemptAt: Date | null;
  scheduledFor: Date | null;
}): RunRecord {
  return {
    runId: run.id,
    status: run.status,
    log: run.log,
    attempts: run.attempts,
    nextAttemptAt: run.nextAttemptAt?.toISOString() ?? null,
    scheduledFor: run.scheduledFor?.toISOString() ?? null,
  };
}

/**
 * Writes the outcome of an attempt, and decides what happens next.
 *
 * A scheduled outcome keeps the run open at `scheduledFor`; success clears the
 * pending state; failure keeps any resume cursor so a retry continues at the
 * step that failed instead of replaying messages already sent.
 */
export async function recordOutcome(input: {
  organizationId: string;
  workflow: WorkflowShape;
  trigger: string;
  outcome: WorkflowOutcome;
  context: StoredContext;
  runId?: string;
  attempts: number;
  eventKey?: string;
}): Promise<RunRecord> {
  const now = new Date();
  const failed = input.outcome.status === "failed";
  const scheduled = input.outcome.status === "scheduled";
  const exhausted = failed && input.attempts >= MAX_ATTEMPTS;
  const status = failed ? (exhausted ? "dead" : "failed") : input.outcome.status;

  const data = {
    status,
    trigger: input.trigger,
    log: input.outcome.log,
    attempts: input.attempts,
    nextAttemptAt: failed ? nextAttemptAtFor(input.attempts, now) : null,
    scheduledFor: scheduled && input.outcome.scheduledFor ? new Date(input.outcome.scheduledFor) : null,
    deadLetteredAt: exhausted ? now : null,
    context: JSON.stringify(input.context),
    // A failed run waiting for a retry is still in flight; only close it once
    // it has succeeded, been skipped or exhausted its attempts.
    finishedAt: scheduled ? null : failed && !exhausted ? null : now,
    ...(scheduled
      ? { resume: JSON.stringify(input.outcome.resume ?? {}) }
      : failed
        ? {}
        : { resume: "" }),
  };

  let run;
  if (input.runId) {
    run = await prisma.workflowRun.update({ where: { id: input.runId }, data });
  } else {
    try {
      run = await prisma.workflowRun.create({
        data: {
          workflowId: input.workflow.id,
          graph: input.workflow.graph,
          ...(input.eventKey ? { eventKey: input.eventKey } : {}),
          ...data,
        },
      });
      await prisma.workflow
        .update({
          where: { id: input.workflow.id },
          data: { runCount: { increment: 1 }, lastRunAt: now },
        })
        .catch(() => undefined);
    } catch (error) {
      if (input.eventKey && isUniqueViolation(error)) {
        const existing = await prisma.workflowRun.findFirst({
          where: { workflowId: input.workflow.id, eventKey: input.eventKey },
        });
        if (existing) return recordFromRow(existing);
      }
      throw error;
    }
  }

  if (exhausted) {
    await createNotification({
      organizationId: input.organizationId,
      title: `Automation gave up: ${input.workflow.name}`,
      body: `${input.attempts} attempts failed. Last error: ${input.outcome.log}`,
      moduleId: "automation",
      level: "danger",
    }).catch(() => undefined);
    logger.warn(
      { workflowId: input.workflow.id, runId: run.id },
      "Workflow run dead-lettered after retries",
    );
  }

  return {
    ...recordFromRow(run),
    ...(input.outcome.nodes ? { nodes: input.outcome.nodes } : {}),
  };
}

/** Schedules a delayed trigger run without executing anything yet. */
export async function scheduleWorkflowRun(input: {
  workflow: WorkflowShape;
  actor: WorkflowActor;
  trigger: string;
  delayMs: number;
  context?: StoredContext;
  eventKey?: string;
}): Promise<RunRecord> {
  const runAt = new Date(Date.now() + Math.max(input.delayMs, 1_000));
  const context: StoredContext = {
    userId: input.actor.userId,
    userName: input.actor.userName,
    moduleId: input.workflow.moduleId,
    recordId: input.actor.recordId ?? null,
    ...input.context,
  };

  try {
    const run = await prisma.workflowRun.create({
      data: {
        workflowId: input.workflow.id,
        status: "scheduled",
        trigger: input.trigger,
        log: `Scheduled to run at ${runAt.toISOString()}`,
        attempts: 1,
        scheduledFor: runAt,
        context: JSON.stringify(context),
        graph: input.workflow.graph,
        ...(input.eventKey ? { eventKey: input.eventKey } : {}),
      },
    });
    await prisma.workflow
      .update({
        where: { id: input.workflow.id },
        data: { runCount: { increment: 1 }, lastRunAt: new Date() },
      })
      .catch(() => undefined);
    return recordFromRow(run);
  } catch (error) {
    if (input.eventKey && isUniqueViolation(error)) {
      const existing = await prisma.workflowRun.findFirst({
        where: { workflowId: input.workflow.id, eventKey: input.eventKey },
      });
      if (existing) return recordFromRow(existing);
    }
    throw error;
  }
}

/** Runs a workflow once and records what happened. */
export async function runWorkflowNow(input: {
  workflow: WorkflowShape;
  actor: WorkflowActor;
  trigger: string;
  context?: StoredContext;
  eventKey?: string;
  /** Delay the whole run; used by the "wait before running" trigger option. */
  delayMs?: number;
  /** Extra recordless values (WhatsApp text, phone, conversation). */
  recordless?: boolean;
}): Promise<RunRecord> {
  if (input.delayMs && input.delayMs > 0) {
    return scheduleWorkflowRun({
      workflow: input.workflow,
      actor: input.actor,
      trigger: input.trigger,
      delayMs: input.delayMs,
      ...(input.context ? { context: input.context } : {}),
      ...(input.eventKey ? { eventKey: input.eventKey } : {}),
    });
  }

  const fullContext: StoredContext = {
    userId: input.actor.userId,
    userName: input.actor.userName,
    moduleId: input.workflow.moduleId,
    recordId: input.actor.recordId ?? null,
    ...input.context,
  };

  /*
   * A webhook can be retried before the first attempt finishes. Claim the row
   * first so the unique eventKey makes the second delivery a no-op instead of
   * sending the customer a second message.
   */
  let claimedId: string | undefined;
  if (input.eventKey) {
    try {
      const claimed = await prisma.workflowRun.create({
        data: {
          workflowId: input.workflow.id,
          status: "running",
          trigger: input.trigger,
          log: "Running",
          attempts: 1,
          context: JSON.stringify(fullContext),
          graph: input.workflow.graph,
          eventKey: input.eventKey,
        },
      });
      claimedId = claimed.id;
    } catch (error) {
      if (isUniqueViolation(error)) {
        const existing = await prisma.workflowRun.findFirst({
          where: { workflowId: input.workflow.id, eventKey: input.eventKey },
        });
        if (existing) return recordFromRow(existing);
      }
      throw error;
    }
  }

  const outcome = await executeWorkflow(
    input.workflow,
    input.actor,
    input.recordless
      ? { recordless: true, overrides: overridesFromContext(fullContext) }
      : { overrides: overridesFromContext(fullContext) },
  );

  return recordOutcome({
    organizationId: input.actor.organizationId,
    workflow: input.workflow,
    trigger: input.trigger,
    outcome,
    context: fullContext,
    attempts: 1,
    ...(claimedId ? { runId: claimedId } : {}),
    ...(input.eventKey ? { eventKey: input.eventKey } : {}),
  });
}

/** A claimed scheduled row gets this lease; if the process dies, the tick recovers it. */
const SCHEDULED_LEASE_MS = 10 * 60_000;

const flagOn = (value: unknown): boolean => value === true || value === "true" || value === "1" || value === 1;

/**
 * Stop rules checked before a delayed/drip step runs. These are the two stop
 * conditions the engine can honestly verify: the customer replied, or the
 * record is already won/confirmed. Returning a reason skips the remaining steps.
 */
async function stopRuleReason(input: {
  organizationId: string;
  trigger: StoredContext;
  recordId: string | null;
  startedAt: Date;
  stopOnReply: boolean;
  stopOnConverted: boolean;
}): Promise<string | null> {
  if (input.stopOnReply) {
    const digits = (input.trigger.phone ?? "").replace(/\D/g, "");
    let conversationIds: string[] = [];
    if (input.trigger.conversationId) {
      conversationIds = [input.trigger.conversationId];
    } else if (digits.length >= 6) {
      const conversations = await prisma.conversation.findMany({
        where: {
          organizationId: input.organizationId,
          contactPhone: { contains: digits.slice(-10) },
        },
        select: { id: true },
        take: 20,
      });
      conversationIds = conversations.map((conversation) => conversation.id);
    }
    if (!conversationIds.length && input.recordId) {
      const conversations = await prisma.conversation.findMany({
        where: { organizationId: input.organizationId, recordId: input.recordId },
        select: { id: true },
        take: 20,
      });
      conversationIds = conversations.map((conversation) => conversation.id);
    }
    if (conversationIds.length) {
      const reply = await prisma.message.findFirst({
        where: {
          conversationId: { in: conversationIds },
          direction: "in",
          createdAt: { gt: input.startedAt },
        },
        select: { id: true },
      });
      if (reply) return "Stopped — the customer replied before this step";
    }
  }
  if (input.stopOnConverted && input.recordId) {
    const record = await prisma.record.findUnique({
      where: { id: input.recordId },
      select: { status: true },
    });
    const converted = ["Won", "Converted", "Confirmed", "Booked", "Accepted", "Paid", "Completed"];
    if (record && converted.includes(record.status)) {
      return `Stopped — record is already ${record.status}`;
    }
  }
  return null;
}

/** Executes a scheduled row: either the first segment of a delayed trigger or a Wait continuation. */
export async function runScheduledWorkflowRuns(now = new Date()): Promise<{ ran: number }> {
  // A crash after the claim used to leave the row "running" forever. The
  // scheduledFor value doubles as a lease while it runs.
  await prisma.workflowRun.updateMany({
    where: { status: "running", scheduledFor: { lte: now } },
    data: { status: "scheduled" },
  });

  const due = await prisma.workflowRun.findMany({
    where: { status: "scheduled", scheduledFor: { lte: now } },
    include: { workflow: true },
    orderBy: { scheduledFor: "asc" },
    take: 25,
  });

  let ran = 0;
  for (const run of due) {
    const claimed = await prisma.workflowRun.updateMany({
      where: { id: run.id, status: "scheduled" },
      data: { status: "running", scheduledFor: new Date(now.getTime() + SCHEDULED_LEASE_MS) },
    });
    if (claimed.count === 0) continue;

    const workflow = run.workflow;
    const stored = parseStoredContext(run.context);

    if (workflow.status !== "Active") {
      await prisma.workflowRun.update({
        where: { id: run.id },
        data: {
          status: "skipped",
          log: "Workflow is paused — the scheduled run was not resumed",
          scheduledFor: null,
          resume: "",
          finishedAt: new Date(),
        },
      });
      continue;
    }

    // Stop rules: a drip sequence must not keep messaging a customer who has
    // already replied or converted. Checked on every scheduled resume.
    const runGraph = parseGraph(run.graph || workflow.graph);
    const triggerNode = runGraph?.nodes.find((node) => node.type === "trigger");
    const stopOnReply = flagOn(triggerNode?.config?.["stopOnReply"]);
    const stopOnConverted = flagOn(triggerNode?.config?.["stopOnConverted"]);
    if (stopOnReply || stopOnConverted) {
      const stopped = await stopRuleReason({
        organizationId: workflow.organizationId,
        trigger: stored,
        recordId: stored.recordId ?? null,
        startedAt: run.startedAt,
        stopOnReply,
        stopOnConverted,
      });
      if (stopped) {
        await prisma.workflowRun.update({
          where: { id: run.id },
          data: {
            status: "skipped",
            log: stopped,
            scheduledFor: null,
            resume: "",
            finishedAt: new Date(),
          },
        });
        continue;
      }
    }

    try {
      const resume = parseResume(run.resume);
      const outcome = await executeWorkflow(
        { ...workflow, graph: run.graph || workflow.graph },
        {
          organizationId: workflow.organizationId,
          userId: stored.userId ?? "",
          userName: stored.userName ?? "Automation",
          recordId: stored.recordId ?? null,
        },
        {
          ...(resume ? { resume } : {}),
          graph: run.graph || workflow.graph,
          ...(stored.message || stored.phone || stored.conversationId
            ? { recordless: true, overrides: overridesFromContext(stored) }
            : {}),
        },
      );

      await recordOutcome({
        organizationId: workflow.organizationId,
        workflow: { ...workflow, graph: run.graph || workflow.graph },
        trigger: run.trigger,
        outcome,
        context: stored,
        runId: run.id,
        attempts: Math.max(run.attempts, 1),
      });
      ran += 1;
    } catch (error) {
      logger.error({ err: error, runId: run.id }, "Scheduled workflow run threw");
      await recordOutcome({
        organizationId: workflow.organizationId,
        workflow,
        trigger: run.trigger,
        outcome: {
          status: "failed",
          log: error instanceof Error ? error.message : "Scheduled run failed",
        },
        context: stored,
        runId: run.id,
        attempts: Math.max(run.attempts, 1),
      }).catch(() => undefined);
    }
  }

  return { ran };
}

/** Executes one existing run again, against the record that triggered it. */
async function replayRun(input: {
  run: {
    id: string;
    attempts: number;
    context: string;
    trigger: string;
    graph?: string;
    resume?: string;
  };
  workflow: WorkflowShape & { status: string };
  organizationId: string;
  attempts: number;
  runId?: string;
}): Promise<RunRecord> {
  const stored = parseStoredContext(input.run.context);

  if (input.workflow.status !== "Active") {
    return recordOutcome({
      organizationId: input.organizationId,
      workflow: input.workflow,
      trigger: input.run.trigger,
      outcome: { status: "skipped", log: "Workflow is paused — nothing ran" },
      context: stored,
      ...(input.runId ? { runId: input.runId } : {}),
      attempts: input.attempts,
    });
  }

  const resume = parseResume(input.run.resume);
  const graph = input.run.graph || input.workflow.graph;
  const outcome = await executeWorkflow(
    { ...input.workflow, graph },
    {
      organizationId: input.organizationId,
      userId: stored.userId ?? "",
      userName: stored.userName ?? "Automation",
      recordId: stored.recordId ?? null,
    },
    {
      ...(resume ? { resume } : {}),
      graph,
      ...(stored.message || stored.phone || stored.conversationId
        ? { recordless: true, overrides: overridesFromContext(stored) }
        : {}),
    },
  );

  return recordOutcome({
    organizationId: input.organizationId,
    workflow: input.workflow,
    trigger: input.run.trigger,
    outcome,
    context: stored,
    ...(input.runId ? { runId: input.runId } : {}),
    attempts: input.attempts,
  });
}

/**
 * Picks up failed runs whose backoff has elapsed and tries them again.
 *
 * The claim moves `nextAttemptAt` forward before the attempt runs, so two API
 * nodes cannot both execute the same retry, and a crash mid-attempt leaves the
 * run failed-and-due rather than stuck in an "in progress" state nobody clears.
 */
export async function retryDueWorkflowRuns(now = new Date()): Promise<{ retried: number }> {
  const due = await prisma.workflowRun.findMany({
    where: { status: "failed", nextAttemptAt: { lte: now } },
    include: { workflow: true },
    orderBy: { nextAttemptAt: "asc" },
    take: 25,
  });

  let retried = 0;
  for (const run of due) {
    const claimed = await prisma.workflowRun.updateMany({
      where: { id: run.id, status: "failed", nextAttemptAt: { lte: now } },
      data: { nextAttemptAt: new Date(now.getTime() + retryDelayMs(run.attempts + 1)) },
    });
    if (claimed.count === 0) continue;

    try {
      await replayRun({
        run,
        workflow: run.workflow,
        organizationId: run.workflow.organizationId,
        attempts: run.attempts + 1,
        runId: run.id,
      });
      retried += 1;
    } catch (error) {
      logger.error({ err: error, runId: run.id }, "Workflow retry threw");
      await recordOutcome({
        organizationId: run.workflow.organizationId,
        workflow: run.workflow,
        trigger: run.trigger,
        outcome: {
          status: "failed",
          log: error instanceof Error ? error.message : "Retry failed",
        },
        context: parseStoredContext(run.context),
        runId: run.id,
        attempts: run.attempts + 1,
      }).catch(() => undefined);
    }
  }

  return { retried };
}

/** A person pressed "Try again" on a failed or dead run. */
export async function retryWorkflowRunById(
  runId: string,
  organizationId: string,
): Promise<RunRecord | null> {
  const run = await prisma.workflowRun.findFirst({
    where: { id: runId, workflow: { organizationId } },
    include: { workflow: true },
  });
  if (!run) return null;
  // Only failed or dead-lettered runs can be replayed by hand — retrying a
  // scheduled/running run would send the same customer message twice.
  if (run.status !== "failed" && run.status !== "dead") return null;

  return replayRun({
    run,
    workflow: run.workflow,
    organizationId,
    attempts: run.attempts + 1 > MAX_ATTEMPTS ? 1 : run.attempts + 1,
    runId: run.id,
  });
}

/** A person decided a dead run should not be tried again. */
export async function discardWorkflowRunById(
  runId: string,
  organizationId: string,
): Promise<boolean> {
  const run = await prisma.workflowRun.findFirst({
    where: { id: runId, workflow: { organizationId } },
  });
  if (!run) return false;
  // Discarding only applies to a failed/dead run; a scheduled or running one
  // must go through its own lifecycle.
  if (run.status !== "failed" && run.status !== "dead") return false;

  await prisma.workflowRun.update({
    where: { id: run.id },
    data: {
      status: "discarded",
      nextAttemptAt: null,
      scheduledFor: null,
      resume: "",
      log: `${run.log}${run.log ? " · " : ""}Discarded by a person — it will not run again`,
      finishedAt: new Date(),
    },
  });
  return true;
}

let timer: ReturnType<typeof setInterval> | null = null;

/** Starts the in-process scheduler: retries due failures and due delayed runs. */
export function startWorkflowRetryScheduler(intervalMs = 30_000): void {
  if (timer) return;
  const tick = () => {
    void retryDueWorkflowRuns().catch((error: unknown) => {
      logger.error({ err: error }, "Workflow retry loop failed");
    });
    void runScheduledWorkflowRuns().catch((error: unknown) => {
      logger.error({ err: error }, "Workflow delay loop failed");
    });
  };
  // Catch anything that came due while the server was restarting.
  setTimeout(tick, 5_000);
  timer = setInterval(tick, intervalMs);
}

export function stopWorkflowRetryScheduler(): void {
  if (timer) clearInterval(timer);
  timer = null;
}
