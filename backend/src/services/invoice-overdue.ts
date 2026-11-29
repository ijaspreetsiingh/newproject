import { prisma } from "../lib/prisma";
import { logger } from "../lib/logger";
import { parseJson } from "../lib/utils";
import { fireWorkflows } from "./automation";

/**
 * Invoices past their due date move to "Overdue" on their own.
 *
 * Until now nothing did this: the `invoice_overdue` automation trigger and the
 * dunning reminders only ran when a person typed "Overdue" into the status
 * field, so an unpaid invoice stayed "Sent" forever.
 */

/** Statuses that mean "issued and still owed". Draft, Paid, Cancelled and Void never go overdue. */
const OPEN_STATUSES = ["Sent", "Issued", "Unpaid", "Pending", "Partially paid"];

const ISO_DAY = /^\d{4}-\d{2}-\d{2}/;

/** The due date (YYYY-MM-DD) stored on an invoice record, or null when none was set. */
export function invoiceDueDate(extra: Record<string, unknown>): string | null {
  for (const key of ["dueISO", "dueDate", "Due Date"]) {
    const value = extra[key];
    if (typeof value === "string" && ISO_DAY.test(value)) return value.slice(0, 10);
  }
  return null;
}

/** True when the invoice is open and its due date is before `today` (YYYY-MM-DD). */
export function isPastDue(status: string, extra: Record<string, unknown>, today: string): boolean {
  if (!OPEN_STATUSES.includes(status)) return false;
  const due = invoiceDueDate(extra);
  return due !== null && due < today;
}

export async function markOverdueInvoices(now = new Date()): Promise<number> {
  const today = now.toISOString().slice(0, 10);
  const open = await prisma.record.findMany({
    where: { moduleId: "finance", deletedAt: null, status: { in: OPEN_STATUSES } },
    select: { id: true, organizationId: true, status: true, extra: true },
  });

  let moved = 0;
  for (const invoice of open) {
    if (!isPastDue(invoice.status, parseJson<Record<string, unknown>>(invoice.extra, {}), today)) continue;
    // The status in the where clause makes this safe if a payment lands meanwhile.
    const updated = await prisma.record.updateMany({
      where: { id: invoice.id, status: invoice.status },
      data: { status: "Overdue" },
    });
    if (updated.count === 0) continue;
    moved += 1;
    await fireWorkflows({
      organizationId: invoice.organizationId,
      moduleId: "finance",
      recordId: invoice.id,
      event: "record.status_changed",
      status: "Overdue",
      previousStatus: invoice.status,
    });
  }
  return moved;
}

let timer: ReturnType<typeof setInterval> | undefined;

/** Checks hourly on the elected scheduler process. */
export function startInvoiceOverdueScheduler(): void {
  if (timer) return;
  const run = async () => {
    try {
      const moved = await markOverdueInvoices();
      if (moved > 0) logger.info({ moved }, "Marked invoices overdue");
    } catch (error) {
      logger.warn({ err: error }, "Overdue invoice check failed; it will retry on the next poll");
    }
  };
  void run();
  timer = setInterval(() => void run(), 60 * 60 * 1000);
  timer.unref?.();
}

export function stopInvoiceOverdueScheduler(): void {
  if (timer) clearInterval(timer);
  timer = undefined;
}
