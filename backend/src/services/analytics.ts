import { prisma } from "../lib/prisma";
import type { Prisma } from "@prisma/client";
import { parseJson } from "../lib/utils";
import { convertToBase, fxContext, type FxContext } from "../lib/fx";
import { todayIn } from "../lib/time";
import { isNamedReport } from "../domain/reports";
import { buildCatalogReport } from "./catalog-reports";

type Filters = { branch?: string; from?: string; to?: string };

const recordFilter = (
  organizationId: string,
  moduleId: string,
  filters: Filters,
): Prisma.RecordWhereInput => ({
  organizationId,
  moduleId,
  deletedAt: null,
  ...(filters.branch ? { branchName: filters.branch } : {}),
  ...(filters.from || filters.to
    ? {
        date: {
          ...(filters.from ? { gte: filters.from } : {}),
          ...(filters.to ? { lte: filters.to } : {}),
        },
      }
    : {}),
});

/**
 * Reads the supplier cost off a record when the module tracks one.
 *
 * Bookings and quotations both store their cost in `extra.cost`. When no
 * cost is recorded the margin is genuinely unknown — it is reported as
 * `null` rather than guessed at, so the UI can say "—" instead of showing a
 * made-up percentage.
 */
export function costOf(row: { amount: number; extra?: string | null }): number | null {
  const extra = parseJson<Record<string, unknown>>(row.extra ?? "{}", {});
  const raw = extra.cost;
  const cost = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(cost) || cost <= 0) return null;
  return cost;
}

/** Revenue, cost and the margin between them — only when cost is known. */
export function marginOf(rows: Array<{ amount: number; extra?: string | null }>): {
  revenue: number;
  cost: number | null;
  margin: number | null;
  marginPercent: number | null;
} {
  const revenue = sum(rows);
  const costs = rows.map(costOf).filter((c): c is number => c !== null);
  if (costs.length === 0) {
    return { revenue, cost: null, margin: null, marginPercent: null };
  }
  const cost = costs.reduce((a, b) => a + b, 0);
  const margin = revenue - cost;
  return {
    revenue,
    cost,
    margin,
    marginPercent: revenue ? Math.round((margin / revenue) * 1000) / 10 : 0,
  };
}

const monthKey = (iso: string) => (iso ? iso.slice(0, 7) : new Date().toISOString().slice(0, 7));

const monthLabel = (key: string) => {
  const [year, month] = key.split("-");
  const date = new Date(Number(year), Number(month) - 1, 1);
  return date.toLocaleString("en-IN", { month: "short" });
};

/** Last N month buckets (oldest → newest) for chart series. */
function lastMonths(count: number): string[] {
  const keys: string[] = [];
  const now = new Date();
  for (let i = count - 1; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    keys.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  }
  return keys;
}

const sum = (rows: Array<{ amount: number }>) => rows.reduce((total, r) => total + r.amount, 0);

/**
 * Converts rows into the workspace base currency before anything is added.
 *
 * A dashboard that adds $1,000 and ₹1,000 as "2,000" is not a rounding issue —
 * it is a wrong number the owner will act on. Currencies with no configured
 * rate are excluded and named in `missing`, so the screen can say which ones
 * were not consolidated instead of inventing a rate.
 */
function toBaseRows<T extends { amount: number; currency: string; extra: string | null }>(
  rows: T[],
  ctx: FxContext,
): { rows: T[]; missing: string[] } {
  const converted: T[] = [];
  const missing = new Set<string>();
  for (const row of rows) {
    const value = convertToBase(row.amount, row.currency, ctx);
    if (value === null) {
      missing.add((row.currency || "unknown").toUpperCase());
      continue;
    }
    // Supplier cost lives inside `extra`; it must move with the sale, otherwise
    // a foreign-currency booking shows a margin that mixes two currencies.
    const extra = parseJson<Record<string, unknown>>(row.extra ?? "{}", {});
    const rawCost = Number(extra.cost);
    if (Number.isFinite(rawCost) && rawCost > 0) {
      const convertedCost = convertToBase(rawCost, row.currency, ctx);
      if (convertedCost !== null) extra.cost = convertedCost;
    }
    converted.push({ ...row, amount: value, extra: JSON.stringify(extra) } as T);
  }
  return { rows: converted, missing: [...missing] };
}

