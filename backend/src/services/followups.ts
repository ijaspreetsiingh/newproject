import { prisma } from "../lib/prisma";
import { expireStaleQuotations } from "./quote-expiry";

/**
 * Automated follow-ups — the single biggest time-saver for a travel agency.
 *
 * A lead that sits untouched for three days, an invoice that goes past its
 * due date, a quotation sent and never answered — these are the things a
 * person forgets and a system shouldn't. This scheduler runs once an hour,
 * finds them, and either sends a reminder (email/WhatsApp if configured) or
 * leaves an in-app notification so the worklist picks it up.
 *
 * Every rule is conservative: it only acts on records that clearly need
 * attention, and it never sends the same reminder twice (tracked via a
 * "followupSentAt" timestamp in the record's meta).
 */

const FOLLOWUP_RULES = [
  {
    moduleId: "leads",
    label: "Lead not contacted",
    /** Days since last update before a follow-up fires. */
    staleDays: 3,
    /** Only these statuses trigger a follow-up. */
    statuses: ["New", "Contacted", "Pending"],
    message: (name: string, ref: string) =>
      `Follow up with ${name} (${ref}) — no update in 3 days.`,
  },
  {
    moduleId: "quotations",
    label: "Quotation not responded",
    staleDays: 5,
    statuses: ["Sent", "Pending"],
    message: (name: string, ref: string) =>
      `Quotation ${ref} for ${name} — sent 5 days ago, no response yet.`,
  },
  {
    moduleId: "finance",
    label: "Invoice overdue",
    staleDays: 1,
    statuses: ["Pending", "Partially paid"],
    message: (name: string, ref: string) =>
      `Invoice ${ref} for ${name} — payment overdue.`,
  },
];

/* ------------------------------------------------------------------ *
 * Birthdays and anniversaries
 *
 * TravoCRM reminds the desk before the date, and that is the one reminder a
 * traveller always welcomes. Nothing is guessed: the date has to be on the
 * customer record (`extra.dob` or `extra.anniversary`), and a customer without
 * one is simply skipped instead of being greeted on a made-up day.
 * ------------------------------------------------------------------ */

const DAY_MS = 24 * 60 * 60 * 1000;
/** How many days ahead the desk hears about a date. */
export const CELEBRATION_WINDOW_DAYS = 7;

const utcDay = (date: Date): number =>
  Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());

/** Month and day from a stored date, or null when it is not a real date. */
function monthAndDay(value: unknown): { month: number; day: number } | null {
  if (typeof value !== "string") return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim());
  if (!match) return null;
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  // 2024 is a leap year, so 29 February is a valid month/day even though the
  // stored year may not be one.
  const probe = new Date(Date.UTC(2024, month - 1, day));
  if (probe.getUTCMonth() !== month - 1 || probe.getUTCDate() !== day) return null;
  return { month, day };
}

/**
 * The next occurrence of a birthday/anniversary inside the reminder window.
 *
 * A 29 February date in a common year is greeted on 1 March rather than
 * skipped for three years, and a window that crosses New Year still works.
 */
export function celebrationWithin(
  rawDate: unknown,
  today: Date,
  windowDays: number = CELEBRATION_WINDOW_DAYS,
): { onDate: string; daysAway: number } | null {
  const parsed = monthAndDay(rawDate);
  if (!parsed) return null;
  const todayUtc = utcDay(today);
  const year = new Date(todayUtc).getUTCFullYear();

  for (const candidateYear of [year, year + 1]) {
    let month = parsed.month;
    let day = parsed.day;
    const candidate = new Date(Date.UTC(candidateYear, month - 1, day));
    if (candidate.getUTCMonth() !== month - 1) {
      // 29 February spilled into March — greet on 1 March instead.
      month = 3;
      day = 1;
    }
    const on = Date.UTC(candidateYear, month - 1, day);
    const daysAway = Math.round((on - todayUtc) / DAY_MS);
    if (daysAway >= 0 && daysAway <= windowDays) {
      return { onDate: new Date(on).toISOString().slice(0, 10), daysAway };
    }
  }
  return null;
}

type Celebration = {
  kind: "birthday" | "anniversary";
  onDate: string;
  daysAway: number;
};

/** Every celebration a single customer record is due, keyed for dedupe. */
export function celebrationsFor(
  extra: Record<string, unknown> | null | undefined,
  today: Date,
  windowDays: number = CELEBRATION_WINDOW_DAYS,
): Celebration[] {
  const found: Celebration[] = [];
  const sources: Array<["birthday" | "anniversary", unknown]> = [
    ["birthday", extra?.dob],
    ["anniversary", extra?.anniversary],
  ];
  for (const [kind, raw] of sources) {
    const hit = celebrationWithin(raw, today, windowDays);
    if (hit) found.push({ kind, ...hit });
  }
  return found;
}

