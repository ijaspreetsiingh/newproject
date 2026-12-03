import { prisma } from "../lib/prisma";
import { hasPermission } from "../domain/rbac";
import { sumMoney, num } from "../lib/money";
import { parseJson } from "../lib/utils";
import { applyBranchScope } from "./records";

/**
 * The cross-module numbers the Companies screen shows next to every company.
 *
 * The screen used to fetch every lead, booking, customer and invoice of the
 * organisation into the browser and join them there. In a busy workspace that
 * is tens of thousands of records per visit — four module walks on every
 * filter change. The join itself is cheap and the browser is not, so it runs
 * here once and ships only the totals over the wire.
 */

export type CompanyContactSummary = {
  id: string;
  reference: string;
  name: string;
  phone: string;
  email: string;
  designation: string;
  city: string;
  country: string;
  tags: string[];
  source: string;
  status: "Active" | "Inactive" | "Prospect";
  updatedAt: string;
  notes: string;
  amount: number;
  gstin: string;
};

export type AgingBucket = "Current" | "1-30" | "31-60" | "60+";

export type CompanyInvoiceSummary = {
  id: string;
  invoiceNo: string;
  amount: number;
  dueDate: string;
  daysOverdue: number;
  bucket: AgingBucket;
};

export type CompanySummaryEntry = {
  contacts: number;
  openLeads: number;
  bookings: number;
  revenue: number;
  outstanding: number;
  contactList: CompanyContactSummary[];
  invoices: CompanyInvoiceSummary[];
};

export type CompanySummary = {
  /** Keyed by the company record's id, the same id the list is built from. */
  companies: Record<string, CompanySummaryEntry>;
  /** Outstanding total per ageing bucket, across every company. */
  aging: Record<AgingBucket, number>;
};

const CLOSED_LEAD_STATUSES = new Set(["Won", "Lost", "Closed", "Cancelled"]);
const CLOSED_BOOKING_STATUSES = new Set(["Cancelled", "Refunded"]);
const SETTLED_INVOICE_STATUSES = new Set(["Paid", "Cancelled"]);
const DAY_MS = 86_400_000;

const emptyEntry = (): CompanySummaryEntry => ({
  contacts: 0,
  openLeads: 0,
  bookings: 0,
  revenue: 0,
  outstanding: 0,
  contactList: [],
  invoices: [],
});

const text = (value: unknown): string =>
  typeof value === "string" ? value : value === null || value === undefined ? "" : String(value);

const companyNameKey = (value: unknown): string => text(value).trim().toLowerCase();

/**
 * How much of an invoice is still owed.
 *
 * Recording a payment through `/payments` goes through the payment ledger,
 * which writes `extra.balance` (and `extra.received`) back onto the invoice.
 * Reading only a `payments` array here made a settled invoice look unpaid, so
 * the ageing report kept chasing money that had already arrived. The older
 * shapes are still honoured: `extra.received` for records created before the
 * balance field, and the `payments` array the invoice screen used to write.
 */
function outstandingOf(amount: number, extra: Record<string, unknown>): number {
  if (extra["balance"] !== undefined && extra["balance"] !== null) {
    return Math.max(0, num(extra["balance"]));
  }
  const received = num(extra["received"]);
  const legacy = Array.isArray(extra["payments"])
    ? (extra["payments"] as Array<Record<string, unknown>>).reduce(
        (sum, payment) => sum + num(payment["amount"]),
        0,
      )
    : 0;
  return Math.max(0, amount - (received > 0 ? received : legacy));
}

function agingBucket(daysOverdue: number): AgingBucket {
  if (daysOverdue > 60) return "60+";
  if (daysOverdue > 30) return "31-60";
  if (daysOverdue > 0) return "1-30";
  return "Current";
}

export type CompanySummaryAuth = {
  organizationId: string;
  roleKey: string;
  branchId: string | null;
  permissions: Parameters<typeof hasPermission>[0];
};

