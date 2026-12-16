-- Reconciles migration history with the schema that development databases
-- already have (some columns were added with `prisma db push` during earlier
-- work, and three migration files were edited after they had been applied).
--
-- Existing databases already match this state, so this migration is MARKED
-- APPLIED rather than executed. A fresh database applies it normally and ends
-- up with exactly the same schema.

-- Drop and recreate the PackageVersion foreign keys so their definitions match
-- the Prisma schema (ON DELETE behaviour).
ALTER TABLE "PackageVersion" DROP CONSTRAINT "PackageVersion_createdById_fkey";
ALTER TABLE "PackageVersion" DROP CONSTRAINT "PackageVersion_organizationId_fkey";
ALTER TABLE "PackageVersion" DROP CONSTRAINT "PackageVersion_packageId_fkey";

-- `activities` has no database-level default; the application always writes it.
ALTER TABLE "ItineraryDay" ALTER COLUMN "activities" DROP DEFAULT;

-- WorkflowRun retry/resume fields.
ALTER TABLE "WorkflowRun" ADD COLUMN     "eventKey" TEXT,
ADD COLUMN     "graph" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "resume" TEXT NOT NULL DEFAULT '';

CREATE UNIQUE INDEX "WorkflowRun_workflowId_eventKey_key" ON "WorkflowRun"("workflowId", "eventKey");

ALTER TABLE "PackageVersion" ADD CONSTRAINT "PackageVersion_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PackageVersion" ADD CONSTRAINT "PackageVersion_packageId_fkey" FOREIGN KEY ("packageId") REFERENCES "Record"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PackageVersion" ADD CONSTRAINT "PackageVersion_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
