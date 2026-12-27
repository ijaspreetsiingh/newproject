import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState, useCallback, type ReactNode } from "react";
import {
  Building2, Car, Download, Eye, IndianRupee, MessageCircle,
  Pencil, Plane, Plus, QrCode, Share2, Ticket, Trash2, Users, Wallet, X,
  FileText, Bus, CheckCircle2, XCircle, Send, Ban, RefreshCcw,
} from "lucide-react";
import { toast } from "sonner";
import { askWhatsApp } from "@/components/crm/whatsapp-ask";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  Breadcrumbs,
  ConfirmDialog,
  DataTablePro,
  FormBody,
  FormDrawer,
  PageHeader,
  Pill,
  SearchBox,
  SkeletonStats,
  SkeletonTable,
  Stat,
  Stats,
  StatusPill,
  TabBar,
  Toolbar,
  meta,
  type ProCol,
  type Section,
} from "@/components/crm/kit";
import { DESTS, LEADS, inr, type Lead } from "@/lib/crm-data";
import { api } from "@/lib/api/client";
import { downloadCsv } from "@/lib/api/export";
import { useAllModuleRecords, useCreateRecord, useDeleteRecord, useUpdateRecord } from "@/lib/api/hooks";
import { extraNumber, extraString, numericId, formatDateTime, recordToLead } from "@/lib/api/adapters";
import { errorMessage } from "@/lib/api/auth";
import type { RecordDto } from "@/lib/api/types";

export const Route = createFileRoute("/vouchers")({
  validateSearch: (search: Record<string, unknown>): { booking?: string } => {
    const booking = typeof search["booking"] === "string" && search["booking"] ? search["booking"] : undefined;
    return booking ? { booking } : {};
  },
  head: () => meta("Vouchers", "Issue hotel and travel vouchers, record payments and settle balances."),
  component: Vouchers,
});

/* ---------- Types ---------- */
type VoucherType = "Hotel Voucher" | "Flight Ticket" | "Transfer Voucher" | "Activity Voucher" | "Full Package Voucher" | "Travel Voucher";
type VoucherStatus = "Draft" | "Issued" | "Sent" | "Used" | "Cancelled";

type VoucherRow = {
  id: number;
  recordId?: string;
  no: string;
  type: VoucherType;
  status: VoucherStatus;
  customer: string;
  contact: string;
  email: string;
  lead: string;
  property: string;
  dates: string;
  amount: number;
  balance: number;
  issued: string;
  cancelReason?: string;
  payments?: Array<{ amount: number; date: string; mode: string; reference: string }>;
  bookingId?: string;
  bookingReference?: string;
};

type VoucherBookingPreset = {
  recordId: string;
  reference: string;
  name: string;
  phone: string;
  email: string;
  destination: string;
  detail: string;
  date: string;
  amount: number;
};

const VOUCHER_TYPES: VoucherType[] = [
  "Hotel Voucher",
  "Flight Ticket",
  "Transfer Voucher",
  "Activity Voucher",
  "Full Package Voucher",
  "Travel Voucher",
];

const STATUS_FLOW: VoucherStatus[] = ["Draft", "Issued", "Sent", "Used", "Cancelled"];

const iconCls = "grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors";
const inputCls = "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";

/* ---------- Backend ↔ screen adapter ---------- */
function recordToVoucher(record: RecordDto): VoucherRow {
  const extra = record.extra ?? {};
  return {
    id: numericId(record.id),
    recordId: record.id,
    no: record.reference || `VCH-${record.id.slice(-4).toUpperCase()}`,
    type: (extraString(record, "voucherType", "Travel Voucher")) as VoucherType,
    status: (record.status as VoucherStatus) || "Draft",
    customer: record.name,
    contact: record.phone || "",
    email: record.email || "",
    lead: extraString(record, "leadName", record.name),
    property: record.detail || record.destination || "—",
    dates: extraString(record, "travelDates", record.date?.slice(0, 10) ?? "—"),
    amount: typeof record.amount === "number" ? record.amount : 0,
    balance: extraNumber(record, "balance", typeof record.amount === "number" ? record.amount : 0),
    issued: formatDateTime(record.createdAt),
    cancelReason: extraString(record, "cancelReason", undefined),
    payments: Array.isArray(extra["payments"]) ? (extra["payments"] as NonNullable<VoucherRow["payments"]>) : [],
    bookingId: extraString(record, "bookingId", undefined),
    bookingReference: extraString(record, "bookingReference", undefined),
  };
}

function voucherToInput(v: VoucherRow) {
  return {
    name: v.customer,
    detail: v.property,
    destination: v.property,
    email: v.email,
    phone: v.contact,
    amount: v.amount,
    currency: "INR",
    status: v.status,
    extra: {
      voucherType: v.type,
      leadName: v.lead,
      travelDates: v.dates,
      balance: v.balance,
      payments: v.payments ?? [],
      cancelReason: v.cancelReason ?? "",
      ...(v.bookingId ? { bookingId: v.bookingId } : {}),
      ...(v.bookingReference ? { bookingReference: v.bookingReference } : {}),
    },
  };
}

