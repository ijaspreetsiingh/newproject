import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState, type ReactNode } from "react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import {
  Calendar, Download, IndianRupee, Percent, PhoneCall, RotateCcw,
  TrendingUp, UserCheck, Users,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card, DataTable, Empty, PageHeader, Pill, SegmentedControl, Stat, Stats, TabBar, meta, type Col,
} from "@/components/crm/kit";
import { api } from "@/lib/api/client";
import { useCallAnalytics, useReport } from "@/lib/api/hooks";
import type { ReportResult } from "@/lib/api/types";
import { errorMessage } from "@/lib/api/auth";
import { inr } from "@/lib/crm-data";

export const Route = createFileRoute("/reports/")({
  head: () => meta("Reports", "Lead, sales, call, booking revenue, destination and staff performance reports."),
  component: Reports,
});

/* ------------------------------------------------------------------ */
/* Config                                                              */
/* ------------------------------------------------------------------ */
const TABS = ["Lead Reports", "Sales & Conversion", "Call Reports", "Booking Revenue", "Destination Analysis", "Staff Performance"];
const COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)", "var(--success)"];
const RANGE_OPTS = [{ value: "7D", label: "7 Days" }, { value: "30D", label: "30 Days" }, { value: "90D", label: "90 Days" }, { value: "Custom", label: "Custom" }] as const;
type Range = "7D" | "30D" | "90D" | "Custom";

/** Backend report key behind each tab — the export button uses the same one. */
const REPORT_FOR_TAB: Record<string, string | undefined> = {
  "Lead Reports": "sales",
  "Sales & Conversion": "quotations-by-status",
  "Call Reports": "daily-calls-data",
  "Booking Revenue": "bookings",
  "Destination Analysis": "destination",
  "Staff Performance": "revenue-by-owner",
};

const RANGE_DAYS: Record<Exclude<Range, "Custom">, number> = { "7D": 7, "30D": 30, "90D": 90 };
const FUNNEL_STAGES = ["New", "Contacted", "Qualified", "Quoted", "Won"];

/* ------------------------------------------------------------------ */
/* Report payload helpers                                              */
/* ------------------------------------------------------------------ */
type Ranked = { label: string; count: number; value: number };

type Summary = {
  records?: number;
  revenue?: number;
  grossMargin?: number | null;
  grossMarginPercent?: number | null;
  conversionRate?: number;
  averageValue?: number;
  won?: number;
  cost?: number | null;
};

/** The named builder returns `rows`, the core builder returns ranked groups. */
type ApiReport = ReportResult & {
  summary?: Summary;
  series?: Array<{ month: string; value: number; count: number }>;
  byDestination?: Ranked[];
  byOwner?: Ranked[];
  byStatus?: Ranked[];
  bySource?: Ranked[];
};

const asReport = (data: ReportResult | undefined): ApiReport => (data ?? { rows: [] }) as ApiReport;

function ReportGuard({ isLoading, isError, error, children }: { isLoading: boolean; isError: boolean; error: unknown; children: ReactNode }) {
  if (isLoading) return <div className="py-16 text-center text-sm text-muted-foreground">Loading report…</div>;
  if (isError) return <Empty text={errorMessage(error)} />;
  return <>{children}</>;
}

const fmtMinutes = (minutes: number) => {
  const total = Math.round(minutes * 60);
  return `${Math.floor(total / 60)}m ${total % 60}s`;
};

function isoDaysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

function daysBetween(from: string, to: string): number {
  const a = new Date(from).getTime();
  const b = new Date(to).getTime();
  if (!Number.isFinite(a) || !Number.isFinite(b) || b <= a) return 30;
  return Math.round((b - a) / 86_400_000);
}

