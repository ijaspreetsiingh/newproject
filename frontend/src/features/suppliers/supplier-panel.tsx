import { useCallback, useMemo, useState } from "react";
import { ChevronRight, CreditCard, FileText, IndianRupee, Plus, Search, Trash2, TrendingUp, Users } from "lucide-react";
import { toast } from "sonner";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Card, ConfirmDialog, DescriptionList, FormDrawer, Pill, Progress, SearchBox, SkeletonTable, Stat, Stats, StatusPill, type Section } from "@/components/crm/kit";
import { cn } from "@/lib/utils";
import { inr } from "@/lib/crm-data";
import { useModuleRecords, useCreateRecord } from "@/lib/api/hooks";
import { api } from "@/lib/api/client";
import type { RecordDto } from "@/lib/api/types";

/* ========================================================================= */
/* Preserved Supplier Panel (partners, POs, payments, ledger)                 */
/* ========================================================================= */

type SupplierPo = {
  id: string;
  reference: string;
  supplierId: string;
  supplierName: string;
  description: string;
  amount: number;
  currency: string;
  settled: number;
  balance: number;
  dueDate: string | null;
  status: string;
  notes: string;
  createdAt: string;
};

type SupplierSettlement = {
  poId: string;
  poReference: string;
  supplierName: string;
  amount: number;
  method: string;
  referenceNo: string | null;
  paidOn: string;
  by: string;
};

type SupplierContract = {
  id: string;
  reference: string;
  supplierId: string;
  supplierName: string;
  contractType: string;
  validFrom: string;
  validTo: string;
  value: number;
  currency: string;
  status: string;
  terms: string;
  createdAt: string;
};

type SettleInput = { id: string; amount: number; method: string; referenceNo?: string };

const SUPPLIER_TYPES = ["Hotel", "Transport", "Airline", "Activity", "DMC", "Insurance", "Other"];

const panelInputCls =
  "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";

function supplierField(record: RecordDto, key: string): string {
  const value = record.extra?.[key];
  return typeof value === "string" ? value.trim() : "";
}

const SUPPLIER_FORM: Section[] = [
  {
    title: "Supplier",
    fields: [
      { label: "Supplier Name", required: true, placeholder: "e.g. Himalayan Holidays DMC" },
      { label: "Type", type: "select", options: SUPPLIER_TYPES },
      { label: "Contact Person" },
      { label: "Phone" },
      { label: "Email", type: "email" },
      { label: "GSTIN" },
    ],
  },
  {
    title: "Commercials",
    fields: [
      { label: "City" },
      { label: "Credit Terms", placeholder: "e.g. 30 days" },
      { label: "Status", type: "select", options: ["Active", "Pending", "Confirmed"] },
      { label: "Notes", type: "textarea", full: true },
    ],
  },
];