/* ---------- Type icon ---------- */
function VoucherTypeIcon({ type }: { type: VoucherType }) {
  if (type === "Hotel Voucher") return <Building2 className="h-4 w-4" />;
  if (type === "Flight Ticket") return <Plane className="h-4 w-4" />;
  if (type === "Transfer Voucher") return <Bus className="h-4 w-4" />;
  if (type === "Activity Voucher") return <FileText className="h-4 w-4" />;
  if (type === "Full Package Voucher") return <Ticket className="h-4 w-4" />;
  return <Car className="h-4 w-4" />;
}

/* ---------- Status pill color ---------- */
const STATUS_TONES: Record<VoucherStatus, string> = {
  Draft: "bg-muted text-muted-foreground",
  Issued: "bg-info-soft text-primary",
  Sent: "bg-violet-soft text-violet",
  Used: "bg-success-soft text-success",
  Cancelled: "bg-danger-soft text-destructive",
};

function VStatusPill({ v }: { v: VoucherStatus }) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold", STATUS_TONES[v])}>
      {v}
    </span>
  );
}

/* ---------- Create / Edit drawer ---------- */
const HEAD: Section[] = [
  {
    title: "Voucher Details",
    fields: [
      { label: "Voucher Type", type: "select", options: VOUCHER_TYPES, value: "Hotel Voucher" },
      { label: "Voucher Number", value: "" },
      { label: "Issue Date", type: "date", value: new Date().toISOString().slice(0, 10) },
      { label: "Status", type: "select", options: STATUS_FLOW, value: "Draft" },
    ],
  },
  {
    title: "Client Info",
    fields: [
      { label: "Client Name", required: true, value: "" },
      { label: "Email", type: "email", value: "" },
      { label: "Phone", value: "" },
    ],
  },
  {
    title: "Travel / Stay",
    fields: [
      { label: "Property / Service", value: "" },
      { label: "Destination", type: "select", options: DESTS, value: "Manali" },
      { label: "Travel / Stay From", type: "date", value: "" },
      { label: "Travel / Stay To", type: "date", value: "" },
    ],
  },
];

type VItem = { id: number; desc: string; qty: number; rate: number };

type VoucherClient = { id: number; name: string; phone: string; email: string; dest: string };

