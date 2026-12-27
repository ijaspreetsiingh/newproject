import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState, type ReactNode } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowRight,
  Calendar,
  Download,
  FileSpreadsheet,
  FileText,
  IndianRupee,
  Percent,
  PhoneCall,
  Plane,
  Receipt,
  RotateCcw,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  DataTable,
  Empty,
  ErrorState,
  PageHeader,
  Pill,
  SearchBox,
  SegmentedControl,
  SkeletonStats,
  Stat,
  Stats,
  StatusPill,
  TabBar,
  meta,
  type Col,
} from "@/components/crm/kit";
import { api } from "@/lib/api/client";
import {
  useCallAnalytics,
  useProfitAndLoss,
  useReceivablesAging,
  useReport,
} from "@/lib/api/hooks";
import type { ReportResult } from "@/lib/api/types";
import { errorMessage } from "@/lib/api/auth";
import { formatDate } from "@/lib/api/adapters";
import { inr } from "@/lib/crm-data";
import { REPORT_CATEGORIES, REPORTS, apiKeyForReport } from "@/lib/report-catalog";

export const Route = createFileRoute("/reports/")({
  head: () =>
    meta(
      "Reports",
      "Executive travel CRM reports: revenue, P&L, overdue collections, leads funnel, destinations, team and call analytics.",
    ),
  component: Reports,
});

/* ------------------------------------------------------------------ */
/* Config                                                              */
/* ------------------------------------------------------------------ */
const TABS = [
  "Overview",
  "Leads & Funnel",
  "Bookings & Margin",
  "Finance & Collections",
  "Destinations",
  "Team & Calls",
  "All Live Reports",
] as const;
type Tab = (typeof TABS)[number];

const COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--success)",
];

const RANGE_OPTS = [
  { value: "7D", label: "7 Days" },
  { value: "30D", label: "30 Days" },
  { value: "90D", label: "90 Days" },
  { value: "FY", label: "This FY" },
  { value: "Custom", label: "Custom" },
] as const;
type Range = (typeof RANGE_OPTS)[number]["value"];

const REPORT_FOR_TAB: Partial<Record<Tab, string>> = {
  Overview: "bookings",
  "Leads & Funnel": "sales",
  "Bookings & Margin": "bookings",
  "Finance & Collections": "overdue-invoices",
  Destinations: "destination",
  "Team & Calls": "revenue-by-owner",
};

const FUNNEL_STAGES = ["New", "Contacted", "Qualified", "Quoted", "Won"];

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
type ApiReport = ReportResult & {
  summary?: Summary;
  series?: Array<{ month: string; value: number; count: number }>;
  byDestination?: Ranked[];
  byOwner?: Ranked[];
  byStatus?: Ranked[];
  bySource?: Ranked[];
};

const asReport = (data: ReportResult | undefined): ApiReport => (data ?? { rows: [] }) as ApiReport;

function ReportGuard({
  isLoading,
  isError,
  error,
  onRetry,
  children,
}: {
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  onRetry?: () => void;
  children: ReactNode;
}) {
  if (isLoading) return <SkeletonStats count={4} />;
  if (isError) return <ErrorState message={errorMessage(error)} {...(onRetry ? { onRetry } : {})} />;
  return <>{children}</>;
}

const fmtMinutes = (minutes: number) => {
  const total = Math.round(minutes * 60);
  return `${Math.floor(total / 60)}m ${total % 60}s`;
};

function isoLocal(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function isoDaysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return isoLocal(d);
}

function fyStart(): string {
  const now = new Date();
  const y = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
  return `${y}-04-01`;
}