/* ------------------------------------------------------------------ */
/* Date range filter bar                                              */
/* ------------------------------------------------------------------ */
function DateRangeBar({ range, setRange, from, setFrom, to, setTo, onExport, canExport }: {
  range: Range; setRange: (r: Range) => void;
  from: string; setFrom: (v: string) => void;
  to: string; setTo: (v: string) => void;
  onExport: () => void; canExport: boolean;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <SegmentedControl options={RANGE_OPTS.map((r) => ({ value: r.value, label: r.label }))} value={range} onChange={setRange} />
      {range === "Custom" && (
        <>
          <div className="flex items-center gap-1.5 rounded-[10px] border border-input bg-card px-3 h-9">
            <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="bg-transparent text-sm outline-none" />
          </div>
          <div className="flex items-center gap-1.5 rounded-[10px] border border-input bg-card px-3 h-9">
            <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="bg-transparent text-sm outline-none" />
          </div>
        </>
      )}
      <Button variant="outline" size="sm" onClick={() => { setRange("30D"); setFrom(""); setTo(""); toast("Filters reset"); }}>
        <RotateCcw className="h-4 w-4" />Reset
      </Button>
      {canExport ? (
        <Button variant="outline" size="sm" className="ml-auto" onClick={onExport}>
          <Download className="h-4 w-4" />Export
        </Button>
      ) : (
        <Button variant="outline" size="sm" className="ml-auto" onClick={() => toast.info("Call analytics export: use the CSV download in the Call Logs section of any Lead record.")}>
          <Download className="h-4 w-4" />Export CSV
        </Button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Lead Reports                                                        */
/* ------------------------------------------------------------------ */
function LeadReports({ filter }: { filter: Record<string, unknown> }) {
  const query = useReport("sales", filter);
  const data = asReport(query.data);
  const s = data.summary ?? {};
  const statusRanked = data.byStatus ?? [];
  const series = useMemo(() => (data.series ?? []).map((r) => ({ m: r.month, leads: r.count })), [data.series]);
  /* Use the workspace's own status names when they differ from the default funnel. */
  const funnelStages = FUNNEL_STAGES.some((stage) => statusRanked.some((r) => r.label === stage))
    ? FUNNEL_STAGES
    : statusRanked.map((r) => r.label).filter(Boolean).slice(0, 8);
  const funnel = funnelStages.map((stage) => ({ stage, v: statusRanked.find((r) => r.label === stage)?.count ?? 0 }));
  const statusBar = statusRanked.map((r) => ({ n: r.label, v: r.count }));
  const sourceDonut = (data.bySource ?? []).slice(0, 6).map((r) => ({ name: r.label, value: r.count }));

  return (
    <ReportGuard isLoading={query.isLoading} isError={query.isError} error={query.error}>
      <div className="space-y-4">
        <Stats>
          <Stat label="Total Leads" value={(s.records ?? 0).toLocaleString("en-IN")} icon={<Users className="h-5 w-5" />} />
          <Stat label="Won" value={s.won ?? 0} tone="green" icon={<UserCheck className="h-5 w-5" />} />
          <Stat label="Conversion" value={`${s.conversionRate ?? 0}%`} tone="violet" icon={<Percent className="h-5 w-5" />} />
          <Stat label="Won Value" value={inr(s.revenue ?? 0)} tone="orange" icon={<IndianRupee className="h-5 w-5" />} />
        </Stats>
        <div className="grid gap-4 lg:grid-cols-2">
          <Card title="Lead Volume Trend">
            <div className="h-72">
              <ResponsiveContainer>
                <AreaChart data={series}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="m" fontSize={11} />
                  <YAxis fontSize={11} />
                  <Tooltip />
                  <Area type="monotone" dataKey="leads" name="Leads" stroke="var(--primary)" fill="var(--primary)" fillOpacity={0.12} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>
          <Card title="Conversion Funnel">
            <div className="h-72">
              <ResponsiveContainer>
                <BarChart data={funnel} layout="vertical" margin={{ left: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis type="number" fontSize={11} />
                  <YAxis type="category" dataKey="stage" width={80} fontSize={11} />
                  <Tooltip />
                  <Bar dataKey="v" fill="var(--primary)" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
          <Card title="Status Distribution">
            <div className="h-64">
              <ResponsiveContainer>
                <BarChart data={statusBar}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="n" fontSize={10} angle={-20} textAnchor="end" height={50} />
                  <YAxis fontSize={11} />
                  <Tooltip />
                  <Bar dataKey="v" fill="var(--chart-2)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
          <Card title="Source Breakdown">
            <div className="h-64">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={sourceDonut} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85}>
                    {sourceDonut.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      </div>
    </ReportGuard>
  );
}

/* ------------------------------------------------------------------ */
/* Sales & Conversion                                                  */
/* ------------------------------------------------------------------ */
function SalesConversion({ filter }: { filter: Record<string, unknown> }) {
  const quotes = useReport("quotations-by-status", filter);
  const sales = useReport("sales", filter);
  const qData = asReport(quotes.data);
  const sData = asReport(sales.data);
  const s = sData.summary ?? {};
  const quoteRows = qData.rows ?? [];
  const quoteCount = quoteRows.reduce((sum, r) => sum + Number(r["count"] ?? 0), 0);
  const quoteValue = quoteRows.reduce((sum, r) => sum + Number(r["revenue"] ?? 0), 0);
  const quoteChart = quoteRows.map((r) => ({ n: String(r["label"] ?? "Unassigned"), v: Number(r["count"] ?? 0) }));
  const sourceChart = (sData.bySource ?? []).map((r) => ({ n: r.label, v: r.count }));

  return (
    <ReportGuard isLoading={quotes.isLoading || sales.isLoading} isError={quotes.isError || sales.isError} error={quotes.error ?? sales.error}>
      <div className="space-y-4">
        <Stats>
          <Stat label="Quotations" value={quoteCount.toLocaleString("en-IN")} icon={<IndianRupee className="h-5 w-5" />} />
          <Stat label="Quote Value" value={inr(quoteValue)} tone="violet" icon={<IndianRupee className="h-5 w-5" />} />
          <Stat label="Won" value={s.won ?? 0} tone="green" icon={<TrendingUp className="h-5 w-5" />} />
          <Stat label="Win Rate" value={`${s.conversionRate ?? 0}%`} tone="orange" icon={<Percent className="h-5 w-5" />} />
        </Stats>
        <div className="grid gap-4 lg:grid-cols-2">
          <Card title="Quotations by Status">
            <div className="h-72">
              <ResponsiveContainer>
                <BarChart data={quoteChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="n" fontSize={10} angle={-20} textAnchor="end" height={50} />
                  <YAxis fontSize={11} />
                  <Tooltip />
                  <Bar dataKey="v" name="Quotations" fill="var(--chart-1)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
          <Card title="Leads by Source">
            <div className="h-72">
              <ResponsiveContainer>
                <BarChart data={sourceChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="n" fontSize={10} angle={-20} textAnchor="end" height={50} />
                  <YAxis fontSize={11} />
                  <Tooltip />
                  <Bar dataKey="v" name="Leads" fill="var(--chart-3)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      </div>
    </ReportGuard>
  );
}

/* ------------------------------------------------------------------ */
/* Call Reports                                                        */
/* ------------------------------------------------------------------ */
function CallReports({ days }: { days: number }) {
  const query = useCallAnalytics(days);
  const a = query.data;
  const hours = (a?.byHour ?? []).map((r) => ({ h: `${String(r.hour).padStart(2, "0")}:00`, calls: r.count }));
  const outcomes = (a?.byOutcome ?? []).map((r) => ({ name: r.outcome, value: r.count }));

  return (
    <ReportGuard isLoading={query.isLoading} isError={query.isError} error={query.error}>
      <div className="space-y-4">
        <Stats>
          <Stat label="Total Calls" value={(a?.total ?? 0).toLocaleString("en-IN")} sub={`Last ${days} days`} icon={<PhoneCall className="h-5 w-5" />} />
          <Stat label="Answered" value={(a?.answered ?? 0).toLocaleString("en-IN")} sub={`${a?.connectRate ?? 0}% connect rate`} tone="green" icon={<PhoneCall className="h-5 w-5" />} />
          <Stat label="Avg Talk Time" value={fmtMinutes(a?.averageMinutes ?? 0)} tone="violet" icon={<Percent className="h-5 w-5" />} />
          <Stat label="No Answer" value={(a?.noAnswer ?? 0).toLocaleString("en-IN")} tone="red" icon={<PhoneCall className="h-5 w-5" />} />
        </Stats>
        <div className="grid gap-4 lg:grid-cols-2">
          <Card title="Calls by Hour">
            <div className="h-72">
              <ResponsiveContainer>
                <BarChart data={hours}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="h" fontSize={10} interval={2} />
                  <YAxis fontSize={11} />
                  <Tooltip />
                  <Bar dataKey="calls" name="Calls" fill="var(--chart-1)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
          <Card title="Call Outcomes">
            <div className="h-72">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={outcomes} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85}>
                    {outcomes.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
        <Card title="Top Callers">
          <DataTable
            cols={callCols}
            rows={a?.byOwner ?? []}
            label="agents"
          />
        </Card>
      </div>
    </ReportGuard>
  );
}

type CallOwnerRow = { owner: string; calls: number; converted: number; minutes: number };

const callCols: Col<CallOwnerRow>[] = [
  { key: "owner", label: "Agent", render: (r) => <span className="font-medium">{r.owner}</span> },
  { key: "calls", label: "Calls" },
  { key: "converted", label: "Converted", render: (r) => <span className="font-semibold text-success">{r.converted}</span> },
  { key: "minutes", label: "Talk Time", render: (r) => fmtMinutes(r.minutes) },
];

/* ------------------------------------------------------------------ */
/* Booking Revenue                                                     */
/* ------------------------------------------------------------------ */
function BookingRevenue({ filter }: { filter: Record<string, unknown> }) {
  const query = useReport("bookings", filter);
  const data = asReport(query.data);
  const s = data.summary ?? {};
  const months = useMemo(
    () => (data.series ?? []).map((r) => ({ m: r.month, revenue: r.value, bookings: r.count })),
    [data.series],
  );

  return (
    <ReportGuard isLoading={query.isLoading} isError={query.isError} error={query.error}>
      <div className="space-y-4">
        <Stats>
          <Stat label="Booked Value" value={inr(s.revenue ?? 0)} tone="green" icon={<IndianRupee className="h-5 w-5" />} />
          <Stat label="Bookings" value={(s.records ?? 0).toLocaleString("en-IN")} icon={<TrendingUp className="h-5 w-5" />} />
          <Stat label="Avg Booking" value={inr(s.averageValue ?? 0)} tone="violet" icon={<IndianRupee className="h-5 w-5" />} />
          <Stat label="Confirmed" value={(s.won ?? 0).toLocaleString("en-IN")} tone="orange" icon={<UserCheck className="h-5 w-5" />} />
        </Stats>
        <Card title="Monthly Revenue Trend">
          <div className="h-80">
            <ResponsiveContainer>
              <AreaChart data={months}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="m" fontSize={11} />
                <YAxis fontSize={11} tickFormatter={(v) => `₹${Math.round(Number(v) / 100000)}L`} />
                <Tooltip formatter={(v) => inr(Number(v))} />
                <Area type="monotone" dataKey="revenue" name="Revenue" stroke="var(--primary)" fill="var(--primary)" fillOpacity={0.15} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card title="Bookings per Month">
          <div className="h-56">
            <ResponsiveContainer>
              <BarChart data={months}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="m" fontSize={11} />
                <YAxis fontSize={11} />
                <Tooltip />
                <Bar dataKey="bookings" fill="var(--chart-2)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </ReportGuard>
  );
}

/* ------------------------------------------------------------------ */
/* Destination Analysis                                                */
/* ------------------------------------------------------------------ */
type DestRow = { destination: string; bookings: number; revenue: number; cost: number | null; margin: number | null; marginPercent: number | null };

const destCols: Col<DestRow>[] = [
  { key: "rank", label: "#", render: (_, i) => <span className="text-muted-foreground">{i + 1}</span> },
  { key: "destination", label: "Destination", render: (r) => <Pill tone="blue">{r.destination}</Pill> },
  { key: "bookings", label: "Bookings" },
  { key: "revenue", label: "Revenue", render: (r) => <span className="font-bold">{inr(r.revenue)}</span> },
  { key: "margin", label: "Margin", render: (r) => (r.margin === null ? <span className="text-muted-foreground">—</span> : inr(r.margin)) },
  {
    key: "marginPercent",
    label: "Margin %",
    render: (r) =>
      r.marginPercent === null ? (
        <span className="text-muted-foreground">—</span>
      ) : (
        <Pill tone={r.marginPercent >= 15 ? "green" : r.marginPercent >= 8 ? "orange" : "red"}>{r.marginPercent}%</Pill>
      ),
  },
];

function DestinationAnalysis({ filter }: { filter: Record<string, unknown> }) {
  const query = useReport("destination", filter);
  const data = asReport(query.data);
  const rows = useMemo<DestRow[]>(
    () =>
      (data.rows ?? []).map((r) => ({
        destination: String(r["destination"] ?? "Unassigned"),
        bookings: Number(r["bookings"] ?? 0),
        revenue: Number(r["revenue"] ?? 0),
        cost: r["cost"] === null || r["cost"] === undefined ? null : Number(r["cost"]),
        margin: r["margin"] === null || r["margin"] === undefined ? null : Number(r["margin"]),
        marginPercent: r["marginPercent"] === null || r["marginPercent"] === undefined ? null : Number(r["marginPercent"]),
      })),
    [data.rows],
  );
  const s = data.summary ?? {};
  const bestMargin = rows.reduce<number | null>((best, r) => (r.marginPercent === null ? best : best === null ? r.marginPercent : Math.max(best, r.marginPercent)), null);

  return (
    <ReportGuard isLoading={query.isLoading} isError={query.isError} error={query.error}>
      <div className="space-y-4">
        <Stats>
          <Stat label="Destinations" value={rows.length} icon={<Users className="h-5 w-5" />} />
          <Stat label="Top Destination" value={rows[0]?.destination ?? "—"} sub={`${rows[0]?.bookings ?? 0} bookings`} tone="violet" icon={<TrendingUp className="h-5 w-5" />} />
          <Stat label="Total Revenue" value={inr(s.revenue ?? 0)} tone="green" icon={<IndianRupee className="h-5 w-5" />} />
          <Stat label="Best Margin" value={bestMargin === null ? "—" : `${bestMargin}%`} tone="orange" icon={<Percent className="h-5 w-5" />} />
        </Stats>
        <div className="grid gap-4 lg:grid-cols-2">
          <Card title="Revenue by Destination">
            <div className="h-72">
              <ResponsiveContainer>
                <BarChart data={rows.slice(0, 8)} layout="vertical" margin={{ left: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis type="number" fontSize={11} tickFormatter={(v) => `₹${Math.round(Number(v) / 100000)}L`} />
                  <YAxis type="category" dataKey="destination" width={90} fontSize={11} />
                  <Tooltip formatter={(v) => inr(Number(v))} />
                  <Bar dataKey="revenue" fill="var(--primary)" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
          <Card title="Bookings by Destination">
            <div className="h-72">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={rows} dataKey="bookings" nameKey="destination" innerRadius={45} outerRadius={85}>
                    {rows.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
        <Card title="Destination Performance Table">
          <DataTable cols={destCols} rows={rows} label="destinations" />
        </Card>
      </div>
    </ReportGuard>
  );
}

/* ------------------------------------------------------------------ */
/* Staff Performance                                                   */
/* ------------------------------------------------------------------ */
type OwnerRow = { label: string; count: number; revenue: number; cost: number | null; margin: number | null };

const staffCols: Col<OwnerRow>[] = [
  { key: "label", label: "Owner", render: (r) => <span className="font-medium">{r.label}</span> },
  { key: "count", label: "Bookings" },
  { key: "revenue", label: "Revenue", render: (r) => <span className="font-semibold">{inr(r.revenue)}</span> },
  { key: "margin", label: "Margin", render: (r) => (r.margin === null ? <span className="text-muted-foreground">—</span> : inr(r.margin)) },
];

function StaffPerformance({ filter }: { filter: Record<string, unknown> }) {
  const query = useReport("revenue-by-owner", filter);
  const data = asReport(query.data);
  const rows = useMemo<OwnerRow[]>(
    () =>
      (data.rows ?? []).map((r) => ({
        label: String(r["label"] ?? "Unassigned"),
        count: Number(r["count"] ?? 0),
        revenue: Number(r["revenue"] ?? 0),
        cost: r["cost"] === null || r["cost"] === undefined ? null : Number(r["cost"]),
        margin: r["margin"] === null || r["margin"] === undefined ? null : Number(r["margin"]),
      })),
    [data.rows],
  );
  const totalRevenue = rows.reduce((sum, r) => sum + r.revenue, 0);
  const totalBookings = rows.reduce((sum, r) => sum + r.count, 0);

  return (
    <ReportGuard isLoading={query.isLoading} isError={query.isError} error={query.error}>
      <div className="space-y-4">
        <Stats>
          <Stat label="Owners" value={rows.length} icon={<Users className="h-5 w-5" />} />
          <Stat label="Bookings" value={totalBookings.toLocaleString("en-IN")} tone="green" icon={<UserCheck className="h-5 w-5" />} />
          <Stat label="Revenue" value={inr(totalRevenue)} tone="violet" icon={<IndianRupee className="h-5 w-5" />} />
          <Stat label="Top Owner" value={rows[0]?.label ?? "—"} sub={`${rows[0]?.count ?? 0} bookings`} tone="orange" icon={<TrendingUp className="h-5 w-5" />} />
        </Stats>
        <Card title="Bookings by Owner">
          <div className="h-72">
            <ResponsiveContainer>
              <BarChart data={rows.slice(0, 8)} layout="vertical" margin={{ left: 24 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis type="number" fontSize={11} />
                <YAxis type="category" dataKey="label" width={120} fontSize={11} />
                <Tooltip />
                <Bar dataKey="count" name="Bookings" fill="var(--primary)" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card title="Per-Owner Performance Table">
          <DataTable cols={staffCols} rows={rows} label="owners" />
        </Card>
      </div>
    </ReportGuard>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */
function Reports() {
  const [tab, setTab] = useState(TABS[0]!);
  const [range, setRange] = useState<Range>("30D");
  const [from, setFrom] = useState(() => isoDaysAgo(29));
  const [to, setTo] = useState(() => isoDaysAgo(0));

  const filter = useMemo<Record<string, unknown>>(() => {
    if (range === "Custom") {
      return { ...(from ? { from } : {}), ...(to ? { to } : {}) };
    }
    return { from: isoDaysAgo(RANGE_DAYS[range] - 1) };
  }, [range, from, to]);

  const callDays = range === "Custom" ? daysBetween(from, to) : RANGE_DAYS[range];

  const reportKey = REPORT_FOR_TAB[tab];
  const exportCurrent = () => {
    if (!reportKey) {
      toast("Call analytics has no file export yet");
      return;
    }
    api
      .download(`/reports/${reportKey}/export.xlsx`, `${reportKey}.xlsx`, filter)
      .then(() => toast.success("Report exported as Excel"))
      .catch((error: unknown) => toast.error(errorMessage(error)));
  };

  return (
    <div>
      <PageHeader title="Reports" subtitle="Lead, sales, call, booking, destination and staff analysis." />
      <TabBar tabs={TABS} value={tab} onChange={setTab} />
      <DateRangeBar
        range={range}
        setRange={setRange}
        from={from}
        setFrom={setFrom}
        to={to}
        setTo={setTo}
        onExport={exportCurrent}
        canExport={Boolean(reportKey)}
      />
      {tab === "Lead Reports" && <LeadReports filter={filter} />}
      {tab === "Sales & Conversion" && <SalesConversion filter={filter} />}
      {tab === "Call Reports" && <CallReports days={callDays} />}
      {tab === "Booking Revenue" && <BookingRevenue filter={filter} />}
      {tab === "Destination Analysis" && <DestinationAnalysis filter={filter} />}
      {tab === "Staff Performance" && <StaffPerformance filter={filter} />}
    </div>
  );
}