export async function buildCompanySummary(auth: CompanySummaryAuth): Promise<CompanySummary> {
  const can = (moduleId: string) => hasPermission(auth.permissions, moduleId, "view");
  const where = (moduleId: string) =>
    applyBranchScope({ organizationId: auth.organizationId, moduleId, deletedAt: null }, auth);

  /* `companies` is guarded by the route; the related modules are optional so a
   * role without finance access still gets the company list instead of a 403. */
  if (!can("companies")) return { companies: {}, aging: empty() };

  const companies = await prisma.record.findMany({
    where: where("companies"),
    select: { id: true, name: true },
  });

  const byName = new Map<string, string>();
  const summary: Record<string, CompanySummaryEntry> = {};
  for (const company of companies) {
    byName.set(companyNameKey(company.name), company.id);
    summary[company.id] = emptyEntry();
  }

  /** Resolves a related record to one company: an explicit id first, then the stored name. */
  const ownerOf = (extra: Record<string, unknown>): CompanySummaryEntry | undefined => {
    const explicit = text(extra["companyId"]).trim();
    const id = explicit && summary[explicit]
      ? explicit
      : byName.get(companyNameKey(extra["companyName"] ?? extra["company"]));
    return id ? summary[id] : undefined;
  };

  const [customers, leads, bookings, invoices] = await Promise.all([
    can("customers")
      ? prisma.record.findMany({
          where: where("customers"),
          select: {
            id: true,
            reference: true,
            name: true,
            phone: true,
            email: true,
            source: true,
            status: true,
            notes: true,
            amount: true,
            updatedAt: true,
            extra: true,
          },
        })
      : [],
    can("leads")
      ? prisma.record.findMany({ where: where("leads"), select: { status: true, extra: true } })
      : [],
    can("bookings")
      ? prisma.record.findMany({ where: where("bookings"), select: { status: true, extra: true } })
      : [],
    can("finance")
      ? prisma.record.findMany({
          where: where("finance"),
          select: {
            id: true,
            reference: true,
            name: true,
            tab: true,
            status: true,
            amount: true,
            extra: true,
          },
        })
      : [],
  ]);

  for (const customer of customers) {
    const extra = parseJson<Record<string, unknown>>(customer.extra, {});
    const entry = ownerOf(extra);
    if (!entry) continue;
    entry.contacts += 1;
    entry.contactList.push({
      id: customer.id,
      reference: customer.reference,
      name: customer.name,
      phone: customer.phone,
      email: customer.email,
      designation: text(extra["designation"]),
      city: text(extra["city"]),
      country: text(extra["country"]),
      tags: Array.isArray(extra["tags"]) ? extra["tags"].map(String) : [],
      source: customer.source,
      status:
        customer.status === "Inactive" ? "Inactive" : customer.status === "Active" ? "Active" : "Prospect",
      updatedAt: customer.updatedAt.toISOString(),
      notes: customer.notes,
      amount: num(customer.amount),
      gstin: text(extra["gstin"]),
    });
  }

  for (const lead of leads) {
    if (CLOSED_LEAD_STATUSES.has(lead.status)) continue;
    const extra = parseJson<Record<string, unknown>>(lead.extra, {});
    const entry = ownerOf(extra);
    if (entry) entry.openLeads += 1;
  }

  for (const booking of bookings) {
    if (CLOSED_BOOKING_STATUSES.has(booking.status)) continue;
    const extra = parseJson<Record<string, unknown>>(booking.extra, {});
    const entry = ownerOf(extra);
    if (entry) entry.bookings += 1;
  }

  const today = Date.now();
  const aging = empty();
  for (const invoice of invoices) {
    if (invoice.tab !== "Invoices" && invoice.tab !== null) continue;
    const extra = parseJson<Record<string, unknown>>(invoice.extra, {});
    const entry = ownerOf(extra);
    if (!entry) continue;

    // A cancelled invoice was never revenue and is never owed.
    if (invoice.status === "Cancelled") continue;

    const amount = num(invoice.amount);
    entry.revenue = sumMoney([entry.revenue, amount]);
    if (SETTLED_INVOICE_STATUSES.has(invoice.status)) continue;

    const due = outstandingOf(amount, extra);
    if (due <= 0) continue;

    const dueDate = text(extra["dueISO"] ?? extra["dueDate"]).slice(0, 10);
    const daysOverdue = dueDate
      ? Math.max(0, Math.floor((today - new Date(`${dueDate}T00:00:00Z`).getTime()) / DAY_MS))
      : 0;

    const bucket = agingBucket(daysOverdue);
    entry.outstanding = sumMoney([entry.outstanding, due]);
    aging[bucket] = sumMoney([aging[bucket], due]);
    entry.invoices.push({
      id: invoice.id,
      invoiceNo: invoice.reference || invoice.name,
      amount: due,
      dueDate: dueDate || "—",
      daysOverdue,
      bucket,
    });
  }

  return { companies: summary, aging };
}

function empty(): Record<AgingBucket, number> {
  return { Current: 0, "1-30": 0, "31-60": 0, "60+": 0 };
}
