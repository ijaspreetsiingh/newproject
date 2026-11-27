import type { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";
import type { RecordDto } from "./records";

/**
 * Creates a frozen snapshot of a package record as a new version.
 *
 * Called whenever a package record is created or updated. The snapshot
 * stores the record's core fields plus its `extra` JSON so that quotations
 * linked to this version can reproduce the exact price, itinerary and seats
 * at the time of quoting.
 *
 * Returns the created version, or null if the module is not "packages".
 */
export async function createPackageVersion({
  organizationId,
  packageId,
  record,
  createdById,
  createdByName = "System",
}: {
  organizationId: string;
  packageId: string;
  record: RecordDto;
  createdById?: string | null;
  createdByName?: string;
}): Promise<{ id: string; version: number } | null> {
  // Determine the next version number for this package.
  const existing = await prisma.packageVersion.findFirst({
    where: { organizationId, packageId },
    orderBy: { version: "desc" },
    select: { version: true },
  });
  const nextVersion = (existing?.version ?? 0) + 1;

  // Build the snapshot from the record DTO.
  const snapshot: Record<string, unknown> = {
    reference: record.reference,
    name: record.name,
    detail: record.detail,
    destination: record.destination,
    owner: record.owner,
    branch: record.branch,
    date: record.date,
    amount: record.amount,
    currency: record.currency,
    status: record.status,
    email: record.email,
    phone: record.phone,
    source: record.source,
    notes: record.notes,
    extra: record.extra,
    meta: record.meta,
  };

  // Mark all previous versions as not current, then create the new one.
  const version = await prisma.$transaction(async (tx) => {
    await tx.packageVersion.updateMany({
      where: { organizationId, packageId, isCurrent: true },
      data: { isCurrent: false },
    });

    return tx.packageVersion.create({
      data: {
        organizationId,
        packageId,
        version: nextVersion,
        snapshot: JSON.stringify(snapshot),
        isCurrent: true,
        createdById: createdById ?? null,
        createdByName,
      },
      select: { id: true, version: true },
    });
  });

  return { id: version.id, version: version.version };
}

/**
 * Lists all versions of a package, newest first.
 */
export async function listPackageVersions({
  organizationId,
  packageId,
}: {
  organizationId: string;
  packageId: string;
}) {
  return prisma.packageVersion.findMany({
    where: { organizationId, packageId },
    orderBy: { version: "desc" },
    include: {
      user: { select: { id: true, name: true } },
    },
  });
}

/**
 * Returns a single package version by id, scoped to the organization.
 */
export async function getPackageVersion({
  organizationId,
  versionId,
}: {
  organizationId: string;
  versionId: string;
}) {
  return prisma.packageVersion.findFirst({
    where: { organizationId, id: versionId },
    include: {
      user: { select: { id: true, name: true } },
      package: {
        select: { id: true, reference: true, name: true },
      },
    },
  });
}

/**
 * Returns the current (latest) version of a package, or null if none exists.
 */
export async function getCurrentPackageVersion({
  organizationId,
  packageId,
}: {
  organizationId: string;
  packageId: string;
}) {
  return prisma.packageVersion.findFirst({
    where: { organizationId, packageId, isCurrent: true },
    select: { id: true, version: true },
  });
}

/**
 * Parses a PackageVersion snapshot JSON back into a plain object.
 */
export function parsePackageVersionSnapshot(version: {
  snapshot: string;
}): Record<string, unknown> {
  try {
    return JSON.parse(version.snapshot) as Record<string, unknown>;
  } catch {
    return {};
  }
}

/**
 * Extracts the package version id a quotation was built from, if any.
 * Stored in the quotation record's `extra` JSON under "packageVersionId".
 */
export function quotationPackageVersionId(quotation: {
  extra?: Record<string, unknown>;
}): string | null {
  const v = quotation.extra?.["packageVersionId"];
  return typeof v === "string" ? v : null;
}

/**
 * Returns the extra patch to store on a quotation when it is created from a
 * package version, linking it to that version.
 */
export function quotationExtraWithPackageVersion(
  packageVersionId: string | null,
): Record<string, unknown> {
  if (!packageVersionId) return {};
  return { packageVersionId };
}
