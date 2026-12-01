import { BadRequestError } from "../lib/errors";
import { MODULES } from "./modules";

/**
 * Statuses older versions wrote into every module.
 *
 * They are still accepted so an existing record can be edited (and moved onto
 * the module's real workflow) instead of becoming unsaveable.
 */
export const LEGACY_STATUSES = new Set([
  "Active",
  "Pending",
  "Confirmed",
  "In progress",
  "On hold",
  "Cancelled",
  "Closed",
  "Resolved",
  "Draft",
  "Sent",
  "Paid",
]);

/** The default status for a module when the caller omitted one. */
export function statusOf(moduleId: string, value?: string): string {
  const module = MODULES.find((m) => m.id === moduleId);
  return value ?? module?.statuses[0] ?? "Pending";
}

export function assertValidStatus(
  module: { statuses: string[] },
  value?: string,
  /** Statuses the organisation configured in Settings → status configuration. */
  configured: string[] = [],
): void {
  const allowed = new Set([...module.statuses, ...configured, ...LEGACY_STATUSES]);
  if (value !== undefined && value !== "" && !allowed.has(value)) {
    // Say what is allowed as well as what was wrong, so a client that offers a
    // stale list can be fixed from the error alone.
    throw new BadRequestError(
      `"${value}" is not a valid status for this module. Allowed: ${[...allowed].join(", ")}`,
    );
  }
}
