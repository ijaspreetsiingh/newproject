/**
 * Typed readers for the organisation's `settings` JSON.
 *
 * The settings screen stores its sections under nested keys (`invoice`,
 * `security`, `notifications`, `aboutCompany`, `tax`, `branding`). Older
 * workspaces still carry the original top-level keys (`invoicePrefix`,
 * `taxMode`, `stateCode`, …), so every reader accepts both and gives the
 * nested value precedence. A missing section means "not configured" — callers
 * keep their previous behaviour rather than inventing a restrictive default.
 */
import { BadRequestError } from "../lib/errors";

export type OrgSettings = Record<string, unknown>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function asObject(value: unknown): Record<string, unknown> {
  return isRecord(value) ? value : {};
}

/** Parses the raw `Organization.settings` JSON/string/object into a plain object. */
export function parseOrgSettings(raw: unknown): OrgSettings {
  if (typeof raw === "string") {
    try {
      const parsed: unknown = JSON.parse(raw || "{}");
      return isRecord(parsed) ? parsed : {};
    } catch {
      return {};
    }
  }
  if (isRecord(raw)) {
    // Some callers pass `{ settings: {...} }` (a record/org wrapper).
    if (isRecord(raw["settings"]) && Object.keys(raw).length <= 3) {
      return raw["settings"] as OrgSettings;
    }
    return raw;
  }
  return {};
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function finiteNumber(value: unknown): number | undefined {
  const n = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : NaN;
  return Number.isFinite(n) ? n : undefined;
}

function bool(value: unknown): boolean | undefined {
  return typeof value === "boolean" ? value : undefined;
}

/* ---------------- Invoice ---------------- */

export type InvoiceSettings = {
  prefix: string;
  gstMode?: "intra" | "inter";
  dueDays?: number;
  currency?: string;
  terms: string;
  qr: boolean;
  hsn?: string;
};

export function normaliseGstMode(value: unknown): "intra" | "inter" | undefined {
  const raw = String(value ?? "").trim().toLowerCase();
  if (!raw) return undefined;
  if (raw === "inter" || raw === "igst" || raw.includes("igst") || raw.includes("inter")) return "inter";
  if (raw === "intra" || raw === "cgst" || raw.includes("cgst") || raw.includes("sgst") || raw.includes("intra")) {
    return "intra";
  }
  return undefined;
}

export function readInvoiceSettings(raw: unknown): InvoiceSettings {
  const settings = parseOrgSettings(raw);
  const invoice = asObject(settings["invoice"]);
  const tax = asObject(settings["tax"]);
  const prefix =
    text(invoice["prefix"]) ||
    text(settings["invoicePrefix"]) ||
    "INV-";
  const dueDays = finiteNumber(invoice["dueDays"] ?? settings["invoiceDueDays"]);
  const gstMode =
    normaliseGstMode(invoice["gstMode"]) ??
    normaliseGstMode(tax["mode"]) ??
    normaliseGstMode(settings["taxMode"] ?? settings["gstMode"]);
  return {
    prefix,
    ...(gstMode ? { gstMode } : {}),
    ...(dueDays !== undefined && dueDays >= 0 ? { dueDays: Math.min(365, Math.round(dueDays)) } : {}),
    ...(text(invoice["currency"]) ? { currency: text(invoice["currency"]).toUpperCase() } : {}),
    terms: text(invoice["terms"]),
    qr: bool(invoice["qr"]) ?? true,
    ...(text(tax["hsn"]) || text(invoice["hsn"]) || text(settings["hsn"])
      ? { hsn: text(tax["hsn"]) || text(invoice["hsn"]) || text(settings["hsn"]) }
      : {}),
  };
}

/** Adds `days` to an ISO date (YYYY-MM-DD) and returns the resulting ISO date. */
export function addDaysToIsoDate(date: string, days: number): string | null {
  const base = /^\d{4}-\d{2}-\d{2}/.test(date)
    ? new Date(`${date.slice(0, 10)}T00:00:00.000Z`)
    : new Date(date);
  if (Number.isNaN(base.getTime())) return null;
  base.setUTCDate(base.getUTCDate() + Math.round(days));
  return base.toISOString().slice(0, 10);
}

/* ---------------- Tax & GST ---------------- */

export type TaxSettings = {
  mode?: "intra" | "inter";
  placeOfSupply?: string;
  hsn?: string;
};

const STATE_BY_NAME: Record<string, string> = {
  "jammu & kashmir": "01",
  "jammu and kashmir": "01",
  "himachal pradesh": "02",
  punjab: "03",
  chandigarh: "04",
  uttarakhand: "05",
  haryana: "06",
  delhi: "07",
  rajasthan: "08",
  "uttar pradesh": "09",
  bihar: "10",
  sikkim: "11",
  "arunachal pradesh": "12",
  nagaland: "13",
  manipur: "14",
  mizoram: "15",
  tripura: "16",
  meghalaya: "17",
  assam: "18",
  "west bengal": "19",
  jharkhand: "20",
  odisha: "21",
  chhattisgarh: "22",
  "madhya pradesh": "23",
  gujarat: "24",
  maharashtra: "27",
  karnataka: "29",
  goa: "30",
  lakshadweep: "31",
  kerala: "32",
  "tamil nadu": "33",
  puducherry: "34",
  "andaman & nicobar islands": "35",
  "andaman and nicobar islands": "35",
  telangana: "36",
  "andhra pradesh": "37",
  ladakh: "38",
};

/** Turns "Maharashtra", "27" or "27 - Maharashtra" into the two-digit GST state code. */
export function normaliseStateCode(value: unknown): string {
  const raw = text(value);
  if (!raw) return "";
  if (/^\d{2}/.test(raw)) return raw.slice(0, 2);
  const lower = raw.toLowerCase();
  if (STATE_BY_NAME[lower]) return STATE_BY_NAME[lower]!;
  const first = lower.split(/[\s,-]+/)[0] ?? "";
  if (first && STATE_BY_NAME[first]) return STATE_BY_NAME[first]!;
  for (const [name, code] of Object.entries(STATE_BY_NAME)) {
    if (lower.includes(name)) return code;
  }
  return "";
}

export function readTaxSettings(raw: unknown): TaxSettings {
  const settings = parseOrgSettings(raw);
  const tax = asObject(settings["tax"]);
  const invoice = asObject(settings["invoice"]);
  const mode =
    normaliseGstMode(tax["mode"]) ??
    normaliseGstMode(invoice["gstMode"]) ??
    normaliseGstMode(settings["taxMode"] ?? settings["gstMode"]);
  const placeOfSupply = text(tax["placeOfSupply"]) || text(settings["placeOfSupply"]);
  const hsn =
    text(tax["hsn"]) ||
    text(tax["defaultHsn"]) ||
    text(invoice["hsn"]) ||
    text(settings["hsn"]);
  return {
    ...(mode ? { mode } : {}),
    ...(placeOfSupply ? { placeOfSupply } : {}),
    ...(hsn ? { hsn } : {}),
  };
}

/* ---------------- About company ---------------- */

export type AboutCompany = {
  industry?: string;
  pan?: string;
  cin?: string;
  website?: string;
  city?: string;
  state?: string;
  pincode?: string;
  country?: string;
};

export function readAboutCompany(raw: unknown): AboutCompany {
  const settings = parseOrgSettings(raw);
  const about = asObject(settings["aboutCompany"]);
  const pick = (...keys: string[]): string | undefined => {
    for (const key of keys) {
      const value = text(about[key]) || text(settings[key]);
      if (value) return value;
    }
    return undefined;
  };
  const industry = pick("industry");
  const pan = pick("pan");
  const cin = pick("cin");
  const website = pick("website");
  const city = pick("city");
  const state = pick("state");
  const pincode = pick("pincode");
  const country = pick("country");
  return {
    ...(industry ? { industry } : {}),
    ...(pan ? { pan } : {}),
    ...(cin ? { cin } : {}),
    ...(website ? { website } : {}),
    ...(city ? { city } : {}),
    ...(state ? { state } : {}),
    ...(pincode ? { pincode } : {}),
    ...(country ? { country } : {}),
  };
}

/** Composes a printable registered address from the company profile fields. */
export function composeCompanyAddress(organization: {
  address?: string | null;
  name?: string | null;
}, rawSettings: unknown): string {
  const about = readAboutCompany(rawSettings);
  const base = text(organization.address);
  const lowerBase = base.toLowerCase();
  // Only append the profile parts the free-text address does not already carry,
  // so a complete address is not printed twice.
  const missing = [
    about.city && !lowerBase.includes(about.city.toLowerCase()) ? about.city : "",
    about.state && !lowerBase.includes(about.state.toLowerCase()) ? about.state : "",
    about.pincode && !lowerBase.includes(about.pincode.toLowerCase()) ? about.pincode : "",
    about.country && !lowerBase.includes(about.country.toLowerCase()) ? about.country : "",
  ].filter(Boolean);
  if (!missing.length) return base;
  return [base, missing.join(", ")].filter(Boolean).join(", ");
}

/* ---------------- Branding ---------------- */

export type BrandingSettings = {
  terms?: string;
  emailSignature?: string;
};

export function readBrandingSettings(raw: unknown): BrandingSettings {
  const settings = parseOrgSettings(raw);
  const branding = asObject(settings["branding"]);
  const terms = text(branding["terms"]);
  const emailSignature = text(branding["emailSignature"]);
  return {
    ...(terms ? { terms } : {}),
    ...(emailSignature ? { emailSignature } : {}),
  };
}

/* ---------------- Security ---------------- */

export type PasswordPolicy = "basic" | "strong" | "strict";

export type SecuritySettings = {
  twoFa?: boolean;
  sessionTimeout?: string;
  passwordPolicy?: string;
  ipAllowlist?: string;
  loginAlerts?: boolean;
};

export function readSecuritySettings(raw: unknown): SecuritySettings | null {
  const settings = parseOrgSettings(raw);
  const security = asObject(settings["security"]);
  if (Object.keys(security).length === 0) return null;
  const out: SecuritySettings = {};
  const twoFa = bool(security["twoFa"]);
  if (twoFa !== undefined) out.twoFa = twoFa;
  const sessionTimeout = text(security["sessionTimeout"]);
  if (sessionTimeout) out.sessionTimeout = sessionTimeout;
  const passwordPolicy = text(security["passwordPolicy"]);
  if (passwordPolicy) out.passwordPolicy = passwordPolicy;
  if (typeof security["ipAllowlist"] === "string") out.ipAllowlist = security["ipAllowlist"];
  const loginAlerts = bool(security["loginAlerts"]);
  if (loginAlerts !== undefined) out.loginAlerts = loginAlerts;
  return out;
}

/** Session timeout in milliseconds, or null when the workspace has not set one. */
export function readSessionTimeoutMs(raw: unknown): number | null {
  const security = readSecuritySettings(raw);
  const value = security?.sessionTimeout;
  if (!value) return null;
  const clean = value.toLowerCase();
  const match = /(\d+)\s*(minute|min|hour|hr|h)/.exec(clean);
  if (!match) return null;
  const amount = Number(match[1]);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  const unit = match[2]!;
  return unit.startsWith("h") ? amount * 60 * 60 * 1000 : amount * 60 * 1000;
}

export function readPasswordPolicy(raw: unknown): PasswordPolicy {
  const security = readSecuritySettings(raw);
  const value = (security?.passwordPolicy ?? "").toLowerCase();
  if (value.startsWith("basic")) return "basic";
  if (value.startsWith("strict")) return "strict";
  return "strong";
}

/** True when the workspace explicitly saved a password policy. */
export function hasSavedPasswordPolicy(raw: unknown): boolean {
  const security = readSecuritySettings(raw);
  return Boolean(security?.passwordPolicy);
}

export const PASSWORD_POLICY_HINTS: Record<PasswordPolicy, string> = {
  basic: "at least 6 characters",
  strong: "at least 8 characters with uppercase, lowercase and a digit",
  strict: "at least 12 characters with uppercase, lowercase, a digit and a symbol",
};

export function passwordMeetsPolicy(password: string, policy: PasswordPolicy): boolean {
  if (policy === "basic") return password.length >= 6;
  if (policy === "strict") {
    return (
      password.length >= 12 &&
      /[a-z]/.test(password) &&
      /[A-Z]/.test(password) &&
      /\d/.test(password) &&
      /[^A-Za-z0-9]/.test(password)
    );
  }
  return (
    password.length >= 8 && /[a-z]/.test(password) && /[A-Z]/.test(password) && /\d/.test(password)
  );
}

/** Validates a password against the workspace policy (falls back to strong). */
export function assertPasswordPolicy(password: string, raw: unknown): void {
  const policy = readPasswordPolicy(raw);
  if (!passwordMeetsPolicy(password, policy)) {
    throw new BadRequestError(
      `Password does not meet your workspace policy: use ${PASSWORD_POLICY_HINTS[policy]}.`,
    );
  }
}

/**
 * Validates a password for endpoints where the workspace may have chosen
 * Basic / Strong / Strict. A workspace that never saved a password policy keeps
 * the platform's original strong rule and error messages.
 */
export function assertOrgPassword(password: string, raw: unknown): void {
  const security = readSecuritySettings(raw);
  if (!security?.passwordPolicy) {
    if (password.length < 8) throw new BadRequestError("Password must be at least 8 characters");
    if (!/[a-z]/.test(password)) throw new BadRequestError("Password must contain a lowercase letter");
    if (!/[A-Z]/.test(password)) throw new BadRequestError("Password must contain an uppercase letter");
    if (!/\d/.test(password)) throw new BadRequestError("Password must contain a digit");
    return;
  }
  const policy = readPasswordPolicy(raw);
  if (passwordMeetsPolicy(password, policy)) return;
  if (policy === "basic") throw new BadRequestError("Password must be at least 6 characters");
  if (policy === "strict") {
    throw new BadRequestError(
      "Password must be at least 12 characters with a lowercase letter, an uppercase letter, a digit and a symbol",
    );
  }
  if (password.length < 8) throw new BadRequestError("Password must be at least 8 characters");
  if (!/[a-z]/.test(password)) throw new BadRequestError("Password must contain a lowercase letter");
  if (!/[A-Z]/.test(password)) throw new BadRequestError("Password must contain an uppercase letter");
  if (!/\d/.test(password)) throw new BadRequestError("Password must contain a digit");
}

/** Parses the newline/comma separated allowlist into CIDR/IP entries. */
export function readIpAllowlist(raw: unknown): string[] {
  const security = readSecuritySettings(raw);
  if (!security) return [];
  const source = security.ipAllowlist ?? "";
  return source
    .split(/[\n,]+/)
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0 && !entry.startsWith("#"));
}