export function SupplierPanel() {
  const queryClient = useQueryClient();
  const suppliersQ = useModuleRecords("suppliers", { pageSize: 200 });
  const posQ = useQuery({
    queryKey: ["suppliers-ext", "purchase-orders"],
    queryFn: () => api.get<SupplierPo[]>("/suppliers-ext/purchase-orders"),
  });
  const settlementsQ = useQuery({
    queryKey: ["suppliers-ext", "settlements"],
    queryFn: () =>
      api.get<{ total: number; items: SupplierSettlement[] }>("/suppliers-ext/settlements"),
  });
  const contractsQ = useQuery({
    queryKey: ["suppliers-ext", "contracts"],
    queryFn: () => api.get<SupplierContract[]>("/suppliers-ext/contracts"),
  });
  const create = useCreateRecord("suppliers");

  const [query, setQuery] = useState("");
  const [type, setType] = useState("All");
  const [selected, setSelected] = useState<RecordDto | null>(null);

  const suppliers = suppliersQ.data?.items ?? [];
  const pos = posQ.data ?? [];
  const settlements = settlementsQ.data?.items ?? [];
  const contracts = contractsQ.data ?? [];

  const outstandingFor = useCallback(
    (supplierId: string) =>
      pos
        .filter((po) => po.supplierId === supplierId && po.status !== "Cancelled")
        .reduce((sum, po) => sum + Math.max(0, po.balance), 0),
    [pos],
  );

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return suppliers.filter((s) => {
      if (type !== "All" && supplierField(s, "type") !== type) return false;
      if (!term) return true;
      return (
        s.name.toLowerCase().includes(term) ||
        supplierField(s, "city").toLowerCase().includes(term) ||
        supplierField(s, "contact").toLowerCase().includes(term)
      );
    });
  }, [suppliers, query, type]);

  const totalOutstanding = pos
    .filter((po) => po.status !== "Cancelled")
    .reduce((sum, po) => sum + Math.max(0, po.balance), 0);
  const openPos = pos.filter((po) => po.status === "Pending" || po.status === "Partial").length;
  const activeSuppliers = suppliers.filter((s) => s.status.toLowerCase() === "active").length;

  const handleCreate = async (values: Record<string, string>) => {
    const name = (values["Supplier Name"] ?? "").trim();
    if (!name) {
      toast.error("Supplier name is required");
      return;
    }
    try {
      await create.mutateAsync({
        name,
        tab: "Suppliers",
        status: values["Status"]?.trim() || "Active",
        email: values["Email"]?.trim() ?? "",
        phone: values["Phone"]?.trim() ?? "",
        destination: values["City"]?.trim() ?? "",
        detail: values["Notes"]?.trim() ?? "",
        notes: values["Notes"]?.trim() ?? "",
        extra: {
          type: values["Type"] ?? "Other",
          contact: values["Contact Person"]?.trim() ?? "",
          gstin: values["GSTIN"]?.trim() ?? "",
          city: values["City"]?.trim() ?? "",
          creditTerms: values["Credit Terms"]?.trim() ?? "",
        },
      });
      toast.success(`${name} added`);
      void suppliersQ.refetch();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not add supplier");
    }
  };

  const settle = useMutation({
    mutationFn: ({ id, amount, method, referenceNo }: SettleInput) =>
      api.post(`/suppliers-ext/purchase-orders/${id}/settle`, {
        amount,
        method,
        ...(referenceNo ? { referenceNo } : {}),
      }),
    onSuccess: () => {
      toast.success("Payment recorded");
      void queryClient.invalidateQueries({ queryKey: ["suppliers-ext"] });
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Could not record payment"),
  });

  const loading = suppliersQ.isLoading || posQ.isLoading;

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <SearchBox placeholder="Search suppliers…" value={query} onChange={setQuery} />
        <FormDrawer
          trigger={
            <Button size="sm">
              <Plus className="h-4 w-4" />
              Add Supplier
            </Button>
          }
          title="Add Supplier"
          sections={SUPPLIER_FORM}
          submit="Add Supplier"
          onSubmit={handleCreate}
        />
      </div>

      {loading ? (
        <SkeletonTable rows={4} cols={5} />
      ) : suppliersQ.isError ? (
        <Card>
          <p className="text-sm text-muted-foreground">
            Supplier data is not available for this workspace yet.
          </p>
        </Card>
      ) : (
        <>
          <Stats>
            <Stat
              label="Suppliers"
              value={suppliers.length}
              sub={`${filtered.length} shown`}
              icon={<Users className="h-4 w-4" />}
            />
            <Stat
              label="Active"
              value={activeSuppliers}
              tone="green"
              icon={<TrendingUp className="h-4 w-4" />}
            />
            <Stat
              label="Open POs"
              value={openPos}
              tone="orange"
              icon={<FileText className="h-4 w-4" />}
            />
            <Stat
              label="Outstanding"
              value={inr(totalOutstanding)}
              tone="red"
              icon={<IndianRupee className="h-4 w-4" />}
            />
          </Stats>

          <div className="mb-3 flex flex-wrap gap-1.5">
            {["All", ...SUPPLIER_TYPES].map((t) => (
              <button
                key={t}
                onClick={() => setType(t)}
                className={cn(
                  "rounded-full border px-3 py-1 text-[11.5px] font-medium transition-colors",
                  type === t
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border text-muted-foreground hover:text-foreground",
                )}
              >
                {t}
              </button>
            ))}
          </div>

          <Card>
            {filtered.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                {suppliers.length === 0
                  ? "No suppliers yet. Use “Add Supplier” to create your first one."
                  : "No suppliers match this filter."}
              </p>
            ) : (
              <div className="divide-y divide-border/60">
                {filtered.map((s) => {
                  const due = outstandingFor(s.id);
                  const contactLine = [supplierField(s, "contact"), s.phone, s.email]
                    .filter(Boolean)
                    .join(" · ");
                  return (
                    <button
                      key={s.id}
                      onClick={() => setSelected(s)}
                      className="flex w-full items-center justify-between gap-3 py-2.5 text-left transition-colors hover:bg-accent/40"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-medium text-foreground">
                            {s.name}
                          </span>
                          {supplierField(s, "type") && (
                            <Pill tone="gray">{supplierField(s, "type")}</Pill>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {contactLine || "No contact on record"}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        {due > 0 && (
                          <span className="text-xs font-semibold text-destructive">
                            {inr(due)} due
                          </span>
                        )}
                        <StatusPill v={s.status} />
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </Card>
        </>
      )}

      <SupplierDetailSheet
        supplier={selected}
        pos={pos}
        settlements={settlements}
        contracts={contracts}
        onClose={() => setSelected(null)}
        onSettle={(variables) => settle.mutate(variables)}
        settling={settle.isPending}
      />
    </section>
  );
}

function SettlePoDialog({
  po,
  onSettle,
  settling,
}: {
  po: SupplierPo;
  onSettle: (input: SettleInput) => void;
  settling: boolean;
}) {
  const [open, setOpen] = useState(false);
  const balance = Math.max(0, po.balance);
  const [amount, setAmount] = useState(String(balance));
  const [method, setMethod] = useState("Bank transfer");
  const [referenceNo, setReferenceNo] = useState("");

  const parsed = Number(amount);
  const valid = Number.isFinite(parsed) && parsed > 0 && parsed <= balance + 0.01;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <CreditCard className="h-3.5 w-3.5" />
          Record payment
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Record payment — {po.reference}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <p className="text-xs text-muted-foreground">
            Outstanding {inr(balance)} of {inr(po.amount)}.
          </p>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">Amount (₹)</span>
            <input
              type="number"
              min={0}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className={panelInputCls}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">Method</span>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              className={panelInputCls}
            >
              {["Bank transfer", "UPI", "Cheque", "Cash", "Card"].map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">
              Reference no (optional)
            </span>
            <input
              value={referenceNo}
              onChange={(e) => setReferenceNo(e.target.value)}
              className={panelInputCls}
            />
          </label>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            disabled={!valid || settling}
            onClick={() => {
              onSettle({
                id: po.id,
                amount: parsed,
                method,
                ...(referenceNo.trim() ? { referenceNo: referenceNo.trim() } : {}),
              });
              setOpen(false);
            }}
          >
            Save payment
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function SupplierDetailSheet({
  supplier,
  pos,
  settlements,
  contracts,
  onClose,
  onSettle,
  settling,
}: {
  supplier: RecordDto | null;
  pos: SupplierPo[];
  settlements: SupplierSettlement[];
  contracts: SupplierContract[];
  onClose: () => void;
  onSettle: (input: SettleInput) => void;
  settling: boolean;
}) {
  const queryClient = useQueryClient();
  const supplierPos = supplier ? pos.filter((p) => p.supplierId === supplier.id) : [];
  const poIds = new Set(supplierPos.map((p) => p.id));
  const supplierSettlements = settlements.filter((s) => poIds.has(s.poId));
  const supplierContracts = supplier ? contracts.filter((c) => c.supplierId === supplier.id) : [];
  const outstanding = supplierPos.reduce((sum, p) => sum + Math.max(0, p.balance), 0);

  return (
    <Sheet
      open={Boolean(supplier)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
        {supplier && (
          <>
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2">
                {supplier.name}
                <StatusPill v={supplier.status} />
              </SheetTitle>
            </SheetHeader>

            <div className="mt-5 space-y-5">
              <Card>
                <DescriptionList
                  cols={2}
                  items={[
                    { label: "Type", value: supplierField(supplier, "type") || "—" },
                    { label: "Contact", value: supplierField(supplier, "contact") || "—" },
                    { label: "Phone", value: supplier.phone || "—" },
                    { label: "Email", value: supplier.email || "—" },
                    { label: "GSTIN", value: supplierField(supplier, "gstin") || "—" },
                    {
                      label: "City",
                      value: supplierField(supplier, "city") || supplier.destination || "—",
                    },
                    { label: "Credit terms", value: supplierField(supplier, "creditTerms") || "—" },
                    { label: "Outstanding", value: outstanding > 0 ? inr(outstanding) : "Settled" },
                  ]}
                />
              </Card>

              <Card
                title={`Purchase orders (${supplierPos.length})`}
                actions={outstanding > 0 ? <Pill tone="red">{inr(outstanding)} due</Pill> : null}
              >
                {supplierPos.length === 0 ? (
                  <p className="py-4 text-center text-sm text-muted-foreground">
                    No purchase orders raised for this supplier yet.
                  </p>
                ) : (
                  <div className="divide-y divide-border/60">
                    {supplierPos.map((po) => (
                      <div
                        key={po.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-foreground">
                              {po.reference}
                            </span>
                            <StatusPill v={po.status} />
                          </div>
                          <p className="mt-0.5 truncate text-xs text-muted-foreground">
                            {po.description || "—"}
                            {po.dueDate ? ` · due ${po.dueDate}` : ""}
                          </p>
                          <div className="mt-2 max-w-[220px]">
                            <Progress
                              value={Math.min(po.settled, po.amount)}
                              max={po.amount || 1}
                              tone="green"
                              showLabel
                            />
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-3">
                          <div className="text-right">
                            <p className="text-sm font-semibold text-foreground">
                              {inr(po.amount)}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              {inr(Math.max(0, po.balance))} balance
                            </p>
                          </div>
                          {po.balance > 0.01 && po.status !== "Cancelled" && (
                            <SettlePoDialog po={po} onSettle={onSettle} settling={settling} />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card title={`Payments / ledger (${supplierSettlements.length})`}>
                {supplierSettlements.length === 0 ? (
                  <p className="py-4 text-center text-sm text-muted-foreground">
                    No payments recorded yet.
                  </p>
                ) : (
                  <div className="divide-y divide-border/60">
                    {supplierSettlements.map((s, i) => (
                      <div
                        key={`${s.poId}-${i}`}
                        className="flex items-center justify-between gap-3 py-2 text-sm"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-foreground">{s.poReference}</p>
                          <p className="text-xs text-muted-foreground">
                            {s.method}
                            {s.referenceNo ? ` · ${s.referenceNo}` : ""} · {s.paidOn}
                          </p>
                        </div>
                        <span className="shrink-0 font-semibold text-success">{inr(s.amount)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card title={`Contracts (${supplierContracts.length})`}>
                {supplierContracts.length === 0 ? (
                  <p className="py-4 text-center text-sm text-muted-foreground">
                    No contracts on record.
                  </p>
                ) : (
                  <div className="divide-y divide-border/60">
                    {supplierContracts.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between gap-3 py-2 text-sm"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-foreground">
                            {c.reference} · {c.contractType}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {c.validFrom} → {c.validTo}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="font-semibold text-foreground">{inr(c.value)}</span>
                          <StatusPill v={c.status} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <div className="flex justify-end">
                <ConfirmDialog
                  trigger={
                    <Button size="sm" variant="outline" className="text-destructive">
                      <Trash2 className="h-3.5 w-3.5" />
                      Archive supplier
                    </Button>
                  }
                  title="Archive supplier?"
                  description={`${supplier.name} will be removed from your supplier list. Existing purchase orders and payments are kept.`}
                  confirmLabel="Archive"
                  onConfirm={async () => {
                    try {
                      await api.delete(`/workspace/suppliers/records/${supplier.id}`);
                      toast.success("Supplier archived");
                      void queryClient.invalidateQueries({ queryKey: ["workspace"] });
                      onClose();
                    } catch (error) {
                      toast.error(
                        error instanceof Error ? error.message : "Could not archive supplier",
                      );
                    }
                  }}
                />
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