/** Aggregated metrics for the dashboard home. */
export async function dashboardOverview(organizationId: string, filters: Filters) {
  // "Today" is the office's today, not the server's UTC day.
  const organization = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: { timezone: true },
  });
  const today = todayIn(organization?.timezone || "Asia/Kolkata");
  const fx = await fxContext(organizationId);

  const buckets = lastMonths(6);
  const seriesMap = new Map(buckets.map((key) => [key, { revenue: 0, bookings: 0 }]));
  const byDestination = new Map<string, GroupTotals>();
  const byOwner = new Map<string, GroupTotals>();
  const missing = new Set<string>();

  /* ── Bookings: revenue, margin, series, upcoming departures ─────────────── */
  let bookingCount = 0;
  let confirmedCount = 0;
  let totalRevenue = 0;
  let confirmedRevenue = 0;
  let totalCost = 0;
  let totalCosted = 0;
  const upcoming: Array<{
    id: string;
    reference: string;
    name: string;
    destination: string;
    date: string;
    status: string;
    amount: number;
  }> = [];
  let upcomingCount = 0;
  // A booking that was called off, or is already finished, cannot be an
  // "upcoming departure" even if its old travel date is still in the future.
  const closedBookingStatuses = new Set(["Cancelled", "Completed"]);
  const awaitingConfirmation: Array<{
    label: string;
    detail: string;
    moduleId: string;
    recordId: string;
    level: "warning";
  }> = [];

  await scanRecordPages(recordFilter(organizationId, "bookings", filters), (pageRaw) => {
    const base = toBaseRows(pageRaw, fx);
    for (const currency of base.missing) missing.add(currency);
    for (const booking of base.rows) {
      bookingCount += 1;
      totalRevenue += booking.amount;
      addToGroup(byDestination, booking.destination || "Unassigned", booking.amount);
      addToGroup(byOwner, booking.ownerName || "Unassigned", booking.amount);

      const bucket = seriesMap.get(monthKey(booking.date));
      if (bucket) {
        bucket.revenue += booking.amount;
        bucket.bookings += 1;
      }

      const cost = costOf(booking);
      if (cost !== null) {
        totalCost += cost;
        totalCosted += 1;
      }
      if (["Confirmed", "paid", "Paid"].includes(booking.status)) {
        confirmedCount += 1;
        confirmedRevenue += booking.amount;
      }

      if (booking.date >= today && !closedBookingStatuses.has(booking.status)) {
        upcomingCount += 1;
        upcoming.push({
          id: booking.id,
          reference: booking.reference,
          name: booking.name,
          destination: booking.destination,
          date: booking.date,
          status: booking.status,
          amount: booking.amount,
        });
        // Keep only the five soonest departures — the full list can be huge.
        upcoming.sort((a, b) => a.date.localeCompare(b.date));
        if (upcoming.length > 5) upcoming.length = 5;
      }

      if (
        awaitingConfirmation.length < 3 &&
        ["Pending", "On hold"].includes(booking.status)
      ) {
        awaitingConfirmation.push({
          label: `Booking awaiting confirmation · ${booking.reference}`,
          detail: booking.destination,
          moduleId: "bookings",
          recordId: booking.id,
          level: "warning",
        });
      }
    }
  });

  /* ── Leads: pipeline stages and conversion ──────────────────────────────── */
  const stageCounts = new Map<string, number>();
  const stageValues = new Map<string, number>();
  let leadCount = 0;
  let newLeads = 0;
  let wonLeads = 0;

  await scanRecordPages(recordFilter(organizationId, "leads", filters), (pageRaw) => {
    const base = toBaseRows(pageRaw, fx);
    for (const currency of base.missing) missing.add(currency);
    for (const lead of base.rows) {
      leadCount += 1;
      if (lead.status === "New") newLeads += 1;
      if (lead.status === "Won") wonLeads += 1;
      stageCounts.set(lead.status, (stageCounts.get(lead.status) ?? 0) + 1);
      stageValues.set(lead.status, (stageValues.get(lead.status) ?? 0) + lead.amount);
    }
  });

  /* ── Money owed to you ──────────────────────────────────────────────────── */
  let outstanding = 0;
  let collected = 0;
  const overdue: Array<{
    label: string;
    detail: string;
    moduleId: string;
    recordId: string;
    level: "danger";
  }> = [];

  await scanRecordPages(recordFilter(organizationId, "finance", filters), (pageRaw) => {
    const base = toBaseRows(pageRaw, fx);
    for (const currency of base.missing) missing.add(currency);
    for (const invoice of base.rows) {
      // A part payment lives in `extra.received`. Counting a "Partially paid"
      // invoice as fully outstanding overstated the money owed and disagreed
      // with the invoice screen, which already subtracts what has arrived.
      const extra = parseJson<Record<string, unknown>>(invoice.extra ?? "{}", {});
      const received = Number(extra["received"] ?? 0);
      const paid = Number.isFinite(received) && received > 0
        ? received
        : invoice.status === "Paid"
          ? invoice.amount
          : 0;

      collected += paid;
      outstanding += Math.max(0, invoice.amount - paid);

      if (invoice.status === "Overdue" && overdue.length < 3) {
        overdue.push({
          label: `Overdue payment · ${invoice.reference}`,
          detail: invoice.name,
          moduleId: "finance",
          recordId: invoice.id,
          level: "danger",
        });
      }
    }
  });

  /* ── Small reads that already have their own ceiling ────────────────────── */
  const [quotationsSent, tasks, visaPending] = await Promise.all([
    prisma.record.count({
      where: { ...recordFilter(organizationId, "quotations", filters), status: "Sent" },
    }),
    prisma.task.count({ where: { organizationId, done: false } }),
    prisma.record.findMany({
      where: {
        ...recordFilter(organizationId, "visa", filters),
        status: "Documents pending",
      },
      orderBy: { date: "asc" },
      take: 2,
    }),
  ]);

  // Revenue is the value of every booked trip on record — the same rows the
  // charts, destinations and owners already count. Switching to "confirmed
  // only" whenever one confirmation existed made one KPI mean two different
  // things on two different days. Confirmed value is reported separately.
  const revenue = totalRevenue;
  const knownCosts = totalCost;
  const costedRows = totalCosted;
  const margin = costedRows > 0 ? revenue - knownCosts : null;

  const pipeline = ["New", "Contacted", "Qualified", "Quoted", "Won"].map((stage) => ({
    stage,
    count: stageCounts.get(stage) ?? 0,
    value: stageValues.get(stage) ?? 0,
  }));

  const attention = [
    ...overdue,
    ...awaitingConfirmation,
    ...visaPending.map((v) => ({
      label: `Visa documents pending · ${v.reference}`,
      detail: v.name,
      moduleId: "visa",
      recordId: v.id,
      level: "warning" as const,
    })),
  ];

  return {
    metrics: {
      revenue,
      confirmedRevenue,
      collected,
      outstanding,
      bookings: bookingCount,
      confirmedBookings: confirmedCount,
      newLeads,
      quotationsSent,
      upcomingDepartures: upcomingCount,
      openTasks: tasks,
      conversionRate: leadCount ? Math.round((wonLeads / leadCount) * 1000) / 10 : 0,
      averageBookingValue: bookingCount ? Math.round(revenue / bookingCount) : 0,
      grossMargin: margin,
      grossMarginPercent: margin === null ? null : revenue ? Math.round((margin / revenue) * 1000) / 10 : 0,
      cost: costedRows > 0 ? knownCosts : null,
    },
    revenueSeries: buckets.map((key) => ({
      month: monthLabel(key),
      ...(seriesMap.get(key) ?? { revenue: 0, bookings: 0 }),
    })),
    pipeline,
    upcomingDepartures: upcoming,
    attention: attention.slice(0, 6),
    byDestination: ranked(byDestination, 6),
    byOwner: ranked(byOwner, 6),
    fx: { baseCurrency: fx.baseCurrency, rates: fx.rates, missingCurrencies: [...missing] },
  };
}