export function readLoginAlertsEnabled(raw: unknown): boolean {
  return readSecuritySettings(raw)?.loginAlerts === true;
}

/**
 * Workspace-wide 2FA requirement from Settings → Security.
 *
 * Only an explicit saved `twoFa: true` turns this on; a workspace that never
 * opened the security section keeps the platform's role-based rule only.
 */
export function organizationRequiresTwoFactor(raw: unknown): boolean {
  return readSecuritySettings(raw)?.twoFa === true;
}

/* ---------------- Bank accounts ---------------- */

export type BankAccount = {
  id: string;
  name: string;
  accountNumber: string;
  ifsc: string;
  branch?: string;
};

export function readBankAccounts(raw: unknown): BankAccount[] {
  const settings = parseOrgSettings(raw);
  const accounts = Array.isArray(settings["bankAccounts"])
    ? (settings["bankAccounts"] as unknown[])
    : [];
  return accounts
    .filter(isRecord)
    .map((account) => ({
      id: text(account["id"]),
      name: text(account["name"]),
      accountNumber: text(account["accountNumber"]),
      ifsc: text(account["ifsc"]),
      ...(text(account["branch"]) ? { branch: text(account["branch"]) } : {}),
    }))
    .filter((account) => account.name.length > 0 || account.accountNumber.length > 0);
}

