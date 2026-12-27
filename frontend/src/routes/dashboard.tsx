import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowRight,
  ArrowUpFromLine,
  CalendarClock,
  CheckCircle2,
  Clock3,
  Compass,
  FilePlus2,
  FileText,
  Inbox,
  IndianRupee,
  Loader2,
  PhoneCall,
  PhoneForwarded,
  Plane,
  Radio,
  Receipt,
  TrendingUp,
  UserMinus,
  Users,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  Empty,
  ErrorState,
  PageHeader,
  Pill,
  SegmentedControl,
  SkeletonStats,
  Stat,
  Stats,
  meta,
} from "@/components/crm/kit";
import { useLeadDetails } from "@/components/crm/lead-details-host";
import { SetupBanner } from "@/features/onboarding/setup-banner";
import { api } from "@/lib/api/client";
import { errorMessage, useAuth } from "@/lib/api/auth";
import { formatDate } from "@/lib/api/adapters";
import {
  useCallAnalytics,
  useDashboard,
  useDashboardAlerts,
  useDashboardCounters,
  useTodayAgenda,
} from "@/lib/api/hooks";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/dashboard")({
  head: () =>
    meta(
      "Today",
      "Daily travel agency command centre: agenda, departures, overdue collections, pipeline and live performance.",
    ),
  component: DashboardPage,
});

type Range = "Today" | "7D" | "30D" | "Custom";
const RANGE_OPTS: Array<{ value: Range; label: string }> = [
  { value: "Today", label: "Today" },
  { value: "7D", label: "7D" },
  { value: "30D", label: "30D" },
  { value: "Custom", label: "Custom" },
];

type OpsMovement = {
  id: string;
  reference: string;
  name: string;
  destination: string;
  date: string;
  returnDate?: string;
  status: string;
  owner?: string;
  pax?: number | null;
};

type DailyOps = {
  date: string;
  departuresToday: OpsMovement[];
  arrivalsToday: OpsMovement[];
  activeTrips: OpsMovement[];
  upcomingDepartures: OpsMovement[];
  pnrDeadlines?: Array<{ id: string; pnr: string; airline: string; ticketDeadline: string }>;
};

const MODULE_ROUTE: Record<string, string> = {
  leads: "/leads",
  bookings: "/bookings",
  quotations: "/quotations",
  finance: "/invoices",
  invoices: "/invoices",
  visa: "/visa",
  operations: "/live-operations",
  tasks: "/tasks",
  followups: "/follow-ups",
  meetings: "/meetings",
  inbox: "/inbox",
  contacts: "/contacts",
  companies: "/companies",
};

const QUICK_MODULES = [
  { label: "Leads", to: "/leads", icon: Users },
  { label: "Quotations", to: "/quotations", icon: FileText },
  { label: "Bookings", to: "/bookings", icon: Plane },
  { label: "Invoices", to: "/invoices", icon: Receipt },
  { label: "Follow Ups", to: "/follow-ups", icon: PhoneForwarded },
  { label: "Shared Inbox", to: "/inbox", icon: Inbox },
  { label: "Live Ops", to: "/live-operations", icon: Radio },
  { label: "Contacts", to: "/contacts", icon: Users },
  { label: "Companies", to: "/companies", icon: Compass },
  { label: "Finance", to: "/finance", icon: Wallet },
  { label: "Reports", to: "/reports", icon: TrendingUp },
] as const;

const currency = (value: number, code = "INR") =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: code,
    maximumFractionDigits: 0,
  }).format(value);

const localDate = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