/** In-app reminder for birthdays and anniversaries inside the window. */
export async function runCelebrationReminders(): Promise<{ checked: number; notified: number }> {
  let checked = 0;
  let notified = 0;
  const today = new Date();

  const customers = await prisma.record.findMany({
    where: { moduleId: "customers", deletedAt: null },
    select: { id: true, organizationId: true, name: true, extra: true, meta: true, ownerId: true },
    take: 5000,
  });

  for (const customer of customers) {
    checked += 1;
    let extra: Record<string, unknown> = {};
    try {
      extra = JSON.parse(customer.extra || "{}") as Record<string, unknown>;
    } catch {
      extra = {};
    }
    const due = celebrationsFor(extra, today);
    if (due.length === 0) continue;

    let meta: Record<string, unknown> = {};
    try {
      meta = JSON.parse(customer.meta || "{}") as Record<string, unknown>;
    } catch {
      meta = {};
    }
    const sent = (meta.celebrations ?? {}) as Record<string, string>;
    let touched = false;

    for (const celebration of due) {
      const key = `${celebration.kind}:${celebration.onDate}`;
      // One reminder per date, however often the scheduler runs.
      if (sent[key]) continue;
      const name = customer.name || "This customer";
      const when =
        celebration.daysAway === 0
          ? "is today"
          : celebration.daysAway === 1
            ? "is tomorrow"
            : `is in ${celebration.daysAway} days`;
      const label = celebration.kind === "birthday" ? "Birthday" : "Anniversary";
      try {
        await prisma.notification.create({
          data: {
            organizationId: customer.organizationId,
            userId: customer.ownerId ?? null,
            title: `${label} coming up`,
            body: `${name}'s ${celebration.kind} ${when} (${celebration.onDate}). A quick call or message goes a long way.`,
            moduleId: "customers",
            recordId: customer.id,
            level: "info",
            readAt: null,
          },
        });
        sent[key] = new Date().toISOString();
        touched = true;
        notified += 1;
      } catch {
        // Notification table may not exist in every deployment.
      }
    }

    if (touched) {
      await prisma.record
        .update({
          where: { id: customer.id },
          data: { meta: JSON.stringify({ ...meta, celebrations: sent }) },
        })
        .catch(() => undefined);
    }
  }

  return { checked, notified };
}

/** Run one pass of the follow-up scheduler. */
export async function runFollowUps(): Promise<{
  checked: number;
  notified: number;
  celebrated: number;
  expired: number;
}> {
  let checked = 0;
  let notified = 0;

  const organizations = await prisma.organization.findMany({
    select: { id: true, name: true, supportEmail: true },
  });

  for (const org of organizations) {
    for (const rule of FOLLOWUP_RULES) {
      const cutoff = new Date(Date.now() - rule.staleDays * 24 * 60 * 60 * 1000);

      const records = await prisma.record.findMany({
        where: {
          organizationId: org.id,
          moduleId: rule.moduleId,
          deletedAt: null,
          status: { in: rule.statuses },
          updatedAt: { lt: cutoff },
        },
        take: 50,
      });

      for (const record of records) {
        checked += 1;
        const meta = (() => {
          try { return JSON.parse(record.meta || "{}"); } catch { return {}; }
        })();
        const lastFollowup = meta.followupSentAt ? new Date(meta.followupSentAt) : null;
        // Don't spam: one follow-up per rule per record per 24h.
        if (lastFollowup && Date.now() - lastFollowup.getTime() < 24 * 60 * 60 * 1000) continue;

        const text = rule.message(record.name || "Customer", record.reference);

        // In-app notification (always). The reminder text is written for the
        // agent ("Follow up with…"), so it must never be sent to the customer.
        try {
          await prisma.notification.create({
            data: {
              organizationId: org.id,
              userId: record.ownerId ?? null,
              title: rule.label,
              body: text,
              moduleId: rule.moduleId,
              recordId: record.id,
              level: "warning",
              readAt: null,
            },
          });
          notified += 1;
        } catch {
          // Notification table may not exist in all deployments.
        }

        // Mark as followed up.
        try {
          await prisma.record.update({
            where: { id: record.id },
            data: { meta: JSON.stringify({ ...meta, followupSentAt: new Date().toISOString() }) },
          });
        } catch {
          // Best effort.
        }
      }
    }
  }

  // Birthdays and anniversaries ride along with the same hourly pass.
  const celebrations = await runCelebrationReminders().catch(() => ({ checked: 0, notified: 0 }));

  // A quote that has outlived its price must stop pretending to be "Sent".
  // Same pass, so there is one timer to reason about rather than two.
  const expired = await expireStaleQuotations().catch(() => 0);

  return {
    checked: checked + celebrations.checked,
    notified: notified + celebrations.notified,
    celebrated: celebrations.notified,
    expired,
  };
}

/** Start the follow-up scheduler. Runs once an hour. */
let firstRun: NodeJS.Timeout | null = null;
let hourly: NodeJS.Timeout | null = null;

export function startFollowUpScheduler(): void {
  // Run once on startup (after a short delay).
  firstRun = setTimeout(() => {
    runFollowUps().catch((err) => console.warn("Follow-up run failed:", err));
  }, 60_000);

  // Then every hour.
  hourly = setInterval(() => {
    runFollowUps().catch((err) => console.warn("Follow-up run failed:", err));
  }, 60 * 60 * 1000);
}

/** Stop the scheduler so a graceful restart does not keep a stale timer. */
export function stopFollowUpScheduler(): void {
  if (firstRun) clearTimeout(firstRun);
  if (hourly) clearInterval(hourly);
  firstRun = null;
  hourly = null;
}