/* ---------------- Role labels ---------------- */

/** Order the Role Labels Configuration list is mapped onto built-in roles. */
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

/** Custom role labels saved in Settings → Role Labels Configuration. */
export function readRoleLabels(raw: unknown): string[] {
  const settings = parseOrgSettings(raw);
  const stored = settings["roleLabels"];
  if (!Array.isArray(stored)) return [...DEFAULT_ROLE_LABELS];
  const labels = stored.filter((item): item is string => typeof item === "string" && item.trim().length > 0).map((item) => item.trim());
  return labels.length > 0 ? labels : [...DEFAULT_ROLE_LABELS];
}

/** The configured label for a built-in role key, or null when none is set. */
export function configuredRoleLabel(roleKey: string, raw: unknown): string | null {
  const settings = parseOrgSettings(raw);
  if (!Array.isArray(settings["roleLabels"])) return null;
  const labels = readRoleLabels(settings);
  const index = (ROLE_LABEL_KEYS as readonly string[]).indexOf(roleKey);
  if (index >= 0 && labels[index]) return labels[index]!;
  const humanized = roleKey.replace(/_/g, " ").toLowerCase();
  return labels.find((label) => label.toLowerCase() === humanized) ?? null;
}

/* ---------------- Notifications ---------------- */

export const NOTIFICATION_EVENTS = [
  "New Lead",
  "Lead Assigned",
  "Follow Up Due",
  "Meeting Reminder",
  "WhatsApp Reply",
  "Invoice Paid",
  "Leave Request",
  "AutoDialer Completed",
] as const;

