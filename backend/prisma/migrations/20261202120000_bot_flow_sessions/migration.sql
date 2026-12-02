-- Durable state for WhatsApp chatbot conversations.
--
-- Before this table the flow engine guessed the current step from the last
-- outbound message's JSON, so any message an agent sent in between silently
-- killed the flow and captured answers were never stored. This table keeps the
-- step, the answers and the lead the flow produced.
--
-- Guarded so a retried deploy after an interrupted migration is safe.

CREATE TABLE IF NOT EXISTS "BotFlowSession" (
    "id"             TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "flowId"         TEXT NOT NULL,
    "stepId"         TEXT NOT NULL DEFAULT '',
    "stepIndex"      INTEGER NOT NULL DEFAULT 0,
    "status"         TEXT NOT NULL DEFAULT 'Active',
    "answers"        TEXT NOT NULL DEFAULT '[]',
    "leadId"         TEXT,
    "createdAt"      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"      TIMESTAMP(3) NOT NULL,
    CONSTRAINT "BotFlowSession_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "BotFlowSession_conversationId_key"
    ON "BotFlowSession"("conversationId");
CREATE INDEX IF NOT EXISTS "BotFlowSession_organizationId_status_idx"
    ON "BotFlowSession"("organizationId", "status");
CREATE INDEX IF NOT EXISTS "BotFlowSession_flowId_idx"
    ON "BotFlowSession"("flowId");

DO $$ BEGIN
    ALTER TABLE "BotFlowSession"
        ADD CONSTRAINT "BotFlowSession_organizationId_fkey"
        FOREIGN KEY ("organizationId") REFERENCES "Organization"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    ALTER TABLE "BotFlowSession"
        ADD CONSTRAINT "BotFlowSession_flowId_fkey"
        FOREIGN KEY ("flowId") REFERENCES "BotFlow"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
