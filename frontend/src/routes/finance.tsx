import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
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
  AlertTriangle,
  ArrowRight,
  Banknote,
  CheckCircle2,
  CircleDollarSign,
  Download,
  IndianRupee,
  Landmark,
  Link2,
  Plus,
  Receipt,
  RefreshCw,
  Repeat,
  Trash2,
  TrendingDown,
  TrendingUp,
  Unlink,
  Upload,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Card,
  ConfirmDialog,
  DataTablePro,
  Empty,
  ErrorState,
  FilterBar,
  NativeSelect,
  PageHeader,
  Pill,
  SearchBox,
  SegmentedControl,
  SkeletonStats,
  SkeletonTable,
  Stat,
  Stats,
  StatusPill,
  TabBar,
  meta,
  type ProCol,
  type Tone,
} from "@/components/crm/kit";
import { inr } from "@/lib/crm-data";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api/client";
import { formatDate } from "@/lib/api/adapters";
import {
  useBankStatement,
  useCreateExpense,
  useCreatePayable,
  useDeleteBankLine,
  useDeleteExpense,
  useDeletePayable,
  useExpenses,
  useGstr1,
  useGstr3b,
  useImportBankStatement,
  useMatchBankLine,
  usePayables,
  useProfitAndLoss,
  useReceivablesAging,
  useReconciliationSummary,
  useRunReconciliation,
  useSettlePayable,
  useUnmatchBankLine,
  type BankStatementImportRow,
  type BankStatementItem,
  type ExpenseDto,
  type Gstr3bReport,
  type PayableDto,
} from "@/lib/api/hooks";

export const Route = createFileRoute("/finance")({
  head: () =>
    meta(
      "Finance",
      "P&L overview, receivables aging, supplier payables, overhead expenses, bank reconciliation and GST returns.",
    ),
  component: Finance,
});

/* ------------------------------------------------------------------ */
/* Helpers & Period Presets (Indian FY Apr–Mar)                        */
/* ------------------------------------------------------------------ */
const TABS = [
  "Overview",
  "Receivables",
  "Vendor Payables",
  "Expenses",
  "Reconciliation",
  "GST Returns",
] as const;
type Tab = (typeof TABS)[number];

type PeriodPreset = "month" | "quarter" | "fy" | "last_fy" | "custom";
const PERIOD_OPTS: Array<{ value: PeriodPreset; label: string }> = [
  { value: "month", label: "This Month" },
  { value: "quarter", label: "This Qtr" },
  { value: "fy", label: "FY to Date" },
  { value: "last_fy", label: "Last FY" },
  { value: "custom", label: "Custom" },
];

const CHART_COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)", "var(--success)"];

const fieldCls =
  "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";

function iso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function todayISO(): string {
  return iso(new Date());
}

