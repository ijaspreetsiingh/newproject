import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Download, FileText } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  DataTablePro,
  Empty,
  meta,
  PageHeader,
  Pill,
  Stat,
  Stats,
  type ProCol,
} from "@/components/crm/kit";
import {
  REPORT_CATEGORIES,
  apiKeyForReport,
  getReportsByCategory,
} from "@/lib/report-catalog";
import { useReport } from "@/lib/api/hooks";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/auth";
import { inr } from "@/lib/crm-data";
import type { ReportResult } from "@/lib/api/types";

export const Route = createFileRoute("/reports/$category")({
  head: () => meta("Reports", "Detailed reports and analytics."),
  component: ReportCategoryPage,
});

type Row = Record<string, string | number>;

/** The report payload the analytics service returns for a run. */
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

const MONEY_HINTS = ["revenue", "value", "cost", "margin", "amount", "total", "budget", "fare", "paid", "balance"];
const PERCENT_HINTS = ["percent", "rate", "conversion", "fill", "ctr"];

/** Nicer header text for the backend's terse row keys. */
const LABELS: Record<string, string> = {
  label: "Group",
  count: "Count",
  value: "Value",
  revenue: "Revenue",
  cost: "Cost",
  margin: "Margin",
  month: "Month",
};

function prettyLabel(key: string): string {
  if (LABELS[key]) return LABELS[key];
  return key
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/^./, (c) => c.toUpperCase());
}

function isMoney(col: string): boolean {
  const c = col.toLowerCase();
  return MONEY_HINTS.some((h) => c.includes(h));
}

function isPercent(col: string): boolean {
  const c = col.toLowerCase();
  return PERCENT_HINTS.some((h) => c.includes(h));
}

/**
 * Flattens any report payload into a table.
 *
 * Group-by reports carry no `rows`, only a `by*` array — the first non-empty
 * one is the table's data source, so a report still renders whatever shape the
 * API chose to return instead of showing an empty grid.
 */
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

function ReportCategoryPage() {
  const { category } = Route.useParams();
  const cat = REPORT_CATEGORIES.find((c) => c.slug === category) ?? REPORT_CATEGORIES[0]!;
  const reports = getReportsByCategory(cat.slug);
  const [selectedId, setSelectedId] = useState(reports[0]?.id ?? "");
  const selected = reports.find((r) => r.id === selectedId) ?? reports[0];

  const reportKey = selected ? apiKeyForReport(selected.id) : undefined;
  const report = useReport(reportKey ?? "");
  const data = report.data as ApiReport | undefined;

  const { rows, columns } = useMemo(() => toTable(data), [data]);

  const cols: ProCol<Row>[] = columns.map((col) => ({
    key: col,
    label: prettyLabel(col),
    render: (row) => {
      const value = row[col];
      if (typeof value === "number") {
        if (isMoney(col)) return <span className="text-sm font-medium">{inr(value)}</span>;
        if (isPercent(col)) return <span className="text-sm">{value}%</span>;
        return <span className="text-sm">{value.toLocaleString("en-IN")}</span>;
      }
      return <span className="text-sm">{String(value)}</span>;
    },
    sortValue: (row) => row[col] ?? "",
  }));

  // The first numeric column that is not an id drives the chart bars.
  const chartValueCol = columns.find((c) => isMoney(c)) ?? columns.find((c) => c === "count") ?? columns[1];
  const chartNameCol = columns[0];
  const chartData = rows.slice(0, 8).map((row, index) => ({
    name: String(row[chartNameCol ?? ""] ?? `R${index + 1}`).slice(0, 14),
    value: typeof row[chartValueCol ?? ""] === "number" ? (row[chartValueCol ?? ""] as number) : 0,
  }));

  const summary = data?.summary;
  const totalValue = rows.reduce(
    (sum, row) => sum + (chartValueCol && typeof row[chartValueCol] === "number" ? (row[chartValueCol] as number) : 0),
    0,
  );

  const exportReport = () => {
    if (!reportKey) return;
    void api
      .download(`/reports/${reportKey}/export.xlsx`, `${reportKey ?? "report"}.xlsx`)
      .then(() => toast.success("Report exported to Excel"))
      .catch((error: unknown) => toast.error(errorMessage(error)));
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={cat.label}
        subtitle={`${reports.length} reports available · ${cat.description}`}
        actions={
          <Button variant="outline" size="sm" onClick={exportReport} disabled={!reportKey}>
            <Download className="h-4 w-4" />Export
          </Button>
        }
      />

      <div className="flex flex-wrap gap-1 border-b">
        {REPORT_CATEGORIES.map((c) => (
          <a
            key={c.slug}
            href={`/reports/${c.slug}`}
            className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium transition-colors ${c.slug === cat.slug ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
          >
            {c.label}
          </a>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
        <Card title="Reports">
          <div className="space-y-1">
            {reports.map((r) => (
              <button
                key={r.id}
                onClick={() => setSelectedId(r.id)}
                className={`flex w-full items-start gap-2 rounded-lg px-2 py-2 text-left text-sm transition-colors ${r.id === selectedId ? "bg-primary/10 text-primary" : "hover:bg-muted/60"}`}
              >
                <FileText className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-medium">{r.title}</p>
                  <p className="text-xs text-muted-foreground">{r.description}</p>
                </div>
              </button>
            ))}
          </div>
        </Card>

        <div className="space-y-4">
          {selected && (
            <>
              <Card title={selected.title} actions={<Pill tone="blue">{selected.category}</Pill>}>
                <p className="mb-3 text-sm text-muted-foreground">{selected.description}</p>
                {!reportKey ? (
                  <Empty
                    text={`The "${selected.title}" report has no backend implementation yet, so no figures are shown. Pick one of the live reports from the list.`}
                  />
                ) : (
                  <>
                    {report.isLoading && (
                      <p className="text-xs text-muted-foreground">Running report…</p>
                    )}
                    {report.isError && (
                      <p className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
                        Could not run this report.
                      </p>
                    )}
                    <Stats>
                      <Stat
                        label="Records"
                        value={summary?.records ?? rows.length}
                        sub={summary?.records === undefined ? "In view" : "Matched"}
                        icon={<FileText className="h-5 w-5" />}
                        tone="blue"
                      />
                      <Stat
                        label="Revenue"
                        value={inr(summary?.revenue ?? totalValue)}
                        sub="Total"
                        icon={<FileText className="h-5 w-5" />}
                        tone="green"
                      />
                      <Stat
                        label="Avg Value"
                        value={inr(summary?.averageValue ?? 0)}
                        sub="Per record"
                        icon={<FileText className="h-5 w-5" />}
                        tone="violet"
                      />
                    </Stats>
                  </>
                )}
              </Card>

              {reportKey && chartData.length > 0 && (
                <Card title="Chart">
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData}>
                        <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Bar dataKey="value" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>
              )}

              {reportKey && (
                <DataTablePro<Row>
                  cols={cols}
                  rows={rows}
                  getRowId={(row) => row["id"] as number}
                  label="records"
                  total={rows.length}
                  empty={report.isLoading ? "Running report…" : "No data for this report."}
                />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
