import { randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { isSqlite, prisma } from "../lib/prisma";
import type { Tx } from "../lib/prisma";
import { BadRequestError, ConflictError } from "../lib/errors";
import { parseJson, stringifyJson } from "../lib/utils";

/**
 * Table-backed replacements for the old organisation JSON datasets.
 *
 * Forms and Inventory used to live inside `Organization.settings` as one
 * document per module. That made every save rewrite the whole document and
 * capped a workspace at 8 MB. These helpers store one row per item instead,
 * while keeping the exact `GET /:collection` → array / `PUT /:collection`
 * contract the frontend already speaks.
 */

export type TableNamespace = "forms" | "inventory";

type Db = Tx | typeof prisma;

function recordOf(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function textOf(value: unknown): string {
  return typeof value === "string" ? value : typeof value === "number" ? String(value) : "";
}

function firstText(item: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const value = textOf(item[key]);
    if (value.trim()) return value;
  }
  return "";
}

function firstNumber(item: Record<string, unknown>, keys: string[]): number {
  for (const key of keys) {
    const value = Number(item[key]);
    if (Number.isFinite(value)) return value;
  }
  return 0;
}

function externalIdOf(item: Record<string, unknown>, prefix: string): string {
  const raw = item["id"];
  if (typeof raw === "string" && raw.trim()) return raw;
  if (typeof raw === "number" && Number.isFinite(raw)) return String(raw);
  return `${prefix}_${Date.now()}_${randomUUID().slice(0, 8)}`;
}

/** PostgreSQL row lock; SQLite serialises writers on its own. */
async function lockOrganization(tx: Tx, organizationId: string): Promise<void> {
  if (isSqlite) return;
  await tx.$queryRaw`SELECT id FROM "Organization" WHERE id = ${organizationId} FOR UPDATE`;
}

async function bumpVersion(
  tx: Tx,
  organizationId: string,
  namespace: TableNamespace,
  collection: string,
  expectedVersion?: number | null,
): Promise<number> {
  await lockOrganization(tx, organizationId);
  const current = await tx.collectionVersion.findUnique({
    where: {
      organizationId_namespace_collection: { organizationId, namespace, collection },
    },
  });
  const version = current?.version ?? 0;
  if (expectedVersion != null && expectedVersion !== version) {
    throw new ConflictError("Version conflict: data changed by another user");
  }
  const next = version + 1;
  await tx.collectionVersion.upsert({
    where: {
      organizationId_namespace_collection: { organizationId, namespace, collection },
    },
    create: { organizationId, namespace, collection, version: next },
    update: { version: next },
  });
  return next;
}

export async function readCollectionVersion(
  organizationId: string,
  namespace: TableNamespace,
  collection: string,
): Promise<number> {
  const row = await prisma.collectionVersion.findUnique({
    where: {
      organizationId_namespace_collection: { organizationId, namespace, collection },
    },
    select: { version: true },
  });
  return row?.version ?? 0;
}

async function hasCollection(
  organizationId: string,
  namespace: TableNamespace,
  collection: string,
): Promise<boolean> {
  const row = await prisma.collectionVersion.findUnique({
    where: {
      organizationId_namespace_collection: { organizationId, namespace, collection },
    },
    select: { id: true },
  });
  return Boolean(row);
}

/* ────────────────────────────── Forms ─────────────────────────────────── */

function formFromRow(row: {
  externalId: string;
  slug: string;
  name: string;
  title: string;
  description: string;
  published: boolean;
  fields: string;
  data: string;
  createdAt: Date;
  updatedAt: Date;
}): Record<string, unknown> {
  const parsed = parseJson<Record<string, unknown>>(row.data, {});
  return {
    ...parsed,
    id: parsed["id"] ?? row.externalId,
    slug: parsed["slug"] ?? row.slug,
    name: parsed["name"] ?? row.name,
    title: parsed["title"] ?? row.title,
    description: parsed["description"] ?? row.description,
    published: parsed["published"] ?? row.published,
    fields: Array.isArray(parsed["fields"]) ? parsed["fields"] : parseJson(row.fields, []),
    createdAt: parsed["createdAt"] ?? row.createdAt.toISOString(),
    updatedAt: parsed["updatedAt"] ?? row.updatedAt.toISOString(),
  };
}

function formRowValues(
  item: Record<string, unknown>,
  externalId: string,
  existing?: { createdAt: Date },
  actorId?: string | null,
) {
  const fields = Array.isArray(item["fields"]) ? item["fields"] : [];
  const now = new Date();
  const data = {
    ...item,
    id: externalId,
    createdAt:
      existing?.createdAt.toISOString() ?? (textOf(item["createdAt"]) || now.toISOString()),
    updatedAt: textOf(item["updatedAt"]) || now.toISOString(),
  };
  return {
    externalId,
    slug: textOf(item["slug"]),
    name: textOf(item["name"]),
    title: textOf(item["title"]),
    description: textOf(item["description"]),
    published: item["published"] === true,
    fields: stringifyJson(fields),
    data: stringifyJson(data),
    updatedById: actorId ?? null,
  };
}

export async function readFormsCollection(organizationId: string): Promise<unknown[] | null> {
  if (!(await hasCollection(organizationId, "forms", "forms"))) return null;
  const rows = await prisma.formDefinition.findMany({
    where: { organizationId, deletedAt: null },
    orderBy: { createdAt: "asc" },
  });
  return rows.map(formFromRow);
}

export async function writeFormsCollection(
  organizationId: string,
  value: unknown,
  actorId?: string | null,
  expectedVersion?: number | null,
): Promise<number> {
  if (!Array.isArray(value)) throw new BadRequestError("Forms collection must be an array");
  return prisma.$transaction(async (tx) => {
    const version = await bumpVersion(tx, organizationId, "forms", "forms", expectedVersion);
    const existing = await tx.formDefinition.findMany({
      where: { organizationId, deletedAt: null },
      select: { externalId: true, createdAt: true },
    });
    const createdAtById = new Map(existing.map((row) => [row.externalId, row.createdAt]));
    const seen = new Set<string>();

    for (const entry of value) {
      const item = recordOf(entry);
      const externalId = externalIdOf(item, "form");
      if (seen.has(externalId)) continue;
      seen.add(externalId);
      const existingCreatedAt = createdAtById.get(externalId);
      const values = formRowValues(
        item,
        externalId,
        existingCreatedAt ? { createdAt: existingCreatedAt } : undefined,
        actorId,
      );
      await tx.formDefinition.upsert({
        where: { organizationId_externalId: { organizationId, externalId } },
        create: {
          organizationId,
          ...values,
          createdById: actorId ?? null,
          deletedAt: null,
          deletedBy: null,
        },
        update: { ...values, deletedAt: null, deletedBy: null },
      });
    }

    await tx.formDefinition.updateMany({
      where: {
        organizationId,
        deletedAt: null,
        ...(seen.size ? { externalId: { notIn: [...seen] } } : {}),
      },
      data: { deletedAt: new Date(), deletedBy: actorId ?? null },
    });
    return version;
  });
}

export async function readFormsTrash(organizationId: string): Promise<unknown[]> {
  const rows = await prisma.formDefinition.findMany({
    where: { organizationId, deletedAt: { not: null } },
    orderBy: { deletedAt: "desc" },
  });
  return rows.map((row) => ({
    ...formFromRow(row),
    deletedAt: row.deletedAt?.toISOString() ?? null,
    deletedBy: row.deletedBy ?? null,
  }));
}

export async function appendForm(
  organizationId: string,
  item: unknown,
  actorId?: string | null,
  expectedVersion?: number | null,
): Promise<{ item: Record<string, unknown>; version: number }> {
  return prisma.$transaction(async (tx) => {
    const version = await bumpVersion(tx, organizationId, "forms", "forms", expectedVersion);
    const base = recordOf(item);
    const externalId = externalIdOf(base, "form");
    const taken = new Set(
      (
        await tx.formDefinition.findMany({
          where: { organizationId, deletedAt: null },
          select: { slug: true },
        })
      ).map((row) => row.slug),
    );
    let slug = textOf(base["slug"]);
    if (slug) {
      const requested = slug;
      let counter = 2;
      while (taken.has(slug)) {
        slug = `${requested}-${counter}`;
        counter += 1;
      }
    }
    const values = formRowValues({ ...base, slug }, externalId, undefined, actorId);
    const row = await tx.formDefinition.upsert({
      where: { organizationId_externalId: { organizationId, externalId } },
      create: {
        organizationId,
        ...values,
        createdById: actorId ?? null,
      },
      update: { ...values, deletedAt: null, deletedBy: null },
    });
    return { item: formFromRow(row), version };
  });
}

export async function patchForm(
  organizationId: string,
  externalId: string,
  patch: unknown,
  actorId?: string | null,
  expectedVersion?: number | null,
): Promise<{ item: Record<string, unknown>; version: number }> {
  return prisma.$transaction(async (tx) => {
    const version = await bumpVersion(tx, organizationId, "forms", "forms", expectedVersion);
    const existing = await tx.formDefinition.findFirst({
      where: { organizationId, externalId, deletedAt: null },
    });
    if (!existing) throw new BadRequestError("Record not found");
    const merged = { ...formFromRow(existing), ...recordOf(patch) };
    const values = formRowValues(merged, externalId, existing, actorId);
    const row = await tx.formDefinition.update({
      where: { organizationId_externalId: { organizationId, externalId } },
      data: values,
    });
    return { item: formFromRow(row), version };
  });
}

export async function deleteForm(
  organizationId: string,
  externalId: string,
  actorId?: string | null,
  expectedVersion?: number | null,
): Promise<number> {
  return prisma.$transaction(async (tx) => {
    const version = await bumpVersion(tx, organizationId, "forms", "forms", expectedVersion);
    const updated = await tx.formDefinition.updateMany({
      where: { organizationId, externalId, deletedAt: null },
      data: { deletedAt: new Date(), deletedBy: actorId ?? null },
    });
    if (updated.count === 0) throw new BadRequestError("Record not found");
    return version;
  });
}

export async function restoreForm(
  organizationId: string,
  externalId: string,
  actorId?: string | null,
  expectedVersion?: number | null,
): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    await bumpVersion(tx, organizationId, "forms", "forms", expectedVersion);
    const updated = await tx.formDefinition.updateMany({
      where: { organizationId, externalId, deletedAt: { not: null } },
      data: { deletedAt: null, deletedBy: null, updatedById: actorId ?? null },
    });
    return updated.count > 0;
  });
}