function VoucherDrawer({
  trigger, title, submit, nextNo, leads, customers, onCreate, bookingPreset,
}: {
  trigger: ReactNode;
  title: string;
  submit: string;
  nextNo: string;
  leads: Lead[];
  customers: VoucherClient[];
  onCreate: (row: Omit<VoucherRow, "id" | "recordId">) => void;
  bookingPreset?: VoucherBookingPreset | null;
}) {
  const [open, setOpen] = useState(false);
  const [source, setSource] = useState<"manual" | "lead" | "customer">("manual");
  const [selectedLeadId, setSelectedLeadId] = useState<number | "">("");
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | "">("");
  const [head, setHead] = useState<Record<string, string>>({ "Voucher Number": nextNo, Status: "Draft", "Voucher Type": "Hotel Voucher" });
  const [items, setItems] = useState<VItem[]>([{ id: 1, desc: "", qty: 1, rate: 0 }]);
  const [inclusions, setInclusions] = useState<string[]>([""]);
  const [terms, setTerms] = useState("Voucher valid for dates shown. Carry government photo ID. Cancellation per agency policy.");
  const [taxRate, setTaxRate] = useState(0);

  const subtotal = items.reduce((s, i) => s + i.qty * i.rate, 0);
  const tax = Math.round((subtotal * taxRate) / 100);
  const grand = subtotal + tax;

  const selectedLead = leads.find((l) => l.id === selectedLeadId) ?? null;
  const selectedCustomer = customers.find((c) => c.id === selectedCustomerId) ?? null;

  useEffect(() => {
    if (!bookingPreset) return;
    setOpen(true);
    setSource("manual");
    setHead((h) => ({
      ...h,
      "Client Name": bookingPreset.name,
      Email: bookingPreset.email,
      Phone: bookingPreset.phone,
      Destination: bookingPreset.destination || h["Destination"] || "Manali",
      "Property / Service": bookingPreset.detail || bookingPreset.destination || "",
      ...(bookingPreset.date && bookingPreset.date !== "—"
        ? { "Travel / Stay From": bookingPreset.date, "Travel / Stay To": bookingPreset.date }
        : {}),
    }));
    setItems([
      {
        id: 1,
        desc: bookingPreset.detail || `Trip to ${bookingPreset.destination || "destination"}`,
        qty: 1,
        rate: bookingPreset.amount || 0,
      },
    ]);
  }, [bookingPreset]);

  const applyLead = (lead: Lead | null) => {
    if (!lead) return;
    setHead((h) => ({
      ...h,
      "Client Name": lead.name,
      Email: lead.email,
      Phone: lead.phone,
      Destination: lead.dest && lead.dest !== "—" ? lead.dest : h["Destination"] ?? "Manali",
    }));
  };
  const applyCustomer = (c: VoucherClient | null) => {
    if (!c) return;
    setHead((h) => ({
      ...h,
      "Client Name": c.name,
      Email: c.email,
      Phone: c.phone,
      Destination: c.dest && c.dest !== "—" ? c.dest : h["Destination"] ?? "Manali",
    }));
  };

  const wire = (sections: Section[]) =>
    sections.map((s) => ({
      ...s,
      fields: s.fields.map((f) => ({
        ...f,
        value: head[f.label] ?? f.value ?? "",
        onChange: (v: string) => setHead((h) => ({ ...h, [f.label]: v })),
      })),
    }));

  const save = () => {
    const client = (head["Client Name"] ?? "").trim();
    if (!client) { toast.error("Client name is required"); return; }
    if (grand <= 0) { toast.error("Add at least one service item with a positive total"); return; }

    const from = head["Travel / Stay From"] ?? "";
    const to = head["Travel / Stay To"] ?? "";
    const fmtDate = (d: string) => {
      if (!d) return "—";
      const dt = new Date(`${d}T00:00:00`);
      return isNaN(dt.getTime()) ? d : dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
    };

    onCreate({
      no: (head["Voucher Number"] ?? "").trim() || nextNo,
      type: (head["Voucher Type"] ?? "Hotel Voucher") as VoucherType,
      status: (head["Status"] ?? "Draft") as VoucherStatus,
      customer: client,
      contact: head["Phone"] ?? "",
      email: head["Email"] ?? "",
      lead: selectedLead?.name ?? client,
      property: (head["Property / Service"] ?? "").trim() || (head["Destination"] ?? "Custom"),
      dates: `${fmtDate(from)} – ${fmtDate(to)}`,
      amount: grand,
      balance: grand,
      issued: fmtDate(head["Issue Date"] ?? ""),
      payments: [],
      ...(bookingPreset ? { bookingId: bookingPreset.recordId, bookingReference: bookingPreset.reference } : {}),
    });
    setOpen(false);
    setSource("manual");
    setSelectedLeadId("");
    setHead({ "Voucher Number": nextNo, Status: "Draft", "Voucher Type": "Hotel Voucher" });
    setItems([{ id: 1, desc: "", qty: 1, rate: 0 }]);
    setInclusions([""]);
    setTaxRate(0);
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="w-full overflow-y-auto sm:max-w-3xl">
        <SheetHeader><SheetTitle>{title}</SheetTitle></SheetHeader>
        <div className="mt-4 space-y-5">
          {/* Client source: pick existing lead or enter manually */}
          <div className="rounded-[16px] border border-border/70 bg-muted/25 p-4">
            <h4 className="mb-3 text-sm font-semibold">Client Source</h4>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant={source === "lead" ? "default" : "outline"}
                onClick={() => setSource("lead")}
              >
                <Users className="h-4 w-4" /> Select from Leads
              </Button>
              <Button
                size="sm"
                variant={source === "customer" ? "default" : "outline"}
                onClick={() => setSource("customer")}
              >
                <Users className="h-4 w-4" /> Select from Customers
              </Button>
              <Button
                size="sm"
                variant={source === "manual" ? "default" : "outline"}
                onClick={() => setSource("manual")}
              >
                <Pencil className="h-4 w-4" /> Enter Manually
              </Button>
            </div>
            {source === "lead" && (
              <div className="mt-3 space-y-2">
                <select
                  className={inputCls}
                  value={selectedLeadId}
                  onChange={(e) => {
                    const id = e.target.value === "" ? "" : Number(e.target.value);
                    setSelectedLeadId(id);
                    const lead = leads.find((l) => l.id === id) ?? null;
                    applyLead(lead);
                  }}
                >
                  <option value="">— Select a lead / customer —</option>
                  {leads.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name} · {l.dest} · {l.phone}
                    </option>
                  ))}
                </select>
                {selectedLead && (
                  <p className="text-xs text-muted-foreground">
                    Auto-filled {selectedLead.name} ({selectedLead.email}) from leads.
                  </p>
                )}
                {leads.length === 0 && (
                  <p className="text-xs text-muted-foreground">No leads found. Enter client details manually.</p>
                )}
              </div>
            )}
            {source === "customer" && (
              <div className="mt-3 space-y-2">
                <select
                  className={inputCls}
                  value={selectedCustomerId}
                  onChange={(e) => {
                    const id = e.target.value === "" ? "" : Number(e.target.value);
                    setSelectedCustomerId(id);
                    applyCustomer(customers.find((c) => c.id === id) ?? null);
                  }}
                >
                  <option value="">— Select a customer —</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} · {c.dest} · {c.phone}
                    </option>
                  ))}
                </select>
                {selectedCustomer && (
                  <p className="text-xs text-muted-foreground">
                    Auto-filled {selectedCustomer.name} ({selectedCustomer.email}) from customers.
                  </p>
                )}
                {customers.length === 0 && (
                  <p className="text-xs text-muted-foreground">No customers found. Enter client details manually.</p>
                )}
              </div>
            )}
          </div>

          <FormBody sections={wire(HEAD)} />

          {/* Line items */}
          <div className="rounded-[16px] border border-border/70 bg-muted/25 p-4">
            <h4 className="mb-3 text-sm font-semibold">Service Items</h4>
            <div className="space-y-2">
              {items.map((i) => (
                <div key={i.id} className="flex flex-wrap items-end gap-2">
                  <label className="min-w-[200px] flex-1">
                    <span className="mb-1 block text-xs font-medium text-muted-foreground">Description</span>
                    <input className={inputCls} value={i.desc} onChange={(e) => setItems((p) => p.map((x) => x.id === i.id ? { ...x, desc: e.target.value } : x))} placeholder="Service / vehicle / room type" />
                  </label>
                  <label className="w-16">
                    <span className="mb-1 block text-xs font-medium text-muted-foreground">Qty</span>
                    <input type="number" className={inputCls} value={i.qty} onChange={(e) => setItems((p) => p.map((x) => x.id === i.id ? { ...x, qty: Number(e.target.value) } : x))} />
                  </label>
                  <label className="w-28">
                    <span className="mb-1 block text-xs font-medium text-muted-foreground">Rate (₹)</span>
                    <input type="number" className={inputCls} value={i.rate} onChange={(e) => setItems((p) => p.map((x) => x.id === i.id ? { ...x, rate: Number(e.target.value) } : x))} />
                  </label>
                  <span className="pb-2 text-sm font-medium">{inr(i.qty * i.rate)}</span>
                  <button onClick={() => setItems((p) => p.filter((x) => x.id !== i.id))} disabled={items.length === 1} aria-label="Remove item" className={cn(iconCls, "mb-0.5 disabled:opacity-40")}><X className="h-3.5 w-3.5" /></button>
                </div>
              ))}
            </div>
            <Button variant="outline" size="sm" className="mt-3" onClick={() => setItems((p) => [...p, { id: (p.at(-1)?.id ?? 0) + 1, desc: "", qty: 1, rate: 0 }])}>
              <Plus className="h-4 w-4" /> Add Item
            </Button>
          </div>

          {/* Inclusions */}
          <div className="rounded-[16px] border border-border/70 bg-muted/25 p-4">
            <h4 className="mb-3 text-sm font-semibold">Package Inclusions</h4>
            <div className="space-y-2">
              {inclusions.map((inc, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="text-muted-foreground">•</span>
                  <input className={inputCls} value={inc} onChange={(e) => setInclusions((p) => p.map((x, i) => i === idx ? e.target.value : x))} placeholder="e.g. Breakfast included" />
                  <button onClick={() => setInclusions((p) => p.filter((_, i) => i !== idx))} aria-label="Remove inclusion" className={iconCls}><X className="h-3.5 w-3.5" /></button>
                </div>
              ))}
            </div>
            <Button variant="outline" size="sm" className="mt-3" onClick={() => setInclusions((p) => [...p, ""])}><Plus className="h-4 w-4" /> Add Inclusion</Button>
          </div>

          {/* Terms + Tax */}
          <div className="rounded-[16px] border border-border/70 bg-muted/25 p-4">
            <h4 className="mb-3 text-sm font-semibold">Terms & Summary</h4>
            <label className="mb-3 block max-w-48 text-xs font-medium text-muted-foreground">
              Tax rate (%)
              <input type="number" min="0" max="100" step="0.01" className={`${inputCls} mt-1`} value={taxRate} onChange={(e) => setTaxRate(Math.max(0, Math.min(100, Number(e.target.value) || 0)))} />
            </label>
            <textarea rows={2} className="w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]" value={terms} onChange={(e) => setTerms(e.target.value)} />
            <div className="mt-3 space-y-1 text-sm border-t pt-3">
              <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{inr(Math.round(subtotal))}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Tax @ {taxRate}%</span><span>{inr(tax)}</span></div>
              <div className="flex justify-between font-bold text-base pt-1 border-t"><span>Grand Total</span><span>{inr(Math.round(grand))}</span></div>
            </div>
          </div>
        </div>
        <div className="sticky bottom-0 mt-5 flex justify-end gap-2 border-t bg-card pt-3">
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={save}>{submit}</Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

