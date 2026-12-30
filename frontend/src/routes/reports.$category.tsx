import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ArrowLeft, Calendar, Download, FileSpreadsheet, FileText } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  DataTablePro,
  Empty,
  PageHeader,
  Pill,
  Stat,
  Stats,
  meta,
  type ProCol,
} from "@/components/crm/kit";
import {
  REPORT_CATEGORIES,
  apiKeyForReport,
  getReportsByCategory,
} from "@/lib/report-catalog";
import { useCallAnalytics, useCallLogs, useProfitAndLoss, useReport } from "@/lib/api/hooks";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/auth";
import { inr } from "@/lib/crm-data";
import type { ReportResult } from "@/lib/api/types";

export const Route = createFileRoute("/reports/$category")({
  head: () => meta("Detailed Reports", "Live operational, financial and CRM reports with Excel/PDF export."),
  component: ReportCategoryPage,
});

type Row = Record<string, string | number>;
type ApiReport = ReportResult & {
  summary?: {
    records?: number;
    revenue?: number;
    grossMargin?: number | null;
    averageValue?: number;
  };
  rows?: Array<Record<string, unknown>>;
  byDestination?: Array<Record<string, unknown>>;
  byOwner?: Array<Record<string, unknown>>;
  byStatus?: Array<Record<string, unknown>>;
  bySource?: Array<Record<string, unknown>>;
  series?: Array<Record<string, unknown>>;
};

const GROUP_KEYS = ["byDestination", "byOwner", "byStatus", "bySource", "series"] as const;
const MONEY_HINTS = ["revenue", "value", "cost", "margin", "amount", "total", "budget", "fare", "paid", "balance", "profit", "expense"];
const PERCENT_HINTS = ["percent", "rate", "conversion", "fill", "ctr"];
const LABELS: Record<string, string> = {
  label: "Group",
  count: "Count",
  value: "Value",
  revenue: "Revenue",
  cost: "Cost",
  margin: "Margin",
  month: "Month",
};

const isCallReportLive = (id: string | undefined) => ["calls-report", "call-history", "user-calls"].includes(id ?? "");
const isProfitLossReport = (id: string | undefined) => id === "profit-loss";
const isLiveReport = (id: string | undefined) => Boolean(apiKeyForReport(id ?? "") || isCallReportLive(id) || isProfitLossReport(id));

function prettyLabel(key: string): string {
  if (LABELS[key]) return LABELS[key];
  return key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (c) => c.toUpperCase());
}

const isMoney = (col: string) => MONEY_HINTS.some((h) => col.toLowerCase().includes(h));
const isPercent = (col: string) => PERCENT_HINTS.some((h) => col.toLowerCase().includes(h));

function toTable(data: ApiReport | undefined): { rows: Row[]; columns: string[] } {
  if (!data) return { rows: [], columns: [] };
  let source: Array<Record<string, unknown>> = data.rows ?? [];
  if (source.length === 0) {
    for (const key of GROUP_KEYS) {
      const arr = data[key];
      if (arr && arr.length) {
        source = arr;
        break;
      }
    }
  }
  if (source.length === 0) return { rows: [], columns: [] };

  const columns = Object.keys(source[0] ?? {}).filter((c) => c !== "id");
  const rows: Row[] = source.map((record, index) => {
    const row: Row = { id: index + 1 };
    for (const key of columns) {
      const value = record[key];
      row[key] = typeof value === "number" ? value : String(value ?? "—");
    }
    return row;
  });
  return { rows, columns };
}