/** Rows read per page. A report's memory stays flat however big the table is. */
const SCAN_PAGE = 1_000;

type RecordRow = Awaited<ReturnType<typeof prisma.record.findMany>>[number];

/**
 * Walks every record matching `where`, one id-ordered page at a time.
 *
 * A report used to load its whole matching set into memory and then sum it.
 * That is exact right up to the row count that takes the process down, and any
 * cap put in its place would make the totals quietly short — the one thing a
 * report must never do. Paging gives both: exact totals, flat memory.
 */
async function scanRecordPages(
  where: Prisma.RecordWhereInput,
  visit: (rows: RecordRow[]) => void,
): Promise<number> {
  let cursor: string | undefined;
  let seen = 0;
  for (;;) {
    const page = await prisma.record.findMany({
      where,
      orderBy: { id: "asc" },
      take: SCAN_PAGE,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });
    if (page.length === 0) break;
    seen += page.length;
    visit(page);
    cursor = page[page.length - 1]!.id;
    if (page.length < SCAN_PAGE) break;
  }
  return seen;
}

type GroupTotals = { label: string; count: number; value: number };

function addToGroup(map: Map<string, GroupTotals>, label: string, value: number): void {
  const entry = map.get(label) ?? { label, count: 0, value: 0 };
  entry.count += 1;
  entry.value += value;
  map.set(label, entry);
}

const ranked = (map: Map<string, GroupTotals>, limit: number): GroupTotals[] =>
  [...map.values()].sort((a, b) => b.value - a.value).slice(0, limit);

/** Report builder used by every tab under Reports & analytics. */
export async function buildReport(organizationId: string, report: string, filters: Filters) {
  const moduleByReport: Record<string, string> = {
    sales: "leads",
    bookings: "bookings",
    operations: "operations",
    finance: "finance",
    b2b: "agents",
    marketing: "campaigns",
    team: "bookings",
    destination: "bookings",
    supplier: "suppliers",
    cancellation: "bookings",
    refund: "finance",
    commission: "agents",
    tcs: "finance",
    agent: "agents",
  };

  const moduleId = moduleByReport[report] ?? "bookings";
  const fx = await fxContext(organizationId);

  const closedStatuses = new Set([
    "Won",
    "Confirmed",
    "Paid",
    "Accepted",
    "Active",
    "Published",
    "Resolved",
    "Approved",
  ]);

  const buckets = lastMonths(6);
  const seriesMap = new Map(buckets.map((key) => [key, { value: 0, count: 0 }]));
  const byDestination = new Map<string, GroupTotals>();
  const byOwner = new Map<string, GroupTotals>();
  const byStatus = new Map<string, GroupTotals>();
  const bySource = new Map<string, GroupTotals>();
  const missing = new Set<string>();

  let records = 0;
  let won = 0;
  let revenue = 0;
  let knownCost = 0;
  let costedRows = 0;

  // Every matching record is counted, however many there are: the loop reads a
  // page at a time, so the totals are exact without holding the table in memory.
  await scanRecordPages(recordFilter(organizationId, moduleId, filters), (pageRaw) => {
    const base = toBaseRows(pageRaw, fx);
    for (const currency of base.missing) missing.add(currency);
    for (const row of base.rows) {
      records += 1;
      addToGroup(byOwner, row.ownerName || "Unassigned", row.amount);
      addToGroup(byDestination, row.destination || "Unassigned", row.amount);
      addToGroup(byStatus, row.status || "Unknown", row.amount);
      addToGroup(bySource, row.source || "Unknown", row.amount);

      const bucket = seriesMap.get(monthKey(row.date));
      if (bucket) {
        bucket.value += row.amount;
        bucket.count += 1;
      }

      if (closedStatuses.has(row.status)) {
        won += 1;
        revenue += row.amount;
        const cost = costOf(row);
        if (cost !== null) {
          knownCost += cost;
          costedRows += 1;
        }
      }
    }
  });

  const grossMargin = costedRows > 0 ? revenue - knownCost : null;
  const conversionRate = records ? Math.round((won / records) * 1000) / 10 : 0;

  return {
    report,
    moduleId,
    generatedAt: new Date().toISOString(),
    filters: {
      branch: filters.branch ?? "All branches",
      range:
        filters.from || filters.to
          ? `${filters.from ?? "…"} → ${filters.to ?? "…"}`
          : "Last 90 days",
    },
    summary: {
      records,
      revenue,
      grossMargin,
      grossMarginPercent:
        grossMargin === null ? null : revenue ? Math.round((grossMargin / revenue) * 1000) / 10 : 0,
      cost: costedRows > 0 ? knownCost : null,
      conversionRate,
      averageValue: records ? Math.round(revenue / records) : 0,
      won,
    },
    series: buckets.map((key) => ({
      month: monthLabel(key),
      ...(seriesMap.get(key) ?? { value: 0, count: 0 }),
    })),
    byDestination: ranked(byDestination, 8),
    byOwner: ranked(byOwner, 8),
    byStatus: ranked(byStatus, 8),
    bySource: ranked(bySource, 8),
    fx: { baseCurrency: fx.baseCurrency, rates: fx.rates, missingCurrencies: [...missing] },
  };
}

