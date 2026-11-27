import { prisma } from "../lib/prisma";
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

/** Replaces the overrides for the modules named in `next`. */
export async function writeStatusOverrides(
  organizationId: string,
  next: ModuleStatusMap,
): Promise<ModuleStatusMap> {
  const organization = await prisma.organization.findUniqueOrThrow({
    where: { id: organizationId },
    select: { settings: true },
  });
  const settings = parseJson<Record<string, unknown>>(organization.settings, {});
  const merged: ModuleStatusMap = { ...readStatusOverrides(organization.settings), ...next };
  await prisma.organization.update({
    where: { id: organizationId },
    data: { settings: stringifyJson({ ...settings, moduleStatuses: merged }) },
  });
  return merged;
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
