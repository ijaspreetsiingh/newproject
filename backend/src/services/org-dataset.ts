import { prisma } from "../lib/prisma";
import { ConflictError } from "../lib/errors";

/**
 * Organisation-scoped JSON datasets.
 *
 * Several frontend modules (deadlines, itineraries, master listings, vouchers,
 * mailbox, staff, inventory) were built against local seed arrays. Their data
 * lives in `Organization.settings` under a single namespaced key so the API
 * can persist it without a Prisma migration, matching the pattern used by
 * `crmTags`.
 *
 * A dataset is one JSON object whose properties are named collections:
 *   { deadlines: [...], reasons: [...], _versions: { deadlines: 3 } }
 *
 * Reading a key that has never been written returns `{}`. Individual
 * collections that were never written return `null`, which lets the client
 * bootstrap the exact seed it renders instead of silently showing an empty
 * table.
 *
 * Versioning: every write to a collection bumps `_versions[name]`. Clients
 * may send `If-Match: <version>`; a mismatch yields 409 so concurrent edits
 * are never silently lost.
 *
 * Soft delete: items removed from a collection are moved to `<name>_trash`
 * (with `deletedAt`/`deletedBy`) instead of being erased, and can be restored.
 *
 * Audit: every mutation appends an entry to the `_audit` collection.
 */
export type Dataset = Record<string, unknown>;

export async function readSettings(organizationId: string): Promise<Dataset> {
  const organization = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: { settings: true },
  });
  try {
    const parsed = JSON.parse(organization?.settings || "{}") as unknown;
    return parsed && typeof parsed === "object" ? (parsed as Dataset) : {};
  } catch {
    return {};
  }
}

const DATASET_MAX_BYTES = 8 * 1024 * 1024; // 8 MB guardrail; move high-volume data to real tables before this.

async function writeSettings(organizationId: string, settings: Dataset): Promise<void> {
  const serialized = JSON.stringify(settings);
  if (serialized.length > DATASET_MAX_BYTES) {
    throw new ConflictError(
      "This workspace's stored data is too large for the JSON dataset store. Move high-volume modules (packages, master listings, website pages, workflows) to dedicated tables.",
    );
  }
  await prisma.organization.update({
    where: { id: organizationId },
    data: { settings: serialized },
  });
}

const settingsQueues = new Map<string, Promise<unknown>>();

function enqueue<T>(organizationId: string, task: () => Promise<T>): Promise<T> {
  const previous = settingsQueues.get(organizationId) ?? Promise.resolve();
  const run = previous.catch(() => undefined).then(task);
  settingsQueues.set(organizationId, run);
  void run.finally(() => {
    if (settingsQueues.get(organizationId) === run) settingsQueues.delete(organizationId);
  });
  return run;
}

export function updateSettings<T>(
  organizationId: string,
  mutate: (settings: Dataset) => { settings: Dataset; result: T },
): Promise<T> {
  return enqueue(organizationId, async () => {
    const current = await readSettings(organizationId);
    const { settings, result } = mutate(current);
    await writeSettings(organizationId, settings);
    return result;
  });
}

function datasetOf(settings: Dataset, settingsKey: string): Dataset {
  const value = settings[settingsKey];
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Dataset) : {};
}

function versionsOf(dataset: Dataset): Record<string, number> {
  const value = dataset["_versions"];
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, number>)
    : {};
}

export async function readDataset(organizationId: string, settingsKey: string): Promise<Dataset> {
  return datasetOf(await readSettings(organizationId), settingsKey);
}

export async function readVersion(
  organizationId: string,
  settingsKey: string,
  name: string,
): Promise<number> {
  return versionsOf(datasetOf(await readSettings(organizationId), settingsKey))[name] ?? 0;
}

function idOf(row: unknown): string {
  return String((row as { id?: unknown })?.id ?? "");
}

function nowIso(): string {
  return new Date().toISOString();
}

