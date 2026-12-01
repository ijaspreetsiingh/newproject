-- Move Forms and Inventory off the `Organization.settings` JSON dataset and
-- add a durable idempotency record for the conversion endpoints.
--
-- Written to be safe to re-run: table, index and constraint creation is
-- guarded, so an interrupted deploy can be retried without a manual cleanup.

CREATE TABLE IF NOT EXISTS "FormDefinition" (
    "id"             TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "externalId"     TEXT NOT NULL,
    "slug"           TEXT NOT NULL DEFAULT '',
    "name"           TEXT NOT NULL DEFAULT '',
    "title"          TEXT NOT NULL DEFAULT '',
    "description"    TEXT NOT NULL DEFAULT '',
    "published"      BOOLEAN NOT NULL DEFAULT false,
    "fields"         TEXT NOT NULL DEFAULT '[]',
    "data"           TEXT NOT NULL DEFAULT '{}',
    "deletedAt"      TIMESTAMP(3),
    "deletedBy"      TEXT,
    "createdById"    TEXT,
    "updatedById"    TEXT,
    "createdAt"      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"      TIMESTAMP(3) NOT NULL,
    CONSTRAINT "FormDefinition_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "FormDefinition_organizationId_externalId_key"
    ON "FormDefinition"("organizationId", "externalId");
CREATE INDEX IF NOT EXISTS "FormDefinition_organizationId_slug_idx"
    ON "FormDefinition"("organizationId", "slug");
CREATE INDEX IF NOT EXISTS "FormDefinition_organizationId_published_deletedAt_idx"
    ON "FormDefinition"("organizationId", "published", "deletedAt");

CREATE TABLE IF NOT EXISTS "InventoryItem" (
    "id"             TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "collection"     TEXT NOT NULL,
    "externalId"     TEXT NOT NULL,
    "name"           TEXT NOT NULL DEFAULT '',
    "code"           TEXT NOT NULL DEFAULT '',
    "status"         TEXT NOT NULL DEFAULT '',
    "destination"    TEXT NOT NULL DEFAULT '',
    "price"          DECIMAL(14,2) NOT NULL DEFAULT 0,
    "position"       INTEGER NOT NULL DEFAULT 0,
    "data"           TEXT NOT NULL DEFAULT '{}',
    "deletedAt"      TIMESTAMP(3),
    "deletedBy"      TEXT,
    "createdById"    TEXT,
    "updatedById"    TEXT,
    "createdAt"      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"      TIMESTAMP(3) NOT NULL,
    CONSTRAINT "InventoryItem_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "InventoryItem_organizationId_collection_externalId_key"
    ON "InventoryItem"("organizationId", "collection", "externalId");
CREATE INDEX IF NOT EXISTS "InventoryItem_organizationId_collection_deletedAt_idx"
    ON "InventoryItem"("organizationId", "collection", "deletedAt");
CREATE INDEX IF NOT EXISTS "InventoryItem_organizationId_collection_position_idx"
    ON "InventoryItem"("organizationId", "collection", "position");

CREATE TABLE IF NOT EXISTS "CollectionVersion" (
    "id"             TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "namespace"      TEXT NOT NULL,
    "collection"     TEXT NOT NULL,
    "version"        INTEGER NOT NULL DEFAULT 0,
    "updatedAt"      TIMESTAMP(3) NOT NULL,
    CONSTRAINT "CollectionVersion_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "CollectionVersion_organizationId_namespace_collection_key"
    ON "CollectionVersion"("organizationId", "namespace", "collection");

CREATE TABLE IF NOT EXISTS "IdempotencyKey" (
    "id"             TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "key"            TEXT NOT NULL,
    "operation"      TEXT NOT NULL,
    "status"         TEXT NOT NULL DEFAULT 'pending',
    "response"       TEXT NOT NULL DEFAULT '{}',
    "createdAt"      TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"      TIMESTAMP(3) NOT NULL,
    CONSTRAINT "IdempotencyKey_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "IdempotencyKey_organizationId_key_key"
    ON "IdempotencyKey"("organizationId", "key");
CREATE INDEX IF NOT EXISTS "IdempotencyKey_organizationId_createdAt_idx"
    ON "IdempotencyKey"("organizationId", "createdAt");

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'FormDefinition_organizationId_fkey') THEN
        ALTER TABLE "FormDefinition" ADD CONSTRAINT "FormDefinition_organizationId_fkey"
            FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'InventoryItem_organizationId_fkey') THEN
        ALTER TABLE "InventoryItem" ADD CONSTRAINT "InventoryItem_organizationId_fkey"
            FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CollectionVersion_organizationId_fkey') THEN
        ALTER TABLE "CollectionVersion" ADD CONSTRAINT "CollectionVersion_organizationId_fkey"
            FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'IdempotencyKey_organizationId_fkey') THEN
        ALTER TABLE "IdempotencyKey" ADD CONSTRAINT "IdempotencyKey_organizationId_fkey"
            FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;