function greetingForHour(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function DashboardPage() {
  const { status, user } = useAuth();
  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (status !== "authenticated") return null;
  return <Dashboard name={user?.name ?? "there"} />;
}

function Dashboard({ name }: { name: string }) {
  const { me } = useAuth();
  const { openLead } = useLeadDetails();
  const roleKey = me?.membership.roleKey ?? null;
  const isManager = roleKey === "company_admin" || roleKey === "branch_manager";

  const [range, setRange] = useState<Range>("30D");
  const [customFrom, setCustomFrom] = useState(() => localDate(new Date(Date.now() - 29 * 86_400_000)));
  const [customTo, setCustomTo] = useState(() => localDate(new Date()));

  const dates = useMemo(() => {
    if (range === "Custom") return { from: customFrom, to: customTo };
    const to = new Date();
    const from = new Date(to);
    const days = range === "Today" ? 1 : range === "7D" ? 7 : 30;
    from.setDate(from.getDate() - days + 1);
    return { from: localDate(from), to: localDate(to) };
  }, [range, customFrom, customTo]);

  const dashboard = useDashboard(dates);
  const counters = useDashboardCounters();
  const alerts = useDashboardAlerts();
  const agenda = useTodayAgenda();
  const ops = useQuery({
    queryKey: ["operations", "daily-dashboard"],
    queryFn: () => api.get<DailyOps>("/operations-ext/daily-dashboard"),
    staleTime: 60_000,
  });

  const callDays = range === "Today" ? 1 : range === "7D" ? 7 : 30;
  const calls = useCallAnalytics(callDays);

  const overview = dashboard.data;
  const metrics = overview?.metrics;
  const baseCurrency = overview?.fx?.baseCurrency || "INR";
  const missingCurrencies = overview?.fx?.missingCurrencies ?? [];

  const todayLabel = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const departuresToday = ops.data?.departuresToday ?? [];
  const arrivalsToday = ops.data?.arrivalsToday ?? [];
  const activeTrips = ops.data?.activeTrips ?? [];
  const pnrDeadlines = ops.data?.pnrDeadlines ?? [];
  const upcoming7d = ops.data?.upcomingDepartures ?? [];

  /* Combine alerts and overview attention items without duplicating. */
  const attentionItems = useMemo(() => {
    const out: Array<{
      key: string;
      title: string;
      detail: string;
      level: "danger" | "warning" | "info" | "success";
      moduleId?: string | undefined;
      recordId?: string | undefined;
    }> = [];
    for (const a of overview?.attention ?? []) {
      out.push({
        key: `att-${a.moduleId}-${a.recordId}`,
        title: a.label,
        detail: a.detail,
        level: a.level,
        moduleId: a.moduleId,
        recordId: a.recordId,
      });
    }
    for (const a of alerts.data ?? []) {
      if (out.length >= 10) break;
      out.push({
        key: `alert-${a.id || a.title}`,
        title: a.title,
        detail: a.body ?? "",
        level: a.level ?? "info",
        moduleId: a.moduleId,
        recordId: a.recordId,
      });
    }
    return out;
  }, [overview?.attention, alerts.data]);

  const errors = [dashboard.error, alerts.error, agenda.error].filter(Boolean);
  const collectionPct =
    metrics && metrics.revenue > 0
      ? Math.min(100, Math.round((metrics.collected / metrics.revenue) * 100))
      : null;

  const firstName = name.split(" ")[0] || name;

  return (
    <div className="space-y-5">
      <PageHeader
        title={`${greetingForHour()}, ${firstName}`}
        subtitle={`${todayLabel} · Everything that needs your attention today.`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {isManager && (
              <SegmentedControl
                options={RANGE_OPTS}
                value={range}
                onChange={(v) => setRange(v as Range)}
              />
            )}
            {isManager && range === "Custom" && (
              <>
                <input
                  aria-label="From date"
                  type="date"
                  value={customFrom}
                  onChange={(e) => {
                    const next = e.target.value;
                    setCustomFrom(next);
                    if (next > customTo) setCustomTo(next);
                  }}
                  className="h-9 rounded-[10px] border border-input bg-card px-2.5 text-sm"
                />
                <input
                  aria-label="To date"
                  type="date"
                  min={customFrom}
                  value={customTo}
                  onChange={(e) => setCustomTo(e.target.value)}
                  className="h-9 rounded-[10px] border border-input bg-card px-2.5 text-sm"
                />
              </>
            )}
            <Button asChild size="sm">
              <Link to="/leads">
                <FilePlus2 className="h-4 w-4" />
                New Lead
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link to="/quotations">
                <FileText className="h-4 w-4" />
                New Quote
              </Link>
            </Button>
          </div>
        }
      />

      <SetupBanner />

      {errors.length > 0 && (
        <ErrorState
          message={`Some dashboard data could not load: ${errorMessage(errors[0])}`}
          onRetry={() => {
            void dashboard.refetch();
            void alerts.refetch();
            void agenda.refetch();
          }}
        />
      )}

      {/* Priority action counters — always relevant to every team member */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <CounterTile
          label="Tasks Due Today"
          value={counters.data?.tasksToday ?? agenda.data?.tasks.length ?? 0}
          hint="Follow-ups & calls"
          icon={<PhoneForwarded className="h-4 w-4" />}
          tone="blue"
          to="/follow-ups"
        />
        <CounterTile
          label="New Leads"
          value={counters.data?.newLeads ?? 0}
          hint="Waiting for first contact"
          icon={<Users className="h-4 w-4" />}
          tone="violet"
          to="/leads"
        />
        <CounterTile
          label="Trips Today"
          value={departuresToday.length + activeTrips.length}
          hint={`${departuresToday.length} departing · ${activeTrips.length} live`}
          icon={<Radio className="h-4 w-4" />}
          tone="green"
          to="/live-operations"
        />
        <CounterTile
          label="Pending Bookings"
          value={counters.data?.pendingBookings ?? 0}
          hint="Need confirmation"
          icon={<Plane className="h-4 w-4" />}
          tone="orange"
          to="/bookings"
        />
        <CounterTile
          label="Overdue Invoices"
          value={counters.data?.overdueInvoices ?? 0}
          hint="Payment follow-up"
          icon={<Receipt className="h-4 w-4" />}
          tone={(counters.data?.overdueInvoices ?? 0) > 0 ? "red" : "green"}
          to="/finance"
        />
      </div>

      {/* Daily Operating Workspace */}
      <div className="grid gap-5 lg:grid-cols-3">
        {/* Today's Agenda */}
        <Card
          title="Today’s Agenda"
          actions={
            <Link to="/calendar" className="text-xs font-medium text-primary hover:underline">
              Calendar <ArrowRight className="inline h-3 w-3" />
            </Link>
          }
        >
          {agenda.isLoading ? (
            <p className="text-sm text-muted-foreground">Loading agenda…</p>
          ) : agenda.data ? (
            <div className="space-y-4">
              <AgendaGroup
                title="Follow-ups & Tasks"
                icon={<CheckCircle2 className="h-3.5 w-3.5 text-primary" />}
                rows={agenda.data.tasks.slice(0, 6).map((task) => ({
                  id: task.id,
                  title: task.title,
                  detail: [task.time || "Anytime", task.owner].filter(Boolean).join(" · "),
                  status: task.priority,
                  ...(task.relatedModule === "leads" && task.relatedRecordId
                    ? { onClick: () => openLead(task.relatedRecordId!) }
                    : {}),
                }))}
              />
              <AgendaGroup
                title="Meetings"
                icon={<CalendarClock className="h-3.5 w-3.5 text-violet" />}
                rows={agenda.data.meetings.slice(0, 4).map((m) => ({
                  id: m.id,
                  title: m.title,
                  detail: [m.time || "No time", m.owner].filter(Boolean).join(" · "),
                  status: m.status,
                }))}
              />
              {agenda.data.onLeave.length > 0 && (
                <section>
                  <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <UserMinus className="h-3.5 w-3.5 text-warning" /> Team on Leave
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {agenda.data.onLeave.map((person) => (
                      <Pill key={person.id} tone="orange">
                        {person.name} ({person.type})
                      </Pill>
                    ))}
                  </div>
                </section>
              )}
              {!agenda.data.tasks.length && !agenda.data.meetings.length && !agenda.data.onLeave.length && (
                <Empty text="Nothing scheduled today. You’re all caught up!" />
              )}
            </div>
          ) : (
            <Empty text="Today’s schedule could not be loaded." />
          )}
        </Card>

        {/* Live Trips & Departures */}
        <Card
          title="Departures & On-Trip"
          actions={
            <Link to="/live-operations" className="text-xs font-medium text-primary hover:underline">
              Live Ops <ArrowRight className="inline h-3 w-3" />
            </Link>
          }
        >
          {ops.isLoading ? (
            <p className="text-sm text-muted-foreground">Loading live movements…</p>
          ) : (
            <div className="space-y-3">
              {pnrDeadlines.length > 0 && (
                <div className="rounded-[12px] border border-destructive/30 bg-danger-soft/50 p-3">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-destructive">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    {pnrDeadlines.length} PNR ticket deadline{pnrDeadlines.length === 1 ? "" : "s"} within 48h
                  </p>
                  <p className="mt-1 truncate text-xs text-muted-foreground">
                    {pnrDeadlines.map((p) => `${p.pnr} (${p.airline})`).join(" · ")}
                  </p>
                </div>
              )}

              {departuresToday.length === 0 && arrivalsToday.length === 0 && activeTrips.length === 0 && upcoming7d.length === 0 ? (
                <Empty text="No departures or active trips in the next 7 days." />
              ) : (
                <div className="space-y-2">
                  {[
                    ...departuresToday.map((m) => ({ ...m, kind: "Departing" as const })),
                    ...arrivalsToday.map((m) => ({ ...m, kind: "Arriving" as const })),
                    ...activeTrips.slice(0, 3).map((m) => ({ ...m, kind: "Live" as const })),
                    ...upcoming7d.slice(0, 3).map((m) => ({ ...m, kind: "Next 7d" as const })),
                  ]
                    .slice(0, 7)
                    .map((m) => (
                      <Link
                        key={`${m.kind}-${m.id}`}
                        to="/bookings"
                        search={{ open: m.reference || m.id }}
                        className="flex items-center justify-between gap-2 rounded-[12px] border border-border/70 p-2.5 transition-colors hover:bg-muted/40"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            {m.kind === "Departing" ? (
                              <ArrowUpFromLine className="h-3.5 w-3.5 shrink-0 text-primary" />
                            ) : m.kind === "Arriving" ? (
                              <ArrowDownToLine className="h-3.5 w-3.5 shrink-0 text-success" />
                            ) : (
                              <Plane className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                            )}
                            <p className="truncate text-sm font-medium">{m.name}</p>
                          </div>
                          <p className="mt-0.5 truncate text-xs text-muted-foreground">
                            {[m.destination, m.pax ? `${m.pax} pax` : "", formatDate(m.date)]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                        </div>
                        <Pill
                          tone={
                            m.kind === "Departing"
                              ? "blue"
                              : m.kind === "Live"
                                ? "green"
                                : m.kind === "Arriving"
                                  ? "violet"
                                  : "gray"
                          }
                        >
                          {m.kind}
                        </Pill>
                      </Link>
                    ))}
                </div>
              )}
            </div>
          )}
        </Card>

        {/* Needs Attention */}
        <Card
          title="Needs Attention"
          actions={
            <Link to="/notifications" className="text-xs font-medium text-primary hover:underline">
              All alerts <ArrowRight className="inline h-3 w-3" />
            </Link>
          }
        >
          {alerts.isLoading && dashboard.isLoading ? (
            <p className="text-sm text-muted-foreground">Checking alerts…</p>
          ) : attentionItems.length === 0 ? (
            <Empty text="No urgent alerts right now." />
          ) : (
            <div className="space-y-2">
              {attentionItems.slice(0, 7).map((item) => {
                const target = item.moduleId ? MODULE_ROUTE[item.moduleId] : undefined;
                const inner = (
                  <>
                    <AlertTriangle
                      className={cn(
                        "mt-0.5 h-4 w-4 shrink-0",
                        item.level === "danger"
                          ? "text-destructive"
                          : item.level === "warning"
                            ? "text-warning"
                            : "text-primary",
                      )}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{item.title}</p>
                      {item.detail && (
                        <p className="truncate text-xs text-muted-foreground">{item.detail}</p>
                      )}
                    </div>
                  </>
                );
                if (item.moduleId === "leads" && item.recordId) {
                  return (
                    <button
                      key={item.key}
                      onClick={() => openLead(item.recordId!)}
                      className="flex w-full items-start gap-2.5 rounded-[12px] border border-border/70 p-2.5 text-left transition-colors hover:bg-muted/40"
                    >
                      {inner}
                    </button>
                  );
                }
                if (target) {
                  return (
                    <Link
                      key={item.key}
                      to={target}
                      className="flex items-start gap-2.5 rounded-[12px] border border-border/70 p-2.5 transition-colors hover:bg-muted/40"
                    >
                      {inner}
                    </Link>
                  );
                }
                return (
                  <div
                    key={item.key}
                    className="flex items-start gap-2.5 rounded-[12px] border border-border/70 p-2.5"
                  >
                    {inner}
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Company-wide executive performance (managers / owners) */}
      {isManager && (
        <div className="space-y-5">
          {missingCurrencies.length > 0 && (
            <p className="rounded-[12px] border border-warning/30 bg-warning-soft/50 px-3.5 py-2.5 text-xs text-warning">
              Excluded records in currencies without FX rate configured:{" "}
              <strong>{missingCurrencies.join(", ")}</strong>. Configure rates in Settings for consolidated totals.
            </p>
          )}

          {dashboard.isLoading ? (
            <SkeletonStats count={4} />
          ) : metrics ? (
            <Stats cols={4}>
              <Stat
                label="Revenue"
                value={currency(metrics.revenue, baseCurrency)}
                sub={`${currency(metrics.collected, baseCurrency)} collected${collectionPct !== null ? ` (${collectionPct}%)` : ""}`}
                icon={<IndianRupee className="h-4 w-4" />}
                tone="green"
              />
              <Stat
                label="Bookings"
                value={metrics.bookings.toLocaleString("en-IN")}
                sub={`${metrics.confirmedBookings} confirmed · Avg ${currency(metrics.averageBookingValue, baseCurrency)}`}
                icon={<Plane className="h-4 w-4" />}
                tone="blue"
              />
              <Stat
                label="New Leads"
                value={metrics.newLeads.toLocaleString("en-IN")}
                sub={`${metrics.conversionRate.toFixed(1)}% conversion · ${metrics.quotationsSent} quotes`}
                icon={<Users className="h-4 w-4" />}
                tone="violet"
              />
              <Stat
                label="Outstanding"
                value={currency(metrics.outstanding, baseCurrency)}
                sub={
                  metrics.grossMargin === null
                    ? `${metrics.upcomingDepartures} upcoming departures`
                    : `Margin ${currency(metrics.grossMargin, baseCurrency)} (${(metrics.grossMarginPercent ?? 0).toFixed(1)}%)`
                }
                icon={<Wallet className="h-4 w-4" />}
                tone={metrics.outstanding > 0 ? "orange" : "green"}
              />
            </Stats>
          ) : null}

          <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
            <Card
              title="Revenue & Bookings Trend"
              actions={
                <Link to="/reports" className="text-xs font-medium text-primary hover:underline">
                  Full reports <ArrowRight className="inline h-3 w-3" />
                </Link>
              }
            >
              {overview?.revenueSeries?.length ? (
                <div className="h-72">
                  <ResponsiveContainer>
                    <AreaChart data={overview.revenueSeries}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                      <XAxis dataKey="month" fontSize={11} />
                      <YAxis
                        yAxisId="revenue"
                        fontSize={11}
                        tickFormatter={(v) => `₹${Math.round(Number(v) / 1000)}k`}
                      />
                      <YAxis yAxisId="bookings" orientation="right" fontSize={11} />
                      <Tooltip
                        formatter={(value, key) =>
                          key === "Revenue" ? currency(Number(value), baseCurrency) : Number(value)
                        }
                      />
                      <Area
                        yAxisId="revenue"
                        type="monotone"
                        dataKey="revenue"
                        name="Revenue"
                        stroke="var(--primary)"
                        fill="var(--primary)"
                        fillOpacity={0.14}
                      />
                      <Area
                        yAxisId="bookings"
                        type="monotone"
                        dataKey="bookings"
                        name="Bookings"
                        stroke="var(--success)"
                        fill="var(--success)"
                        fillOpacity={0.08}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <Empty text="No revenue or booking history for this range." />
              )}
            </Card>

            <Card
              title="Lead Pipeline"
              actions={
                <Link to="/leads" className="text-xs font-medium text-primary hover:underline">
                  Open leads <ArrowRight className="inline h-3 w-3" />
                </Link>
              }
            >
              {overview?.pipeline?.length ? (
                <div className="space-y-3">
                  {overview.pipeline.map((stage, index) => {
                    const maxCount = Math.max(...overview.pipeline.map((r) => r.count), 1);
                    return (
                      <div key={`${stage.stage}-${index}`}>
                        <div className="mb-1 flex justify-between text-sm">
                          <span className="font-medium">{stage.stage}</span>
                          <span className="tabular-nums text-muted-foreground">
                            {stage.count} ·{" "}
                            <strong className="text-foreground">
                              {currency(stage.value, baseCurrency)}
                            </strong>
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-primary"
                            style={{ width: `${Math.min(100, Math.round((stage.count / maxCount) * 100))}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <Empty text="No pipeline records for this range." />
              )}
            </Card>
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            <Card title="Top Destinations">
              {overview?.byDestination?.length ? (
                <div className="space-y-2.5">
                  {overview.byDestination.slice(0, 5).map((d) => (
                    <div key={d.label} className="flex items-center justify-between text-sm">
                      <span className="truncate font-medium">{d.label}</span>
                      <span className="shrink-0 tabular-nums text-muted-foreground">
                        {d.count ?? 0} ·{" "}
                        <strong className="text-foreground">
                          {currency(d.value, baseCurrency)}
                        </strong>
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <Empty text="No destination bookings yet." />
              )}
            </Card>

            <Card title="Top Team Performers">
              {overview?.byOwner?.length ? (
                <div className="space-y-2.5">
                  {overview.byOwner.slice(0, 5).map((o) => (
                    <div key={o.label} className="flex items-center justify-between text-sm">
                      <span className="truncate font-medium">{o.label}</span>
                      <span className="shrink-0 tabular-nums text-muted-foreground">
                        {o.count ?? 0} ·{" "}
                        <strong className="text-foreground">
                          {currency(o.value, baseCurrency)}
                        </strong>
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <Empty text="No team booking figures yet." />
              )}
            </Card>

            <Card
              title={`Call Activity · ${range === "Custom" ? "30D" : range}`}
              actions={
                <Link to="/autodialer" className="text-xs font-medium text-primary hover:underline">
                  AutoDialer <ArrowRight className="inline h-3 w-3" />
                </Link>
              }
            >
              {calls.isLoading ? (
                <p className="text-sm text-muted-foreground">Loading call stats…</p>
              ) : calls.data ? (
                <div className="grid grid-cols-2 gap-2.5">
                  <MiniMetric label="Logged" value={calls.data.total} icon={<PhoneCall className="h-3.5 w-3.5 text-primary" />} />
                  <MiniMetric label="Connect %" value={`${calls.data.connectRate.toFixed(1)}%`} icon={<CheckCircle2 className="h-3.5 w-3.5 text-success" />} />
                  <MiniMetric label="No Answer" value={calls.data.noAnswer} icon={<AlertTriangle className="h-3.5 w-3.5 text-warning" />} />
                  <MiniMetric label="Avg Talk" value={`${calls.data.averageMinutes.toFixed(1)}m`} icon={<Clock3 className="h-3.5 w-3.5 text-violet" />} />
                </div>
              ) : (
                <Empty text="No call activity logged." />
              )}
            </Card>
          </div>
        </div>
      )}

      {/* Compact module navigation */}
      <Card title="Quick Access">
        <div className="flex flex-wrap gap-2">
          {QUICK_MODULES.map((item) => {
            const Icon = item.icon;
            return (
              <Button key={item.to} asChild variant="outline" size="sm">
                <Link to={item.to}>
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </Link>
              </Button>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

function CounterTile({
  label,
  value,
  hint,
  icon,
  tone,
  to,
}: {
  label: string;
  value: number;
  hint: string;
  icon: React.ReactNode;
  tone: "blue" | "violet" | "green" | "orange" | "red";
  to: string;
}) {
  const toneCls = {
    blue: "bg-info-soft text-primary",
    violet: "bg-violet-soft text-violet",
    green: "bg-success-soft text-success",
    orange: "bg-warning-soft text-warning",
    red: "bg-danger-soft text-destructive",
  }[tone];
  return (
    <Link
      to={to}
      className="flex items-center gap-3 rounded-[16px] border border-border/70 bg-card p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-all hover:border-primary/40 hover:bg-muted/20"
    >
      <div className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-[10px]", toneCls)}>
        {icon}
      </div>
      <div className="min-w-0">
        <p className="truncate text-[10.5px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
          {label}
        </p>
        <p className="text-xl font-semibold leading-tight tabular-nums text-foreground">{value}</p>
        <p className="truncate text-[11px] text-muted-foreground">{hint}</p>
      </div>
    </Link>
  );
}

function MiniMetric({
  label,
  value,
  icon,
}: {
  label: string;
  value: string | number;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-[12px] border border-border/70 bg-muted/20 p-2.5">
      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
        <span>{label}</span>
        {icon}
      </div>
      <p className="mt-1 text-lg font-semibold tabular-nums">{value}</p>
    </div>
  );
}

function AgendaGroup({
  title,
  icon,
  rows,
}: {
  title: string;
  icon: React.ReactNode;
  rows: Array<{ id: string; title: string; detail: string; status: string; onClick?: () => void }>;
}) {
  if (rows.length === 0) return null;
  return (
    <section>
      <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {icon}
        {title}
      </h4>
      <ul className="space-y-2">
        {rows.map((row, index) => (
          <li
            key={`${row.id || row.title}-${index}`}
            className="flex items-center justify-between gap-2 rounded-[12px] border border-border/70 p-2.5"
          >
            {row.onClick ? (
              <button
                type="button"
                onClick={row.onClick}
                className="min-w-0 flex-1 text-left hover:underline"
              >
                <p className="truncate text-sm font-medium">{row.title}</p>
                <p className="truncate text-xs text-muted-foreground">{row.detail}</p>
              </button>
            ) : (
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{row.title}</p>
                <p className="truncate text-xs text-muted-foreground">{row.detail}</p>
              </div>
            )}
            <Pill tone="gray">{row.status}</Pill>
          </li>
        ))}
      </ul>
    </section>
  );
}