// ── Specialised named reports ─────────────────────────────────────────────

/**
 * Destination-wise report: revenue, bookings and margin per destination.
 */
export async function buildDestinationReport(organizationId: string, filters: Filters) {
  const fx = await fxContext(organizationId);
  const byDestination = new Map<string, { count: number; revenue: number; cost: number | null; costed: number }>();
  const missing = new Set<string>();

  await scanRecordPages(recordFilter(organizationId, "bookings", filters), (pageRaw) => {
    const base = toBaseRows(pageRaw, fx);
    for (const c of base.missing) missing.add(c);
    for (const row of base.rows) {
      const dest = row.destination || "Unassigned";
      const entry = byDestination.get(dest) ?? { count: 0, revenue: 0, cost: null, costed: 0 };
      entry.count += 1;
      entry.revenue += row.amount;
      const cost = costOf(row);
      if (cost !== null) {
        entry.cost = (entry.cost ?? 0) + cost;
        entry.costed += 1;
      }
      byDestination.set(dest, entry);
    }
  });

  const rows = [...byDestination.entries()]
    .map(([destination, v]) => ({
      destination,
      bookings: v.count,
      revenue: v.revenue,
      cost: v.cost,
      margin: v.cost !== null ? v.revenue - v.cost : null,
      marginPercent: v.cost !== null && v.revenue > 0
        ? Math.round(((v.revenue - v.cost) / v.revenue) * 1000) / 10
        : null,
    }))
    .sort((a, b) => b.revenue - a.revenue);

  return {
    report: "destination",
    moduleId: "bookings",
    generatedAt: new Date().toISOString(),
    filters: { branch: filters.branch ?? "All branches", range: filters.from ? `${filters.from} → ${filters.to}` : "All time" },
    summary: {
      records: rows.reduce((s, r) => s + r.bookings, 0),
      revenue: rows.reduce((s, r) => s + r.revenue, 0),
      grossMargin: rows.reduce((s, r) => s + (r.margin ?? 0), 0),
      grossMarginPercent: null,
      conversionRate: 0,
      averageValue: rows.length ? Math.round(rows.reduce((s, r) => s + r.revenue, 0) / rows.length) : 0,
      won: rows.reduce((s, r) => s + r.bookings, 0),
    },
    rows,
    byDestination: rows.map(r => ({ label: r.destination, count: r.bookings, value: r.revenue })),
    byOwner: [],
    byStatus: [],
    bySource: [],
    series: [],
    fx: { baseCurrency: fx.baseCurrency, rates: fx.rates, missingCurrencies: [...missing] },
  };
}

/**
 * Cancellation report: cancellations by month, reason, owner, destination.
 */
