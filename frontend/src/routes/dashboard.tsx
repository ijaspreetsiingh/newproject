import { createFileRoute, Link } from "@tanstack/react-router";
import { useLeadDetails } from "@/components/crm/lead-details-host";
import { useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AlertTriangle, ArrowRight, CalendarClock, CheckCircle2, Clock3, FileText, IndianRupee, Loader2, PhoneCall, Plane, Plus, Receipt, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, Empty, PageHeader, Pill, Stat, Stats, meta } from "@/components/crm/kit";
import { SetupBanner } from "@/features/onboarding/setup-banner";
import { errorMessage, useAuth } from "@/lib/api/auth";
import { useCallAnalytics, useDashboard, useDashboardAlerts, useTodayAgenda } from "@/lib/api/hooks";

export const Route = createFileRoute("/dashboard")({
  head: () => meta("Command Centre", "Live CRM command centre for leads, bookings, revenue and team operations."),
  component: DashboardPage,
});

type Range = "Today" | "7D" | "30D" | "Custom";
const QUICK_LINKS = [["Leads", "/leads"], ["Quotations", "/quotations"], ["Bookings", "/bookings"], ["Invoices", "/invoices"], ["Calendar", "/calendar"]] as const;
const currency = (value: number, code = "INR") => new Intl.NumberFormat("en-IN", { style: "currency", currency: code, maximumFractionDigits: 0 }).format(value);
const localDate = (date: Date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

function DashboardPage() {
  const { status, user } = useAuth();
  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
      </div>
    );
  }
  // AuthRedirect in the root frame sends anonymous visitors to /login.
  if (status !== "authenticated") return null;
  // The route frame owns the only Shell; wrapping again here drew a second
  // sidebar/topbar during every route transition away from the dashboard.
  return <Dashboard name={user?.name ?? "there"} />;
}