/* ---------- Record Payment ---------- */
function RecordPaymentDrawer({ r, onSubmit, trigger }: { r: VoucherRow; trigger: ReactNode; onSubmit: (vals: Record<string, string>) => void }) {
  return (
    <FormDrawer
      title={`Record Payment — ${r.no}`}
      submit="Record Payment"
      trigger={trigger}
      onSubmit={onSubmit}
      sections={[{
        title: "Payment Details",
        fields: [
          { label: "Voucher", value: r.no },
          { label: "Balance Due", value: inr(r.balance) },
          { label: "Amount Received (₹)", type: "number", value: String(r.balance), required: true },
          { label: "Payment Date", type: "date", value: new Date().toISOString().slice(0, 10) },
          { label: "Payment Mode", type: "select", options: ["UPI", "Bank Transfer", "Cash", "Cheque", "Card"], value: "UPI" },
          { label: "Reference / UTR", value: "", required: true },
        ],
      }]}
    />
  );
}

/* ---------- Voucher Preview ---------- */
function VoucherPreviewDialog({ r, trigger }: { r: VoucherRow; trigger: ReactNode }) {
  return (
    <Dialog>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader><DialogTitle>Voucher Preview — {r.no}</DialogTitle></DialogHeader>
        <div className="mx-auto w-full max-w-[680px] rounded-lg border bg-white p-8 text-slate-800 shadow-sm">
          <div className="flex items-start justify-between border-b pb-4">
            <div>
              <p className="text-lg font-extrabold text-slate-900">TRAVL.JS TRAVELS</p>
              <p className="text-xs text-slate-500 flex items-center gap-1.5">
                <VoucherTypeIcon type={r.type} /> {r.type}
              </p>
            </div>
            <div className="text-right text-xs text-slate-500">
              <p className="font-bold text-slate-800">{r.no}</p>
              <p>Issued: {r.issued}</p>
              <p><VStatusPill v={r.status} /></p>
            </div>
          </div>

          <div className="mt-5 flex items-center gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-lg bg-slate-100">
              <VoucherTypeIcon type={r.type} />
            </div>
            <div>
              <p className="text-base font-bold text-slate-900">{r.property}</p>
              <p className="text-xs text-slate-500">{r.dates}</p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
            <p><span className="text-slate-500">Guest: </span><b>{r.customer}</b></p>
            <p><span className="text-slate-500">Contact: </span><b>{r.contact}</b></p>
            <p><span className="text-slate-500">Status: </span><b>{r.status}</b></p>
            <p><span className="text-slate-500">Lead: </span><b>{r.lead}</b></p>
          </div>

          <div className="mt-4 flex items-center justify-between border-t pt-3 text-sm">
            <p><span className="text-slate-500">Total: </span><b>{inr(r.amount)}</b></p>
            <p><span className="text-slate-500">Balance Due: </span><b className="text-rose-600">{inr(r.balance)}</b></p>
          </div>

          {r.cancelReason && (
            <div className="mt-3 rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              <span className="font-semibold">Cancellation reason: </span>{r.cancelReason}
            </div>
          )}

          <p className="mt-4 text-xs text-slate-400">
            Voucher valid for dates shown. Carry a government photo ID at check-in.
          </p>
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="outline" onClick={() => {
            if (!r.recordId) { toast.error("Save the voucher first to generate a PDF."); return; }
            void api.download(`/vouchers/pdf/${r.recordId}`, `${r.no}.pdf`)
              .then(() => toast.success("PDF downloaded"))
              .catch(() => toast.error("Could not download PDF"));
          }}>
            <Download className="h-4 w-4" /> Download PDF
          </Button>
          <Button onClick={(event) => askWhatsApp({
            name: r.customer,
            phone: r.contact,
            message: `Hello ${r.customer}, your ${r.type.toLowerCase()} ${r.no} for ${r.dates} is ready. Amount: ${inr(r.amount)}; balance due: ${inr(r.balance)}.`,
          }, event.currentTarget)}>
            <Share2 className="h-4 w-4" /> WhatsApp
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ---------- Cancel Dialog ---------- */
function CancelVoucherDialog({ r, onCancel, trigger }: { r: VoucherRow; trigger: ReactNode; onCancel: (reason: string) => void }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  return (
    <>
      <span onClick={() => setOpen(true)}>{trigger}</span>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-foreground/40 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="relative w-full max-w-sm rounded-[20px] border border-border/80 bg-card p-5 shadow-[0_30px_70px_-20px_rgba(0,0,0,0.4)]">
            <h2 className="mb-1 text-base font-semibold">Cancel Voucher {r.no}</h2>
            <p className="mb-3 text-xs text-muted-foreground">Provide a reason for cancellation. This is recorded for audit purposes.</p>
            <textarea
              rows={3}
              className="w-full rounded-[10px] border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary focus:ring-[3.5px] focus:ring-primary/15"
              placeholder="e.g. Customer requested cancellation"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
            <div className="mt-3 flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setOpen(false)}>Back</Button>
              <Button size="sm" variant="destructive" onClick={() => { if (!reason.trim()) { toast.error("Enter a cancellation reason"); return; } onCancel(reason.trim()); setOpen(false); setReason(""); }}>
                <Ban className="h-3.5 w-3.5" /> Cancel Voucher
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/* ---------- Main component ---------- */
function Vouchers() {
  const navigate = useNavigate();
  const search = Route.useSearch();
  /* The header totals, the next voucher number and the tab counts describe the
   * whole voucher book, so this screen loads every page instead of the first
   * 500 rows (and warns if the workspace is larger than it loads). */
  const vouchersQuery = useAllModuleRecords("vouchers");
  const bookingsQuery = useAllModuleRecords("bookings");
  // Voucher pickers must offer every lead and customer, not the first 500.
  const leadsQuery = useAllModuleRecords("leads");
  const customersQuery = useAllModuleRecords("customers");
  const createVoucher = useCreateRecord("vouchers");
  const updateVoucher = useUpdateRecord("vouchers");
  const deleteVoucher = useDeleteRecord("vouchers");

  const items = useMemo<VoucherRow[]>(
    () => (vouchersQuery.data?.items ?? []).map(recordToVoucher),
    [vouchersQuery.data],
  );

  const leads = useMemo<Lead[]>(
    () =>
      (leadsQuery.data?.items ?? [])
        .map(recordToLead)
        .filter((lead) => lead.status !== "Lost"),
    [leadsQuery.data],
  );
  const customers = useMemo<VoucherClient[]>(
    () =>
      (customersQuery.data?.items ?? []).map((r) => ({
        id: numericId(r.id),
        name: r.name,
        phone: r.phone,
        email: r.email,
        dest: r.destination || "—",
      })),
    [customersQuery.data],
  );

  const [tab, setTab] = useState<VoucherType | "All">("All");
  const [q, setQ] = useState("");

  const bookingPreset = useMemo<VoucherBookingPreset | null>(() => {
    if (!search.booking) return null;
    const booking = (bookingsQuery.data?.items ?? []).find(
      (row) => row.id === search.booking || row.reference === search.booking,
    );
    if (!booking) return null;
    return {
      recordId: booking.id,
      reference: booking.reference || booking.id,
      name: booking.name,
      phone: booking.phone || "",
      email: booking.email || "",
      destination: booking.destination || "",
      detail: booking.detail || "",
      date: booking.date?.slice(0, 10) || "",
      amount: typeof booking.amount === "number" ? booking.amount : 0,
    };
  }, [search.booking, bookingsQuery.data]);

  useEffect(() => {
    if (!search.booking || bookingsQuery.isLoading || bookingsQuery.isFetching || vouchersQuery.isLoading || vouchersQuery.isFetching) return;
    const booking = (bookingsQuery.data?.items ?? []).find(
      (row) => row.id === search.booking || row.reference === search.booking,
    );
    if (!booking) {
      toast.error("Booking not found or was deleted");
      void navigate({ to: "/vouchers", search: {}, replace: true });
      return;
    }
    const existing = items.find(
      (voucher) =>
        voucher.bookingId === booking.id ||
        voucher.bookingReference === (booking.reference || booking.id),
    );
    if (existing) {
      toast.info(`Voucher ${existing.no} is already linked to this booking`);
      setQ(existing.no);
      void navigate({ to: "/vouchers", search: {}, replace: true });
    }
  }, [search.booking, bookingsQuery.isLoading, bookingsQuery.isFetching, bookingsQuery.data, vouchersQuery.isLoading, vouchersQuery.isFetching, items, navigate]);

  const filtered = items.filter((r) =>
    (tab === "All" || r.type === tab) &&
    (!q || (r.no + r.customer + r.property + r.type).toLowerCase().includes(q.toLowerCase())),
  );

  const totalValue = items.reduce((s, r) => s + r.amount, 0);
  const totalDue = items.reduce((s, r) => s + r.balance, 0);
  const uniqueClients = new Set(items.map((r) => r.customer)).size;
  const issued = items.filter((r) => r.status !== "Draft" && r.status !== "Cancelled").length;

  const nextNo = useMemo(() => {
    const nums = items.map((r) => Number(r.no.replace(/\D/g, "")) || 0);
    return `VCH-${String(Math.max(0, ...nums) + 1).padStart(4, "0")}`;
  }, [items]);

  const saveVoucher = useCallback(async (row: Omit<VoucherRow, "id" | "recordId">) => {
    try {
      await createVoucher.mutateAsync(voucherToInput({ id: 0, ...row }));
      toast.success(`Voucher ${row.no} created`);
    } catch (e) { toast.error(errorMessage(e)); }
  }, [createVoucher]);

  const updateStatus = useCallback(async (row: VoucherRow, status: VoucherStatus, extra?: Partial<VoucherRow>) => {
    if (!row.recordId) return;
    try {
      await updateVoucher.mutateAsync({ id: row.recordId, input: { status, extra: { ...voucherToInput({ ...row, ...extra, status }).extra } } });
      toast.success(`Voucher ${row.no} → ${status}`);
    } catch (e) { toast.error(errorMessage(e)); }
  }, [updateVoucher]);

  const recordPayment = useCallback(async (row: VoucherRow, values: Record<string, string>) => {
    const received = Number(values["Amount Received (₹)"] ?? 0);
    if (!Number.isFinite(received) || received <= 0) { toast.error("Enter a valid amount"); return; }
    if (received > row.balance + 0.01) { toast.error(`Amount exceeds balance of ${inr(row.balance)}`); return; }
    const mode = values["Payment Mode"] ?? "";
    const reference = (values["Reference / UTR"] ?? "").trim();
    if (!mode || !reference) { toast.error("Enter payment mode and reference"); return; }
    if (!row.recordId) { toast.error("Voucher not yet saved to backend"); return; }
    try {
      await api.post("/payments", {
        module: "vouchers",
        reference: row.no,
        amount: received,
        currency: "INR",
        method: mode,
        referenceNo: reference,
        paidOn: values["Payment Date"] || new Date().toISOString().slice(0, 10),
        note: `Voucher ${row.no}`,
      });
      const newBalance = Math.max(0, row.balance - received);
      await updateVoucher.mutateAsync({
        id: row.recordId,
        input: {
          extra: {
            ...voucherToInput(row).extra,
            balance: newBalance,
            payments: [...(row.payments ?? []), { amount: received, date: values["Payment Date"] || new Date().toISOString().slice(0, 10), mode, reference }],
          },
        },
      });
      toast.success(`${inr(received)} payment recorded for ${row.no}`);
    } catch (e) { toast.error(errorMessage(e)); }
  }, [updateVoucher]);

  const cols: ProCol<VoucherRow>[] = [
    {
      key: "info",
      label: "Voucher",
      sortValue: (r) => r.no,
      render: (r) => (
        <div className="flex items-center gap-2">
          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-[9px] border border-border/70 bg-muted text-muted-foreground">
            <VoucherTypeIcon type={r.type} />
          </div>
          <div>
            <p className="font-semibold text-primary">{r.no}</p>
            <p className="text-xs text-muted-foreground">{r.type}</p>
          </div>
        </div>
      ),
    },
    { key: "status", label: "Status", render: (r) => <VStatusPill v={r.status} />, sortValue: (r) => r.status },
    {
      key: "customer",
      label: "Customer",
      render: (r) => (
        <div>
          <p className="font-medium">{r.customer}</p>
          <p className="text-xs text-muted-foreground">{r.contact}</p>
        </div>
      ),
      sortValue: (r) => r.customer,
    },
    { key: "property", label: "Property / Service", render: (r) => <span className="text-xs">{r.property}</span>, sortValue: (r) => r.property },
    { key: "dates", label: "Dates", render: (r) => <span className="text-xs text-muted-foreground">{r.dates}</span> },
    { key: "amount", label: "Amount", align: "right", render: (r) => <span className="font-semibold">{inr(r.amount)}</span>, sortValue: (r) => r.amount },
    {
      key: "balance",
      label: "Balance Due",
      align: "right",
      render: (r) => (
        <span className={cn("font-medium", r.balance > 0 ? "text-destructive" : "text-success")}>
          {r.status === "Cancelled" ? <span className="text-muted-foreground line-through">{inr(r.amount)}</span> : inr(r.balance)}
        </span>
      ),
      sortValue: (r) => r.balance,
    },
    {
      key: "act",
      label: "",
      hideable: false,
      render: (r) => (
        <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
          <VoucherPreviewDialog r={r} trigger={<button className={iconCls} title="Preview / PDF" aria-label="Preview voucher"><Eye className="h-3.5 w-3.5" /></button>} />

          {/* Send email */}
          {r.email && r.status !== "Cancelled" && (
            <button
              className={iconCls}
              title="Email to customer"
              aria-label="Email voucher to customer"
              onClick={() => {
                void api.post(`/vouchers/${r.recordId}/send`, { to: r.email })
                  .then(() => { toast.success(`Voucher emailed to ${r.email}`); void updateStatus(r, "Sent"); })
                  .catch(() => toast.error("Could not send email"));
              }}
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          )}

          {/* WhatsApp */}
          <button
            className={iconCls}
            title="Share on WhatsApp"
            aria-label="Share voucher on WhatsApp"
            onClick={(event) => askWhatsApp({
              name: r.customer,
              phone: r.contact,
              message: `Hello ${r.customer}, your ${r.type.toLowerCase()} ${r.no} for ${r.dates} is ready. Total: ${inr(r.amount)}; balance: ${inr(r.balance)}.`,
            }, event.currentTarget)}
          >
            <MessageCircle className="h-3.5 w-3.5" />
          </button>

          {/* Record payment */}
          {r.balance > 0 && r.status !== "Cancelled" && (
            <RecordPaymentDrawer
              r={r}
              onSubmit={(vals) => void recordPayment(r, vals)}
              trigger={<button className={iconCls} title="Record Payment" aria-label="Record payment"><Wallet className="h-3.5 w-3.5" /></button>}
            />
          )}

          {/* Issue */}
          {r.status === "Draft" && (
            <button className={cn(iconCls, "text-primary hover:bg-info-soft")} title="Issue voucher" aria-label="Issue voucher" onClick={() => void updateStatus(r, "Issued")}>
              <CheckCircle2 className="h-3.5 w-3.5" />
            </button>
          )}

          {/* Cancel */}
          {r.status !== "Cancelled" && r.status !== "Used" && (
            <CancelVoucherDialog
              r={r}
              onCancel={(reason) => void updateStatus(r, "Cancelled", { cancelReason: reason })}
              trigger={<button className={cn(iconCls, "text-destructive hover:bg-danger-soft")} title="Cancel voucher" aria-label="Cancel voucher"><Ban className="h-3.5 w-3.5" /></button>}
            />
          )}

          {/* Delete */}
          <ConfirmDialog
            trigger={<button className={cn(iconCls, "text-destructive hover:bg-danger-soft")} title="Delete" aria-label="Delete voucher"><Trash2 className="h-3.5 w-3.5" /></button>}
            title="Delete voucher?"
            description={`${r.no} will be permanently removed.`}
            confirmLabel="Delete"
            onConfirm={async () => {
              if (!r.recordId) return;
              await deleteVoucher.mutateAsync(r.recordId);
              toast.success(`Voucher ${r.no} deleted`);
            }}
          />
        </div>
      ),
    },
  ];

  const TABS: Array<VoucherType | "All"> = ["All", ...VOUCHER_TYPES];

  return (
    <div>
      <Breadcrumbs items={[{ label: "Trips" }, { label: "Vouchers" }]} />

      <PageHeader
        title="Vouchers"
        subtitle="Issue hotel, flight, transfer, activity and package vouchers. Track payments and balances."
        tutorials={[
          { title: "Create a voucher", body: "Click 'Create Voucher', fill client details, add service items, then click Create. Status starts at Draft." },
          { title: "Issue & send", body: "Once ready, click the ✓ icon to mark as Issued, then use the envelope icon to email it or WhatsApp to share." },
          { title: "Record a payment", body: "Click the wallet icon on any voucher to record customer payments. The balance updates automatically." },
          { title: "Cancel a voucher", body: "Click the ✕ icon, provide a reason, and confirm. Cancelled vouchers are kept for audit." },
          { title: "Download PDF", body: "Open the preview (eye icon) and click Download PDF to get a print-ready voucher." },
        ]}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if (!filtered.length) { toast.error("No vouchers to export"); return; }
                downloadCsv(
                  "vouchers.csv",
                  [
                    { key: "no", label: "Voucher No" },
                    { key: "type", label: "Type" },
                    { key: "status", label: "Status" },
                    { key: "customer", label: "Customer" },
                    { key: "contact", label: "Phone" },
                    { key: "email", label: "Email" },
                    { key: "property", label: "Property / Service" },
                    { key: "dates", label: "Travel Dates" },
                    { key: "amount", label: "Amount" },
                    { key: "balance", label: "Balance Due" },
                    { key: "issued", label: "Issued On" },
                  ],
                  filtered,
                );
                toast.success(`${filtered.length} vouchers exported`);
              }}
            >
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
          <VoucherDrawer
            title="Create Voucher"
            submit="Create Voucher"
            nextNo={nextNo}
            leads={leads}
            customers={customers}
            bookingPreset={bookingPreset}
            onCreate={(row) => void saveVoucher(row)}
            trigger={<Button size="sm"><Plus className="h-4 w-4" /> Create Voucher</Button>}
          />
          </>
        }
      />

      {vouchersQuery.isLoading ? (
        <SkeletonStats count={4} />
      ) : (
        <Stats cols={4}>
          <Stat label="Total Vouchers" value={items.length} icon={<Ticket className="h-5 w-5" />} tone="blue" />
          <Stat label="Active Clients" value={uniqueClients} tone="violet" icon={<Users className="h-5 w-5" />} />
          <Stat label="Voucher Value" value={inr(totalValue)} tone="green" icon={<IndianRupee className="h-5 w-5" />} />
          <Stat label="Balance Due" value={inr(totalDue)} tone="red" icon={<Wallet className="h-5 w-5" />} />
        </Stats>
      )}

      {/* Type tabs */}
      <div className="mb-4 overflow-x-auto rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="border-b border-border/60 px-3 py-2">
          <div className="flex flex-wrap gap-1">
            {TABS.map((t) => {
              const count = t === "All" ? items.length : items.filter((r) => r.type === t).length;
              return (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  aria-pressed={tab === t}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors min-h-[36px]",
                    tab === t ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  {t} ({count})
                </button>
              );
            })}
          </div>
        </div>
        <Toolbar flush>
          <SearchBox placeholder="Search by voucher no, client or property..." value={q} onChange={setQ} />
        </Toolbar>
      </div>

      {vouchersQuery.isLoading ? (
        <SkeletonTable rows={5} cols={6} />
      ) : (
        <DataTablePro<VoucherRow>
          cols={cols}
          rows={filtered}
          getRowId={(r) => r.id}
          selectable={false}
          label="vouchers"
          empty="No vouchers match your filters."
        />
      )}
    </div>
  );
}
