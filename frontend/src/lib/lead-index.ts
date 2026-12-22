/**
 * Shared lead matching + task date helpers for Tasks, Meetings, Deadlines
 * and Calendar. Same matching rules as the Follow Ups page: explicit record
 * id first, then phone, then the lead name found in the title/notes.
 */
import type { Tone } from "@/components/crm/kit";
import type { RecordDto, TaskDto } from "@/lib/api/types";
import { leadStage } from "@/lib/api/adapters";

export type LeadInfo = {
  recordId: string;
  reference: string;
  name: string;
  phone: string;
  email: string;
  dest: string;
  pax: number;
  budget: number;
  status: string;
  stage: string;
  source: string;
  owner: string;
};

export type LeadIndex = {
  byId: Map<string, LeadInfo>;
  byPhone: Map<string, LeadInfo>;
  byName: Map<string, LeadInfo>;
};

export function leadFromRecord(record: RecordDto): LeadInfo {
  return {
    recordId: record.id,
    reference: record.reference || "",
    name: record.name || "Unnamed lead",
    phone: record.phone || "",
    email: record.email || "",
    dest: record.destination || "",
    pax: record.pax && record.pax > 0 ? record.pax : 0,
    budget: record.amount > 0 ? record.amount : 0,
    status: record.status || "New",
    stage: leadStage(record),
    source: record.source || "Manual",
    owner: record.owner || "Unassigned",
  };
}

export function phoneKey(phone: string): string {
  const digits = (phone ?? "").replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export function buildLeadIndex(leads: LeadInfo[]): LeadIndex {
  const byId = new Map<string, LeadInfo>();
  const byPhone = new Map<string, LeadInfo>();
  const byName = new Map<string, LeadInfo>();
  for (const lead of leads) {
    byId.set(lead.recordId, lead);
    const phone = phoneKey(lead.phone);
    if (phone.length >= 10 && !byPhone.has(phone)) byPhone.set(phone, lead);
    const name = lead.name.trim().toLowerCase();
    if (name && !byName.has(name)) byName.set(name, lead);
  }
  return { byId, byPhone, byName };
}

export function leadOptionLabel(lead: LeadInfo): string {
  return `${lead.name}${lead.reference ? ` · ${lead.reference}` : ""}${lead.phone ? ` · ${lead.phone}` : ""}`;
}

/** Picks "Follow up with Ravi" → "Ravi" out of free text. */
export function leadCandidate(text: string): string {
  if (!text) return "";
  const patterns = [
    /follow[- ]?up\s+(?:with|for)\s+([^\n,;|]+)/i,
    /\bclient\s*:\s*([^\n,;|]+)/i,
    /follow[- ]?up\s*[:\-–—]\s*([^\n,;|]+)/i,
  ];
  for (const pattern of patterns) {
    const match = pattern.exec(text);
    const raw = match?.[1];
    if (!raw) continue;
    const cleaned = raw
      .replace(/\s*[-–—].*$/, "")
      .replace(/\s+(?:about|regarding|for|on)\b.*$/i, "")
      .trim();
    if (cleaned.length >= 2 && cleaned.length <= 60) return cleaned;
  }
  return "";
}

export function findLead(
  index: LeadIndex,
  match: {
    recordId?: string | null | undefined;
    phone?: string | null | undefined;
    name?: string | null | undefined;
    text?: string | null | undefined;
  },
): LeadInfo | null {
  if (match.recordId) {
    const direct = index.byId.get(match.recordId);
    if (direct) return direct;
  }
  const key = phoneKey(match.phone ?? "");
  if (key.length >= 10) {
    const byPhone = index.byPhone.get(key);
    if (byPhone) return byPhone;
  }
  const directName = (match.name ?? "").trim().toLowerCase();
  if (directName) {
    const byName = index.byName.get(directName);
    if (byName) return byName;
  }
  const candidate = leadCandidate(match.text ?? "");
  if (candidate) return index.byName.get(candidate.toLowerCase()) ?? null;
  return null;
}

/* ── Date helpers ─────────────────────────────────────────────────────── */

export function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/** Local calendar day key `YYYY-MM-DD` (never UTC-shifted). */
export function localDayKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function todayKey(): string {
  return localDayKey(new Date());
}

export const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function formatTime(iso: string): string {
  if (!iso || !iso.includes("T")) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const hours = date.getHours();
  const minutes = pad2(date.getMinutes());
  const suffix = hours >= 12 ? "PM" : "AM";
  return `${pad2(hours % 12 || 12)}:${minutes} ${suffix}`;
}

export function parseDue(iso: string): Date {
  if (!iso) return new Date(NaN);
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (dateOnly) {
    return new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]), 9, 0);
  }
  return new Date(iso.replace(" ", "T"));
}