function appendAudit(
  dataset: Dataset,
  entry: { action: string; collection: string; recordId?: string | null; actorId?: string | null; summary?: string },
): void {
  const current = Array.isArray(dataset["_audit"]) ? [...(dataset["_audit"] as unknown[])] : [];
  current.push({
    id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    at: nowIso(),
    actorId: entry.actorId ?? null,
    action: entry.action,
    collection: entry.collection,
    recordId: entry.recordId ?? null,
    summary: entry.summary ?? null,
  });
  // keep the last 500 entries per module dataset
  dataset["_audit"] = current.slice(-500);
}

export async function writeDataset(
  organizationId: string,
  settingsKey: string,
  dataset: Dataset,
  actorId?: string | null,
): Promise<void> {
  await updateSettings(organizationId, (settings) => ({
    settings: { ...settings, [settingsKey]: dataset },
    result: undefined,
  }));
  void actorId;
}

export async function readValue<T>(
  organizationId: string,
  settingsKey: string,
  name: string,
): Promise<T | null> {
  const dataset = await readDataset(organizationId, settingsKey);
  const value = dataset[name];
  return value === undefined ? null : (value as T);
}

export async function readTrash<T>(
  organizationId: string,
  settingsKey: string,
  name: string,
): Promise<T[]> {
  const dataset = await readDataset(organizationId, settingsKey);
  const trash = dataset[`${name}_trash`];
  return Array.isArray(trash) ? (trash as T[]) : [];
}

function datasetWith(settings: Dataset, settingsKey: string, name: string, value: unknown): Dataset {
  return {
    ...settings,
    [settingsKey]: { ...datasetOf(settings, settingsKey), [name]: value },
  };
}

/**
 * Writes one collection, bumping its version, soft-deleting removed items into
 * `<name>_trash`, and appending an audit entry.
 */
export async function writeValue(
  organizationId: string,
  settingsKey: string,
  name: string,
  value: unknown,
  actorId?: string | null,
  expectedVersion?: number | null,
): Promise<number> {
  return updateSettings(organizationId, (settings) => {
    const dataset = datasetOf(settings, settingsKey);
    const currentVersion = versionsOf(dataset)[name] ?? 0;
    if (expectedVersion != null && expectedVersion !== currentVersion) {
      throw new ConflictError("Version conflict: data changed by another user");
    }

    // soft-delete: items present before but absent now -> trash
    const trashKey = `${name}_trash`;
    const oldList = Array.isArray(dataset[name]) ? (dataset[name] as unknown[]) : null;
    const newList = Array.isArray(value) ? (value as unknown[]) : null;
    let trash = Array.isArray(dataset[trashKey]) ? [...(dataset[trashKey] as unknown[])] : [];
    if (oldList && newList) {
      const newIds = new Set(newList.map(idOf).filter(Boolean));
      for (const row of oldList) {
        const id = idOf(row);
        if (id && !newIds.has(id)) {
          trash.push({ ...(row as Record<string, unknown>), deletedAt: nowIso(), deletedBy: actorId ?? null });
        }
      }
      trash = trash.slice(-500);
    }

    const nextVersion = currentVersion + 1;
    const nextDataset: Dataset = {
      ...dataset,
      [name]: value,
      [trashKey]: trash,
      _versions: { ...versionsOf(dataset), [name]: nextVersion },
    };
    appendAudit(nextDataset, {
      action: "update",
      collection: name,
      actorId,
      summary: Array.isArray(value) ? `${(value as unknown[]).length} items` : "singleton",
    });

    const nextSettings = { ...settings, [settingsKey]: nextDataset };
    return { settings: nextSettings, result: nextVersion };
  });
}

