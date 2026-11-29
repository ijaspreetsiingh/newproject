-- Add scheduledFor column to WorkflowRun (was missing from earlier migrations)
ALTER TABLE "WorkflowRun" ADD COLUMN IF NOT EXISTS "scheduledFor" TIMESTAMP(3);
CREATE INDEX IF NOT EXISTS "WorkflowRun_status_scheduledFor_idx" ON "WorkflowRun"("status", "scheduledFor");