function daysBetween(from: string, to: string): number {
  const a = new Date(from).getTime();
  const b = new Date(to).getTime();
  if (!Number.isFinite(a) || !Number.isFinite(b) || b <= a) return 30;
  return Math.max(1, Math.round((b - a) / 86_400_000));
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */
function Reports() {
  const [tab, setTab] = useState<Tab>("Overview");
  const [range, setRange] = useState<Range>("30D");
  const [from, setFrom] = useState(() => isoDaysAgo(29));
  const [to, setTo] = useState(() => isoDaysAgo(0));

  const period = useMemo<{ from: string; to: string }>(() => {
    const today = isoDaysAgo(0);
    if (range === "Custom") return { from: from || isoDaysAgo(29), to: to || today };
    if (range === "FY") return { from: fyStart(), to: today };
    const days = range === "7D" ? 7 : range === "90D" ? 90 : 30;
    return { from: isoDaysAgo(days - 1), to: today };
  }, [range, from, to]);

  const filter = useMemo<Record<string, unknown>>(
    () => ({ from: period.from, to: period.to }),
    [period],
  );
  const callDays = range === "Custom" ? daysBetween(period.from, period.to) : range === "FY" ? daysBetween(fyStart(), isoDaysAgo(0)) : range === "7D" ? 7 : range === "90D" ? 90 : 30;

  const reportKey = REPORT_FOR_TAB[tab];
  const exportFile = (format: "xlsx" | "pdf") => {
    if (!reportKey) return;
    api
      .download(`/reports/${reportKey}/export.${format}`, `${reportKey}.${format}`, filter)
      .then(() => toast.success(`Report exported as ${format.toUpperCase()}`))
      .catch((error: unknown) => toast.error(errorMessage(error)));
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Reports"
        subtitle="Real-world travel agency analytics — booked revenue, net profit, overdue collections, lead conversion, destinations and team performance."
        actions={
          reportKey ? (
            <>
              <Button variant="outline" size="sm" onClick={() => exportFile("xlsx")}>
                <FileSpreadsheet className="h-4 w-4" />
                Excel
              </Button>
              <Button variant="outline" size="sm" onClick={() => exportFile("pdf")}>
                <Download className="h-4 w-4" />
                PDF
              </Button>
            </>
          ) : undefined
        }
      />

      <TabBar tabs={[...TABS]} value={tab} onChange={(v) => setTab(v as Tab)} className="mb-0" />

      {tab !== "All Live Reports" && (
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl
            options={RANGE_OPTS.map((r) => ({ value: r.value, label: r.label }))}
            value={range}
            onChange={(v) => setRange(v as Range)}
          />
          {range === "Custom" && (
            <>
              <div className="flex h-9 items-center gap-1.5 rounded-[10px] border border-input bg-card px-3">
                <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                <input
                  type="date"
                  value={from}
                  max={to}
                  onChange={(e) => setFrom(e.target.value)}
                  className="bg-transparent text-sm outline-none"
                />
              </div>
              <span className="text-muted-foreground">→</span>
              <div className="flex h-9 items-center gap-1.5 rounded-[10px] border border-input bg-card px-3">
                <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                <input
                  type="date"
                  value={to}
                  min={from}
                  onChange={(e) => setTo(e.target.value)}
                  className="bg-transparent text-sm outline-none"
                />
              </div>
            </>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setRange("30D");
              setFrom(isoDaysAgo(29));
              setTo(isoDaysAgo(0));
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </Button>
          <span className="ml-auto text-xs text-muted-foreground">
            {formatDate(period.from)} – {formatDate(period.to)}
          </span>
        </div>
      )}

      {tab === "Overview" && <OverviewTab filter={filter} period={period} onJump={setTab} />}
      {tab === "Leads & Funnel" && <LeadReports filter={filter} />}
      {tab === "Bookings & Margin" && <BookingMarginTab filter={filter} />}
      {tab === "Finance & Collections" && <FinanceCollectionsTab period={period} />}
      {tab === "Destinations" && <DestinationAnalysis filter={filter} />}
      {tab === "Team & Calls" && <TeamAndCallsTab filter={filter} days={callDays} />}
      {tab === "All Live Reports" && <LiveReportLibrary />}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Overview Tab                                                        */
/* ------------------------------------------------------------------ */
const SHORTCUT_REPORTS = [
  { label: "Overdue Invoices", desc: "Bills past due date for follow-up", category: "invoice" },
  { label: "Invoice GST Breakdown", desc: "Taxable, CGST, SGST & IGST summary", category: "invoice" },
  { label: "Profit & Loss", desc: "Monthly revenue minus costs & overheads", category: "sales" },
  { label: "Upcoming Departures", desc: "Trips departing soon with pax count", category: "booking" },
  { label: "Passport & Visa", desc: "Pending visa files & passport validity", category: "operations" },
  { label: "Birthdays & Contacts", desc: "Occasions and corporate contact lists", category: "customer" },
] as const;

function OverviewTab({
  filter,
  period,
  onJump,
}: {
  filter: Record<string, unknown>;
  period: { from: string; to: string };
  onJump: (tab: Tab) => void;
}) {
  const bookings = useReport("bookings", filter);
  const sales = useReport("sales", filter);
  const pnl = useProfitAndLoss(period);
  const receivables = useReceivablesAging();

  const b = asReport(bookings.data);
  const s = asReport(sales.data);
  const months = (b.series ?? []).map((r) => ({ m: r.month, revenue: r.value, bookings: r.count }));
  const topDestinations = (b.byDestination ?? []).slice(0, 6);

  return (
    <ReportGuard
      isLoading={bookings.isLoading || sales.isLoading || pnl.isLoading}
      isError={bookings.isError || sales.isError}
      error={bookings.error ?? sales.error}
      onRetry={() => {
        void bookings.refetch();
        void sales.refetch();
        void pnl.refetch();
      }}
    >
      <div className="space-y-5">
        <Stats cols={4}>
          <Stat
            label="Booked Revenue"
            value={inr(b.summary?.revenue ?? 0)}
            sub={`${b.summary?.records ?? 0} bookings`}
            icon={<IndianRupee className="h-4 w-4" />}
            tone="blue"
          />
          <Stat
            label="Net Profit"
            value={inr(pnl.data?.netProfit ?? 0)}
            sub={
              pnl.data?.netMargin !== null && pnl.data?.netMargin !== undefined
                ? `${pnl.data.netMargin.toFixed(1)}% net margin`
                : "From P&L"
            }
            icon={<TrendingUp className="h-4 w-4" />}
            tone={(pnl.data?.netProfit ?? 0) >= 0 ? "green" : "red"}
          />
          <Stat
            label="Lead Conversion"
            value={`${s.summary?.conversionRate ?? 0}%`}
            sub={`${s.summary?.won ?? 0} won of ${s.summary?.records ?? 0} leads`}
            icon={<Percent className="h-4 w-4" />}
            tone="violet"
          />
          <Stat
            label="Receivables Due"
            value={inr(receivables.data?.totalOutstanding ?? 0)}
            sub="Open customer invoices"
            icon={<Wallet className="h-4 w-4" />}
            tone={(receivables.data?.totalOutstanding ?? 0) > 0 ? "orange" : "green"}
          />
        </Stats>

        <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
          <Card
            title="Revenue & Bookings Trend"
            actions={
              <button onClick={() => onJump("Bookings & Margin")} className="text-xs font-medium text-primary hover:underline">
                Details <ArrowRight className="inline h-3 w-3" />
              </button>
            }
          >
            {months.length === 0 ? (
              <Empty text="No booking revenue recorded in this period." />
            ) : (
              <div className="h-72">
                <ResponsiveContainer>
                  <AreaChart data={months}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="m" fontSize={11} />
                    <YAxis fontSize={11} tickFormatter={(v) => `₹${Math.round(Number(v) / 1000)}k`} />
                    <Tooltip formatter={(v, name) => (name === "Revenue" ? inr(Number(v)) : Number(v))} />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      name="Revenue"
                      stroke="var(--primary)"
                      fill="var(--primary)"
                      fillOpacity={0.14}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          <Card
            title="Top Destinations"
            actions={
              <button onClick={() => onJump("Destinations")} className="text-xs font-medium text-primary hover:underline">
                All destinations <ArrowRight className="inline h-3 w-3" />
              </button>
            }
          >
            {topDestinations.length === 0 ? (
              <Empty text="No destination data yet." />
            ) : (
              <div className="space-y-3">
                {topDestinations.map((d) => {
                  const maxVal = Math.max(...topDestinations.map((x) => x.value), 1);
                  return (
                    <div key={d.label}>
                      <div className="mb-1 flex justify-between text-sm">
                        <span className="truncate font-medium">{d.label}</span>
                        <span className="shrink-0 tabular-nums text-muted-foreground">
                          {d.count} · <strong className="text-foreground">{inr(d.value)}</strong>
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-primary"
                          style={{ width: `${Math.min(100, Math.round((d.value / maxVal) * 100))}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>

        <Card
          title="Popular Detailed Reports"
          actions={
            <button onClick={() => onJump("All Live Reports")} className="text-xs font-medium text-primary hover:underline">
              Browse all live reports <ArrowRight className="inline h-3 w-3" />
            </button>
          }
        >
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {SHORTCUT_REPORTS.map((item) => (
              <Link
                key={item.label}
                to="/reports/$category"
                params={{ category: item.category }}
                className="group flex items-start justify-between gap-3 rounded-[14px] border border-border/70 p-3.5 transition-colors hover:border-primary/40 hover:bg-muted/30"
              >
                <div>
                  <p className="text-sm font-semibold group-hover:text-primary">{item.label}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{item.desc}</p>
                </div>
                <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </ReportGuard>
  );
}

/* ------------------------------------------------------------------ */
/* Leads & Funnel                                                      */
/* ------------------------------------------------------------------ */
function LeadReports({ filter }: { filter: Record<string, unknown> }) {
  const query = useReport("sales", filter);
  const quotes = useReport("quotations-by-status", filter);
  const data = asReport(query.data);
  const qData = asReport(quotes.data);
  const s = data.summary ?? {};
  const statusRanked = data.byStatus ?? [];
  const series = useMemo(() => (data.series ?? []).map((r) => ({ m: r.month, leads: r.count })), [data.series]);
  const funnelStages = FUNNEL_STAGES.some((stage) => statusRanked.some((r) => r.label === stage))
    ? FUNNEL_STAGES
    : statusRanked.map((r) => r.label).filter(Boolean).slice(0, 8);
  const funnel = funnelStages.map((stage) => ({
    stage,
    v: statusRanked.find((r) => r.label === stage)?.count ?? 0,
  }));
  const sourceDonut = (data.bySource ?? []).slice(0, 6).map((r) => ({ name: r.label, value: r.count }));
  const quoteChart = (qData.rows ?? []).map((r) => ({
    n: String(r["label"] ?? "Unassigned"),
    v: Number(r["count"] ?? 0),
  }));

  return (
    <ReportGuard
      isLoading={query.isLoading || quotes.isLoading}
      isError={query.isError}
      error={query.error}
      onRetry={() => void query.refetch()}
    >
      <div className="space-y-4">
        <Stats cols={4}>
          <Stat label="Total Leads" value={(s.records ?? 0).toLocaleString("en-IN")} icon={<Users className="h-4 w-4" />} tone="blue" />
          <Stat label="Won" value={s.won ?? 0} tone="green" icon={<UserCheck className="h-4 w-4" />} />
          <Stat label="Conversion" value={`${s.conversionRate ?? 0}%`} tone="violet" icon={<Percent className="h-4 w-4" />} />
          <Stat label="Won Value" value={inr(s.revenue ?? 0)} tone="orange" icon={<IndianRupee className="h-4 w-4" />} />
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
                  <YAxis type="category" dataKey="stage" width={85} fontSize={11} />
                  <Tooltip />
                  <Bar dataKey="v" name="Leads" fill="var(--primary)" radius={[0, 6, 6, 0]} />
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
          <Card title="Quotations by Status">
            <div className="h-64">
              <ResponsiveContainer>
                <BarChart data={quoteChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="n" fontSize={10} angle={-15} textAnchor="end" height={45} />
                  <YAxis fontSize={11} />
                  <Tooltip />
                  <Bar dataKey="v" name="Quotations" fill="var(--chart-2)" radius={[6, 6, 0, 0]} />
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
/* Bookings & Margin                                                   */
/* ------------------------------------------------------------------ */
function BookingMarginTab({ filter }: { filter: Record<string, unknown> }) {
  const query = useReport("bookings", filter);
  const upcoming = useReport("upcoming-bookings", {});
  const data = asReport(query.data);
  const s = data.summary ?? {};
  const months = useMemo(
    () => (data.series ?? []).map((r) => ({ m: r.month, revenue: r.value, bookings: r.count })),
    [data.series],
  );
  const upcomingRows = (upcoming.data?.rows ?? []).slice(0, 12);

  const upcomingCols: Col<Record<string, unknown>>[] = [
    { key: "reference", label: "Booking", render: (r) => <span className="font-semibold">{String(r["reference"] ?? r["booking"] ?? "—")}</span> },
    { key: "name", label: "Traveller", render: (r) => String(r["name"] ?? r["client"] ?? "—") },
    { key: "destination", label: "Destination", render: (r) => <Pill tone="blue">{String(r["destination"] ?? "—")}</Pill> },
    { key: "date", label: "Travel Date", render: (r) => formatDate(String(r["date"] ?? r["travelDate"] ?? "")) },
    { key: "pax", label: "Pax", render: (r) => String(r["pax"] ?? "—") },
    { key: "status", label: "Status", render: (r) => <StatusPill v={String(r["status"] ?? "Confirmed")} /> },
  ];

  return (
    <ReportGuard isLoading={query.isLoading} isError={query.isError} error={query.error} onRetry={() => void query.refetch()}>
      <div className="space-y-4">
        <Stats cols={4}>
          <Stat label="Booked Value" value={inr(s.revenue ?? 0)} tone="green" icon={<IndianRupee className="h-4 w-4" />} />
          <Stat label="Bookings" value={(s.records ?? 0).toLocaleString("en-IN")} sub={`${s.won ?? 0} confirmed`} icon={<Plane className="h-4 w-4" />} tone="blue" />
          <Stat label="Avg Booking" value={inr(s.averageValue ?? 0)} tone="violet" icon={<TrendingUp className="h-4 w-4" />} />
          <Stat
            label="Gross Margin"
            value={s.grossMargin === null || s.grossMargin === undefined ? "—" : inr(s.grossMargin)}
            sub={s.grossMarginPercent === null || s.grossMarginPercent === undefined ? "Add booking costs" : `${s.grossMarginPercent}% margin`}
            tone="orange"
            icon={<Percent className="h-4 w-4" />}
          />
        </Stats>
        <div className="grid gap-4 lg:grid-cols-2">
          <Card title="Monthly Revenue Trend">
            <div className="h-72">
              <ResponsiveContainer>
                <AreaChart data={months}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="m" fontSize={11} />
                  <YAxis fontSize={11} tickFormatter={(v) => `₹${Math.round(Number(v) / 1000)}k`} />
                  <Tooltip formatter={(v) => inr(Number(v))} />
                  <Area type="monotone" dataKey="revenue" name="Revenue" stroke="var(--primary)" fill="var(--primary)" fillOpacity={0.14} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>
          <Card title="Bookings per Month">
            <div className="h-72">
              <ResponsiveContainer>
                <BarChart data={months}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="m" fontSize={11} />
                  <YAxis fontSize={11} />
                  <Tooltip />
                  <Bar dataKey="bookings" name="Bookings" fill="var(--chart-2)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
        <Card
          title="Upcoming Departures"
          actions={
            <Link to="/bookings" className="text-xs font-medium text-primary hover:underline">
              Open bookings <ArrowRight className="inline h-3 w-3" />
            </Link>
          }
        >
          {upcomingRows.length === 0 ? (
            <Empty text="No upcoming departures found." />
          ) : (
            <DataTable cols={upcomingCols} rows={upcomingRows} label="departures" />
          )}
        </Card>
      </div>
    </ReportGuard>
  );
}

/* ------------------------------------------------------------------ */
/* Finance & Collections                                               */
/* ------------------------------------------------------------------ */
function FinanceCollectionsTab({ period }: { period: { from: string; to: string } }) {
  const pnl = useProfitAndLoss(period);
  const aging = useReceivablesAging();
  const overdue = useReport("overdue-invoices", {});

  const overdueRows = (overdue.data?.rows ?? []).slice(0, 20);
  const agingData = (aging.data?.buckets ?? []).map((b) => ({ name: b.label, amount: b.amount, count: b.count }));

  const overdueCols: Col<Record<string, unknown>>[] = [
    { key: "reference", label: "Invoice", render: (r) => <span className="font-semibold">{String(r["reference"] ?? r["invoice"] ?? "—")}</span> },
    { key: "name", label: "Client", render: (r) => String(r["name"] ?? r["client"] ?? "—") },
    { key: "dueDate", label: "Due Date", render: (r) => formatDate(String(r["dueDate"] ?? r["date"] ?? "")) },
    { key: "daysOverdue", label: "Overdue", render: (r) => <Pill tone="red">{String(r["daysOverdue"] ?? "—")}d</Pill> },
    { key: "amount", label: "Balance", render: (r) => <span className="font-semibold tabular-nums">{inr(Number(r["balance"] ?? r["amount"] ?? 0))}</span> },
  ];

  return (
    <ReportGuard isLoading={pnl.isLoading || aging.isLoading} isError={pnl.isError} error={pnl.error} onRetry={() => void pnl.refetch()}>
      <div className="space-y-4">
        <Stats cols={4}>
          <Stat label="Net Revenue" value={inr(pnl.data?.revenue.net ?? 0)} sub={`${pnl.data?.revenue.invoices ?? 0} invoices`} icon={<Receipt className="h-4 w-4" />} tone="blue" />
          <Stat label="Supplier Cost" value={inr(pnl.data?.supplierCost ?? 0)} sub="Hotels, airlines & DMCs" icon={<Wallet className="h-4 w-4" />} tone="violet" />
          <Stat label="Net Profit" value={inr(pnl.data?.netProfit ?? 0)} sub={pnl.data?.netMargin !== null && pnl.data?.netMargin !== undefined ? `${pnl.data.netMargin.toFixed(1)}% margin` : "—"} icon={<TrendingUp className="h-4 w-4" />} tone={(pnl.data?.netProfit ?? 0) >= 0 ? "green" : "red"} />
          <Stat label="Total Outstanding" value={inr(aging.data?.totalOutstanding ?? 0)} sub={`${overdueRows.length} overdue shown`} icon={<IndianRupee className="h-4 w-4" />} tone={(aging.data?.totalOutstanding ?? 0) > 0 ? "red" : "green"} />
        </Stats>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card title="Monthly P&L Trend">
            {(pnl.data?.months ?? []).length === 0 ? (
              <Empty text="No monthly P&L data for this period." />
            ) : (
              <div className="h-72">
                <ResponsiveContainer>
                  <BarChart data={pnl.data?.months ?? []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="month" fontSize={11} />
                    <YAxis fontSize={11} tickFormatter={(v) => `₹${Math.round(Number(v) / 1000)}k`} />
                    <Tooltip formatter={(v) => inr(Number(v))} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="revenue" name="Revenue" fill="var(--primary)" radius={[5, 5, 0, 0]} />
                    <Bar dataKey="supplierCost" name="Supplier Cost" fill="var(--chart-3)" radius={[5, 5, 0, 0]} />
                    <Bar dataKey="netProfit" name="Net Profit" fill="var(--success)" radius={[5, 5, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          <Card
            title="Receivables Aging"
            actions={
              <Link to="/finance" className="text-xs font-medium text-primary hover:underline">
                Open finance <ArrowRight className="inline h-3 w-3" />
              </Link>
            }
          >
            {agingData.length === 0 ? (
              <Empty text="No outstanding invoices." />
            ) : (
              <div className="h-72">
                <ResponsiveContainer>
                  <BarChart data={agingData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="name" fontSize={11} />
                    <YAxis fontSize={11} tickFormatter={(v) => `₹${Math.round(Number(v) / 1000)}k`} />
                    <Tooltip formatter={(v) => inr(Number(v))} />
                    <Bar dataKey="amount" name="Outstanding" fill="var(--warning)" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </div>

        <Card
          title="Overdue Invoices Needing Follow-up"
          actions={
            <Link to="/invoices" className="text-xs font-medium text-primary hover:underline">
              Open invoices <ArrowRight className="inline h-3 w-3" />
            </Link>
          }
        >
          {overdueRows.length === 0 ? (
            <Empty text="Great — no overdue invoices." />
          ) : (
            <DataTable cols={overdueCols} rows={overdueRows} label="overdue invoices" />
          )}
        </Card>
      </div>
    </ReportGuard>
  );
}

/* ------------------------------------------------------------------ */
/* Destinations                                                        */
/* ------------------------------------------------------------------ */
type DestRow = {
  destination: string;
  bookings: number;
  revenue: number;
  cost: number | null;
  margin: number | null;
  marginPercent: number | null;
};

const destCols: Col<DestRow>[] = [
  { key: "rank", label: "#", render: (_, i) => <span className="text-muted-foreground">{i + 1}</span> },
  { key: "destination", label: "Destination", render: (r) => <Pill tone="blue">{r.destination}</Pill> },
  { key: "bookings", label: "Bookings" },
  { key: "revenue", label: "Revenue", render: (r) => <span className="font-semibold tabular-nums">{inr(r.revenue)}</span> },
  { key: "margin", label: "Margin", render: (r) => (r.margin === null ? "—" : inr(r.margin)) },
  {
    key: "marginPercent",
    label: "Margin %",
    render: (r) =>
      r.marginPercent === null ? (
        <span className="text-muted-foreground">—</span>
      ) : (
        <Pill tone={r.marginPercent >= 15 ? "green" : r.marginPercent >= 8 ? "orange" : "red"}>
          {r.marginPercent}%
        </Pill>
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
        cost: r["cost"] == null ? null : Number(r["cost"]),
        margin: r["margin"] == null ? null : Number(r["margin"]),
        marginPercent: r["marginPercent"] == null ? null : Number(r["marginPercent"]),
      })),
    [data.rows],
  );
  const s = data.summary ?? {};
  const bestMargin = rows.reduce<number | null>(
    (best, r) => (r.marginPercent === null ? best : best === null ? r.marginPercent : Math.max(best, r.marginPercent)),
    null,
  );

  return (
    <ReportGuard isLoading={query.isLoading} isError={query.isError} error={query.error} onRetry={() => void query.refetch()}>
      <div className="space-y-4">
        <Stats cols={4}>
          <Stat label="Destinations" value={rows.length} icon={<Plane className="h-4 w-4" />} tone="blue" />
          <Stat label="Top Destination" value={rows[0]?.destination ?? "—"} sub={`${rows[0]?.bookings ?? 0} bookings`} tone="violet" icon={<TrendingUp className="h-4 w-4" />} />
          <Stat label="Total Revenue" value={inr(s.revenue ?? 0)} tone="green" icon={<IndianRupee className="h-4 w-4" />} />
          <Stat label="Best Margin" value={bestMargin === null ? "—" : `${bestMargin}%`} tone="orange" icon={<Percent className="h-4 w-4" />} />
        </Stats>
        <div className="grid gap-4 lg:grid-cols-2">
          <Card title="Revenue by Destination">
            <div className="h-72">
              <ResponsiveContainer>
                <BarChart data={rows.slice(0, 8)} layout="vertical" margin={{ left: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis type="number" fontSize={11} tickFormatter={(v) => `₹${Math.round(Number(v) / 1000)}k`} />
                  <YAxis type="category" dataKey="destination" width={95} fontSize={11} />
                  <Tooltip formatter={(v) => inr(Number(v))} />
                  <Bar dataKey="revenue" fill="var(--primary)" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
          <Card title="Booking Share">
            <div className="h-72">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={rows.slice(0, 8)} dataKey="bookings" nameKey="destination" innerRadius={48} outerRadius={85}>
                    {rows.slice(0, 8).map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
        <Card title="Destination Performance">
          <DataTable cols={destCols} rows={rows} label="destinations" />
        </Card>
      </div>
    </ReportGuard>
  );
}

/* ------------------------------------------------------------------ */
/* Team & Calls                                                        */
/* ------------------------------------------------------------------ */
type OwnerRow = { label: string; count: number; revenue: number; margin: number | null };
const staffCols: Col<OwnerRow>[] = [
  { key: "label", label: "Team Member", render: (r) => <span className="font-semibold">{r.label}</span> },
  { key: "count", label: "Bookings" },
  { key: "revenue", label: "Revenue", render: (r) => <span className="font-semibold tabular-nums">{inr(r.revenue)}</span> },
  { key: "margin", label: "Margin", render: (r) => (r.margin === null ? "—" : inr(r.margin)) },
];

type CallOwnerRow = { owner: string; calls: number; converted: number; minutes: number };
const callCols: Col<CallOwnerRow>[] = [
  { key: "owner", label: "Agent", render: (r) => <span className="font-semibold">{r.owner}</span> },
  { key: "calls", label: "Calls" },
  { key: "converted", label: "Converted", render: (r) => <span className="font-semibold text-success">{r.converted}</span> },
  { key: "minutes", label: "Talk Time", render: (r) => fmtMinutes(r.minutes) },
];

function TeamAndCallsTab({ filter, days }: { filter: Record<string, unknown>; days: number }) {
  const perf = useReport("revenue-by-owner", filter);
  const calls = useCallAnalytics(Math.min(365, Math.max(1, days)));

  const ownerRows = useMemo<OwnerRow[]>(
    () =>
      (asReport(perf.data).rows ?? []).map((r) => ({
        label: String(r["label"] ?? "Unassigned"),
        count: Number(r["count"] ?? 0),
        revenue: Number(r["revenue"] ?? 0),
        margin: r["margin"] == null ? null : Number(r["margin"]),
      })),
    [perf.data],
  );
  const c = calls.data;
  const hours = (c?.byHour ?? []).map((r) => ({ h: `${String(r.hour).padStart(2, "0")}:00`, calls: r.count }));

  return (
    <ReportGuard isLoading={perf.isLoading && calls.isLoading} isError={perf.isError} error={perf.error} onRetry={() => void perf.refetch()}>
      <div className="space-y-4">
        <Stats cols={4}>
          <Stat label="Revenue" value={inr(ownerRows.reduce((s, r) => s + r.revenue, 0))} sub={`${ownerRows.reduce((s, r) => s + r.count, 0)} bookings`} icon={<IndianRupee className="h-4 w-4" />} tone="green" />
          <Stat label="Top Closer" value={ownerRows[0]?.label ?? "—"} sub={`${ownerRows[0]?.count ?? 0} bookings`} icon={<UserCheck className="h-4 w-4" />} tone="blue" />
          <Stat label="Calls Logged" value={(c?.total ?? 0).toLocaleString("en-IN")} sub={`${c?.connectRate ?? 0}% connect rate`} icon={<PhoneCall className="h-4 w-4" />} tone="violet" />
          <Stat label="Avg Call Duration" value={fmtMinutes(c?.averageMinutes ?? 0)} sub={`${c?.converted ?? 0} converted`} icon={<Percent className="h-4 w-4" />} tone="orange" />
        </Stats>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card title="Revenue by Team Member">
            {ownerRows.length === 0 ? (
              <Empty text="No team booking data in this range." />
            ) : (
              <div className="h-72">
                <ResponsiveContainer>
                  <BarChart data={ownerRows.slice(0, 8)} layout="vertical" margin={{ left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis type="number" fontSize={11} tickFormatter={(v) => `₹${Math.round(Number(v) / 1000)}k`} />
                    <YAxis type="category" dataKey="label" width={110} fontSize={11} />
                    <Tooltip formatter={(v) => inr(Number(v))} />
                    <Bar dataKey="revenue" name="Revenue" fill="var(--primary)" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          <Card title="Calls by Hour">
            {hours.length === 0 ? (
              <Empty text="No call activity logged in this period." />
            ) : (
              <div className="h-72">
                <ResponsiveContainer>
                  <BarChart data={hours}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="h" fontSize={10} interval={2} />
                    <YAxis fontSize={11} />
                    <Tooltip />
                    <Bar dataKey="calls" name="Calls" fill="var(--chart-2)" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card title="Sales Performance Table">
            <DataTable cols={staffCols} rows={ownerRows} label="members" />
          </Card>
          <Card title="Call Activity by Agent">
            <DataTable cols={callCols} rows={c?.byOwner ?? []} label="agents" />
          </Card>
        </div>
      </div>
    </ReportGuard>
  );
}

/* ------------------------------------------------------------------ */
/* All Live Reports Directory (hides unbuilt "Planned" filler!)        */
/* ------------------------------------------------------------------ */
const SPECIAL_LIVE_IDS = new Set(["calls-report", "call-history", "user-calls", "profit-loss"]);

function LiveReportLibrary() {
  const [search, setSearch] = useState("");
  const q = search.trim().toLowerCase();

  const grouped = useMemo(() => {
    return REPORT_CATEGORIES.map((cat) => {
      const items = REPORTS.filter((r) => {
        if (r.category !== cat.slug) return false;
        const isLive = Boolean(apiKeyForReport(r.id) || SPECIAL_LIVE_IDS.has(r.id));
        if (!isLive) return false;
        if (q && !`${r.title} ${r.description} ${cat.label}`.toLowerCase().includes(q)) return false;
        return true;
      });
      return { cat, items };
    }).filter((g) => g.items.length > 0);
  }, [q]);

  const totalLive = grouped.reduce((s, g) => s + g.items.length, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-[260px] flex-1 max-w-md">
          <SearchBox placeholder="Search live reports (GST, P&L, birthdays, visa, overdue…)" value={search} onChange={setSearch} />
        </div>
        <Pill tone="green">{totalLive} live reports ready</Pill>
      </div>

      {grouped.length === 0 ? (
        <Empty text="No live reports match your search." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {grouped.map(({ cat, items }) => (
            <Card
              key={cat.slug}
              title={cat.label}
              actions={
                <Link
                  to="/reports/$category"
                  params={{ category: cat.slug }}
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Open <ArrowRight className="inline h-3 w-3" />
                </Link>
              }
            >
              <ul className="space-y-1.5">
                {items.map((r) => (
                  <li key={r.id}>
                    <Link
                      to="/reports/$category"
                      params={{ category: cat.slug }}
                      className="flex items-start gap-2 rounded-[10px] px-2 py-1.5 text-sm transition-colors hover:bg-muted/50"
                    >
                      <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                      <div className="min-w-0">
                        <p className="truncate font-medium">{r.title}</p>
                        <p className="truncate text-xs text-muted-foreground">{r.description}</p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
