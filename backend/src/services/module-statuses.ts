import { prisma } from "../lib/prisma";
import { BadRequestError } from "../lib/errors";
import { parseJson, stringifyJson } from "../lib/utils";
import { MODULES } from "../domain/modules";

/**
 * Editable module statuses.
 *
 * The statuses a module offers used to live only in `domain/modules.ts`, which
 * meant the Settings → Lead status configuration screen had nothing to save:
 * an agency that calls its first stage "Fresh" instead of "New" could not make
 * the workspace say so. Overrides are stored in `Organization.settings.
 * moduleStatuses` and merged on top of the shipped defaults, so a module keeps
 * working when nobody has customised it.
 */

export type ModuleStatusMap = Record<string, string[]>;

export function readStatusOverrides(settings: string | null | undefined): ModuleStatusMap {
  const parsed = parseJson<Record<string, unknown>>(settings ?? "", {});
  const raw = (parsed.moduleStatuses ?? {}) as Record<string, unknown>;
  const out: ModuleStatusMap = {};
  for (const [moduleId, value] of Object.entries(raw)) {
    if (!Array.isArray(value)) continue;
    const statuses = value
      .filter((entry): entry is string => typeof entry === "string")
      .map((entry) => entry.trim())
      .filter((entry) => entry.length > 0 && entry.length <= 60)
      .slice(0, 40);
    if (statuses.length > 0) out[moduleId] = [...new Set(statuses)];
  }
  return out;
}

/** Effective statuses for one module: shipped defaults, then the override. */
export function mergeStatuses(moduleId: string, overrides: ModuleStatusMap): string[] {
  const base = MODULES.find((module) => module.id === moduleId)?.statuses ?? [];
  const override = overrides[moduleId];
  return override && override.length > 0 ? override : base;
}

export async function statusesFor(organizationId: string, moduleId: string): Promise<string[]> {
  const organization = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: { settings: true },
  });
  return mergeStatuses(moduleId, readStatusOverrides(organization?.settings ?? null));
}

/** Old status name -> new status name, per module. */
export type StatusRenames = Record<string, Record<string, string>>;

/**
 * Saves a status configuration and moves records along with renames.
 *
 * Deleting a status that still has records used to leave those records pointing
 * at a column nobody could see. Refuse instead, and say how many rows are in
 * the way. A rename is a real migration: the same status keeps its history and
 * only its label changes, so nothing is stranded.
 */
export async function saveStatusConfiguration(
  organizationId: string,
  next: ModuleStatusMap,
  renames: StatusRenames = {},
): Promise<ModuleStatusMap> {
  return prisma.$transaction(async (tx) => {
    const organization = await tx.organization.findUniqueOrThrow({
      where: { id: organizationId },
      select: { settings: true },
    });
    const current = readStatusOverrides(organization.settings);
    const settings = parseJson<Record<string, unknown>>(organization.settings, {});

    for (const [moduleId, values] of Object.entries(next)) {
      const module = MODULES.find((entry) => entry.id === moduleId);
      if (!module) continue;
      const renameMap = renames[moduleId] ?? {};
      const removed = mergeStatuses(moduleId, current).filter(
        (status) => !values.includes(status) && !renameMap[status],
      );

      for (const status of removed) {
        const inUse = await tx.record.count({
          where: { organizationId, moduleId, status },
        });
        if (inUse > 0) {
          throw new BadRequestError(
            `Cannot remove “${status}” — ${inUse} ${module.noun}${inUse === 1 ? "" : "s"} still use it. Move those records to another status first.`,
          );
        }
      }

      for (const [from, to] of Object.entries(renameMap)) {
        if (from === to) continue;
        await tx.record.updateMany({
          where: { organizationId, moduleId, status: from },
          data: { status: to },
        });
      }
    }

    const merged: ModuleStatusMap = { ...current, ...next };
    await tx.organization.update({
      where: { id: organizationId },
      data: { settings: stringifyJson({ ...settings, moduleStatuses: merged }) },
    });
    return merged;
  });
}

/** The whole catalogue with the organisation's overrides applied. */
export async function moduleCatalogueWithStatuses(organizationId: string) {
  const organization = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: { settings: true },
  });
  const overrides = readStatusOverrides(organization?.settings ?? null);
  return MODULES.map((module) => ({
    id: module.id,
    name: module.name,
    group: module.group,
    prefix: module.prefix,
    statuses: mergeStatuses(module.id, overrides),
    defaultStatuses: module.statuses,
    customised: Boolean(overrides[module.id]),
  }));
}