function Dashboard({ name }: { name: string }) {
  const { me } = useAuth();
  const roleKey = me?.membership.roleKey ?? null;
  /** Company-wide sales, revenue and call numbers are for owners/managers only. */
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
  const alerts = useDashboardAlerts();
  const agenda = useTodayAgenda();
  const callDays = range === "Today" ? 1 : range === "7D" ? 7 : 30;
  const calls = useCallAnalytics(callDays);
  const overview = dashboard.data;
  const metrics = overview?.metrics;
  const baseCurrency = overview?.fx?.baseCurrency || "INR";
  const errors = [dashboard.error, alerts.error, agenda.error].filter(Boolean);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Today"
        subtitle={`Welcome, ${name}. Here is what needs your attention right now.`}
        actions={
          isManager ? (
            <div className="flex flex-wrap items-center gap-2">
              <select aria-label="Dashboard date range" value={range} onChange={(event) => setRange(event.target.value as Range)} className="h-9 rounded-md border border-input bg-background px-3 text-sm">
                <option value="Today">Today</option><option value="7D">Last 7 days</option><option value="30D">Last 30 days</option><option value="Custom">Custom</option>
              </select>
              {range === "Custom" && <><input aria-label="From date" type="date" value={customFrom} onChange={(event) => { const next = event.target.value; setCustomFrom(next); if (next > customTo) setCustomTo(next); }} className="h-9 rounded-md border border-input bg-background px-2 text-sm" /><input aria-label="To date" type="date" min={customFrom} value={customTo} onChange={(event) => setCustomTo(event.target.value)} className="h-9 rounded-md border border-input bg-background px-2 text-sm" /></>}
            </div>
          ) : (
            <Button asChild variant="outline" size="sm"><Link to="/leads"><Plus className="h-4 w-4" />New lead</Link></Button>
          )
        }
      />
      <SetupBanner />
      {errors.length > 0 && <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">Some dashboard data could not load: {errorMessage(errors[0])}. Retry the affected page or refresh.</p>}

      {/* What to do now — the first thing every user should see */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Today’s schedule" actions={<Link to="/calendar" className="text-xs font-medium text-primary">Open calendar <ArrowRight className="inline h-3 w-3" /></Link>}>
          {agenda.isLoading ? <p className="text-sm text-muted-foreground">Loading today’s agenda…</p> : agenda.data ? <div className="space-y-4">
            <AgendaGroup title="Follow-ups & tasks" icon={<CheckCircle2 className="h-4 w-4" />} rows={agenda.data.tasks.map((task) => ({ id: task.id, title: task.title, detail: `${task.time || "No time"} · ${task.owner}`, status: task.priority, leadId: task.relatedModule === "leads" && task.relatedRecordId ? task.relatedRecordId : undefined }))} />
            <AgendaGroup title="Meetings" icon={<CalendarClock className="h-4 w-4" />} rows={agenda.data.meetings.map((meeting) => ({ id: meeting.id, title: meeting.title, detail: `${meeting.time || "No time"} · ${meeting.owner}`, status: meeting.status }))} />
            {!agenda.data.tasks.length && !agenda.data.meetings.length && <Empty text="No tasks or meetings scheduled today." />}
          </div> : <Empty text="Today’s schedule could not be loaded." />}
        </Card>
        <Card title="Needs attention" actions={<Link to="/notifications" className="text-xs font-medium text-primary">All notifications <ArrowRight className="inline h-3 w-3" /></Link>}>
          {alerts.isLoading ? <p className="text-sm text-muted-foreground">Loading alerts…</p> : alerts.data?.length ? <div className="space-y-2">{alerts.data.slice(0, 8).map((alert, index) => <div key={`${alert.id || alert.title}-${index}`} className="flex items-start gap-2 rounded-lg border p-3"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" /><div><p className="text-sm font-medium">{alert.title}</p><p className="text-xs text-muted-foreground">{alert.body}</p></div></div>)}</div> : <Empty text="No active alerts." />}
        </Card>
      </div>

      {/* Company-wide performance — owners and managers only */}
      {isManager && (
        <>
          {dashboard.isLoading ? <Card title="Workspace performance"><p className="text-sm text-muted-foreground">Loading live metrics…</p></Card> : metrics ? (
            <Stats cols={4}>
              <Stat label="Revenue" value={currency(metrics.revenue, baseCurrency)} sub={`${currency(metrics.collected, baseCurrency)} collected`} icon={<IndianRupee className="h-5 w-5" />} tone="green" />
              <Stat label="Bookings" value={metrics.bookings.toLocaleString("en-IN")} sub={`${metrics.confirmedBookings} confirmed`} icon={<Plane className="h-5 w-5" />} tone="blue" />
              <Stat label="New Leads" value={metrics.newLeads.toLocaleString("en-IN")} sub={`${metrics.conversionRate.toFixed(1)}% conversion`} icon={<Users className="h-5 w-5" />} tone="violet" />
              <Stat label="Outstanding" value={currency(metrics.outstanding, baseCurrency)} sub={`${metrics.quotationsSent} quotations sent`} icon={<Receipt className="h-5 w-5" />} tone="orange" />
              <Stat label="Open Tasks" value={metrics.openTasks.toLocaleString("en-IN")} icon={<CheckCircle2 className="h-5 w-5" />} />
              <Stat label="Upcoming Departures" value={metrics.upcomingDepartures.toLocaleString("en-IN")} icon={<CalendarClock className="h-5 w-5" />} />
              <Stat label="Average Booking" value={currency(metrics.averageBookingValue, baseCurrency)} icon={<IndianRupee className="h-5 w-5" />} />
              <Stat label="Gross Margin" value={metrics.grossMargin === null ? "—" : currency(metrics.grossMargin, baseCurrency)} sub={metrics.grossMarginPercent === null ? "Not available" : `${metrics.grossMarginPercent.toFixed(1)}%`} icon={<FileText className="h-5 w-5" />} />
            </Stats>
          ) : <Card title="Workspace performance"><Empty text="No live metrics are available for this date range." /></Card>}

          <div className="grid gap-4 lg:grid-cols-2">
            <Card title="Revenue and bookings">
              {overview?.revenueSeries?.length ? <div className="h-72"><ResponsiveContainer><AreaChart data={overview.revenueSeries}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)" /><XAxis dataKey="month" fontSize={11} /><YAxis yAxisId="revenue" fontSize={11} tickFormatter={(value) => currency(Number(value), baseCurrency)} /><YAxis yAxisId="bookings" orientation="right" fontSize={11} /><Tooltip formatter={(value, key) => key === "revenue" ? currency(Number(value), baseCurrency) : Number(value)} /><Area yAxisId="revenue" type="monotone" dataKey="revenue" name="Revenue" stroke="var(--primary)" fill="var(--primary)" fillOpacity={0.12} /><Area yAxisId="bookings" type="monotone" dataKey="bookings" name="Bookings" stroke="var(--success)" fill="var(--success)" fillOpacity={0.08} /></AreaChart></ResponsiveContainer></div> : <Empty text="No revenue or booking history is available for this range." />}
            </Card>
            <Card title="Sales pipeline" actions={<Link to="/leads" className="text-xs font-medium text-primary">Open leads <ArrowRight className="inline h-3 w-3" /></Link>}>
              {overview?.pipeline?.length ? <div className="space-y-3">{overview.pipeline.map((stage, index) => <div key={`${stage.stage}-${index}`}><div className="mb-1 flex justify-between text-sm"><span>{stage.stage}</span><span>{stage.count} · {currency(stage.value, baseCurrency)}</span></div><div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, Math.max(0, stage.count / Math.max(...overview.pipeline.map((row) => row.count), 1) * 100))}%` }} /></div></div>)}</div> : <Empty text="No pipeline records for this range." />}
            </Card>
          </div>

          {range === "Custom" ? <Card title="Call analytics"><p className="text-sm text-muted-foreground">The call analytics service currently supports trailing periods only. Choose Today, 7 days or 30 days to view call metrics.</p></Card> : <Card title={`Call analytics · ${calls.data?.days ?? callDays} day${(calls.data?.days ?? callDays) === 1 ? "" : "s"}`}>
            {calls.isLoading ? <p className="text-sm text-muted-foreground">Loading logged call analytics…</p> : calls.data ? <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><Stat label="Calls logged" value={calls.data.total} icon={<PhoneCall className="h-5 w-5" />} /><Stat label="Answered" value={calls.data.answered} sub={`${calls.data.connectRate.toFixed(1)}% connect rate`} icon={<CheckCircle2 className="h-5 w-5" />} tone="green" /><Stat label="No answer" value={calls.data.noAnswer} icon={<AlertTriangle className="h-5 w-5" />} tone="orange" /><Stat label="Average call" value={`${calls.data.averageMinutes.toFixed(1)} min`} sub={`${calls.data.converted} converted`} icon={<Clock3 className="h-5 w-5" />} tone="violet" /></div> : <Empty text="No call analytics are available." />}
          </Card>}
        </>
      )}

      <Card title="Quick links"><div className="flex flex-wrap gap-2">{QUICK_LINKS.map(([label, to]) => <Button key={to} asChild variant="outline" size="sm"><Link to={to}>{label}</Link></Button>)}</div><p className="mt-3 text-xs text-muted-foreground">Actions open the relevant module. Record creation and sending happen in that module and report its actual save result.</p></Card>
    </div>
  );
}

function AgendaGroup({ title, icon, rows }: { title: string; icon: React.ReactNode; rows: Array<{ id: string; title: string; detail: string; status: string; leadId?: string | undefined }> }) {
  const { openLead } = useLeadDetails();
  return <section><h3 className="mb-2 flex items-center gap-2 text-sm font-medium">{icon}{title}</h3>{rows.length ? <ul className="space-y-2">{rows.map((row, index) => <li key={`${row.id || row.title}-${index}`} className="flex items-center justify-between gap-3 rounded-lg border p-3">{row.leadId ? <button type="button" onClick={() => row.leadId && openLead(row.leadId)} className="min-w-0 flex-1 text-left hover:underline"><p className="truncate text-sm font-medium">{row.title}</p><p className="text-xs text-muted-foreground">{row.detail}</p></button> : <div className="min-w-0"><p className="truncate text-sm font-medium">{row.title}</p><p className="text-xs text-muted-foreground">{row.detail}</p></div>}<Pill tone="gray">{row.status}</Pill></li>)}</ul> : <p className="text-sm text-muted-foreground">Nothing scheduled.</p>}</section>;
}
