-- Package versioning: every time a package record is saved or published, a
-- frozen snapshot is stored so quotations keep their original price,
-- itinerary and seats even after the package is edited or republished.

CREATE TABLE "PackageVersion" (
    "id"            TEXT NOT NULL PRIMARY KEY,
    "organizationId" TEXT NOT NULL,
    "packageId"     TEXT NOT NULL,
    "version"       INTEGER NOT NULL DEFAULT 1,
    "snapshot"      TEXT NOT NULL DEFAULT '{}',
    "isCurrent"     BOOLEAN NOT NULL DEFAULT false,
    "createdAt"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdById"   TEXT,
    "createdByName" TEXT NOT NULL DEFAULT 'System',

    CONSTRAINT "PackageVersion_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE,
    CONSTRAINT "PackageVersion_packageId_fkey" FOREIGN KEY ("packageId") REFERENCES "Record"("id") ON DELETE CASCADE,
    CONSTRAINT "PackageVersion_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL
);

CREATE INDEX "PackageVersion_organizationId_packageId_idx" ON "PackageVersion"("organizationId", "packageId");
CREATE INDEX "PackageVersion_organizationId_packageId_version_idx" ON "PackageVersion"("organizationId", "packageId", "version");
CREATE INDEX "PackageVersion_organizationId_isCurrent_idx" ON "PackageVersion"("organizationId", "isCurrent");
