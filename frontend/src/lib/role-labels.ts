/**
 * Role Labels Configuration (Settings → Role Labels).
 *
 * The saved list maps onto the built-in roles in this fixed order, matching the
 * defaults shown in Settings. Custom/unknown role keys fall back to a readable
 * form of the key.
 */
export const ROLE_LABEL_KEYS = [
  "company_admin",
  "branch_manager",
  "sales",
  "operations",
  "finance",
  "support",
] as const;

export const DEFAULT_ROLE_LABELS = [
  "Company Admin",
  "Team Leader",
  "Sales Executive",
  "Telecaller",
  "Accountant",
  "Support Staff",
];

function parseSettings(raw: unknown): Record<string, unknown> | null {
  if (typeof raw === "string") {
    try {
      const parsed: unknown = JSON.parse(raw || "{}");
      return parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : null;
    } catch {
      return null;
    }
  }
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    return raw as Record<string, unknown>;
  }
  return null;
}

export function readRoleLabels(rawSettings: unknown): string[] {
  const settings = parseSettings(rawSettings);
  const stored = settings?.["roleLabels"];
  if (!Array.isArray(stored)) return [...DEFAULT_ROLE_LABELS];
  const labels = stored
    .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    .map((item) => item.trim());
  return labels.length > 0 ? labels : [...DEFAULT_ROLE_LABELS];
}

export function roleLabelFor(roleKey: string | null | undefined, rawSettings: unknown): string {
  const labels = readRoleLabels(rawSettings);
  const key = roleKey ?? "";
  const index = (ROLE_LABEL_KEYS as readonly string[]).indexOf(key);
  if (index >= 0 && labels[index]) return labels[index]!;
  const humanized = key.replace(/_/g, " ") || "Member";
  const match = labels.find((label) => label.toLowerCase() === humanized.toLowerCase());
  return match ?? humanized;
}