export async function purgeForm(
  organizationId: string,
  externalId: string,
  expectedVersion?: number | null,
): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    await bumpVersion(tx, organizationId, "forms", "forms", expectedVersion);
    const deleted = await tx.formDefinition.deleteMany({
      where: { organizationId, externalId, deletedAt: { not: null } },
    });
    return deleted.count > 0;
  });
}

/* ───────────────────────────── Inventory ──────────────────────────────── */

function inventoryFromRow(row: {
  externalId: string;
  data: string;
}): Record<string, unknown> {
  const parsed = parseJson<Record<string, unknown>>(row.data, {});
  return { ...parsed, id: parsed["id"] ?? row.externalId };
}

function inventoryRowValues(
  item: Record<string, unknown>,
  externalId: string,
  position: number,
  actorId?: string | null,
) {
  return {
    externalId,
    name: firstText(item, ["name", "title", "label"]),
    code: firstText(item, ["code", "packageCode", "ref"]),
    status: firstText(item, ["status", "state"]),
    destination: firstText(item, ["destination", "dest", "city"]),
    price: firstNumber(item, ["price", "rate", "amount", "sellingPrice"]),
    position,
    data: stringifyJson({ ...item, id: item["id"] ?? externalId }),
    updatedById: actorId ?? null,
  };
}

