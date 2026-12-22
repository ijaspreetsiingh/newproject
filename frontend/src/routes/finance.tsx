import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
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
  PageHeader,
  Pill,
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
import { formatDate } from "@/lib/api/adapters";
import {
  useCreateExpense,
  useCreatePayable,
  useDeleteExpense,
  useDeletePayable,
  useExpenses,
  useGstr1,
  useGstr3b,
  usePayables,
  useProfitAndLoss,
  useReceivablesAging,
  useBankStatement,
  useDeleteBankLine,
  useImportBankStatement,
  useMatchBankLine,
  useReconciliationSummary,
  useRunReconciliation,
  useSettlePayable,
  useUnmatchBankLine,
  type BankStatementItem,
  type BankStatementImportRow,
  type ExpenseDto,
  type Gstr1Report,
  type Gstr3bReport,
  type PayableDto,
} from "@/lib/api/hooks";

export const Route = createFileRoute("/finance")({
  head: () =>
    meta(
      "Finance",
      "Receivables, supplier payables, overhead expenses and bank reconciliation for the whole agency.",
    ),
  component: Finance,
});

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */
const TABS = ["Receivables", "Vendor Payables", "Expenses", "Reconciliation", "GST Returns"] as const;
type Tab = (typeof TABS)[number];

const fieldCls =
  "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";

const DAY_MS = 86_400_000;