function defaultFrom(): string {
  const d = new Date();
  d.setDate(d.getDate() - 89);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function ReportCategoryPage() {
  const { category } = Route.useParams();
  const cat = REPORT_CATEGORIES.find((c) => c.slug === category) ?? REPORT_CATEGORIES[0]!;
  const allReports = getReportsByCategory(cat.slug);
  const liveReports = useMemo(() => allReports.filter((r) => isLiveReport(r.id)), [allReports]);
  const [showPlanned, setShowPlanned] = useState(false);
  const reports = showPlanned ? allReports : liveReports;

  const [selectedId, setSelectedId] = useState(liveReports[0]?.id ?? allReports[0]?.id ?? "");
  const [from, setFrom] = useState(defaultFrom);
  const [to, setTo] = useState(todayIso);

  /* Reset selection cleanly when switching category. */
  useEffect(() => {
    const first = liveReports[0]?.id ?? allReports[0]?.id ?? "";
    setSelectedId(first);
  }, [cat.slug, liveReports.length]);

  const selected = reports.find((r) => r.id === selectedId) ?? reports[0];
  const dateFilter = useMemo(() => ({ ...(from ? { from } : {}), ...(to ? { to } : {}) }), [from, to]);

  const reportKey = selected ? apiKeyForReport(selected.id) : undefined;
  const report = useReport(reportKey ?? "", dateFilter);
  const profitLoss = useProfitAndLoss(dateFilter, { enabled: isProfitLossReport(selected?.id) && !reportKey });
  const callAnalytics = useCallAnalytics(90, { enabled: category === "call" && isCallReportLive(selected?.id) && !reportKey });
  const callLogs = useCallLogs({ take: 200 }, { enabled: category === "call" && selected?.id === "call-history" && !reportKey });
  const data = report.data as ApiReport | undefined;

  const specialTable = useMemo(() => {
    if (selected?.id === "calls-report") {
      const source = callAnalytics.data?.byOutcome ?? [];
      return { columns: ["outcome", "calls"], rows: source.map((item, i) => ({ id: i + 1, outcome: item.outcome, calls: item.count } as Row)) };
    }
    if (selected?.id === "user-calls") {
      const source = callAnalytics.data?.byOwner ?? [];
      return { columns: ["owner", "calls", "converted", "minutes"], rows: source.map((item, i) => ({ id: i + 1, ...item } as Row)) };
    }
    if (selected?.id === "call-history") {
      const source = callLogs.data ?? [];
      return {
        columns: ["calledAt", "owner", "contactName", "contactPhone", "direction", "outcome", "durationMinutes"],
        rows: source.map((item, i) => ({
          id: i + 1,
          calledAt: new Date(item.calledAt).toLocaleString("en-IN"),
          owner: item.owner || "Unassigned",
          contactName: item.contactName,
          contactPhone: item.contactPhone || "—",
          direction: item.direction,
          outcome: item.outcome,
          durationMinutes: item.durationMinutes,
        } as Row)),
      };
    }
    if (isProfitLossReport(selected?.id)) {
      const source = profitLoss.data?.months ?? [];
      return { columns: ["month", "revenue", "supplierCost", "expenses", "netProfit"], rows: source.map((item, i) => ({ id: i + 1, ...item } as Row)) };
    }
    return { columns: [] as string[], rows: [] as Row[] };
  }, [selected?.id, callAnalytics.data, callLogs.data, profitLoss.data]);

  const genericTable = useMemo(() => toTable(data), [data]);
  const hasLiveData = isLiveReport(selected?.id);
  const { rows, columns } = hasLiveData && !reportKey ? specialTable : genericTable;

  const specialLoading = isProfitLossReport(selected?.id)
    ? profitLoss.isLoading
    : ["calls-report", "user-calls"].includes(selected?.id ?? "")
      ? callAnalytics.isLoading
      : callLogs.isLoading;
  const specialError = isProfitLossReport(selected?.id)
    ? profitLoss.isError
    : ["calls-report", "user-calls"].includes(selected?.id ?? "")
      ? callAnalytics.isError
      : callLogs.isError;

  const cols: ProCol<Row>[] = columns.map((col) => ({
    key: col,
    label: prettyLabel(col),
    render: (row) => {
      const value = row[col];
      if (typeof value === "number") {
        if (isMoney(col)) return <span className="text-sm font-medium tabular-nums">{inr(value)}</span>;
        if (isPercent(col)) return <span className="text-sm tabular-nums">{value}%</span>;
        return <span className="text-sm tabular-nums">{value.toLocaleString("en-IN")}</span>;
      }
      return <span className="text-sm">{String(value)}</span>;
    },
    sortValue: (row) => row[col] ?? "",
  }));

  const chartValueCol = columns.find((c) => isMoney(c)) ?? columns.find((c) => c === "count") ?? columns[1];
  const chartNameCol = columns[0];
  const chartData = rows.slice(0, 10).map((row, index) => ({
    name: String(row[chartNameCol ?? ""] ?? `R${index + 1}`).slice(0, 16),
    value: typeof row[chartValueCol ?? ""] === "number" ? (row[chartValueCol ?? ""] as number) : 0,
  }));

  const summary = data?.summary;
  const totalValue = rows.reduce(
    (sum, row) => sum + (chartValueCol && typeof row[chartValueCol] === "number" ? (row[chartValueCol] as number) : 0),
    0,
  );

  const exportReport = (format: "xlsx" | "pdf") => {
    if (!reportKey) return;
    void api
      .download(`/reports/${reportKey}/export.${format}`, `${reportKey}.${format}`, dateFilter)
      .then(() => toast.success(`Report exported to ${format.toUpperCase()}`))
      .catch((error: unknown) => toast.error(errorMessage(error)));
  };

  const liveCategories = REPORT_CATEGORIES.filter((c) =>
    getReportsByCategory(c.slug).some((r) => isLiveReport(r.id)),
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title={cat.label}
        subtitle={`${liveReports.length} live report${liveReports.length === 1 ? "" : "s"} · ${cat.description}`}
        actions={
          <>
            <Button asChild variant="outline" size="sm">
              <Link to="/reports">
                <ArrowLeft className="h-4 w-4" />
                Reports Hub
              </Link>
            </Button>
            {reportKey && (
              <>
                <Button variant="outline" size="sm" onClick={() => exportReport("xlsx")}>
                  <FileSpreadsheet className="h-4 w-4" /> Excel
                </Button>
                <Button variant="outline" size="sm" onClick={() => exportReport("pdf")}>
                  <Download className="h-4 w-4" /> PDF
                </Button>
              </>
            )}
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2 border-b border-border/70 pb-1">
        {liveCategories.map((c) => (
          <Link
            key={c.slug}
            to="/reports/$category"
            params={{ category: c.slug }}
            className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium transition-colors ${
              c.slug === cat.slug
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {c.label}
          </Link>
        ))}
      </div>

      {/* Date Range */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-muted-foreground">Date range</span>
        <div className="flex h-9 items-center gap-1.5 rounded-[10px] border border-input bg-card px-3">
          <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
          <input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} className="bg-transparent text-sm outline-none" />
        </div>
        <span className="text-muted-foreground">→</span>
        <div className="flex h-9 items-center gap-1.5 rounded-[10px] border border-input bg-card px-3">
          <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
          <input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} className="bg-transparent text-sm outline-none" />
        </div>
        {allReports.length > liveReports.length && (
          <button
            onClick={() => setShowPlanned((v) => !v)}
            className="ml-auto text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            {showPlanned ? "Hide planned reports" : `Show ${allReports.length - liveReports.length} planned`}
          </button>
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-[270px_1fr]">
        <Card title={`Reports (${reports.length})`}>
          {reports.length === 0 ? (
            <Empty text="No live reports in this category yet." />
          ) : (
            <div className="space-y-1">
              {reports.map((r) => {
                const live = isLiveReport(r.id);
                return (
                  <button
                    key={r.id}
                    onClick={() => setSelectedId(r.id)}
                    className={`flex w-full items-start gap-2.5 rounded-[12px] px-2.5 py-2 text-left text-sm transition-colors ${
                      r.id === selected?.id ? "bg-primary/10 text-primary" : "hover:bg-muted/60"
                    }`}
                  >
                    <FileText className="mt-0.5 h-4 w-4 shrink-0" />
                    <div className="min-w-0">
                      <p className="truncate font-medium">{r.title}</p>
                      <p className="line-clamp-2 text-xs text-muted-foreground">{r.description}</p>
                      {!live && (
                        <span className="mt-1 inline-block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                          Planned
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </Card>

        <div className="space-y-4">
          {selected && (
            <>
              <Card title={selected.title} actions={<Pill tone="blue">{cat.label}</Pill>}>
                <p className="mb-3 text-sm text-muted-foreground">{selected.description}</p>
                {!hasLiveData ? (
                  <Empty text={`"${selected.title}" is not yet implemented on the backend. Choose a live report from the list.`} />
                ) : (
                  <>
                    {(reportKey ? report.isLoading : specialLoading) && (
                      <p className="text-xs text-muted-foreground">Running report…</p>
                    )}
                    {(reportKey ? report.isError : specialError) && (
                      <p className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
                        Could not run this report.
                      </p>
                    )}
                    {!reportKey && isCallReportLive(selected.id) && callAnalytics.data ? (
                      <Stats cols={3}>
                        <Stat label="Calls (90 days)" value={callAnalytics.data.total} sub="Logged calls" icon={<FileText className="h-4 w-4" />} tone="blue" />
                        <Stat label="Connected" value={callAnalytics.data.answered} sub={`${callAnalytics.data.connectRate}% connect rate`} icon={<FileText className="h-4 w-4" />} tone="green" />
                        <Stat label="Avg Duration" value={`${callAnalytics.data.averageMinutes} min`} sub={`${callAnalytics.data.totalMinutes} min logged`} icon={<FileText className="h-4 w-4" />} tone="violet" />
                      </Stats>
                    ) : !reportKey && isProfitLossReport(selected.id) && profitLoss.data ? (
                      <Stats cols={3}>
                        <Stat label="Revenue" value={inr(profitLoss.data.revenue.net)} sub="Net of tax" icon={<FileText className="h-4 w-4" />} tone="blue" />
                        <Stat label="Gross Profit" value={inr(profitLoss.data.grossProfit)} sub={`${profitLoss.data.grossMargin ?? 0}% margin`} icon={<FileText className="h-4 w-4" />} tone="green" />
                        <Stat label="Net Profit" value={inr(profitLoss.data.netProfit)} sub={`${profitLoss.data.netMargin ?? 0}% margin`} icon={<FileText className="h-4 w-4" />} tone="violet" />
                      </Stats>
                    ) : (reportKey || (!isCallReportLive(selected.id) && !isProfitLossReport(selected.id))) && (
                      <Stats cols={3}>
                        <Stat label="Records" value={summary?.records ?? rows.length} sub="Matched" icon={<FileText className="h-4 w-4" />} tone="blue" />
                        <Stat label="Total" value={isMoney(chartValueCol ?? "") ? inr(summary?.revenue ?? totalValue) : (summary?.revenue ?? totalValue).toLocaleString("en-IN")} sub={prettyLabel(chartValueCol ?? "value")} icon={<FileText className="h-4 w-4" />} tone="green" />
                        <Stat label="Avg Value" value={inr(summary?.averageValue ?? 0)} sub="Per record" icon={<FileText className="h-4 w-4" />} tone="violet" />
                      </Stats>
                    )}
                  </>
                )}
              </Card>

              {hasLiveData && selected.id !== "call-history" && chartData.length > 0 && (
                <Card title="Visual Breakdown">
                  <div className="h-60">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData}>
                        <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip formatter={(v) => (isMoney(chartValueCol ?? "") ? inr(Number(v)) : Number(v))} />
                        <Bar dataKey="value" fill="var(--primary)" radius={[5, 5, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>
              )}

              {hasLiveData && (
                <DataTablePro<Row>
                  cols={cols}
                  rows={rows}
                  getRowId={(row) => row["id"] as number}
                  label="records"
                  total={rows.length}
                  empty={(reportKey ? report.isLoading : specialLoading) ? "Running report…" : "No data for this date range."}
                />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