export async function readInventoryCollection(
  organizationId: string,
  collection: string,
): Promise<unknown[] | null> {
  if (!(await hasCollection(organizationId, "inventory", collection))) return null;
  const rows = await prisma.inventoryItem.findMany({
    where: { organizationId, collection, deletedAt: null },
    orderBy: { position: "asc" },
  });
  return rows.map(inventoryFromRow);
}

export async function readInventoryItem(
  organizationId: string,
  collection: string,
  externalId: string,
): Promise<Record<string, unknown> | null> {
  const row = await prisma.inventoryItem.findFirst({
    where: { organizationId, collection, externalId, deletedAt: null },
  });
  return row ? inventoryFromRow(row) : null;
}

export async function writeInventoryCollection(
  organizationId: string,
  collection: string,
  value: unknown,
  actorId?: string | null,
  expectedVersion?: number | null,
): Promise<number> {
  if (!Array.isArray(value)) throw new BadRequestError("Inventory collection must be an array");
  return prisma.$transaction(async (tx) => {
    const version = await bumpVersion(
      tx,
      organizationId,
      "inventory",
      collection,
      expectedVersion,
    );
    const seen = new Set<string>();

    for (const [position, entry] of value.entries()) {
      const item = recordOf(entry);
      const externalId = externalIdOf(item, collection);
      if (seen.has(externalId)) continue;
      seen.add(externalId);
      const values = inventoryRowValues(item, externalId, position, actorId);
      await tx.inventoryItem.upsert({
        where: {
          organizationId_collection_externalId: { organizationId, collection, externalId },
        },
        create: {
          organizationId,
          collection,
          ...values,
          createdById: actorId ?? null,
          deletedAt: null,
          deletedBy: null,
        },
        update: { ...values, deletedAt: null, deletedBy: null },
      });
    }

    await tx.inventoryItem.updateMany({
      where: {
        organizationId,
        collection,
        deletedAt: null,
        ...(seen.size ? { externalId: { notIn: [...seen] } } : {}),
      },
      data: { deletedAt: new Date(), deletedBy: actorId ?? null },
    });
    return version;
  });
}