export async function buildCancellationReport(organizationId: string, filters: Filters) {
  const fx = await fxContext(organizationId);
  const byMonth = new Map<string, { count: number; value: number }>();
  const byOwner = new Map<string, GroupTotals>();
  const byDestination = new Map<string, GroupTotals>();
  const missing = new Set<string>();

  let total = 0;
  let totalValue = 0;

  await scanRecordPages(
    { ...recordFilter(organizationId, "bookings", filters), status: "Cancelled" },
    (pageRaw) => {
      const base = toBaseRows(pageRaw, fx);
      for (const c of base.missing) missing.add(c);
      for (const row of base.rows) {
        total += 1;
        totalValue += row.amount;
        const mk = monthKey(row.date);
        const mb = byMonth.get(mk) ?? { count: 0, value: 0 };
        mb.count += 1;
        mb.value += row.amount;
        byMonth.set(mk, mb);
        addToGroup(byOwner, row.ownerName || "Unassigned", row.amount);
        addToGroup(byDestination, row.destination || "Unassigned", row.amount);
      }
    },
  );

  const buckets = lastMonths(6);
  return {
    report: "cancellation",
    moduleId: "bookings",
    generatedAt: new Date().toISOString(),
    filters: { branch: filters.branch ?? "All branches", range: filters.from ? `${filters.from} → ${filters.to}` : "All time" },
    summary: { records: total, revenue: totalValue, grossMargin: null, grossMarginPercent: null, conversionRate: 0, averageValue: total ? Math.round(totalValue / total) : 0, won: 0 },
    series: buckets.map((key) => ({ month: monthLabel(key), ...((byMonth.get(key)) ?? { count: 0, value: 0 }) })),
    byDestination: ranked(byDestination, 8),
    byOwner: ranked(byOwner, 8),
    byStatus: [],
    bySource: [],
    fx: { baseCurrency: fx.baseCurrency, rates: fx.rates, missingCurrencies: [...missing] },
  };
}

/**
 * Refund report: refund requests processed, amounts, turnaround.
 */
export async function buildRefundReport(organizationId: string, filters: Filters) {
  const fx = await fxContext(organizationId);
  const byMonth = new Map<string, { count: number; value: number }>();
  const byStatus = new Map<string, GroupTotals>();
  const missing = new Set<string>();
  let total = 0;
  let totalValue = 0;

  await scanRecordPages(
    recordFilter(organizationId, "support", filters),
    (pageRaw) => {
      const base = toBaseRows(pageRaw, fx);
      for (const c of base.missing) missing.add(c);
      for (const row of base.rows) {
        // Only refund-type records
        const extra = parseJson<Record<string, unknown>>(row.extra ?? "{}", {});
        if (!String(row.detail ?? "").toLowerCase().includes("refund") && extra.type !== "refund") return;
        total += 1;
        totalValue += row.amount;
        const mk = monthKey(row.date);
        const mb = byMonth.get(mk) ?? { count: 0, value: 0 };
        mb.count += 1;
        mb.value += row.amount;
        byMonth.set(mk, mb);
        addToGroup(byStatus, row.status || "Unknown", row.amount);
      }
    },
  );

  const buckets = lastMonths(6);
  return {
    report: "refund",
    moduleId: "support",
    generatedAt: new Date().toISOString(),
    filters: { branch: filters.branch ?? "All branches", range: filters.from ? `${filters.from} → ${filters.to}` : "All time" },
    summary: { records: total, revenue: totalValue, grossMargin: null, grossMarginPercent: null, conversionRate: 0, averageValue: total ? Math.round(totalValue / total) : 0, won: 0 },
    series: buckets.map((key) => ({ month: monthLabel(key), ...((byMonth.get(key)) ?? { count: 0, value: 0 }) })),
    byStatus: ranked(byStatus, 8),
    byDestination: [],
    byOwner: [],
    bySource: [],
    fx: { baseCurrency: fx.baseCurrency, rates: fx.rates, missingCurrencies: [...missing] },
  };
}

/**
 * Commission report: B2B agent commissions earned vs paid.
 */
export async function buildCommissionReport(organizationId: string, filters: Filters) {
  const fx = await fxContext(organizationId);
  const byAgent = new Map<string, { bookings: number; revenue: number; commission: number }>();
  const missing = new Set<string>();
  let totalRevenue = 0;
  let totalCommission = 0;

  await scanRecordPages(recordFilter(organizationId, "bookings", filters), (pageRaw) => {
    const base = toBaseRows(pageRaw, fx);
    for (const c of base.missing) missing.add(c);
    for (const row of base.rows) {
      const extra = parseJson<Record<string, unknown>>(row.extra ?? "{}", {});
      const agentName = String(extra.agentName ?? extra.agent ?? row.source ?? "Direct");
      const commRate = Number(extra.commissionRate ?? extra.commission ?? 0);
      const comm = row.amount * (commRate / 100);
      const entry = byAgent.get(agentName) ?? { bookings: 0, revenue: 0, commission: 0 };
      entry.bookings += 1;
      entry.revenue += row.amount;
      entry.commission += comm;
      byAgent.set(agentName, entry);
      totalRevenue += row.amount;
      totalCommission += comm;
    }
  });

  const rows = [...byAgent.entries()]
    .map(([agent, v]) => ({ agent, ...v }))
    .sort((a, b) => b.commission - a.commission);

  return {
    report: "commission",
    moduleId: "agents",
    generatedAt: new Date().toISOString(),
    filters: { branch: filters.branch ?? "All branches", range: filters.from ? `${filters.from} → ${filters.to}` : "All time" },
    summary: { records: rows.reduce((s, r) => s + r.bookings, 0), revenue: totalRevenue, grossMargin: totalCommission, grossMarginPercent: totalRevenue ? Math.round((totalCommission / totalRevenue) * 1000) / 10 : null, conversionRate: 0, averageValue: 0, won: rows.length },
    rows,
    byDestination: [],
    byOwner: rows.map(r => ({ label: r.agent, count: r.bookings, value: r.commission })),
    byStatus: [],
    bySource: [],
    series: [],
    fx: { baseCurrency: fx.baseCurrency, rates: fx.rates, missingCurrencies: [...missing] },
  };
}

