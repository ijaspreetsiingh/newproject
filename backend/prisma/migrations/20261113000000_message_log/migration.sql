-- Every SMS the workspace sends or queues gets a row here.
--
-- SMS has no subject line and carries the provider's message id instead, so it
-- is logged separately from EmailOutbox. The row is written *before* dispatch,
-- so a message is never silently lost — with no provider configured it simply
-- stays "queued" until someone sets one up.

CREATE TABLE "MessageLog" (
    "id"               TEXT NOT NULL,
    "organizationId"   TEXT NOT NULL,
    "channel"          TEXT NOT NULL DEFAULT 'SMS',
    "direction"        TEXT NOT NULL DEFAULT 'out',
    "toAddress"        TEXT NOT NULL,
    "body"             TEXT NOT NULL DEFAULT '',
    "status"           TEXT NOT NULL DEFAULT 'queued',
    "template"         TEXT,
    "externalId"       TEXT,
    "errorMessage"     TEXT,
    "relatedModule"    TEXT,
    "relatedReference" TEXT,
    "createdById"      TEXT,
    "createdAt"        TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MessageLog_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "MessageLog_organizationId_createdAt_idx" ON "MessageLog"("organizationId", "createdAt");
CREATE INDEX "MessageLog_organizationId_channel_idx" ON "MessageLog"("organizationId", "channel");

ALTER TABLE "MessageLog" ADD CONSTRAINT "MessageLog_organizationId_fkey"
    FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