export async function readInventoryTrash(
  organizationId: string,
  collection: string,
): Promise<unknown[]> {
  const rows = await prisma.inventoryItem.findMany({
    where: { organizationId, collection, deletedAt: { not: null } },
    orderBy: { deletedAt: "desc" },
  });
  return rows.map((row) => ({
    ...inventoryFromRow(row),
    deletedAt: row.deletedAt?.toISOString() ?? null,
    deletedBy: row.deletedBy ?? null,
  }));
}

export async function appendInventoryItem(
  organizationId: string,
  collection: string,
  item: unknown,
  actorId?: string | null,
  expectedVersion?: number | null,
): Promise<{ item: Record<string, unknown>; version: number }> {
  return prisma.$transaction(async (tx) => {
    const version = await bumpVersion(
      tx,
      organizationId,
      "inventory",
      collection,
      expectedVersion,
    );
    const base = recordOf(item);
    const numericIds = (
      await tx.inventoryItem.findMany({
        where: { organizationId, collection, deletedAt: null },
        select: { externalId: true },
      })
    )
      .map((row) => Number(row.externalId))
      .filter((value) => Number.isFinite(value));
    const nextNumericId = Math.max(0, ...numericIds) + 1;
    const externalId =
      base["id"] === undefined || base["id"] === null || base["id"] === ""
        ? String(nextNumericId)
        : externalIdOf(base, collection);
    const position = numericIds.length;
    const values = inventoryRowValues({ ...base, id: base["id"] ?? nextNumericId }, externalId, position, actorId);
    const row = await tx.inventoryItem.create({
      data: {
        organizationId,
        collection,
        ...values,
        createdById: actorId ?? null,
      },
    });
    return { item: inventoryFromRow(row), version };
  });
}

export async function patchInventoryItem(
  organizationId: string,
  collection: string,
  externalId: string,
  patch: unknown,
  actorId?: string | null,
  expectedVersion?: number | null,
): Promise<{ item: Record<string, unknown>; version: number }> {
  return prisma.$transaction(async (tx) => {
    const version = await bumpVersion(
      tx,
      organizationId,
      "inventory",
      collection,
      expectedVersion,
    );
    const existing = await tx.inventoryItem.findFirst({
      where: { organizationId, collection, externalId, deletedAt: null },
    });
    if (!existing) throw new BadRequestError("Record not found");
    const merged = { ...inventoryFromRow(existing), ...recordOf(patch) };
    const values = inventoryRowValues(merged, externalId, existing.position, actorId);
    const row = await tx.inventoryItem.update({
      where: {
        organizationId_collection_externalId: { organizationId, collection, externalId },
      },
      data: values,
    });
    return { item: inventoryFromRow(row), version };
  });
}

export async function deleteInventoryItem(
  organizationId: string,
  collection: string,
  externalId: string,
  actorId?: string | null,
  expectedVersion?: number | null,
): Promise<number> {
  return prisma.$transaction(async (tx) => {
    const version = await bumpVersion(
      tx,
      organizationId,
      "inventory",
      collection,
      expectedVersion,
    );
    const updated = await tx.inventoryItem.updateMany({
      where: { organizationId, collection, externalId, deletedAt: null },
      data: { deletedAt: new Date(), deletedBy: actorId ?? null },
    });
    if (updated.count === 0) throw new BadRequestError("Record not found");
    return version;
  });
}

export async function restoreInventoryItem(
  organizationId: string,
  collection: string,
  externalId: string,
  actorId?: string | null,
  expectedVersion?: number | null,
): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    await bumpVersion(tx, organizationId, "inventory", collection, expectedVersion);
    const updated = await tx.inventoryItem.updateMany({
      where: { organizationId, collection, externalId, deletedAt: { not: null } },
      data: { deletedAt: null, deletedBy: null, updatedById: actorId ?? null },
    });
    return updated.count > 0;
  });
}

export async function purgeInventoryItem(
  organizationId: string,
  collection: string,
  externalId: string,
  expectedVersion?: number | null,
): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    await bumpVersion(tx, organizationId, "inventory", collection, expectedVersion);
    const deleted = await tx.inventoryItem.deleteMany({
      where: { organizationId, collection, externalId, deletedAt: { not: null } },
    });
    return deleted.count > 0;
  });
}