/**
 * TCS report: Tax Collected at Source under section 206C(1G).
 */
export async function buildTCSReport(organizationId: string, filters: Filters) {
  const fx = await fxContext(organizationId);
  const byMonth = new Map<string, { count: number; value: number; tcs: number }>();
  const byRate = new Map<string, { count: number; taxable: number; tcs: number }>();
  const missing = new Set<string>();
  let totalTaxable = 0;
  let totalTCS = 0;
  let count = 0;

  await scanRecordPages(recordFilter(organizationId, "finance", filters), (pageRaw) => {
    const base = toBaseRows(pageRaw, fx);
    for (const c of base.missing) missing.add(c);
    for (const row of base.rows) {
      const extra = parseJson<Record<string, unknown>>(row.extra ?? "{}", {});
      const tcsRate = Number(extra.tcsRate ?? 0);
      if (tcsRate <= 0) continue;
      const taxable = row.amount;
      const tcs = Math.round(taxable * (tcsRate / 100));
      count += 1;
      totalTaxable += taxable;
      totalTCS += tcs;
      const mk = monthKey(row.date);
      const mb = byMonth.get(mk) ?? { count: 0, value: 0, tcs: 0 };
      mb.count += 1;
      mb.value += taxable;
      mb.tcs += tcs;
      byMonth.set(mk, mb);
      const rk = `${tcsRate}%`;
      const rb = byRate.get(rk) ?? { count: 0, taxable: 0, tcs: 0 };
      rb.count += 1;
      rb.taxable += taxable;
      rb.tcs += tcs;
      byRate.set(rk, rb);
    }
  });

  const buckets = lastMonths(6);
  return {
    report: "tcs",
    moduleId: "finance",
    generatedAt: new Date().toISOString(),
    filters: { branch: filters.branch ?? "All branches", range: filters.from ? `${filters.from} → ${filters.to}` : "All time" },
    summary: { records: count, revenue: totalTaxable, grossMargin: totalTCS, grossMarginPercent: totalTaxable ? Math.round((totalTCS / totalTaxable) * 1000) / 10 : null, conversionRate: 0, averageValue: count ? Math.round(totalTCS / count) : 0, won: count },
    series: buckets.map((key) => {
      const b = byMonth.get(key);
      return { month: monthLabel(key), count: b?.count ?? 0, value: b?.tcs ?? 0 };
    }),
    byRate: [...byRate.entries()].map(([rate, v]) => ({ rate, ...v })),
    byDestination: [],
    byOwner: [],
    byStatus: [],
    bySource: [],
    fx: { baseCurrency: fx.baseCurrency, rates: fx.rates, missingCurrencies: [...missing] },
  };
}

export async function buildSupplierReport(organizationId: string, filters: Filters) {
  const fx = await fxContext(organizationId);
  const bySupplier = new Map<string, { pos: number; value: number; settled: number; outstanding: number; currency: string }>();
  const missing = new Set<string>();
  let totalValue = 0;
  let totalSettled = 0;

  await scanRecordPages(
    recordFilter(organizationId, "suppliers", filters),
    (pageRaw) => {
      const base = toBaseRows(pageRaw, fx);
      for (const c of base.missing) missing.add(c);
      for (const row of base.rows) {
        const extra = parseJson<Record<string, unknown>>(row.extra ?? "{}", {});
        const tab = String(extra.tab ?? "");
        if (tab && tab !== "Purchase orders") continue;
        const supplierName = String(row.name || extra.supplierName || "Unassigned");
        const status = String(row.status ?? "Draft");
        const settled = status === "Settled" ? row.amount : Number(extra.settled ?? 0);
        const entry = bySupplier.get(supplierName) ?? {
          pos: 0, value: 0, settled: 0, outstanding: 0, currency: row.currency || "INR",
        };
        entry.pos += 1;
        entry.value += row.amount;
        entry.settled += settled;
        entry.outstanding += Math.max(0, row.amount - settled);
        entry.currency = row.currency || entry.currency;
        bySupplier.set(supplierName, entry);
        totalValue += row.amount;
        totalSettled += settled;
      }
    },
  );

  const rows = [...bySupplier.entries()]
    .map(([supplier, v]) => ({
      supplier,
      purchaseOrders: v.pos,
      value: v.value,
      settled: v.settled,
      outstanding: v.outstanding,
      currency: v.currency,
    }))
    .sort((a, b) => b.value - a.value);

  return {
    report: "supplier",
    moduleId: "suppliers",
    generatedAt: new Date().toISOString(),
    filters: { branch: filters.branch ?? "All branches", range: filters.from ? `${filters.from} → ${filters.to}` : "All time" },
    summary: {
      records: rows.reduce((s, r) => s + r.purchaseOrders, 0),
      revenue: totalValue,
      grossMargin: totalValue - totalSettled,
      grossMarginPercent: totalValue ? Math.round(((totalValue - totalSettled) / totalValue) * 1000) / 10 : null,
      conversionRate: 0,
      averageValue: rows.length ? Math.round(totalValue / rows.length) : 0,
      won: rows.length,
    },
    rows,
    byDestination: [],
    byOwner: rows.map((r) => ({ label: r.supplier, count: r.purchaseOrders, value: r.value })),
    byStatus: [],
    bySource: [],
    series: [],
    fx: { baseCurrency: fx.baseCurrency, rates: fx.rates, missingCurrencies: [...missing] },
  };
}

