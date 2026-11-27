/**
 * Backend row → screen row adapters.
 *
 * The frontend grew up on hand-written seed objects. Instead of rewriting every
 * screen's markup, each screen keeps its existing row shape and these functions
 * fill it from the real API record. Fields the module does not store (yet) are
 * derived or defaulted, never faked silently into money or status.
 */
import type { Lead } from "@/lib/crm-data";
import type { RecordDto, RecordInput, TaskDto, TaskInput } from "./types";

const MONTHS = [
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

const MONTHS_LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** Stable positive integer for a backend cuid, used where a screen expects a numeric key. */
export function numericId(value: string): number {
  const trailing = value.match(/(\d+)\s*$/);
  if (trailing?.[1]) {
    const parsed = Number(trailing[1]);
    if (Number.isSafeInteger(parsed) && parsed > 0) return parsed;
  }
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) || 1;
}

/** "08 Oct 2026, 09:05 AM" — the format the table cells already print. */
export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return String(iso);
  const day = String(date.getDate()).padStart(2, "0");
  const month = MONTHS[date.getMonth()] ?? "";
  const year = date.getFullYear();
  let hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const suffix = hours >= 12 ? "PM" : "AM";
  hours = hours % 12 || 12;
  return `${day} ${month} ${year}, ${String(hours).padStart(2, "0")}:${minutes} ${suffix}`;
}

/** "08 Oct 2026" — date-only cells. */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  // A date-only value represents a calendar date, not midnight UTC. Parsing it
  // as UTC shifts the displayed day for users whose browser is west of UTC.
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  const date = dateOnly
    ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
    : new Date(iso);
  if (Number.isNaN(date.getTime())) return String(iso);
  return `${String(date.getDate()).padStart(2, "0")} ${MONTHS[date.getMonth()] ?? ""} ${date.getFullYear()}`;
}

export function formatMonth(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return String(iso);
  return `${MONTHS_LONG[date.getMonth()] ?? ""} ${date.getFullYear()}`;
}

export function isoDate(iso: string | null | undefined): string {
  if (!iso) return "";
  return iso.slice(0, 10);
}

/** Reads a string out of a record's free-form `extra` bag. */
export function extraString(record: RecordDto, key: string, fallback = ""): string {
  const value = record.extra?.[key];
  return typeof value === "string" && value ? value : fallback;
}

export function extraNumber(record: RecordDto, key: string, fallback = 0): number {
  const value = record.extra?.[key];
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value))) {
    return Number(value);
  }
  return fallback;
}

export function extraBool(record: RecordDto, key: string, fallback = false): boolean {
  const value = record.extra?.[key];
  if (typeof value === "boolean") return value;
  if (value === "true") return true;
  if (value === "false") return false;
  return fallback;
}

/**
 * The lead board's status vocabulary is richer than the workspace default.
 * A backend status is kept as-is; one of the older seed statuses is mapped onto
 * the closest real stage so filters and KPI cards keep working.
 */
const LEAD_STATUS_ALIASES: Record<string, string> = {
  Fresh: "New",
  Contacted: "Call Back",
  Qualified: "Interested",
  Quoted: "Quotation Sent",
  Won: "Converted",
  Lost: "Not Interested",
};

/**
 * The reverse of the alias map. The API's canonical statuses are what the
 * reports count (`Quoted`, `Won`, `Lost`), so a screen click is translated back
 * to them instead of inventing a second vocabulary in the database.
 */
const LEAD_STATUS_TO_API: Record<string, string> = {
  "Call Back": "Contacted",
  Interested: "Qualified",
  "Quotation Sent": "Quoted",
  Converted: "Won",
  "Not Interested": "Lost",
};

export function leadStatusToApi(status: string): string {
  return LEAD_STATUS_TO_API[status] ?? status;
}

export function leadStatus(status: string): string {
  return LEAD_STATUS_ALIASES[status] ?? status;
}

export function leadStage(record: RecordDto): Lead["stage"] {
  if (record.stage === "Hot" || record.stage === "Warm" || record.stage === "Cold") {
    return record.stage;
  }
  const extraStage = record.extra?.["stage"];
  if (extraStage === "Hot" || extraStage === "Warm" || extraStage === "Cold") return extraStage;
  return "Warm";
}

/** One backend lead row as the leads table wants it. */
export function recordToLead(record: RecordDto): Lead {
  return {
    id: numericId(record.reference || record.id),
    recordId: record.id,
    reference: record.reference,
    name: record.name,
    phone: record.phone,
    email: record.email,
    source: record.source || "Manual",
    status: leadStatus(record.status),
    stage: leadStage(record),
    assigned: record.owner || "Unassigned",
    created: formatDateTime(record.createdAt),
    dest: record.destination || "—",
    pax: record.pax && record.pax > 0 ? record.pax : extraNumber(record, "pax", 1),
    budget: record.amount,
    updatedAt: record.updatedAt,
    notes: record.notes,
    detail: record.detail,
  };
}