function rangeForPreset(preset: PeriodPreset): { from: string; to: string } {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth(); // 0..11
  const fyStartYear = m >= 3 ? y : y - 1;
  switch (preset) {
    case "month":
      return { from: iso(new Date(y, m, 1)), to: todayISO() };
    case "quarter": {
      const qStartMonth = Math.floor(m / 3) * 3;
      return { from: iso(new Date(y, qStartMonth, 1)), to: todayISO() };
    }
    case "fy":
      return { from: `${fyStartYear}-04-01`, to: todayISO() };
    case "last_fy":
      return { from: `${fyStartYear - 1}-04-01`, to: `${fyStartYear}-03-31` };
    default:
      return { from: `${fyStartYear}-04-01`, to: todayISO() };
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

function Lbl({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

function payableTone(p: PayableDto): Tone {
  if (p.overdue) return "red";
  if (p.status === "paid") return "green";
  if (p.status === "partial") return "orange";
  return "blue";
}

function agingTone(label: string): Tone {
  if (label.startsWith("Current")) return "green";
  if (label.startsWith("1-30")) return "orange";
  return "red";
}

function matchTone(status: string): Tone {
  if (status === "matched") return "green";
  if (status === "variance") return "red";
  if (status === "missing_po" || status === "missing_grn") return "orange";
  return "gray";
}

function matchLabel(status: string): string {
  switch (status) {
    case "matched":
      return "3-way matched";
    case "variance":
      return "Amount variance";
    case "missing_po":
      return "No PO";
    case "missing_grn":
      return "No receipt";
    default:
      return status || "—";
  }
}

function downloadGstr3bCsv(report: Gstr3bReport) {
  const rows: Array<Array<string | number>> = [
    ["Section", "Taxable Value", "IGST", "CGST", "SGST", "Cess"],
    [
      "Outward Supplies (Sales)",
      report.outward.taxable,
      report.outward.igst,
      report.outward.cgst,
      report.outward.sgst,
      report.outward.cess,
    ],
    [
      "Inward Supplies (ITC Claimed)",
      report.inward.taxable,
      report.inward.igst,
      report.inward.cgst,
      report.inward.sgst,
      report.inward.cess,
    ],
    [
      "Net Tax Payable / (Credit)",
      report.outward.taxable - report.inward.taxable,
      report.net.igst,
      report.net.cgst,
      report.net.sgst,
      report.net.cess,
    ],
  ];
  const esc = (v: unknown) => `"${String(v ?? "").replaceAll('"', '""')}"`;
  const csv = rows.map((r) => r.map(esc).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `gstr3b-summary-${report.period.from}-to-${report.period.to}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */
function Finance() {
  const [tab, setTab] = useState<Tab>("Overview");
  const [preset, setPreset] = useState<PeriodPreset>("fy");
  const [customFrom, setCustomFrom] = useState(() => rangeForPreset("fy").from);
  const [customTo, setCustomTo] = useState(() => todayISO());

  const period = useMemo(
    () => (preset === "custom" ? { from: customFrom, to: customTo } : rangeForPreset(preset)),
    [preset, customFrom, customTo],
  );

  const pnl = useProfitAndLoss(period);
  const receivables = useReceivablesAging();
  const payables = usePayables();
  const p = pnl.data;

  const totalReceivable = receivables.data?.totalOutstanding ?? 0;
  const totalPayable = payables.data?.totals.outstanding ?? 0;
  const overduePayable = payables.data?.totals.overdue ?? 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Finance"
        subtitle="Profit & loss, customer receivables, supplier payables, office overheads, bank reconciliation and GST working papers."
        actions={
          <>
            <Button asChild variant="outline" size="sm">
              <Link to="/invoices">
                <Receipt className="h-4 w-4" />
                Invoices
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link to="/reports">
                <TrendingUp className="h-4 w-4" />
                Reports
              </Link>
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={pnl.isFetching}
              onClick={() => {
                void pnl.refetch();
                void receivables.refetch();
                void payables.refetch();
              }}
            >
              <RefreshCw className={cn("h-4 w-4", pnl.isFetching && "animate-spin")} />
              Refresh
            </Button>
          </>
        }
      />

      {/* Shared Period Selector */}
      <div className="flex flex-wrap items-center gap-2">
        <SegmentedControl
          options={PERIOD_OPTS}
          value={preset}
          onChange={(v) => setPreset(v as PeriodPreset)}
        />
        {preset === "custom" && (
          <div className="flex items-center gap-2">
            <input
              type="date"
              className={cn(fieldCls, "w-auto")}
              value={customFrom}
              max={customTo}
              onChange={(e) => setCustomFrom(e.target.value)}
            />
            <span className="text-muted-foreground">→</span>
            <input
              type="date"
              className={cn(fieldCls, "w-auto")}
              value={customTo}
              min={customFrom}
              onChange={(e) => setCustomTo(e.target.value)}
            />
          </div>
        )}
        <span className="ml-auto text-xs text-muted-foreground">
          Period: {formatDate(period.from)} – {formatDate(period.to)}
        </span>
      </div>

      {/* Top Executive KPI Strip */}
      {pnl.isLoading ? (
        <SkeletonStats count={4} />
      ) : pnl.isError ? (
        <ErrorState message={errorMessage(pnl.error)} onRetry={() => void pnl.refetch()} />
      ) : p ? (
        <Stats cols={4}>
          <Stat
            label="Net Revenue"
            value={inr(p.revenue.net)}
            sub={`${p.revenue.invoices} invoice${p.revenue.invoices === 1 ? "" : "s"} · Gross ${inr(p.revenue.invoiced)}`}
            icon={<IndianRupee className="h-4 w-4" />}
            tone="blue"
          />
          <Stat
            label="Net Profit"
            value={inr(p.netProfit)}
            sub={
              p.netMargin === null
                ? "No revenue in period"
                : `${p.netMargin.toFixed(1)}% net margin · Gross ${inr(p.grossProfit)}`
            }
            icon={p.netProfit >= 0 ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
            tone={p.netProfit >= 0 ? "green" : "red"}
          />
          <Stat
            label="Receivables"
            value={inr(totalReceivable)}
            sub="Owed by customers"
            icon={<CircleDollarSign className="h-4 w-4" />}
            tone={totalReceivable > 0 ? "orange" : "green"}
          />
          <Stat
            label="Vendor Payables"
            value={inr(totalPayable)}
            sub={overduePayable > 0 ? `${inr(overduePayable)} overdue` : "Owed to hotels & DMCs"}
            icon={<Wallet className="h-4 w-4" />}
            tone={overduePayable > 0 ? "red" : "violet"}
          />
        </Stats>
      ) : null}

      <TabBar tabs={[...TABS]} value={tab} onChange={(v) => setTab(v as Tab)} className="mb-0" />

      {tab === "Overview" && (
        <OverviewTab
          pnl={pnl.data}
          receivables={receivables.data}
          payables={payables.data}
          onJump={setTab}
        />
      )}
      {tab === "Receivables" && <ReceivablesTab />}
      {tab === "Vendor Payables" && <PayablesTab />}
      {tab === "Expenses" && <ExpensesTab period={period} />}
      {tab === "Reconciliation" && <ReconciliationTab />}
      {tab === "GST Returns" && <GstTab period={period} />}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Overview — real P&L chart, cost mix, cash position & action alerts  */
/* ------------------------------------------------------------------ */
function OverviewTab({
  pnl,
  receivables,
  payables,
  onJump,
}: {
  pnl: ReturnType<typeof useProfitAndLoss>["data"];
  receivables: ReturnType<typeof useReceivablesAging>["data"];
  payables: ReturnType<typeof usePayables>["data"];
  onJump: (t: Tab) => void;
}) {
  const months = pnl?.months ?? [];
  const categories = pnl?.expenseCategories ?? [];
  const agingBuckets = receivables?.buckets ?? [];
  const currentAmt = agingBuckets.find((b) => b.label.startsWith("Current"))?.amount ?? 0;
  const overdueRecv = Math.max(0, (receivables?.totalOutstanding ?? 0) - currentAmt);
  const topSuppliers = (payables?.suppliers ?? []).filter((s) => s.outstanding > 0).slice(0, 5);

  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <Card title="Monthly Revenue, Costs & Net Profit">
          {months.length === 0 ? (
            <Empty text="No monthly financial transactions in this period." />
          ) : (
            <div className="h-72">
              <ResponsiveContainer>
                <BarChart data={months}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="month" fontSize={11} />
                  <YAxis
                    fontSize={11}
                    tickFormatter={(v) => `₹${Math.round(Number(v) / 1000)}k`}
                  />
                  <Tooltip formatter={(v) => inr(Number(v))} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="revenue" name="Revenue" fill="var(--primary)" radius={[5, 5, 0, 0]} />
                  <Bar dataKey="supplierCost" name="Supplier Cost" fill="var(--chart-3)" radius={[5, 5, 0, 0]} />
                  <Bar dataKey="expenses" name="Overheads" fill="var(--chart-4)" radius={[5, 5, 0, 0]} />
                  <Bar dataKey="netProfit" name="Net Profit" fill="var(--success)" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card
          title="Overheads Breakdown"
          actions={
            <button onClick={() => onJump("Expenses")} className="text-xs font-medium text-primary hover:underline">
              Open expenses
            </button>
          }
        >
          {categories.length === 0 ? (
            <Empty text="No overhead expenses logged in this period." />
          ) : (
            <div className="h-72">
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={categories}
                    dataKey="amount"
                    nameKey="category"
                    innerRadius={52}
                    outerRadius={86}
                  >
                    {categories.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => inr(Number(v))} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card
          title="P&L Summary"
          actions={<Pill tone={pnl && pnl.netProfit >= 0 ? "green" : "red"}>{pnl?.netMargin !== null && pnl?.netMargin !== undefined ? `${pnl.netMargin.toFixed(1)}% margin` : "—"}</Pill>}
        >
          {!pnl ? (
            <Empty text="No P&L data available." />
          ) : (
            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Gross Invoiced</span>
                <span className="font-medium tabular-nums">{inr(pnl.revenue.invoiced)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Net Revenue (ex. tax)</span>
                <span className="font-semibold tabular-nums">{inr(pnl.revenue.net)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">− Supplier Cost (DMCs / Hotels)</span>
                <span className="tabular-nums text-destructive">{inr(pnl.supplierCost)}</span>
              </div>
              <div className="flex justify-between border-t border-border/60 pt-2 font-medium">
                <span>Gross Profit</span>
                <span className="tabular-nums">{inr(pnl.grossProfit)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">− Office Overheads</span>
                <span className="tabular-nums text-destructive">{inr(pnl.expenses)}</span>
              </div>
              <div className="flex justify-between border-t border-border/60 pt-2 text-base font-bold">
                <span>Net Profit</span>
                <span className={cn("tabular-nums", pnl.netProfit >= 0 ? "text-success" : "text-destructive")}>
                  {inr(pnl.netProfit)}
                </span>
              </div>
            </div>
          )}
        </Card>

        <Card
          title="Customer Receivables"
          actions={
            <button onClick={() => onJump("Receivables")} className="text-xs font-medium text-primary hover:underline">
              Chase dues <ArrowRight className="inline h-3 w-3" />
            </button>
          }
        >
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between rounded-[12px] border border-border/70 p-3">
              <span className="text-muted-foreground">Not yet due</span>
              <span className="font-semibold tabular-nums text-success">{inr(currentAmt)}</span>
            </div>
            <div className="flex items-center justify-between rounded-[12px] border border-destructive/30 bg-danger-soft/40 p-3">
              <span className="flex items-center gap-1.5 font-medium text-destructive">
                <AlertTriangle className="h-3.5 w-3.5" /> Overdue
              </span>
              <span className="font-bold tabular-nums text-destructive">{inr(overdueRecv)}</span>
            </div>
            <div className="flex justify-between border-t border-border/60 pt-2 font-semibold">
              <span>Total Receivable</span>
              <span className="tabular-nums">{inr(receivables?.totalOutstanding ?? 0)}</span>
            </div>
          </div>
        </Card>

        <Card
          title="Top Supplier Dues"
          actions={
            <button onClick={() => onJump("Vendor Payables")} className="text-xs font-medium text-primary hover:underline">
              Settle bills <ArrowRight className="inline h-3 w-3" />
            </button>
          }
        >
          {topSuppliers.length === 0 ? (
            <Empty text="No outstanding supplier bills." />
          ) : (
            <div className="space-y-2">
              {topSuppliers.map((s) => (
                <div key={s.name} className="flex items-center justify-between rounded-[12px] border border-border/70 p-2.5 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{s.name}</p>
                    <p className="text-xs text-muted-foreground">{s.count} open bill{s.count === 1 ? "" : "s"}</p>
                  </div>
                  <span className="font-semibold tabular-nums">{inr(s.outstanding)}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Receivables — interactive aging filter + search + invoice link      */
/* ------------------------------------------------------------------ */
function ReceivablesTab() {
  const q = useReceivablesAging();
  const [bucketFilter, setBucketFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const aging = q.data;

  const allRows = useMemo(
    () => (aging?.buckets ?? []).flatMap((b) => b.items.map((item) => ({ ...item, bucket: b.label }))),
    [aging],
  );
  const filteredRows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return allRows.filter((r) => {
      if (bucketFilter !== "all" && r.bucket !== bucketFilter) return false;
      if (term && !`${r.reference} ${r.name} ${r.bucket}`.toLowerCase().includes(term)) return false;
      return true;
    });
  }, [allRows, bucketFilter, search]);

  const cols: ProCol<(typeof allRows)[number]>[] = [
    {
      key: "reference",
      label: "Invoice",
      render: (r) => (
        <Link to="/invoices" className="font-semibold text-primary hover:underline">
          {r.reference || "—"}
        </Link>
      ),
    },
    { key: "name", label: "Client", render: (r) => r.name || "—" },
    { key: "date", label: "Invoice Date", render: (r) => formatDate(r.date) },
    {
      key: "bucket",
      label: "Aging",
      render: (r) => <Pill tone={agingTone(r.bucket)}>{r.bucket}</Pill>,
    },
    {
      key: "amount",
      label: "Outstanding",
      align: "right",
      sortValue: (r) => r.amount,
      render: (r) => <span className="font-semibold tabular-nums">{inr(r.amount)}</span>,
    },
    {
      key: "act",
      label: "",
      align: "right",
      render: () => (
        <Button asChild size="sm" variant="outline">
          <Link to="/invoices">Collect</Link>
        </Button>
      ),
    },
  ];

  if (q.isLoading) {
    return (
      <div className="space-y-5">
        <SkeletonStats count={4} />
        <SkeletonTable rows={6} cols={5} />
      </div>
    );
  }
  if (q.isError) return <ErrorState message={errorMessage(q.error)} onRetry={() => void q.refetch()} />;
  if (!aging) return <Empty text="No receivables data yet." />;

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {(aging.buckets ?? []).map((b) => {
          const active = bucketFilter === b.label;
          return (
            <button
              key={b.label}
              onClick={() => setBucketFilter(active ? "all" : b.label)}
              className={cn(
                "rounded-[16px] border p-4 text-left transition-all",
                active
                  ? "border-primary bg-primary/5 ring-2 ring-primary/15"
                  : "border-border/70 bg-card hover:bg-muted/30",
              )}
            >
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{b.label}</p>
              <p className="mt-1 text-xl font-semibold tabular-nums">{inr(b.amount)}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{b.count} invoice{b.count === 1 ? "" : "s"}</p>
            </button>
          );
        })}
      </div>

      <FilterBar
        right={
          bucketFilter !== "all" ? (
            <Button size="sm" variant="ghost" onClick={() => setBucketFilter("all")}>
              Show all buckets
            </Button>
          ) : undefined
        }
      >
        <SearchBox placeholder="Search invoice number or client…" value={search} onChange={setSearch} />
      </FilterBar>

      <DataTablePro
        cols={cols}
        rows={filteredRows}
        getRowId={(r) => r.id}
        selectable={false}
        label="invoices"
        empty="Nothing outstanding — every invoice matching this filter is settled."
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Vendor Payables — supplier bills + supplier summary                 */
/* ------------------------------------------------------------------ */
const PAY_STATUS = ["all", "due", "partial", "paid"] as const;
type PayFilter = (typeof PAY_STATUS)[number];

function payableQuery(status: PayFilter, search: string): { status?: string; q?: string } {
  const query: { status?: string; q?: string } = {};
  if (status !== "all") query.status = status;
  const term = search.trim();
  if (term) query.q = term;
  return query;
}

function PayablesTab() {
  const [status, setStatus] = useState<PayFilter>("all");
  const [search, setSearch] = useState("");
  const [adding, setAdding] = useState(false);
  const [settling, setSettling] = useState<PayableDto | null>(null);

  const list = usePayables(payableQuery(status, search));
  const remove = useDeletePayable();
  const data = list.data;
  const rows = data?.items ?? [];
  const totals = data?.totals;
  const dueSuppliers = (data?.suppliers ?? []).filter((s) => s.outstanding > 0).slice(0, 6);

  const onRemove = async (p: PayableDto) => {
    try {
      await remove.mutateAsync(p.id);
      toast.success(`Bill from ${p.supplierName} deleted`);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const cols: ProCol<PayableDto>[] = [
    {
      key: "supplierName",
      label: "Supplier",
      render: (r) => (
        <div className="min-w-0">
          <p className="truncate font-semibold">{r.supplierName}</p>
          {r.reference && <p className="truncate text-xs text-muted-foreground">{r.reference}</p>}
        </div>
      ),
    },
    {
      key: "description",
      label: "For",
      render: (r) => <span className="text-muted-foreground">{r.description || "—"}</span>,
    },
    {
      key: "dueDate",
      label: "Due",
      render: (r) => (
        <span className={cn(r.overdue && "font-medium text-destructive")}>
          {formatDate(r.dueDate)}
        </span>
      ),
    },
    {
      key: "amount",
      label: "Billed",
      align: "right",
      sortValue: (r) => r.amount,
      render: (r) => <span className="tabular-nums">{inr(r.amount)}</span>,
    },
    {
      key: "paid",
      label: "Paid",
      align: "right",
      sortValue: (r) => r.paid,
      render: (r) => <span className="tabular-nums text-muted-foreground">{inr(r.paid)}</span>,
    },
    {
      key: "balance",
      label: "Balance",
      align: "right",
      sortValue: (r) => r.balance,
      render: (r) => <span className="font-semibold tabular-nums">{inr(r.balance)}</span>,
    },
    {
      key: "status",
      label: "Status",
      render: (r) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <Pill tone={payableTone(r)}>{r.overdue ? "Overdue" : r.status}</Pill>
          <Pill tone={matchTone(r.matchStatus)}>{matchLabel(r.matchStatus)}</Pill>
        </div>
      ),
    },
    {
      key: "actions",
      label: "",
      className: "text-right",
      render: (r) => (
        <div className="flex justify-end gap-1.5">
          {r.balance > 0.5 && (
            <Button size="sm" variant="outline" onClick={() => setSettling(r)}>
              Settle
            </Button>
          )}
          <ConfirmDialog
            title="Delete this supplier bill?"
            description={`This removes the ${inr(r.amount)} bill from ${r.supplierName}. It cannot be undone.`}
            confirmLabel="Delete"
            onConfirm={() => void onRemove(r)}
            trigger={
              <Button size="sm" variant="ghost" aria-label="Delete bill">
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            }
          />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      {list.isLoading ? (
        <SkeletonStats count={4} />
      ) : totals ? (
        <Stats cols={4}>
          <Stat label="Total Billed" value={inr(totals.billed)} sub={`${totals.count} bills`} icon={<Receipt className="h-4 w-4" />} tone="blue" />
          <Stat label="Paid" value={inr(totals.paid)} sub="Settled with suppliers" icon={<CheckCircle2 className="h-4 w-4" />} tone="green" />
          <Stat label="Outstanding" value={inr(totals.outstanding)} sub="Still to pay" icon={<Wallet className="h-4 w-4" />} tone="violet" />
          <Stat label="Overdue" value={inr(totals.overdue)} sub="Past due date" icon={<TrendingDown className="h-4 w-4" />} tone="red" />
        </Stats>
      ) : null}

      {dueSuppliers.length > 0 && (
        <Card title="Balance by Supplier">
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {dueSuppliers.map((s) => (
              <button
                key={s.name}
                onClick={() => setSearch(s.name)}
                className="flex items-center justify-between rounded-[12px] border border-border/70 p-3 text-left transition-colors hover:bg-muted/40"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{s.name}</p>
                  <p className="text-xs text-muted-foreground">{s.count} open bill{s.count === 1 ? "" : "s"}</p>
                </div>
                <span className="font-semibold tabular-nums">{inr(s.outstanding)}</span>
              </button>
            ))}
          </div>
        </Card>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-[220px] flex-1 max-w-sm">
          <SearchBox placeholder="Search supplier, reference, notes…" value={search} onChange={setSearch} />
        </div>
        <TabBar tabs={[...PAY_STATUS]} value={status} onChange={(v) => setStatus(v as PayFilter)} className="mb-0" />
        <div className="ml-auto">
          <Button size="sm" onClick={() => setAdding(true)}>
            <Plus className="h-4 w-4" />
            Add supplier bill
          </Button>
        </div>
      </div>

      {list.isError ? (
        <ErrorState message={errorMessage(list.error)} onRetry={() => void list.refetch()} />
      ) : list.isLoading ? (
        <SkeletonTable rows={6} cols={6} />
      ) : (
        <DataTablePro
          cols={cols}
          rows={rows}
          getRowId={(r) => r.id}
          selectable={false}
          label="bills"
          empty="No supplier bills match this filter."
        />
      )}

      <AddPayableDialog open={adding} onOpenChange={setAdding} />
      {settling && <SettlePayableDialog payable={settling} onClose={() => setSettling(null)} />}
    </div>
  );
}

function AddPayableDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const create = useCreatePayable();
  const [supplierName, setSupplierName] = useState("");
  const [supplierGstin, setSupplierGstin] = useState("");
  const [description, setDescription] = useState("");
  const [reference, setReference] = useState("");
  const [amount, setAmount] = useState("");
  const [gstRate, setGstRate] = useState("5");
  const [dueDate, setDueDate] = useState("");

  const submit = async () => {
    const name = supplierName.trim();
    const parsed = Number(amount);
    if (!name) {
      toast.error("Enter the supplier name");
      return;
    }
    if (!Number.isFinite(parsed) || parsed <= 0) {
      toast.error("Enter a bill amount greater than zero");
      return;
    }
    try {
      await create.mutateAsync({
        supplierName: name,
        amount: parsed,
        ...(Number(gstRate) >= 0 ? { gstRate: Number(gstRate) } : {}),
        ...(supplierGstin.trim() ? { supplierGstin: supplierGstin.trim().toUpperCase() } : {}),
        ...(description.trim() ? { description: description.trim() } : {}),
        ...(reference.trim() ? { reference: reference.trim() } : {}),
        ...(dueDate ? { dueDate } : {}),
      });
      toast.success(`Bill from ${name} added`);
      setSupplierName("");
      setSupplierGstin("");
      setDescription("");
      setReference("");
      setAmount("");
      setDueDate("");
      onOpenChange(false);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>Add supplier bill</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <Lbl label="Supplier / hotel / DMC">
            <input className={fieldCls} value={supplierName} onChange={(e) => setSupplierName(e.target.value)} placeholder="e.g. Alpine Retreats" />
          </Lbl>
          <div className="grid gap-3 sm:grid-cols-3">
            <Lbl label="Amount (₹)">
              <input type="number" min="0" className={fieldCls} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" />
            </Lbl>
            <Lbl label="GST Slab">
              <select className={fieldCls} value={gstRate} onChange={(e) => setGstRate(e.target.value)}>
                {["0", "5", "12", "18", "28"].map((r) => <option key={r} value={r}>{r}%</option>)}
              </select>
            </Lbl>
            <Lbl label="Due date">
              <input type="date" className={fieldCls} value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </Lbl>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Lbl label="Invoice / PO Ref">
              <input className={fieldCls} value={reference} onChange={(e) => setReference(e.target.value)} placeholder="PO-2026-014" />
            </Lbl>
            <Lbl label="Supplier GSTIN (for ITC)">
              <input className={fieldCls} value={supplierGstin} onChange={(e) => setSupplierGstin(e.target.value.toUpperCase())} placeholder="Optional" />
            </Lbl>
          </div>
          <Lbl label="Description (booking / service)">
            <input className={fieldCls} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Manali hotel block — 4 rooms x 3 nights" />
          </Lbl>
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={create.isPending}>Cancel</Button>
            <Button onClick={() => void submit()} disabled={create.isPending}>{create.isPending ? "Saving…" : "Add bill"}</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function SettlePayableDialog({ payable, onClose }: { payable: PayableDto; onClose: () => void }) {
  const settle = useSettlePayable();
  const [amount, setAmount] = useState(String(payable.balance));
  const [method, setMethod] = useState("Bank Transfer");
  const [referenceNo, setReferenceNo] = useState("");
  const [paidOn, setPaidOn] = useState(todayISO());

  const submit = async () => {
    const parsed = Number(amount);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      toast.error("Enter a payment greater than zero");
      return;
    }
    if (parsed > payable.balance + 0.01) {
      toast.error("Payment cannot exceed the outstanding balance");
      return;
    }
    try {
      await settle.mutateAsync({
        id: payable.id,
        amount: parsed,
        method,
        ...(referenceNo.trim() ? { referenceNo: referenceNo.trim() } : {}),
        ...(paidOn ? { paidOn } : {}),
      });
      toast.success(`Payment of ${inr(parsed)} recorded`);
      onClose();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Settle · {payable.supplierName}</DialogTitle></DialogHeader>
        <p className="-mt-1 text-xs text-muted-foreground">
          Outstanding balance {inr(payable.balance)} of {inr(payable.amount)}.
        </p>
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Lbl label="Amount (₹)">
              <input type="number" min="0" className={fieldCls} value={amount} onChange={(e) => setAmount(e.target.value)} />
            </Lbl>
            <Lbl label="Paid on">
              <input type="date" className={fieldCls} value={paidOn} onChange={(e) => setPaidOn(e.target.value)} />
            </Lbl>
          </div>
          <Lbl label="Method">
            <select className={fieldCls} value={method} onChange={(e) => setMethod(e.target.value)}>
              {["Bank Transfer", "UPI", "Cash", "Cheque", "Card"].map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </Lbl>
          <Lbl label="UTR / Reference">
            <input className={fieldCls} value={referenceNo} onChange={(e) => setReferenceNo(e.target.value)} placeholder="UTR / cheque number" />
          </Lbl>
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="outline" onClick={onClose} disabled={settle.isPending}>Cancel</Button>
            <Button onClick={() => void submit()} disabled={settle.isPending}>{settle.isPending ? "Recording…" : "Record payment"}</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */
/* Expenses — office overheads with search, category filter & GST      */
/* ------------------------------------------------------------------ */
function ExpensesTab({ period }: { period: { from: string; to: string } }) {
  const [adding, setAdding] = useState(false);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("All categories");

  const list = useExpenses(period);
  const remove = useDeleteExpense();
  const data = list.data;
  const categories = data?.categories ?? [];
  const totals = data?.totals;
  const topCategory = totals?.byCategory[0];

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (data?.items ?? []).filter((e) => {
      if (catFilter !== "All categories" && e.category !== catFilter) return false;
      if (term && !`${e.category} ${e.vendor} ${e.description}`.toLowerCase().includes(term)) return false;
      return true;
    });
  }, [data?.items, catFilter, search]);

  const onRemove = async (e: ExpenseDto) => {
    try {
      await remove.mutateAsync(e.id);
      toast.success("Expense deleted");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const cols: ProCol<ExpenseDto>[] = [
    { key: "spentOn", label: "Date", render: (r) => formatDate(r.spentOn) },
    { key: "category", label: "Category", render: (r) => <Pill tone="violet">{r.category}</Pill> },
    { key: "vendor", label: "Paid to", render: (r) => r.vendor || "—" },
    { key: "description", label: "For", render: (r) => <span className="text-muted-foreground">{r.description || "—"}</span> },
    {
      key: "amount",
      label: "Amount",
      align: "right",
      sortValue: (r) => r.amount,
      render: (r) => <span className="font-semibold tabular-nums">{inr(r.amount)}</span>,
    },
    {
      key: "actions",
      label: "",
      className: "text-right",
      render: (r) => (
        <ConfirmDialog
          title="Delete this expense?"
          description={`This removes the ${inr(r.amount)} ${r.category} entry.`}
          confirmLabel="Delete"
          onConfirm={() => void onRemove(r)}
          trigger={
            <Button size="sm" variant="ghost" aria-label="Delete expense">
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          }
        />
      ),
    },
  ];

  return (
    <div className="space-y-5">
      {list.isLoading ? (
        <SkeletonStats count={4} />
      ) : totals ? (
        <Stats cols={4}>
          <Stat label="Total Spent" value={inr(totals.spent)} sub="In selected period" icon={<Banknote className="h-4 w-4" />} tone="orange" />
          <Stat label="Entries" value={totals.count} sub="Logged expenses" icon={<Receipt className="h-4 w-4" />} tone="blue" />
          <Stat label="Average" value={inr(totals.average)} sub="Per expense" icon={<CircleDollarSign className="h-4 w-4" />} tone="violet" />
          <Stat label="Top Category" value={topCategory?.category ?? "—"} sub={topCategory ? inr(topCategory.amount) : "None yet"} icon={<TrendingUp className="h-4 w-4" />} tone="green" />
        </Stats>
      ) : null}

      <FilterBar
        right={
          <div className="flex flex-wrap items-center gap-2">
            <NativeSelect
              value={catFilter}
              onChange={setCatFilter}
              options={["All categories", ...categories]}
              placeholder="Category"
            />
            <Button size="sm" onClick={() => setAdding(true)} disabled={!categories.length}>
              <Plus className="h-4 w-4" />
              Add expense
            </Button>
          </div>
        }
      >
        <SearchBox placeholder="Search vendor, category or description…" value={search} onChange={setSearch} />
      </FilterBar>

      {list.isError ? (
        <ErrorState message={errorMessage(list.error)} onRetry={() => void list.refetch()} />
      ) : list.isLoading ? (
        <SkeletonTable rows={6} cols={5} />
      ) : (
        <DataTablePro
          cols={cols}
          rows={filtered}
          getRowId={(r) => r.id}
          selectable={false}
          label="expenses"
          empty="No expenses recorded in this period."
        />
      )}

      <AddExpenseDialog open={adding} onOpenChange={setAdding} categories={categories} />
    </div>
  );
}

function AddExpenseDialog({
  open,
  onOpenChange,
  categories,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  categories: string[];
}) {
  const create = useCreateExpense();
  const [category, setCategory] = useState(categories[0] ?? "");
  const [vendor, setVendor] = useState("");
  const [vendorGstin, setVendorGstin] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [gstRate, setGstRate] = useState("0");
  const [method, setMethod] = useState("Bank Transfer");
  const [spentOn, setSpentOn] = useState(todayISO());

  /* Sync default category once async categories finish loading. */
  useEffect(() => {
    if (!category && categories.length > 0) setCategory(categories[0]!);
  }, [category, categories]);

  const submit = async () => {
    const parsed = Number(amount);
    if (!category) {
      toast.error("Choose a category");
      return;
    }
    if (!Number.isFinite(parsed) || parsed <= 0) {
      toast.error("Enter an amount greater than zero");
      return;
    }
    try {
      await create.mutateAsync({
        category,
        amount: parsed,
        method,
        ...(Number(gstRate) > 0 ? { gstRate: Number(gstRate) } : {}),
        ...(vendor.trim() ? { vendor: vendor.trim() } : {}),
        ...(vendorGstin.trim() ? { vendorGstin: vendorGstin.trim().toUpperCase() } : {}),
        ...(description.trim() ? { description: description.trim() } : {}),
        ...(spentOn ? { spentOn } : {}),
      });
      toast.success("Expense recorded");
      setVendor("");
      setVendorGstin("");
      setDescription("");
      setAmount("");
      setGstRate("0");
      onOpenChange(false);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>Add overhead expense</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Lbl label="Category">
              <select className={fieldCls} value={category} onChange={(e) => setCategory(e.target.value)}>
                {categories.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Lbl>
            <Lbl label="Payment method">
              <select className={fieldCls} value={method} onChange={(e) => setMethod(e.target.value)}>
                {["Bank Transfer", "UPI", "Card", "Cash", "Cheque"].map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </Lbl>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Lbl label="Amount (₹)">
              <input type="number" min="0" className={fieldCls} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" />
            </Lbl>
            <Lbl label="GST Slab">
              <select className={fieldCls} value={gstRate} onChange={(e) => setGstRate(e.target.value)}>
                {["0", "5", "12", "18", "28"].map((r) => <option key={r} value={r}>{r}%</option>)}
              </select>
            </Lbl>
            <Lbl label="Spent on">
              <input type="date" className={fieldCls} value={spentOn} onChange={(e) => setSpentOn(e.target.value)} />
            </Lbl>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Lbl label="Paid to (optional)">
              <input className={fieldCls} value={vendor} onChange={(e) => setVendor(e.target.value)} placeholder="Landlord / Meta / staff" />
            </Lbl>
            <Lbl label="Vendor GSTIN (for ITC)">
              <input className={fieldCls} value={vendorGstin} onChange={(e) => setVendorGstin(e.target.value.toUpperCase())} placeholder="Optional" />
            </Lbl>
          </div>
          <Lbl label="Description (optional)">
            <input className={fieldCls} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Office rent, Google Ads, software subscription…" />
          </Lbl>
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={create.isPending}>Cancel</Button>
            <Button onClick={() => void submit()} disabled={create.isPending}>{create.isPending ? "Saving…" : "Add expense"}</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */
/* Bank statement CSV parsing                                          */
/* ------------------------------------------------------------------ */
type ParsedStatementRow = BankStatementImportRow & { direction: "credit" | "debit" };

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i]!;
    if (quoted) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else quoted = false;
      } else current += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === "," || ch === ";" || ch === "\t") {
      cells.push(current.trim());
      current = "";
    } else current += ch;
  }
  cells.push(current.trim());
  return cells;
}

function parseStatementDate(raw: string): string | null {
  const value = raw.trim();
  if (!value) return null;
  const isoMatch = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(value);
  if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]!.padStart(2, "0")}-${isoMatch[3]!.padStart(2, "0")}`;
  const dmy = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/.exec(value);
  if (dmy) {
    let day = Number(dmy[1]);
    let month = Number(dmy[2]);
    let year = Number(dmy[3]);
    if (year < 100) year += 2000;
    if (month > 12 && day <= 12) [day, month] = [month, day];
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }
  }
  const named = /^(\d{1,2})[ -]([A-Za-z]{3,})[ -](\d{2,4})/.exec(value);
  if (named) {
    const months = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
    const month = months.indexOf(named[2]!.slice(0, 3).toLowerCase());
    if (month >= 0) {
      let year = Number(named[3]);
      if (year < 100) year += 2000;
      return `${year}-${String(month + 1).padStart(2, "0")}-${String(Number(named[1])).padStart(2, "0")}`;
    }
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return iso(parsed);
}

function parseStatementAmount(raw: string): number {
  const trimmed = raw.trim();
  if (!trimmed) return NaN;
  const negative = /^\(.*\)$/.test(trimmed) || trimmed.startsWith("-");
  const digits = trimmed.replace(/[₹$€,\s()]/g, "").replace(/^[+-]/, "");
  const value = Number(digits);
  if (!Number.isFinite(value)) return NaN;
  return negative ? -value : value;
}

function parseBankStatementCsv(text: string): ParsedStatementRow[] {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((line) => line.trim());
  if (!lines.length) throw new Error("The selected file is empty");
  let headerIndex = -1;
  let headers: string[] = [];
  for (let i = 0; i < Math.min(lines.length, 30); i += 1) {
    const cells = splitCsvLine(lines[i]!).map((cell) => cell.toLowerCase().replace(/[^a-z]/g, ""));
    const hasDate = cells.some((cell) => cell.includes("date"));
    const hasAmount = cells.some(
      (cell) => cell === "amount" || cell.includes("credit") || cell.includes("debit") || cell.includes("withdrawal") || cell.includes("deposit"),
    );
    if (hasDate && hasAmount) {
      headerIndex = i;
      headers = cells;
      break;
    }
  }
  if (headerIndex === -1) {
    throw new Error("Could not find a Date and Amount header row. Export the bank statement as CSV with column headings.");
  }
  const dateCol = headers.findIndex((cell) => cell.includes("date"));
  const descCol = headers.findIndex((cell) =>
    ["narration", "description", "particular", "detail", "remark", "transaction"].some((word) => cell.includes(word)),
  );
  const refCol = headers.findIndex((cell) => ["ref", "chq", "cheque", "utr"].some((word) => cell.includes(word)));
  const creditCol = headers.findIndex((cell) => cell.includes("credit") || cell.includes("deposit"));
  const debitCol = headers.findIndex((cell) => cell.includes("debit") || cell.includes("withdrawal"));
  const amountCol = headers.findIndex((cell) => cell === "amount" || cell === "amt" || cell === "transactionamount");
  const balanceCol = headers.findIndex((cell) => cell.includes("balance"));

  const rows: ParsedStatementRow[] = [];
  for (let i = headerIndex + 1; i < lines.length; i += 1) {
    const cells = splitCsvLine(lines[i]!);
    const date = parseStatementDate(cells[dateCol] ?? "");
    if (!date) continue;
    let amount = NaN;
    let direction: "credit" | "debit" = "credit";
    const credit = creditCol >= 0 ? parseStatementAmount(cells[creditCol] ?? "") : NaN;
    const debit = debitCol >= 0 ? parseStatementAmount(cells[debitCol] ?? "") : NaN;
    if (Number.isFinite(credit) && credit > 0) {
      amount = credit;
      direction = "credit";
    } else if (Number.isFinite(debit) && debit > 0) {
      amount = debit;
      direction = "debit";
    } else if (amountCol >= 0) {
      const signed = parseStatementAmount(cells[amountCol] ?? "");
      if (!Number.isFinite(signed) || signed === 0) continue;
      amount = Math.abs(signed);
      direction = signed < 0 ? "debit" : "credit";
    } else continue;
    const balance = balanceCol >= 0 && cells[balanceCol] ? parseStatementAmount(cells[balanceCol]!) : null;
    rows.push({
      date,
      description: descCol >= 0 ? (cells[descCol] ?? "").slice(0, 300) : "",
      reference: refCol >= 0 ? (cells[refCol] ?? "").slice(0, 120) : "",
      amount,
      direction,
      balance: balance !== null && Number.isFinite(balance) ? balance : null,
    });
  }
  if (!rows.length) throw new Error("No transaction rows with a date and amount were found in this file");
  return rows;
}

/* ------------------------------------------------------------------ */
/* Reconciliation — bank statement vs recorded payments                */
/* ------------------------------------------------------------------ */
function ReconciliationTab() {
  const q = useReconciliationSummary();
  const run = useRunReconciliation();
  const statementQuery = useBankStatement();
  const importStatement = useImportBankStatement();
  const matchLine = useMatchBankLine();
  const unmatchLine = useUnmatchBankLine();
  const deleteLine = useDeleteBankLine();
  const [importBusy, setImportBusy] = useState(false);
  const [matching, setMatching] = useState<BankStatementItem | null>(null);
  const [pickedPaymentId, setPickedPaymentId] = useState("");
  const summary = q.data;
  const rows = summary?.items ?? [];
  const statement = statementQuery.data;
  const statementRows = statement?.items ?? [];
  const candidatePayments = rows.filter((row) => row.status !== "matched");

  const onRun = async () => {
    try {
      const result = await run.mutateAsync();
      toast.success(`Reconciliation complete — ${result.matched} matched, ${result.unmatched} unmatched`);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const onImportFile = async (file: File | undefined) => {
    if (!file) return;
    setImportBusy(true);
    try {
      const parsed = parseBankStatementCsv(await file.text());
      const result = await importStatement.mutateAsync(parsed);
      toast.success(
        `Imported ${result.imported} bank entries${result.skipped ? `; ${result.skipped} duplicates skipped` : ""}`,
      );
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setImportBusy(false);
    }
  };

  const confirmMatch = async () => {
    if (!matching) return;
    if (!pickedPaymentId) {
      toast.error("Choose the recorded payment this bank entry belongs to");
      return;
    }
    try {
      await matchLine.mutateAsync({ lineId: matching.id, paymentId: pickedPaymentId });
      toast.success("Bank entry matched to the payment");
      setMatching(null);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const onUnmatch = async (line: BankStatementItem) => {
    try {
      await unmatchLine.mutateAsync(line.id);
      toast.success("Bank entry unmatched");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const onDeleteLine = async (line: BankStatementItem) => {
    try {
      await deleteLine.mutateAsync(line.id);
      toast.success("Bank entry removed");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const cols: ProCol<(typeof rows)[number]>[] = [
    { key: "paymentId", label: "Payment", render: (r) => <span className="font-mono text-xs">{r.paymentId.slice(0, 8) || "—"}</span> },
    { key: "invoiceRef", label: "Invoice", render: (r) => <span className="font-medium">{r.invoiceRef || "—"}</span> },
    { key: "provider", label: "Method / Gateway", render: (r) => r.provider || "—" },
    { key: "amount", label: "Amount", align: "right", sortValue: (r) => r.amount, render: (r) => <span className="font-semibold tabular-nums">{inr(r.amount)}</span> },
    { key: "status", label: "Status", render: (r) => <StatusPill v={r.status} /> },
    { key: "matchedAt", label: "Matched At", render: (r) => <span className="text-muted-foreground">{formatDate(r.matchedAt)}</span> },
  ];

  const statementCols: ProCol<BankStatementItem>[] = [
    { key: "txnDate", label: "Date", sortValue: (r) => r.txnDate, render: (r) => <span className="text-xs">{formatDate(r.txnDate)}</span> },
    {
      key: "description",
      label: "Bank Narration",
      render: (r) => (
        <div className="min-w-0">
          <p className="truncate text-sm">{r.description || "—"}</p>
          {r.reference && <p className="truncate text-[11px] text-muted-foreground">Ref: {r.reference}</p>}
        </div>
      ),
    },
    {
      key: "amount",
      label: "Amount",
      align: "right",
      sortValue: (r) => r.amount,
      render: (r) => (
        <span className={cn("font-semibold tabular-nums", r.direction === "debit" ? "text-destructive" : "text-success")}>
          {r.direction === "debit" ? "− " : "+ "}{inr(r.amount)}
        </span>
      ),
    },
    {
      key: "status",
      label: "Match Status",
      render: (r) => {
        if (r.matchedPaymentId) {
          return (
            <div className="text-xs">
              <Pill tone="green">Matched</Pill>
              {r.matchedInvoiceRef && <p className="mt-0.5 text-muted-foreground">{r.matchedInvoiceRef}</p>}
            </div>
          );
        }
        if (r.suggestedPaymentId) {
          return (
            <div className="text-xs">
              <Pill tone="orange">Suggested</Pill>
              {r.suggestedInvoiceRef && <p className="mt-0.5 text-muted-foreground">{r.suggestedInvoiceRef}</p>}
            </div>
          );
        }
        return <Pill tone="gray">Unmatched</Pill>;
      },
    },
    {
      key: "actions",
      label: "",
      render: (r) => (
        <div className="flex items-center justify-end gap-1">
          {r.matchedPaymentId ? (
            <Button size="sm" variant="outline" onClick={() => void onUnmatch(r)} disabled={unmatchLine.isPending}>
              <Unlink className="h-3.5 w-3.5" /> Unmatch
            </Button>
          ) : (
            <Button size="sm" variant="outline" onClick={() => { setMatching(r); setPickedPaymentId(r.suggestedPaymentId ?? ""); }}>
              <Link2 className="h-3.5 w-3.5" /> Match
            </Button>
          )}
          <ConfirmDialog
            title="Remove this bank entry?"
            description={`Removes the ${inr(r.amount)} statement entry dated ${formatDate(r.txnDate)}.`}
            confirmLabel="Remove"
            onConfirm={() => void onDeleteLine(r)}
            trigger={
              <Button size="sm" variant="ghost" aria-label="Remove bank entry">
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            }
          />
        </div>
      ),
    },
  ];

  if (q.isLoading) {
    return (
      <div className="space-y-5">
        <SkeletonStats count={4} />
        <SkeletonTable rows={5} cols={6} />
      </div>
    );
  }
  if (q.isError) return <ErrorState message={errorMessage(q.error)} onRetry={() => void q.refetch()} />;
  if (!summary) return <Empty text="No reconciliation data yet." />;

  return (
    <div className="space-y-5">
      <Stats cols={4}>
        <Stat label="Payments Reviewed" value={summary.total} sub="Recorded against invoices" icon={<Repeat className="h-4 w-4" />} tone="blue" />
        <Stat label="Matched" value={summary.matched} sub="Confirmed against bank" icon={<CheckCircle2 className="h-4 w-4" />} tone="green" />
        <Stat label="Unmatched" value={summary.unmatched} sub="Need manual review" icon={<TrendingDown className="h-4 w-4" />} tone="red" />
        <Stat label="Bank Entries" value={statement?.total ?? 0} sub={`${statement?.matched ?? 0} matched · ${statement?.unmatched ?? 0} open`} icon={<Landmark className="h-4 w-4" />} tone="orange" />
      </Stats>

      <Card
        title="Bank Statement Import"
        actions={
          <label className="inline-flex">
            <input
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              disabled={importBusy}
              onChange={(event) => {
                const file = event.target.files?.[0];
                void onImportFile(file).finally(() => { event.target.value = ""; });
              }}
            />
            <Button size="sm" variant="outline" asChild disabled={importBusy}>
              <span><Upload className="h-4 w-4" />{importBusy ? "Importing…" : "Import bank CSV"}</span>
            </Button>
          </label>
        }
      >
        <p className="mb-3 text-xs text-muted-foreground">
          Upload HDFC, ICICI, SBI, Axis or any CSV export with Date, Narration, Reference, Debit/Credit or Amount. Duplicate entries are automatically skipped.
        </p>
        {statementQuery.isLoading ? (
          <SkeletonTable rows={3} cols={4} />
        ) : statementQuery.isError ? (
          <ErrorState message={errorMessage(statementQuery.error)} onRetry={() => void statementQuery.refetch()} />
        ) : statementRows.length === 0 ? (
          <Empty text="No bank statement imported yet." />
        ) : (
          <DataTablePro cols={statementCols} rows={statementRows} getRowId={(r) => r.id} selectable={false} label="bank entries" empty="No bank entries." />
        )}
      </Card>

      <Card
        title="Recorded Payments"
        actions={
          <Button size="sm" variant="outline" disabled={run.isPending} onClick={() => void onRun()}>
            <RefreshCw className={cn("h-4 w-4", run.isPending && "animate-spin")} />
            Run auto-match
          </Button>
        }
      >
        <DataTablePro cols={cols} rows={rows} getRowId={(r) => r.paymentId} selectable={false} label="payments" empty="No payments recorded yet." />
      </Card>

      <Dialog open={Boolean(matching)} onOpenChange={(open) => !open && setMatching(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader><DialogTitle>Match bank entry to a payment</DialogTitle></DialogHeader>
          {matching && (
            <div className="space-y-3">
              <div className="rounded-[12px] border border-border/70 bg-muted/25 p-3 text-sm">
                <p className="font-semibold tabular-nums">
                  {matching.direction === "debit" ? "− " : "+ "}{inr(matching.amount)} · {formatDate(matching.txnDate)}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {matching.description || "No narration"}{matching.reference ? ` · Ref: ${matching.reference}` : ""}
                </p>
              </div>
              {candidatePayments.length === 0 ? (
                <p className="text-sm text-muted-foreground">No unmatched payments available. Record the payment on the invoice first.</p>
              ) : (
                <div className="max-h-64 space-y-2 overflow-y-auto">
                  {candidatePayments.map((payment) => (
                    <label
                      key={payment.paymentId}
                      className={cn(
                        "flex cursor-pointer items-center gap-3 rounded-[12px] border p-2.5 text-sm",
                        pickedPaymentId === payment.paymentId ? "border-primary bg-primary/5" : "border-border/70",
                      )}
                    >
                      <input type="radio" name="match-payment" className="accent-primary" checked={pickedPaymentId === payment.paymentId} onChange={() => setPickedPaymentId(payment.paymentId)} />
                      <div className="min-w-0 flex-1">
                        <p className="font-medium">{payment.invoiceRef || "No invoice reference"}</p>
                        <p className="truncate text-xs text-muted-foreground">{payment.notes || payment.provider}</p>
                      </div>
                      <span className="font-semibold tabular-nums">{inr(payment.amount)}</span>
                      {matching.suggestedPaymentId === payment.paymentId && <Pill tone="orange">Suggested</Pill>}
                    </label>
                  ))}
                </div>
              )}
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setMatching(null)} disabled={matchLine.isPending}>Cancel</Button>
                <Button onClick={() => void confirmMatch()} disabled={matchLine.isPending || !pickedPaymentId}>
                  {matchLine.isPending ? "Matching…" : "Match payment"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* GST Returns — uses authenticated api.download & real GSTR-3B CSV    */
/* ------------------------------------------------------------------ */
function GstTab({ period }: { period: { from: string; to: string } }) {
  const gstr1 = useGstr1(period);
  const gstr3b = useGstr3b(period);

  const onDownloadGstr1 = () => {
    void api
      .download("/gst/gstr1", `gstr1-${period.from}-to-${period.to}.csv`, {
        from: period.from,
        to: period.to,
        format: "csv",
      })
      .then(() => toast.success("GSTR-1 CSV downloaded"))
      .catch((error: unknown) => toast.error(errorMessage(error)));
  };

  const g1 = gstr1.data;
  const g3 = gstr3b.data;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          CA-ready working papers for {formatDate(period.from)} – {formatDate(period.to)}. Built from issued invoices, supplier bills &amp; credit notes.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" disabled={gstr1.isFetching || !g1} onClick={onDownloadGstr1}>
            <Download className="h-4 w-4" />
            Download GSTR-1 CSV
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={gstr3b.isFetching || !g3}
            onClick={() => {
              if (!g3) return;
              downloadGstr3bCsv(g3);
              toast.success("GSTR-3B summary CSV downloaded");
            }}
          >
            <Download className="h-4 w-4" />
            Download GSTR-3B CSV
          </Button>
        </div>
      </div>

      {gstr1.isLoading || gstr3b.isLoading ? (
        <SkeletonStats count={4} />
      ) : gstr1.isError || gstr3b.isError ? (
        <ErrorState
          message={errorMessage(gstr1.error ?? gstr3b.error)}
          onRetry={() => {
            void gstr1.refetch();
            void gstr3b.refetch();
          }}
        />
      ) : (
        <div className="space-y-5">
          {g3 && (
            <Card title="GSTR-3B — Tax Liability Summary">
              <Stats cols={4}>
                <Stat
                  label="Outward Tax"
                  value={inr(g3.outward.igst + g3.outward.cgst + g3.outward.sgst)}
                  sub={`Taxable: ${inr(g3.outward.taxable)}`}
                  icon={<IndianRupee className="h-4 w-4" />}
                  tone="blue"
                />
                <Stat
                  label="Input Credit (ITC)"
                  value={inr(g3.inward.igst + g3.inward.cgst + g3.inward.sgst)}
                  sub={`Taxable: ${inr(g3.inward.taxable)}`}
                  icon={<CheckCircle2 className="h-4 w-4" />}
                  tone="green"
                />
                <Stat
                  label="Net IGST"
                  value={inr(g3.net.igst)}
                  sub="Payable / (credit)"
                  icon={<CircleDollarSign className="h-4 w-4" />}
                  tone={g3.net.igst >= 0 ? "red" : "green"}
                />
                <Stat
                  label="Net CGST + SGST"
                  value={inr(g3.net.cgst + g3.net.sgst)}
                  sub="Payable / (credit)"
                  icon={<CircleDollarSign className="h-4 w-4" />}
                  tone={g3.net.cgst + g3.net.sgst >= 0 ? "red" : "green"}
                />
              </Stats>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2 rounded-[14px] border border-border/70 bg-muted/20 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Outward Supplies (Sales)</p>
                  <div className="grid grid-cols-2 gap-1.5 text-sm">
                    <span className="text-muted-foreground">Taxable Value</span><span className="text-right font-semibold tabular-nums">{inr(g3.outward.taxable)}</span>
                    <span className="text-muted-foreground">IGST</span><span className="text-right font-semibold tabular-nums">{inr(g3.outward.igst)}</span>
                    <span className="text-muted-foreground">CGST</span><span className="text-right font-semibold tabular-nums">{inr(g3.outward.cgst)}</span>
                    <span className="text-muted-foreground">SGST</span><span className="text-right font-semibold tabular-nums">{inr(g3.outward.sgst)}</span>
                  </div>
                </div>
                <div className="space-y-2 rounded-[14px] border border-border/70 bg-muted/20 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Inward Supplies (ITC)</p>
                  <div className="grid grid-cols-2 gap-1.5 text-sm">
                    <span className="text-muted-foreground">Taxable Value</span><span className="text-right font-semibold tabular-nums">{inr(g3.inward.taxable)}</span>
                    <span className="text-muted-foreground">IGST</span><span className="text-right font-semibold tabular-nums">{inr(g3.inward.igst)}</span>
                    <span className="text-muted-foreground">CGST</span><span className="text-right font-semibold tabular-nums">{inr(g3.inward.cgst)}</span>
                    <span className="text-muted-foreground">SGST</span><span className="text-right font-semibold tabular-nums">{inr(g3.inward.sgst)}</span>
                  </div>
                </div>
              </div>
            </Card>
          )}

          {g1 && (
            <Card title={`GSTR-1 — Outward Supplies · Taxable ${inr(g1.totals.taxable)} · Tax ${inr(g1.totals.totalTax)}`}>
              {g1.b2b.length === 0 && g1.b2c.length === 0 && g1.exports.length === 0 ? (
                <Empty text="No outward supplies in this period." />
              ) : (
                <div className="space-y-5">
                  {g1.b2b.length > 0 && (
                    <div>
                      <h4 className="mb-2 text-sm font-semibold">B2B Invoices</h4>
                      <DataTablePro
                        cols={[
                          { key: "reference", label: "Invoice" },
                          { key: "name", label: "Customer" },
                          { key: "date", label: "Date", render: (r) => formatDate(r.date) },
                          { key: "rate", label: "Rate %" },
                          { key: "taxable", label: "Taxable", align: "right", render: (r) => inr(r.taxable) },
                          { key: "igst", label: "IGST", align: "right", render: (r) => inr(r.igst) },
                          { key: "cgst", label: "CGST", align: "right", render: (r) => inr(r.cgst) },
                          { key: "sgst", label: "SGST", align: "right", render: (r) => inr(r.sgst) },
                          { key: "total", label: "Total", align: "right", render: (r) => <span className="font-semibold">{inr(r.total)}</span> },
                        ]}
                        rows={g1.b2b.flatMap((b) => b.invoices.map((inv) => ({ ...inv, name: b.name })))}
                        getRowId={(r) => r.reference}
                        selectable={false}
                        label="invoices"
                        empty="No B2B invoices"
                      />
                    </div>
                  )}
                  {g1.b2c.length > 0 && (
                    <div>
                      <h4 className="mb-2 text-sm font-semibold">B2C Supplies (Consolidated by Rate)</h4>
                      <DataTablePro
                        cols={[
                          { key: "rate", label: "Rate %" },
                          { key: "taxable", label: "Taxable", align: "right", render: (r) => inr(r.taxable) },
                          { key: "igst", label: "IGST", align: "right", render: (r) => inr(r.igst) },
                          { key: "cgst", label: "CGST", align: "right", render: (r) => inr(r.cgst) },
                          { key: "sgst", label: "SGST", align: "right", render: (r) => inr(r.sgst) },
                          { key: "total", label: "Total", align: "right", render: (r) => <span className="font-semibold">{inr(r.total)}</span> },
                        ]}
                        rows={g1.b2c}
                        getRowId={(r) => r.rate.toString()}
                        selectable={false}
                        label="rate groups"
                        empty="No B2C supplies"
                      />
                    </div>
                  )}
                  {g1.exports.length > 0 && (
                    <div>
                      <h4 className="mb-2 text-sm font-semibold">Exports (Zero-rated)</h4>
                      <DataTablePro
                        cols={[
                          { key: "reference", label: "Invoice" },
                          { key: "date", label: "Date", render: (r) => formatDate(r.date) },
                          { key: "taxable", label: "Taxable Value", align: "right", render: (r) => inr(r.taxable) },
                          { key: "igst", label: "IGST", align: "right", render: (r) => inr(r.igst) },
                        ]}
                        rows={g1.exports}
                        getRowId={(r) => r.reference}
                        selectable={false}
                        label="exports"
                        empty="No exports"
                      />
                    </div>
                  )}
                  {g1.creditNotes.length > 0 && (
                    <div>
                      <h4 className="mb-2 text-sm font-semibold">Credit Notes (Table 9B)</h4>
                      <DataTablePro
                        cols={[
                          { key: "reference", label: "Credit Note" },
                          { key: "invoiceReference", label: "Against Invoice" },
                          { key: "date", label: "Date", render: (r) => formatDate(r.date) },
                          { key: "amount", label: "Amount", align: "right", render: (r) => inr(r.amount) },
                          { key: "gstRate", label: "GST %" },
                          { key: "customerGstin", label: "Customer GSTIN" },
                        ]}
                        rows={g1.creditNotes}
                        getRowId={(r) => r.reference}
                        selectable={false}
                        label="credit notes"
                        empty="No credit notes"
                      />
                    </div>
                  )}
                </div>
              )}
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