export type NotificationEventKey = (typeof NOTIFICATION_EVENTS)[number];

export type NotificationPref = {
  web: boolean;
  app: boolean;
  sound: boolean;
  tone: string;
};

export function isNotificationEventKey(value: unknown): value is NotificationEventKey {
  return (
    typeof value === "string" &&
    (NOTIFICATION_EVENTS as readonly string[]).includes(value)
  );
}

/**
 * Maps an existing notification (module + title) onto one of the configurable
 * CRM events in Settings → Notification Settings. Unknown notifications keep
 * `undefined` and always show with default preferences.
 */
export function inferNotificationEvent(moduleId: unknown, title: unknown): NotificationEventKey | undefined {
  const mod = String(moduleId ?? "").toLowerCase();
  const t = String(title ?? "").toLowerCase();
  if (t.includes("leave")) return "Leave Request";
  if (t.includes("follow up") || t.includes("follow-up") || t.includes("followup")) return "Follow Up Due";
  if (t.includes("meeting")) return "Meeting Reminder";
  if (t.includes("assigned")) return "Lead Assigned";
  if (t.includes("autodialer") || (mod === "dialer" && t.includes("completed"))) return "AutoDialer Completed";
  if (mod === "inbox" && (t.includes("whatsapp") || t.includes("message from"))) return "WhatsApp Reply";
  if (mod === "leads" && (t.includes("new lead") || t.includes("whatsapp lead") || t.includes("lead from"))) {
    return "New Lead";
  }
  if (mod === "finance" && t.includes("paid")) return "Invoice Paid";
  return undefined;
}

/** The saved preference row for an event, or null when the event is not configurable. */
export function readNotificationPref(raw: unknown, event: unknown): NotificationPref | null {
  if (!isNotificationEventKey(event)) return null;
  const settings = parseOrgSettings(raw);
  const notifications = asObject(settings["notifications"]);
  const events = asObject(notifications["events"]);
  const row = asObject(events[event]);
  if (Object.keys(row).length === 0) return null;
  return {
    web: bool(row["web"]) ?? true,
    app: bool(row["app"]) ?? true,
    sound: bool(row["sound"]) ?? true,
    tone: text(row["tone"]) || "Default",
  };
}
