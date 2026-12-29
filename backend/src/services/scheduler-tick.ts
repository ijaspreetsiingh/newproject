/**
 * External scheduler tick (for serverless / multi-node deployments).
 *
 * The API normally starts its own in-process schedulers (see index.ts). On
 * Netlify/Lambda there is no long-lived process, so the same idempotent jobs
 * are exposed through `POST /api/v1/cron/tick` (protected by CRON_SECRET) and
 * invoked by the Netlify scheduled function or any external cron.
 *
 * Every job is safe to run concurrently / twice: claims are conditional, and
 * reminders dedupe by date. Failures are isolated per job, logged, counted in
 * metrics and sent to the alert webhook so a silent cron failure is visible.
 */

import { prisma } from "../lib/prisma";
import { logger } from "../lib/logger";
import { incrementMetric } from "../lib/metrics";
import { alertInBackground } from "./alerting";
import { runDueDigests } from "./digest";
import { runFollowUps } from "./followups";
import { drainWebhookRetries } from "./webhook-dispatch";
import { runScheduledCampaigns } from "./campaign-scheduler";
import { retryDueWorkflowRuns, runScheduledWorkflowRuns } from "./workflow-runs";
import { markOverdueInvoices } from "./invoice-overdue";
import { checkSlaBreaches } from "./sla";
import { purgeExpiredTrash, readPurgeSettings } from "./trash-purge";
import { releaseHotelAllotments } from "./hotel-allotment-scheduler";
import { runWhatsAppSmsFallbacks } from "./whatsapp-sms-fallback";
import { runBotFlowDelays } from "./bot-flow";

export type SchedulerJobResult = {
  name: string;
  ok: boolean;
  durationMs: number;
  summary?: unknown;
  error?: string;
};

type SchedulerJob = {
  name: string;
  run: () => Promise<unknown>;
};

export const SCHEDULER_JOBS: SchedulerJob[] = [
  { name: "digest", run: () => runDueDigests() },
  { name: "followups", run: () => runFollowUps() },
  { name: "webhook_retries", run: () => drainWebhookRetries() },
  { name: "campaigns", run: () => runScheduledCampaigns() },
  { name: "workflow_delays", run: () => runScheduledWorkflowRuns() },
  { name: "workflow_retries", run: () => retryDueWorkflowRuns() },
  { name: "invoice_overdue", run: () => markOverdueInvoices() },
  {
    name: "sla",
    run: async () => {
      const orgs = await prisma.record.findMany({
        where: { moduleId: "support", deletedAt: null, status: { in: ["Open", "In progress"] } },
        distinct: ["organizationId"],
        select: { organizationId: true },
      });
      let escalated = 0;
      for (const { organizationId } of orgs) {
        escalated += await checkSlaBreaches(organizationId);
      }
      return { organizations: orgs.length, escalated };
    },
  },
  {
    name: "trash_purge",
    run: async () => {
      const orgs = await prisma.organization.findMany({ select: { id: true, settings: true } });
      let purged = 0;
      for (const org of orgs) {
        const { purgeAfterDays } = readPurgeSettings(org.settings);
        if (purgeAfterDays === 0) continue;
        purged += await purgeExpiredTrash(org.id);
      }
      return { organizations: orgs.length, purged };
    },
  },
  {
    name: "hotel_allotments",
    run: async () => {
      const orgs = await prisma.organization.findMany({ select: { id: true } });
      let released = 0;
      for (const org of orgs) {
        released += await releaseHotelAllotments(org.id);
      }
      return { organizations: orgs.length, released };
    },
  },
  { name: "whatsapp_sms_fallback", run: () => runWhatsAppSmsFallbacks() },
  { name: "bot_flow_delays", run: () => runBotFlowDelays() },
];

export async function runSchedulerTick(
  only?: string[],
): Promise<{ results: SchedulerJobResult[]; ok: number; failed: number }> {
  const jobs = only?.length
    ? SCHEDULER_JOBS.filter((job) => only.includes(job.name))
    : SCHEDULER_JOBS;
  const results: SchedulerJobResult[] = [];

  for (const job of jobs) {
    const started = Date.now();
    try {
      const summary = await job.run();
      const durationMs = Date.now() - started;
      results.push({ name: job.name, ok: true, durationMs, summary });
      incrementMetric("scheduler_job", { job: job.name, result: "ok" });
      logger.info({ job: job.name, durationMs }, "Scheduler job completed");
    } catch (error) {
      const durationMs = Date.now() - started;
      const message = (error instanceof Error ? error.message : String(error)).slice(0, 300);
      results.push({ name: job.name, ok: false, durationMs, error: message });
      incrementMetric("scheduler_job", { job: job.name, result: "failed" });
      logger.error({ job: job.name, err: error }, "Scheduler job failed");
      alertInBackground({
        key: `scheduler:${job.name}`,
        title: `Scheduled job failed: ${job.name}`,
        body: message,
        level: "error",
      });
    }
  }

  const failed = results.filter((result) => !result.ok).length;
  return { results, ok: results.length - failed, failed };
}