/** Screen edit → API payload. Unknown keys stay in `extra`. */
export function leadToInput(lead: Partial<Lead> & { recordId?: string }): RecordInput {
  const input: RecordInput = {
    name: lead.name ?? "Untitled lead",
  };
  if (lead.phone !== undefined) input.phone = lead.phone;
  if (lead.email !== undefined) input.email = lead.email;
  if (lead.source !== undefined) input.source = lead.source;
  if (lead.status !== undefined) input.status = leadStatusToApi(lead.status);
  if (lead.stage !== undefined) input.stage = lead.stage;
  if (lead.assigned !== undefined && lead.assigned !== "Unassigned") input.owner = lead.assigned;
  if (lead.dest !== undefined) input.destination = lead.dest;
  if (lead.pax !== undefined) input.pax = lead.pax;
  if (lead.budget !== undefined) input.amount = lead.budget;
  if (lead.notes !== undefined) input.notes = lead.notes;
  return input;
}

/* ── Tasks ↔ follow-ups ───────────────────────────────────────────────── */

export type FollowUpRow = {
  id: number;
  taskId: string;
  title: string;
  lead: string;
  phone: string;
  dest: string;
  due: string;
  dueIso: string;
  dueDay: number;
  time: string;
  assigned: string;
  type: "Call" | "WhatsApp" | "Meeting" | "Email";
  priority: "High" | "Medium" | "Low";
  state: "Overdue" | "Due Today" | "Upcoming" | "Completed";
  budget: number;
  pax: number;
  notes: string;
  outcome: string;
  log: Array<{ time: string; text: string; tone: "blue" | "green" | "violet" | "orange" | "red" }>;
};

const FOLLOWUP_TYPES: Record<string, FollowUpRow["type"]> = {
  Call: "Call",
  "Phone call": "Call",
  WhatsApp: "WhatsApp",
  Meeting: "Meeting",
  Email: "Email",
};

export function taskPriority(priority: TaskDto["priority"]): FollowUpRow["priority"] {
  if (priority === "High" || priority === "Urgent") return "High";
  if (priority === "Low") return "Low";
  return "Medium";
}

/**
 * The task API does not store a lead name; when a task is created from a lead
 * the notes start with "Follow up with <Name>" or contain "Auto-created from
 * Lead …". Extract the person name from those known prefixes; fall back to
 * the contact phone so the row is still meaningful.
 */
export function taskLeadName(task: TaskDto): string {
  const withMatch = task.notes?.match(/follow up (?:with|for)\s+([A-Za-z .]+)/i);
  if (withMatch?.[1]?.trim()) {
    return withMatch[1]
      .trim()
      .replace(/\s*[-–—].*$/, "")
      .slice(0, 40)
      .trim();
  }
  if (task.relatedModule && task.relatedRecordId) return `Linked ${task.relatedModule} record`;
  return task.contactPhone || "Unlinked follow-up";
}

export function taskToFollowUp(task: TaskDto): FollowUpRow {
  const due = new Date(`${task.date.slice(0, 10)}T09:00:00`);
  const dueDay = Number(task.date.slice(8, 10)) || due.getDate();
  return {
    id: numericId(task.id),
    taskId: task.id,
    title: task.title,
    lead: taskLeadName(task),
    phone: task.contactPhone,
    dest: "",
    due: formatDate(task.date),
    dueIso: task.date,
    dueDay,
    time: task.date.length > 10 ? task.date.slice(11, 16) : "09:00",
    assigned: task.owner || "Unassigned",
    type: FOLLOWUP_TYPES[task.type] ?? "Call",
    priority: taskPriority(task.priority),
    state: task.state,
    budget: 0,
    pax: 0,
    notes: task.notes,
    outcome: task.outcome || (task.done ? "Connected" : "—"),
    log: [
      {
        time: formatDateTime(task.createdAt),
        text: `Follow-up created — ${task.title}`,
        tone: "blue",
      },
    ],
  };
}

export function followUpToTaskInput(row: Partial<FollowUpRow>): TaskInput {
  const input: TaskInput = {
    title: row.title ?? "Follow-up",
    date: row.due ? toIsoFromDisplay(row.due) : new Date().toISOString().slice(0, 10),
  };
  if (row.type) input.type = row.type;
  if (row.assigned && row.assigned !== "Unassigned") input.owner = row.assigned;
  if (row.priority) input.priority = row.priority === "Medium" ? "Normal" : row.priority;
  if (row.phone) input.contactPhone = row.phone;
  if (row.notes) input.notes = row.notes;
  if (row.outcome && row.outcome !== "—") input.outcome = row.outcome;
  return input;
}

const MONTH_INDEX: Record<string, number> = {
  Jan: 0,
  Feb: 1,
  Mar: 2,
  Apr: 3,
  May: 4,
  Jun: 5,
  Jul: 6,
  Aug: 7,
  Sep: 8,
  Oct: 9,
  Nov: 10,
  Dec: 11,
};

/** "23 Nov 2026" → "2026-11-23". Falls back to today for unparseable labels. */
export function toIsoFromDisplay(value: string): string {
  const match = value.match(/(\d{1,2})\s+([A-Za-z]{3})[a-z]*\s+(\d{4})/);
  if (!match) return new Date().toISOString().slice(0, 10);
  const day = Number(match[1]);
  const month = MONTH_INDEX[match[2] ?? ""] ?? new Date().getMonth();
  const year = Number(match[3]);
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** Appends the API error detail while keeping the UI's toast wording. */
export function describe(array: unknown[] | undefined): string {
  if (!array || array.length === 0) return "Nothing found";
  return `${array.length} record${array.length === 1 ? "" : "s"}`;
}