export async function buildAgentReport(organizationId: string, filters: Filters) {
  const fx = await fxContext(organizationId);
  const byAgent = new Map<string, { bookings: number; revenue: number; won: number; lost: number }>();
  const missing = new Set<string>();
  let totalRevenue = 0;

  await scanRecordPages(recordFilter(organizationId, "bookings", filters), (pageRaw) => {
    const base = toBaseRows(pageRaw, fx);
    for (const c of base.missing) missing.add(c);
    for (const row of base.rows) {
      const extra = parseJson<Record<string, unknown>>(row.extra ?? "{}", {});
      const agentName = String(extra.agentName ?? extra.agent ?? row.source ?? "Direct");
      const status = String(row.status ?? "");
      const entry = byAgent.get(agentName) ?? { bookings: 0, revenue: 0, won: 0, lost: 0 };
      entry.bookings += 1;
      entry.revenue += row.amount;
      if (/won|confirm|booked/i.test(status)) entry.won += 1;
      if (/lost|cancel/i.test(status)) entry.lost += 1;
      byAgent.set(agentName, entry);
      totalRevenue += row.amount;
    }
  });

  const rows = [...byAgent.entries()]
    .map(([agent, v]) => ({
      agent,
      bookings: v.bookings,
      revenue: v.revenue,
      won: v.won,
      lost: v.lost,
      conversionRate: v.bookings ? Math.round((v.won / v.bookings) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.revenue - a.revenue);

  return {
    report: "agent",
    moduleId: "agents",
    generatedAt: new Date().toISOString(),
    filters: { branch: filters.branch ?? "All branches", range: filters.from ? `${filters.from} → ${filters.to}` : "All time" },
    summary: {
      records: rows.reduce((s, r) => s + r.bookings, 0),
      revenue: totalRevenue,
      grossMargin: 0,
      grossMarginPercent: null,
      conversionRate: rows.length
        ? Math.round((rows.reduce((s, r) => s + r.won, 0) / Math.max(1, rows.reduce((s, r) => s + r.bookings, 0))) * 1000) / 10
        : 0,
      averageValue: rows.length ? Math.round(totalRevenue / rows.length) : 0,
      won: rows.reduce((s, r) => s + r.won, 0),
    },
    rows,
    byDestination: [],
    byOwner: rows.map((r) => ({ label: r.agent, count: r.bookings, value: r.revenue })),
    byStatus: [],
    bySource: [],
    series: [],
    fx: { baseCurrency: fx.baseCurrency, rates: fx.rates, missingCurrencies: [...missing] },
  };
}

/**
 * Generic group-by report definitions. Each maps a report name to a module + field
 * to group records by. This lets us ship 30+ named reports without 30 builders.
 */
const GENERIC_REPORTS: Record<string, { module: string; groupField: string; label: string }> = {
  "revenue-by-month": { module: "bookings", groupField: "date", label: "Revenue by month" },
  "revenue-by-branch": { module: "bookings", groupField: "branch", label: "Revenue by branch" },
  "revenue-by-owner": { module: "bookings", groupField: "owner", label: "Revenue by owner" },
  "bookings-by-status": { module: "bookings", groupField: "status", label: "Bookings by status" },
  "bookings-by-destination": { module: "bookings", groupField: "destination", label: "Bookings by destination" },
  "leads-by-source": { module: "leads", groupField: "source", label: "Leads by source" },
  "leads-by-status": { module: "leads", groupField: "status", label: "Leads by status" },
  "leads-by-owner": { module: "leads", groupField: "owner", label: "Leads by owner" },
  "leads-by-destination": { module: "leads", groupField: "destination", label: "Leads by destination" },
  "leads-by-month": { module: "leads", groupField: "date", label: "Leads by month" },
  "leads-by-enquiry-type": { module: "leads", groupField: "enquiryType", label: "Leads by enquiry type" },
  "visa-by-country": { module: "visa", groupField: "destination", label: "Visa by country" },
  "visa-by-status": { module: "visa", groupField: "status", label: "Visa by status" },
  "support-by-status": { module: "support", groupField: "status", label: "Support by status" },
  "support-by-priority": { module: "support", groupField: "priority", label: "Support by priority" },
  "flight-by-status": { module: "flights", groupField: "status", label: "Flights by status" },
  "hotel-by-status": { module: "hotels", groupField: "status", label: "Hotels by status" },
  "package-by-status": { module: "packages", groupField: "status", label: "Packages by status" },
  "transfer-by-status": { module: "transfers", groupField: "status", label: "Transfers by status" },
  "group-by-status": { module: "groups", groupField: "status", label: "Groups by status" },
  "invoice-by-status": { module: "finance", groupField: "status", label: "Invoices by status" },
  "expense-by-vendor": { module: "finance", groupField: "vendor", label: "Expenses by vendor" },
  "agent-by-status": { module: "agents", groupField: "status", label: "Agents by status" },
  "supplier-by-status": { module: "suppliers", groupField: "status", label: "Suppliers by status" },
  "task-by-status": { module: "tasks", groupField: "status", label: "Tasks by status" },
  "campaign-by-status": { module: "campaigns", groupField: "status", label: "Campaigns by status" },
  "customer-by-type": { module: "customers", groupField: "customerType", label: "Customers by type" },
  "customer-by-status": { module: "customers", groupField: "status", label: "Customers by status" },
  "invoices-by-payment-mode": { module: "finance", groupField: "paymentMode", label: "Invoices by payment mode" },
  "visa-by-destination": { module: "visa", groupField: "destination", label: "Visa by destination" },
  "quotations-by-status": { module: "quotations", groupField: "status", label: "Quotations by status" },
  "quotations-by-destination": { module: "quotations", groupField: "destination", label: "Quotations by destination" },
  "leads-by-branch": { module: "leads", groupField: "branch", label: "Leads by branch" },
  "customers-by-branch": { module: "customers", groupField: "branch", label: "Customers by branch" },
  "tasks-by-owner": { module: "tasks", groupField: "owner", label: "Tasks by owner" },
  "flights-by-destination": { module: "flights", groupField: "destination", label: "Flights by destination" },
  "hotels-by-destination": { module: "hotels", groupField: "destination", label: "Hotels by destination" },
  "packages-by-destination": { module: "packages", groupField: "destination", label: "Packages by destination" },
  "transfers-by-type": { module: "transfers", groupField: "transferType", label: "Transfers by type" },
};

/**
 * Generic group-by report builder. Groups records by a field and returns
 * counts + revenue totals per group. Follows the same honest-number rules
 * as dedicated builders.
 */
export async function buildGenericGroupReport(
  organizationId: string,
  report: string,
  def: { module: string; groupField: string; label: string },
  filters: Filters,
) {
  const fx = await fxContext(organizationId);
  const groups = new Map<string, { count: number; revenue: number; cost: number | null; costed: number }>();
  const missing = new Set<string>();

  await scanRecordPages(recordFilter(organizationId, def.module, filters), (pageRaw) => {
    const base = toBaseRows(pageRaw, fx);
    for (const c of base.missing) missing.add(c);
    for (const row of base.rows) {
      const extra = parseJson<Record<string, unknown>>(row.extra ?? "{}", {});
      const rawKey = String((row as any)[def.groupField] ?? extra[def.groupField] ?? "Unassigned") || "Unassigned";
      const key = def.groupField === "date" && /^\d{4}-\d{2}/.test(rawKey) ? rawKey.slice(0, 7) : rawKey;
      const entry = groups.get(key) ?? { count: 0, revenue: 0, cost: null, costed: 0 };
      entry.count += 1;
      entry.revenue += row.amount;
      const cost = costOf(row);
      if (cost !== null) {
        entry.cost = (entry.cost ?? 0) + cost;
        entry.costed += 1;
      }
      groups.set(key, entry);
    }
  });

  const rows = [...groups.entries()]
    .map(([label, v]) => ({
      label,
      count: v.count,
      revenue: v.revenue,
      cost: v.cost,
      margin: v.cost !== null ? v.revenue - v.cost : null,
    }))
    .sort((a, b) => b.revenue - a.revenue);

  return {
    report,
    moduleId: def.module,
    generatedAt: new Date().toISOString(),
    filters: { branch: filters.branch ?? "All branches", range: filters.from ? `${filters.from} → ${filters.to}` : "All time" },
    summary: {
      records: rows.reduce((s, r) => s + r.count, 0),
      revenue: rows.reduce((s, r) => s + r.revenue, 0),
      grossMargin: rows.reduce((s, r) => s + (r.margin ?? 0), 0),
      grossMarginPercent: null,
      conversionRate: 0,
      averageValue: rows.length ? Math.round(rows.reduce((s, r) => s + r.revenue, 0) / rows.length) : 0,
      won: rows.reduce((s, r) => s + r.count, 0),
    },
    rows,
    byDestination: rows.map(r => ({ label: r.label, count: r.count, value: r.revenue })),
    byOwner: [],
    byStatus: [],
    bySource: [],
    series: [],
    fx: { baseCurrency: fx.baseCurrency, rates: fx.rates, missingCurrencies: [...missing] },
  };
}

/**
 * The only way to run a report. The screen, the Excel export and the PDF all
 * call this, so an exported file can never quietly show a different report
 * from the one on screen.
 */
export async function runReport(organizationId: string, report: string, filters: Filters) {
  return isNamedReport(report)
    ? buildNamedReport(organizationId, report, filters)
    : buildReport(organizationId, report, filters);
}

export async function buildNamedReport(organizationId: string, report: string, filters: Filters) {
  if (report === "destination") return buildDestinationReport(organizationId, filters);
  if (report === "cancellation") return buildCancellationReport(organizationId, filters);
  if (report === "refund") return buildRefundReport(organizationId, filters);
  if (report === "commission") return buildCommissionReport(organizationId, filters);
  if (report === "tcs") return buildTCSReport(organizationId, filters);
  if (report === "supplier") return buildSupplierReport(organizationId, filters);
  if (report === "agent") return buildAgentReport(organizationId, filters);
  // Generic group-by reports: module + field
  const genericReport = GENERIC_REPORTS[report];
  if (genericReport) return buildGenericGroupReport(organizationId, report, genericReport, filters);
  const catalogReport = await buildCatalogReport(organizationId, report, filters);
  if (catalogReport) return catalogReport;
  return buildReport(organizationId, report, filters);
}