function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function yearStartISO(): string {
  return `${new Date().getFullYear()}-01-01`;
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

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */
function Finance() {
  const [tab, setTab] = useState<Tab>("Receivables");
  const [from, setFrom] = useState(yearStartISO);
  const [to, setTo] = useState(todayISO);
  const pnl = useProfitAndLoss({ from, to });

  const p = pnl.data;

  return (
    <>
      <PageHeader
        title="Finance"
        subtitle="What customers owe you, what you owe suppliers, your running costs, and how recorded payments reconcile against the bank — in one place."
        help="Chase unpaid invoices on Receivables, settle supplier bills on Vendor Payables, log overheads on Expenses, then confirm bank matching on Reconciliation."
        actions={
          <>
            <Button asChild variant="outline" size="sm">
              <Link to="/invoices">
                <Receipt className="h-4 w-4" />
                Invoices
              </Link>
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={pnl.isFetching}
              onClick={() => void pnl.refetch()}
            >
              <RefreshCw className={cn("h-4 w-4", pnl.isFetching && "animate-spin")} />
              Refresh
            </Button>
          </>
        }
      />

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-muted-foreground">Profit &amp; loss period</span>
        <input
          type="date"
          className={cn(fieldCls, "w-auto")}
          value={from}
          max={to}
          onChange={(event) => setFrom(event.target.value)}
        />
        <span className="text-muted-foreground">→</span>
        <input
          type="date"
          className={cn(fieldCls, "w-auto")}
          value={to}
          min={from}
          onChange={(event) => setTo(event.target.value)}
        />
      </div>

      {pnl.isLoading ? (
        <SkeletonStats count={4} />
      ) : pnl.isError ? (
        <ErrorState message={errorMessage(pnl.error)} onRetry={() => void pnl.refetch()} />
      ) : p ? (
        <Stats cols={4}>
          <Stat
            label="Net revenue"
            value={inr(p.revenue.net)}
            sub={`${p.revenue.invoices} invoice${p.revenue.invoices === 1 ? "" : "s"} raised`}
            icon={<IndianRupee className="h-4 w-4" />}
            tone="blue"
          />
          <Stat
            label="Supplier cost"
            value={inr(p.supplierCost)}
            sub="Paid to hotels, airlines & DMCs"
            icon={<Wallet className="h-4 w-4" />}
            tone="violet"
          />
          <Stat
            label="Overheads"
            value={inr(p.expenses)}
            sub="Office & running expenses"
            icon={<Banknote className="h-4 w-4" />}
            tone="orange"
          />
          <Stat
            label="Net profit"
            value={inr(p.netProfit)}
            sub={
              p.netMargin === null
                ? "No revenue in this period"
                : `${p.netMargin.toFixed(1)}% net margin`
            }
            icon={
              p.netProfit >= 0 ? (
                <TrendingUp className="h-4 w-4" />
              ) : (
                <TrendingDown className="h-4 w-4" />
              )
            }
            tone={p.netProfit >= 0 ? "green" : "red"}
          />
        </Stats>
      ) : null}

      <TabBar tabs={[...TABS]} value={tab} onChange={(v) => setTab(v as Tab)} />

      {tab === "Receivables" && <ReceivablesTab />}
      {tab === "Vendor Payables" && <PayablesTab />}
      {tab === "Expenses" && <ExpensesTab />}
      {tab === "Reconciliation" && <ReconciliationTab />}
      {tab === "GST Returns" && <GstTab />}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Receivables — invoices still owed, grouped by how overdue           */
/* ------------------------------------------------------------------ */
function ReceivablesTab() {
  const q = useReceivablesAging();
  const aging = q.data;
  const rows = (aging?.buckets ?? []).flatMap((b) =>
    b.items.map((item) => ({ ...item, bucket: b.label })),
  );
  const total = aging?.totalOutstanding ?? 0;
  const current = (aging?.buckets ?? []).find((b) => b.label.startsWith("Current"))?.amount ?? 0;
  const overdue = Math.max(0, total - current);

  const cols: ProCol<(typeof rows)[number]>[] = [
    {
      key: "reference",
      label: "Invoice",
      render: (r) => <span className="font-medium">{r.reference || "—"}</span>,
    },
    { key: "name", label: "Client", render: (r) => r.name || "—" },
    { key: "date", label: "Invoice date", render: (r) => formatDate(r.date) },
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
      render: (r) => <span className="font-semibold">{inr(r.amount)}</span>,
    },
  ];

  if (q.isLoading) {
    return (
      <div className="space-y-6">
        <SkeletonStats count={4} />
        <SkeletonTable rows={6} cols={5} />
      </div>
    );
  }
  if (q.isError) return <ErrorState message={errorMessage(q.error)} onRetry={() => void q.refetch()} />;
  if (!aging) return <Empty text="No receivables data yet." />;

  return (
    <div className="space-y-5">
      <Stats cols={4}>
        <Stat
          label="Total outstanding"
          value={inr(total)}
          sub={`${rows.length} open invoice${rows.length === 1 ? "" : "s"}`}
          icon={<CircleDollarSign className="h-4 w-4" />}
          tone="blue"
        />
        <Stat
          label="Overdue"
          value={inr(overdue)}
          sub="Past the due date"
          icon={<TrendingDown className="h-4 w-4" />}
          tone="red"
        />
        <Stat
          label="Not yet due"
          value={inr(current)}
          sub="Still within terms"
          icon={<CheckCircle2 className="h-4 w-4" />}
          tone="green"
        />
        <Stat
          label="Aging buckets"
          value={aging.buckets.length}
          sub="Current → 90+ days"
          icon={<Landmark className="h-4 w-4" />}
          tone="violet"
        />
      </Stats>

      <Card
        title="Outstanding by aging"
        actions={
          <Button asChild variant="outline" size="sm">
            <Link to="/invoices">Open invoices</Link>
          </Button>
        }
      >
        {rows.length === 0 ? (
          <Empty text="Nothing outstanding — every invoice is settled." />
        ) : (
          <DataTablePro
            cols={cols}
            rows={rows}
            getRowId={(r) => r.id}
            selectable={false}
            label="invoices"
            empty="Nothing outstanding."
          />
        )}
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Vendor Payables — supplier bills the agency owes                    */
/* ------------------------------------------------------------------ */
const PAY_STATUS = ["all", "due", "partial", "paid"] as const;
type PayFilter = (typeof PAY_STATUS)[number];

/** Builds the `/payables` query, omitting empty keys so the fetch stays cache-friendly. */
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
          <p className="truncate font-medium">{r.supplierName}</p>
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
      render: (r) => inr(r.amount),
    },
    {
      key: "paid",
      label: "Paid",
      align: "right",
      sortValue: (r) => r.paid,
      render: (r) => <span className="text-muted-foreground">{inr(r.paid)}</span>,
    },
    {
      key: "balance",
      label: "Balance",
      align: "right",
      sortValue: (r) => r.balance,
      render: (r) => <span className="font-semibold">{inr(r.balance)}</span>,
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
            onConfirm={() => onRemove(r)}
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
          <Stat
            label="Total billed"
            value={inr(totals.billed)}
            sub={`${totals.count} bill${totals.count === 1 ? "" : "s"}`}
            icon={<Receipt className="h-4 w-4" />}
            tone="blue"
          />
          <Stat
            label="Paid"
            value={inr(totals.paid)}
            sub="Settled with suppliers"
            icon={<CheckCircle2 className="h-4 w-4" />}
            tone="green"
          />
          <Stat
            label="Outstanding"
            value={inr(totals.outstanding)}
            sub="Still to pay"
            icon={<Wallet className="h-4 w-4" />}
            tone="violet"
          />
          <Stat
            label="Overdue"
            value={inr(totals.overdue)}
            sub="Past the due date"
            icon={<TrendingDown className="h-4 w-4" />}
            tone="red"
          />
        </Stats>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <input
          className={cn(fieldCls, "max-w-xs")}
          placeholder="Search supplier, reference, notes…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <TabBar tabs={[...PAY_STATUS]} value={status} onChange={(v) => setStatus(v as (typeof PAY_STATUS)[number])} className="mb-0" />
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
      {settling && (
        <SettlePayableDialog payable={settling} onClose={() => setSettling(null)} />
      )}
    </div>
  );
}

function AddPayableDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const create = useCreatePayable();
  const [supplierName, setSupplierName] = useState("");
  const [description, setDescription] = useState("");
  const [reference, setReference] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState("");

  const reset = () => {
    setSupplierName("");
    setDescription("");
    setReference("");
    setAmount("");
    setDueDate("");
  };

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
        ...(description.trim() ? { description: description.trim() } : {}),
        ...(reference.trim() ? { reference: reference.trim() } : {}),
        ...(dueDate ? { dueDate } : {}),
      });
      toast.success(`Bill from ${name} added`);
      reset();
      onOpenChange(false);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add supplier bill</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <Lbl label="Supplier / vendor">
            <input
              className={fieldCls}
              value={supplierName}
              onChange={(event) => setSupplierName(event.target.value)}
              placeholder="e.g. Alpine Retreats"
            />
          </Lbl>
          <div className="grid gap-3 sm:grid-cols-2">
            <Lbl label="Amount">
              <input
                type="number"
                min="0"
                className={fieldCls}
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder="0"
              />
            </Lbl>
            <Lbl label="Due date">
              <input
                type="date"
                className={fieldCls}
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
              />
            </Lbl>
          </div>
          <Lbl label="Reference (optional)">
            <input
              className={fieldCls}
              value={reference}
              onChange={(event) => setReference(event.target.value)}
              placeholder="Invoice / PO number"
            />
          </Lbl>
          <Lbl label="Description (optional)">
            <input
              className={fieldCls}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="What this bill is for"
            />
          </Lbl>
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={create.isPending}>
              Cancel
            </Button>
            <Button onClick={() => void submit()} disabled={create.isPending}>
              {create.isPending ? "Saving…" : "Add bill"}
            </Button>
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
        <DialogHeader>
          <DialogTitle>Settle · {payable.supplierName}</DialogTitle>
        </DialogHeader>
        <p className="-mt-1 text-xs text-muted-foreground">
          Outstanding balance {inr(payable.balance)} of {inr(payable.amount)}.
          {payable.matchStatus !== "matched" && (
            <> The 3-way match is “{matchLabel(payable.matchStatus)}” — a payment may need an override.</>
          )}
        </p>
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Lbl label="Amount">
              <input
                type="number"
                min="0"
                className={fieldCls}
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
              />
            </Lbl>
            <Lbl label="Paid on">
              <input
                type="date"
                className={fieldCls}
                value={paidOn}
                onChange={(event) => setPaidOn(event.target.value)}
              />
            </Lbl>
          </div>
          <Lbl label="Method">
            <select className={fieldCls} value={method} onChange={(event) => setMethod(event.target.value)}>
              {["Bank Transfer", "UPI", "Cash", "Cheque", "Card"].map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </Lbl>
          <Lbl label="Reference (optional)">
            <input
              className={fieldCls}
              value={referenceNo}
              onChange={(event) => setReferenceNo(event.target.value)}
              placeholder="UTR / cheque number"
            />
          </Lbl>
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="outline" onClick={onClose} disabled={settle.isPending}>
              Cancel
            </Button>
            <Button onClick={() => void submit()} disabled={settle.isPending}>
              {settle.isPending ? "Recording…" : "Record payment"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */
/* Expenses — office overheads beyond a trip's supplier bills          */
/* ------------------------------------------------------------------ */
function ExpensesTab() {
  const [adding, setAdding] = useState(false);
  const list = useExpenses();
  const remove = useDeleteExpense();
  const data = list.data;
  const rows = data?.items ?? [];
  const totals = data?.totals;
  const categories = data?.categories ?? [];
  const topCategory = totals?.byCategory[0];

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
    {
      key: "description",
      label: "For",
      render: (r) => <span className="text-muted-foreground">{r.description || "—"}</span>,
    },
    {
      key: "amount",
      label: "Amount",
      align: "right",
      sortValue: (r) => r.amount,
      render: (r) => <span className="font-semibold">{inr(r.amount)}</span>,
    },
    {
      key: "actions",
      label: "",
      className: "text-right",
      render: (r) => (
        <ConfirmDialog
          title="Delete this expense?"
          description={`This removes the ${inr(r.amount)} ${r.category} entry. It cannot be undone.`}
          confirmLabel="Delete"
          onConfirm={() => onRemove(r)}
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
          <Stat
            label="Total spent"
            value={inr(totals.spent)}
            sub="In selected period"
            icon={<Banknote className="h-4 w-4" />}
            tone="orange"
          />
          <Stat
            label="Entries"
            value={totals.count}
            sub="Logged expenses"
            icon={<Receipt className="h-4 w-4" />}
            tone="blue"
          />
          <Stat
            label="Average"
            value={inr(totals.average)}
            sub="Per expense"
            icon={<CircleDollarSign className="h-4 w-4" />}
            tone="violet"
          />
          <Stat
            label="Top category"
            value={topCategory?.category ?? "—"}
            sub={topCategory ? inr(topCategory.amount) : "No expenses yet"}
            icon={<TrendingUp className="h-4 w-4" />}
            tone="green"
          />
        </Stats>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <p className="text-xs text-muted-foreground">
          Overheads like rent, salaries and ads — kept separate from trip supplier bills.
        </p>
        <div className="ml-auto">
          <Button size="sm" onClick={() => setAdding(true)} disabled={!categories.length}>
            <Plus className="h-4 w-4" />
            Add expense
          </Button>
        </div>
      </div>

      {list.isError ? (
        <ErrorState message={errorMessage(list.error)} onRetry={() => void list.refetch()} />
      ) : list.isLoading ? (
        <SkeletonTable rows={6} cols={5} />
      ) : (
        <DataTablePro
          cols={cols}
          rows={rows}
          getRowId={(r) => r.id}
          selectable={false}
          label="expenses"
          empty="No expenses recorded yet."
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
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [spentOn, setSpentOn] = useState(todayISO());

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
        ...(vendor.trim() ? { vendor: vendor.trim() } : {}),
        ...(description.trim() ? { description: description.trim() } : {}),
        ...(spentOn ? { spentOn } : {}),
      });
      toast.success("Expense recorded");
      setVendor("");
      setDescription("");
      setAmount("");
      onOpenChange(false);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add expense</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <Lbl label="Category">
            <select
              className={fieldCls}
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Lbl>
          <div className="grid gap-3 sm:grid-cols-2">
            <Lbl label="Amount">
              <input
                type="number"
                min="0"
                className={fieldCls}
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder="0"
              />
            </Lbl>
            <Lbl label="Spent on">
              <input
                type="date"
                className={fieldCls}
                value={spentOn}
                onChange={(event) => setSpentOn(event.target.value)}
              />
            </Lbl>
          </div>
          <Lbl label="Paid to (optional)">
            <input
              className={fieldCls}
              value={vendor}
              onChange={(event) => setVendor(event.target.value)}
              placeholder="Vendor / staff"
            />
          </Lbl>
          <Lbl label="Description (optional)">
            <input
              className={fieldCls}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="What this expense was for"
            />
          </Lbl>
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={create.isPending}>
              Cancel
            </Button>
            <Button onClick={() => void submit()} disabled={create.isPending}>
              {create.isPending ? "Saving…" : "Add expense"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */
/* Reconciliation — recorded payments vs bank/provider entries         */
/* ------------------------------------------------------------------ */
/* ------------------------------------------------------------------ */
/* Bank statement CSV parsing (works with common Indian bank exports)   */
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
  const iso = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(value);
  if (iso) return `${iso[1]}-${iso[2]!.padStart(2, "0")}-${iso[3]!.padStart(2, "0")}`;
  const dmy = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/.exec(value);
  if (dmy) {
    let day = Number(dmy[1]);
    let month = Number(dmy[2]);
    let year = Number(dmy[3]);
    if (year < 100) year += 2000;
    if (month > 12 && day <= 12) {
      const swap = day;
      day = month;
      month = swap;
    }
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
  return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, "0")}-${String(parsed.getDate()).padStart(2, "0")}`;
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
    throw new Error(
      "Could not find a Date and Amount header row. Export the bank statement as CSV with column headings.",
    );
  }
  const dateCol = headers.findIndex((cell) => cell.includes("date"));
  const descCol = headers.findIndex((cell) =>
    ["narration", "description", "particular", "detail", "remark", "transaction"].some((word) => cell.includes(word)),
  );
  const refCol = headers.findIndex((cell) =>
    ["ref", "chq", "cheque", "utr"].some((word) => cell.includes(word)),
  );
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
    } else {
      continue;
    }
    const balance =
      balanceCol >= 0 && cells[balanceCol] ? parseStatementAmount(cells[balanceCol]!) : null;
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
/* Reconciliation — recorded payments vs bank statement entries        */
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
        `Imported ${result.imported} bank entries${result.skipped ? `; ${result.skipped} duplicates or empty rows skipped` : ""}`,
      );
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setImportBusy(false);
    }
  };

  const openMatch = (line: BankStatementItem) => {
    setMatching(line);
    setPickedPaymentId(line.suggestedPaymentId ?? "");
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
    if (!window.confirm(`Remove the bank entry of ${inr(line.amount)} dated ${line.txnDate}?`)) return;
    try {
      await deleteLine.mutateAsync(line.id);
      toast.success("Bank entry removed");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const cols: ProCol<(typeof rows)[number]>[] = [
    {
      key: "paymentId",
      label: "Payment",
      render: (r) => (
        <span className="font-mono text-xs">{r.paymentId.slice(0, 8) || "—"}</span>
      ),
    },
    {
      key: "invoiceRef",
      label: "Invoice",
      render: (r) => <span className="font-medium">{r.invoiceRef || "—"}</span>,
    },
    { key: "provider", label: "Provider", render: (r) => r.provider || "—" },
    {
      key: "amount",
      label: "Amount",
      align: "right",
      sortValue: (r) => r.amount,
      render: (r) => <span className="font-semibold">{inr(r.amount)}</span>,
    },
    {
      key: "status",
      label: "Status",
      render: (r) => <StatusPill v={r.status} />,
    },
    {
      key: "matchedAt",
      label: "Matched at",
      render: (r) => <span className="text-muted-foreground">{formatDate(r.matchedAt)}</span>,
    },
    {
      key: "notes",
      label: "Notes",
      render: (r) => <span className="text-muted-foreground">{r.notes || "—"}</span>,
    },
  ];

  const statementCols: ProCol<BankStatementItem>[] = [
    {
      key: "txnDate",
      label: "Date",
      sortValue: (r) => r.txnDate,
      render: (r) => <span className="text-xs">{formatDate(r.txnDate)}</span>,
    },
    {
      key: "description",
      label: "Bank narration",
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
        <span className={cn("font-semibold", r.direction === "debit" ? "text-destructive" : "text-success")}>
          {r.direction === "debit" ? "− " : "+ "}{inr(r.amount)}
        </span>
      ),
    },
    {
      key: "status",
      label: "Match status",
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
              <p className="text-[10px] text-muted-foreground">{r.suggestionReason}</p>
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
              <Unlink className="h-3.5 w-3.5" />
              Unmatch
            </Button>
          ) : (
            <Button size="sm" variant="outline" onClick={() => openMatch(r)}>
              <Link2 className="h-3.5 w-3.5" />
              Match
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            aria-label="Remove bank entry"
            onClick={() => void onDeleteLine(r)}
            disabled={deleteLine.isPending}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      ),
    },
  ];

  if (q.isLoading) {
    return (
      <div className="space-y-6">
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
        <Stat
          label="Payments reviewed"
          value={summary.total}
          sub="Recorded against invoices"
          icon={<Repeat className="h-4 w-4" />}
          tone="blue"
        />
        <Stat
          label="Matched"
          value={summary.matched}
          sub="Confirmed against the bank"
          icon={<CheckCircle2 className="h-4 w-4" />}
          tone="green"
        />
        <Stat
          label="Unmatched"
          value={summary.unmatched}
          sub="Need a manual review"
          icon={<TrendingDown className="h-4 w-4" />}
          tone="red"
        />
        <Stat
          label="Bank entries"
          value={statement?.total ?? 0}
          sub={`${statement?.matched ?? 0} matched · ${statement?.unmatched ?? 0} open`}
          icon={<Landmark className="h-4 w-4" />}
          tone="orange"
        />
      </Stats>

      <Card
        title="Bank statement import"
        actions={
          <label className="inline-flex">
            <input
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              disabled={importBusy}
              onChange={(event) => {
                const file = event.target.files?.[0];
                void onImportFile(file).finally(() => {
                  event.target.value = "";
                });
              }}
            />
            <Button size="sm" variant="outline" asChild disabled={importBusy}>
              <span>
                <Upload className="h-4 w-4" />
                {importBusy ? "Importing…" : "Import bank CSV"}
              </span>
            </Button>
          </label>
        }
      >
        <p className="mb-3 text-xs text-muted-foreground">
          Export your bank statement as CSV with column headings (Date, Narration, Reference, Debit / Credit or Amount, Balance) and import it here. Each row can then be matched to a recorded payment. Re-importing the same file skips duplicate rows.
        </p>
        {statementQuery.isLoading ? (
          <SkeletonTable rows={3} cols={4} />
        ) : statementQuery.isError ? (
          <ErrorState message={errorMessage(statementQuery.error)} onRetry={() => void statementQuery.refetch()} />
        ) : statementRows.length === 0 ? (
          <Empty text="No bank statement imported yet. Import a CSV to start matching entries with payments." />
        ) : (
          <DataTablePro
            cols={statementCols}
            rows={statementRows}
            getRowId={(r) => r.id}
            selectable={false}
            label="bank entries"
            empty="No bank entries imported yet."
          />
        )}
      </Card>

      <Card
        title="Payment matching"
        actions={
          <Button size="sm" variant="outline" disabled={run.isPending} onClick={() => void onRun()}>
            <RefreshCw className={cn("h-4 w-4", run.isPending && "animate-spin")} />
            Run reconciliation
          </Button>
        }
      >
        <p className="mb-3 text-xs text-muted-foreground">
          Every recorded payment is listed here. A payment becomes matched when its bank statement line is matched to it. Running reconciliation re-checks gateway receipts and refreshes the counts above.
        </p>
        {rows.length === 0 ? (
          <Empty text="No payments recorded yet — nothing to reconcile." />
        ) : (
          <DataTablePro
            cols={cols}
            rows={rows}
            getRowId={(r) => r.paymentId}
            selectable={false}
            label="payments"
            empty="No payments recorded yet."
          />
        )}
      </Card>

      <Dialog open={Boolean(matching)} onOpenChange={(open) => !open && setMatching(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Match bank entry to a payment</DialogTitle>
          </DialogHeader>
          {matching && (
            <div className="space-y-3">
              <div className="rounded-[14px] border border-border/70 bg-muted/25 p-3 text-sm">
                <p className="font-semibold">
                  {matching.direction === "debit" ? "− " : "+ "}{inr(matching.amount)} · {formatDate(matching.txnDate)}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {matching.description || "No narration"}{matching.reference ? ` · Ref: ${matching.reference}` : ""}
                </p>
              </div>
              {candidatePayments.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No unmatched recorded payments are available. Record the payment on the invoice first, then match it here.
                </p>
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
                      <input
                        type="radio"
                        name="match-payment"
                        className="accent-primary"
                        checked={pickedPaymentId === payment.paymentId}
                        onChange={() => setPickedPaymentId(payment.paymentId)}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="font-medium">{payment.invoiceRef || "No invoice reference"}</p>
                        <p className="truncate text-xs text-muted-foreground">{payment.notes || payment.provider}</p>
                      </div>
                      <span className="font-semibold">{inr(payment.amount)}</span>
                      {matching.suggestedPaymentId === payment.paymentId && <Pill tone="orange">Suggested</Pill>}
                    </label>
                  ))}
                </div>
              )}
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setMatching(null)} disabled={matchLine.isPending}>
                  Cancel
                </Button>
                <Button
                  onClick={() => void confirmMatch()}
                  disabled={matchLine.isPending || !pickedPaymentId}
                >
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
/* GST Returns — GSTR-1 & GSTR-3B working papers                      */
/* ------------------------------------------------------------------ */
function GstTab() {
  const [from, setFrom] = useState(yearStartISO);
  const [to, setTo] = useState(todayISO);
  const gstr1 = useGstr1({ from, to });
  const gstr3b = useGstr3b({ from, to });

  const onDownload = async (type: "gstr1" | "gstr3b") => {
    try {
      const endpoint = type === "gstr1" ? "/gst/gstr1" : "/gst/gstr3b";
      const baseUrl = import.meta.env["VITE_API_URL"] || "";
      const res = await fetch(`${baseUrl}${endpoint}?from=${from}&to=${to}&format=csv`);
      if (!res.ok) throw new Error("Download failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${type}-${from}-to-${to}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const g1 = gstr1.data;
  const g3 = gstr3b.data;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-muted-foreground">Return period</span>
        <input
          type="date"
          className={cn(fieldCls, "w-auto")}
          value={from}
          max={to}
          onChange={(event) => setFrom(event.target.value)}
        />
        <span className="text-muted-foreground">→</span>
        <input
          type="date"
          className={cn(fieldCls, "w-auto")}
          value={to}
          min={from}
          onChange={(event) => setTo(event.target.value)}
        />
        <div className="ml-auto flex gap-2">
          <Button size="sm" variant="outline" disabled={gstr1.isFetching} onClick={() => onDownload("gstr1")}>
            <Download className="h-4 w-4" />
            Download GSTR-1 CSV
          </Button>
          <Button size="sm" variant="outline" disabled={gstr3b.isFetching} onClick={() => onDownload("gstr3b")}>
            <Download className="h-4 w-4" />
            Download GSTR-3B CSV
          </Button>
        </div>
      </div>

      {gstr1.isLoading || gstr3b.isLoading ? (
        <SkeletonStats count={4} />
      ) : gstr1.isError || gstr3b.isError ? (
        <ErrorState message={errorMessage(gstr1.error ?? gstr3b.error)} onRetry={() => { void gstr1.refetch(); void gstr3b.refetch(); }} />
      ) : (
        <div className="space-y-5">
          {g1 && (
            <Card title="GSTR-1 — Outward Supplies">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                  Period: {g1.period.from} to {g1.period.to} · Total taxable: {inr(g1.totals.taxable)} · Total tax: {inr(g1.totals.totalTax)}
                </p>
              </div>
              {g1.b2b.length === 0 && g1.b2c.length === 0 && g1.exports.length === 0 ? (
                <Empty text="No outward supplies in this period." />
              ) : (
                <div className="space-y-4">
                  {g1.b2b.length > 0 && (
                    <div>
                      <h4 className="mb-2 text-sm font-semibold">B2B Invoices</h4>
                      <DataTablePro
                        cols={[
                          { key: "reference", label: "Invoice" },
                          { key: "name", label: "Customer" },
                          { key: "date", label: "Date" },
                          { key: "rate", label: "Rate %" },
                          { key: "taxable", label: "Taxable", align: "right", render: (r) => inr(r.taxable) },
                          { key: "igst", label: "IGST", align: "right", render: (r) => inr(r.igst) },
                          { key: "cgst", label: "CGST", align: "right", render: (r) => inr(r.cgst) },
                          { key: "sgst", label: "SGST", align: "right", render: (r) => inr(r.sgst) },
                          { key: "total", label: "Total", align: "right", render: (r) => inr(r.total) },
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
                      <h4 className="mb-2 text-sm font-semibold">B2C Supplies (Consolidated)</h4>
                      <DataTablePro
                        cols={[
                          { key: "rate", label: "Rate %" },
                          { key: "taxable", label: "Taxable", align: "right", render: (r) => inr(r.taxable) },
                          { key: "igst", label: "IGST", align: "right", render: (r) => inr(r.igst) },
                          { key: "cgst", label: "CGST", align: "right", render: (r) => inr(r.cgst) },
                          { key: "sgst", label: "SGST", align: "right", render: (r) => inr(r.sgst) },
                          { key: "total", label: "Total Tax", align: "right", render: (r) => inr(r.total) },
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
                          { key: "date", label: "Date" },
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
                          { key: "date", label: "Date" },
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

          {g3 && (
            <Card title="GSTR-3B — Monthly Summary">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                  Period: {g3.period.from} to {g3.period.to}
                </p>
              </div>
              <Stats cols={4}>
                <Stat
                  label="Outward Tax"
                  value={inr(g3.outward.igst + g3.outward.cgst + g3.outward.sgst)}
                  sub={`Taxable: ${inr(g3.outward.taxable)}`}
                  icon={<IndianRupee className="h-4 w-4" />}
                  tone="blue"
                />
                <Stat
                  label="Input Credit"
                  value={inr(g3.inward.igst + g3.inward.cgst + g3.inward.sgst)}
                  sub={`Taxable: ${inr(g3.inward.taxable)}`}
                  icon={<CheckCircle2 className="h-4 w-4" />}
                  tone="green"
                />
                <Stat
                  label="Net IGST"
                  value={inr(g3.net.igst)}
                  sub="Payable / refundable"
                  icon={<CircleDollarSign className="h-4 w-4" />}
                  tone={g3.net.igst >= 0 ? "red" : "green"}
                />
                <Stat
                  label="Net CGST/SGST"
                  value={inr(g3.net.cgst + g3.net.sgst)}
                  sub="Payable / refundable"
                  icon={<CircleDollarSign className="h-4 w-4" />}
                  tone={(g3.net.cgst + g3.net.sgst) >= 0 ? "red" : "green"}
                />
              </Stats>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2 p-3 rounded-[14px] border border-border/70 bg-muted/25">
                  <p className="text-xs font-medium text-muted-foreground">Outward (Supplies)</p>
                  <div className="grid grid-cols-4 gap-2 text-sm">
                    <span className="text-muted-foreground">Taxable</span>
                    <span className="font-semibold text-right">{inr(g3.outward.taxable)}</span>
                    <span className="text-muted-foreground">IGST</span>
                    <span className="font-semibold text-right">{inr(g3.outward.igst)}</span>
                    <span className="text-muted-foreground">CGST</span>
                    <span className="font-semibold text-right">{inr(g3.outward.cgst)}</span>
                    <span className="text-muted-foreground">SGST</span>
                    <span className="font-semibold text-right">{inr(g3.outward.sgst)}</span>
                  </div>
                </div>
                <div className="space-y-2 p-3 rounded-[14px] border border-border/70 bg-muted/25">
                  <p className="text-xs font-medium text-muted-foreground">Inward (Input Credit)</p>
                  <div className="grid grid-cols-4 gap-2 text-sm">
                    <span className="text-muted-foreground">Taxable</span>
                    <span className="font-semibold text-right">{inr(g3.inward.taxable)}</span>
                    <span className="text-muted-foreground">IGST</span>
                    <span className="font-semibold text-right">{inr(g3.inward.igst)}</span>
                    <span className="text-muted-foreground">CGST</span>
                    <span className="font-semibold text-right">{inr(g3.inward.cgst)}</span>
                    <span className="text-muted-foreground">SGST</span>
                    <span className="font-semibold text-right">{inr(g3.inward.sgst)}</span>
                  </div>
                </div>
              </div>

              {g3.creditNotes.length > 0 && (
                <div className="mt-4">
                  <h4 className="mb-2 text-sm font-semibold">Credit Notes (Reduction in Outward)</h4>
                  <DataTablePro
                    cols={[
                      { key: "reference", label: "Credit Note" },
                      { key: "invoiceReference", label: "Against Invoice" },
                      { key: "date", label: "Date" },
                      { key: "amount", label: "Amount", align: "right", render: (r) => inr(r.amount) },
                      { key: "gstRate", label: "GST %" },
                      { key: "customerGstin", label: "Customer GSTIN" },
                    ]}
                    rows={g3.creditNotes}
                    getRowId={(r) => r.reference}
                    selectable={false}
                    label="credit notes"
                    empty="No credit notes"
                  />
                </div>
              )}
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