export function toLocalInput(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}T${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function defaultDueInput(daysAhead = 1, hour = 10): string {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  date.setHours(hour, 0, 0, 0);
  return toLocalInput(date);
}

/** Returns a new ISO date `daysFromToday` away, keeping the current time of day. */
export function rescheduleIso(currentIso: string, daysFromToday: number): string {
  const target = new Date();
  target.setDate(target.getDate() + daysFromToday);
  const current = parseDue(currentIso);
  if (currentIso.includes("T") && !Number.isNaN(current.getTime())) {
    target.setHours(current.getHours(), current.getMinutes(), 0, 0);
  } else {
    target.setHours(9, 0, 0, 0);
  }
  return target.toISOString();
}

/** Whole days from today to a day key; positive = future, negative = past. */
export function daysFromToday(dayKeyValue: string): number {
  if (!dayKeyValue) return 0;
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const target = new Date(`${dayKeyValue.slice(0, 10)}T00:00:00`).getTime();
  if (!Number.isFinite(target)) return 0;
  return Math.round((target - start) / 86_400_000);
}

export function relativeDueLabel(state: string, dueDayKey: string, dueTime: string): string {
  const timeSuffix = dueTime ? ` · ${dueTime}` : "";
  if (state === "Completed") return `Completed${timeSuffix}`;
  const diff = daysFromToday(dueDayKey);
  if (state === "Due Today" || diff === 0) return `Today${timeSuffix}`;
  if (diff < 0) {
    const days = Math.abs(diff);
    return `${days === 1 ? "1 day" : `${days} days`} overdue${timeSuffix}`;
  }
  if (diff === 1) return `Tomorrow${timeSuffix}`;
  if (diff <= 7) return `In ${diff} days${timeSuffix}`;
  return `Upcoming${timeSuffix}`;
}

/* ── Shared tones / helpers ───────────────────────────────────────────── */

export type TaskPriority = "Urgent" | "High" | "Normal" | "Low";
export const PRIORITIES: readonly TaskPriority[] = ["Urgent", "High", "Normal", "Low"];
export const PRIORITY_ORDER: Record<TaskPriority, number> = {
  Urgent: 0,
  High: 1,
  Normal: 2,
  Low: 3,
};
export const PRIORITY_TONE: Record<TaskPriority, Tone> = {
  Urgent: "red",
  High: "orange",
  Normal: "blue",
  Low: "gray",
};
export type TaskState = TaskDto["state"];
export const STATES: readonly TaskState[] = ["Overdue", "Due Today", "Upcoming", "Completed"];
export const STATE_ORDER: Record<TaskState, number> = {
  Overdue: 0,
  "Due Today": 1,
  Upcoming: 2,
  Completed: 3,
};

export function normalizePriority(value: string | undefined): TaskPriority {
  return value === "Urgent" || value === "High" || value === "Low" || value === "Normal"
    ? value
    : "Normal";
}

export function activityLabel(type: string): string {
  const clean = type.replaceAll("_", " ").trim();
  return clean ? clean.charAt(0).toUpperCase() + clean.slice(1) : "Activity";
}

export function activityTone(type: string): Tone {
  const t = type.toLowerCase();
  if (t.includes("whatsapp")) return "green";
  if (t.includes("email")) return "violet";
  if (t.includes("status")) return "orange";
  if (t.includes("call") || t.includes("phone")) return "blue";
  if (t.includes("note")) return "gray";
  return "blue";
}