export function mutateValue<T>(
  organizationId: string,
  settingsKey: string,
  name: string,
  mutate: (current: unknown) => { value: unknown; result: T },
  actorId?: string | null,
  expectedVersion?: number | null,
): Promise<{ result: T; version: number }> {
  return updateSettings(organizationId, (settings) => {
    const dataset = datasetOf(settings, settingsKey);
    const currentVersion = versionsOf(dataset)[name] ?? 0;
    if (expectedVersion != null && expectedVersion !== currentVersion) {
      throw new ConflictError("Version conflict: data changed by another user");
    }
    const { value, result } = mutate(dataset[name] ?? null);
    const nextVersion = currentVersion + 1;

    // soft-delete diff for arrays
    const trashKey = `${name}_trash`;
    const oldList = Array.isArray(dataset[name]) ? (dataset[name] as unknown[]) : null;
    const newList = Array.isArray(value) ? (value as unknown[]) : null;
    let trash = Array.isArray(dataset[trashKey]) ? [...(dataset[trashKey] as unknown[])] : [];
    if (oldList && newList) {
      const newIds = new Set(newList.map(idOf).filter(Boolean));
      for (const row of oldList) {
        const id = idOf(row);
        if (id && !newIds.has(id)) {
          trash.push({ ...(row as Record<string, unknown>), deletedAt: nowIso(), deletedBy: actorId ?? null });
        }
      }
      trash = trash.slice(-500);
    }

    const nextDataset: Dataset = {
      ...dataset,
      [name]: value,
      [trashKey]: trash,
      _versions: { ...versionsOf(dataset), [name]: nextVersion },
    };
    appendAudit(nextDataset, {
      action: "mutate",
      collection: name,
      actorId,
      summary: Array.isArray(value) ? `${(value as unknown[]).length} items` : "singleton",
    });

    return {
      settings: { ...settings, [settingsKey]: nextDataset },
      result: { result, version: nextVersion },
    };
  });
}

export async function restoreItem(
  organizationId: string,
  settingsKey: string,
  name: string,
  id: string,
  actorId?: string | null,
): Promise<boolean> {
  return updateSettings(organizationId, (settings) => {
    const dataset = datasetOf(settings, settingsKey);
    const trashKey = `${name}_trash`;
    const trash = Array.isArray(dataset[trashKey]) ? [...(dataset[trashKey] as unknown[])] : [];
    const index = trash.findIndex((row) => idOf(row) === id);
    if (index === -1) {
      return { settings, result: false };
    }
    const [item] = trash.splice(index, 1);
    const cleaned = { ...(item as Record<string, unknown>) };
    delete cleaned.deletedAt;
    delete cleaned.deletedBy;
    const list = Array.isArray(dataset[name]) ? [...(dataset[name] as unknown[])] : [];
    list.push(cleaned);
    const nextVersion = (versionsOf(dataset)[name] ?? 0) + 1;
    const nextDataset: Dataset = {
      ...dataset,
      [name]: list,
      [trashKey]: trash,
      _versions: { ...versionsOf(dataset), [name]: nextVersion },
    };
    appendAudit(nextDataset, { action: "restore", collection: name, recordId: id, actorId });
    return { settings: { ...settings, [settingsKey]: nextDataset }, result: true };
  });
}

export async function purgeItem(
  organizationId: string,
  settingsKey: string,
  name: string,
  id: string,
  actorId?: string | null,
): Promise<boolean> {
  return updateSettings(organizationId, (settings) => {
    const dataset = datasetOf(settings, settingsKey);
    const trashKey = `${name}_trash`;
    const trash = Array.isArray(dataset[trashKey]) ? (dataset[trashKey] as unknown[]) : [];
    const next = trash.filter((row) => idOf(row) !== id);
    if (next.length === trash.length) {
      return { settings, result: false };
    }
    const nextDataset: Dataset = { ...dataset, [trashKey]: next };
    appendAudit(nextDataset, { action: "purge", collection: name, recordId: id, actorId });
    return { settings: { ...settings, [settingsKey]: nextDataset }, result: true };
  });
}
