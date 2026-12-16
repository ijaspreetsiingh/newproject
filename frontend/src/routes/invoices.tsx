import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState, useEffect, type ReactNode } from "react";
import {
  BadgeCheck,
  Clock,
  Download,
  Eye,
  FileText,
  IndianRupee,
  MessageCircle,
  Pencil,
  Plus,
  QrCode,
  Receipt,
  RefreshCw,
  RotateCcw,
  Save,
  Send,
  Share2,
  TrendingDown,
  TrendingUp,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { askWhatsApp } from "@/components/crm/whatsapp-ask";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  Avatar,
  Card,
  DataTablePro,
  DescriptionList,
  FilterBar,
  FormBody,
  NativeSelect,
  PageHeader,
  Pill,
  Progress,
  SearchBox,
  SegmentedControl,
  Stat,
  Stats,
  StatusPill,
  TabBar,
  Timeline,
  meta,
  type ProCol,
  type Section,
  type TimelineItem,
} from "@/components/crm/kit";
import { SendChoice } from "@/components/crm/send-choice";
import { inr } from "@/lib/crm-data";
import { useStaffOptions } from "@/lib/staff";
import {
  useApplyCreditNote,
  useCancelCreditNote,
  useCreateCreditNote,
  useCreateRecord,
  useCreditNotes,
  useCurrentOrganization,
  useEInvoiceStatus,
  useFinanceTaxSummary,
  useGenerateEInvoice,
  useAllModuleRecords,
  useModuleRecords,
  usePaymentLedger,
  useRecordPayment,
  useUpdateRecord,
} from "@/lib/api/hooks";
import { api } from "@/lib/api/client";
import type { TaxSummaryLine } from "@/lib/api/hooks";
import { downloadCsv } from "@/lib/api/export";
import { extraNumber, formatDate, numericId } from "@/lib/api/adapters";
import type { RecordDto, RecordInput } from "@/lib/api/types";

export const Route = createFileRoute("/invoices")({
  head: () =>
    meta(
      "Invoices",
      "GST-compliant invoices with IGST/CGST split, A4 preview, payment recording and aging report.",
    ),
  component: Invoices,
});

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */
type InvStatus = "Pending" | "Paid" | "Overdue" | "Cancelled" | "Partial";
type PayMode = "UPI" | "Bank Transfer" | "Cash" | "Cheque" | "Card";
type TaxMode = "igst" | "cgst";

type LineItem = {
  id: number;
  desc: string;
  hsn: string;
  qty: number;
  unit: string;
  rate: number;
  disc: number;
  tax: number;
};
type Payment = { id: number; amount: number; mode: PayMode; ref: string; date: string; by: string };

type Invoice = {
  id: number;
  backendId?: string;
  no: string;
  date: string;
  due: string;
  dueISO: string;
  subject: string;
  client: string;
  company: string;
  phone: string;
  email: string;
  gstin: string;
  address: string;
  salesperson: string;
  status: InvStatus;
  items: LineItem[];
  taxMode: TaxMode;
  payments: Payment[];
  /** Net amount the backend ledger has on record. Authoritative when present. */
  received?: number;
  /** Backend GST working paper figures for this reference. Authoritative when present. */
  gst?: { taxable: number; tax: number; total: number; rate: number };
  notes: string;
  activity: TimelineItem[];
  /** Booking record id this invoice was created from, if any. */
  sourceBookingId?: string;
  /** Booking reference number (e.g. BK-1234) for display. */
  sourceBookingRef?: string;
  /** Quotation record id this invoice traces back to, if any. */
  sourceQuotationId?: string;
  /** Quotation number (e.g. QT-1234) for display. */
  sourceQuotationNo?: string;
};

/* ------------------------------------------------------------------ */
/* Seed data                                                           */
/* ------------------------------------------------------------------ */
const BASE_ITEMS: Omit<LineItem, "id">[] = [
  {
    desc: "Tour Package — Hotel & Meals",
    hsn: "996311",
    qty: 1,
    unit: "Package",
    rate: 0,
    disc: 0,
    tax: 5,
  },
  {
    desc: "Airport Transfers — Private Vehicle",
    hsn: "996412",
    qty: 2,
    unit: "Trip",
    rate: 2500,
    disc: 0,
    tax: 5,
  },
  {
    desc: "Sightseeing & Activity Permits",
    hsn: "998551",
    qty: 1,
    unit: "Pax",
    rate: 4500,
    disc: 10,
    tax: 18,
  },
  {
    desc: "Travel Insurance (per traveller)",
    hsn: "997133",
    qty: 2,
    unit: "Pax",
    rate: 980,
    disc: 0,
    tax: 18,
  },
];

function recordToInvoice(record: RecordDto, gstByRef?: Map<string, TaxSummaryLine>): Invoice {
  const extra = record.extra ?? {};
  const rawItems = Array.isArray(extra["items"])
    ? (extra["items"] as Array<Record<string, unknown>>)
    : [];
  /*
   * Line ids address a row while it is being edited, so they must be unique.
   * Older records stored an explicit id on some rows and none on others, which
   * made a stored `id: 8` collide with the eighth row's positional 8 — React
   * then dropped or duplicated a line. Claim an id and skip past anything
   * already taken.
   */
  const usedItemIds = new Set<number>();
  const items: LineItem[] = rawItems.map((item, index) => {
    const stored = typeof item["id"] === "number" ? (item["id"] as number) : index + 1;
    let id = stored;
    while (usedItemIds.has(id)) id += 1;
    usedItemIds.add(id);
    return {
      id,
      desc: String(item["desc"] ?? item["description"] ?? "Travel service"),
      hsn: String(item["hsn"] ?? ""),
      qty: Number(item["qty"] ?? 1),
      unit: String(item["unit"] ?? "Nos"),
      rate: Number(item["rate"] ?? 0),
      disc: Number(item["disc"] ?? item["discount"] ?? 0),
      tax: Number(item["tax"] ?? 0),
    };
  });
  const rawPayments = Array.isArray(extra["payments"]) ? (extra["payments"] as Payment[]) : [];
  const status = ["Pending", "Paid", "Overdue", "Cancelled", "Partial"].includes(record.status)
    ? (record.status as InvStatus)
    : "Pending";
  const dueISO = typeof extra["dueISO"] === "string" ? extra["dueISO"] : record.date.slice(0, 10);
  const gstLine = gstByRef?.get(record.reference ?? "");
  return {
    id: numericId(record.id),
    backendId: record.id,
    no: record.reference || `INV-${record.id.slice(-6)}`,
    date: formatDate(record.date),
    due: formatDate(dueISO),
    dueISO,
    subject: record.detail || record.name,
    client: record.name,
    company: typeof extra["company"] === "string" ? extra["company"] : "Individual Booking",
    phone: record.phone,
    email: record.email,
    gstin: String(extra["gstin"] ?? ""),
    address: String(extra["address"] ?? ""),
    salesperson: record.owner || "Unassigned",
    status,
    items,
    taxMode: extra["taxMode"] === "igst" ? "igst" : "cgst",
    payments: rawPayments,
    ...(typeof extra["received"] === "number" ? { received: extra["received"] as number } : {}),
    ...(gstLine
      ? { gst: { taxable: gstLine.taxable, tax: gstLine.tax, total: gstLine.total, rate: gstLine.rate } }
      : {}),
    notes: record.notes,
    activity: [],
    ...(typeof extra["sourceBookingId"] === "string" && extra["sourceBookingId"]
      ? { sourceBookingId: extra["sourceBookingId"] as string }
      : {}),
    ...(typeof extra["sourceBookingRef"] === "string" && extra["sourceBookingRef"]
      ? { sourceBookingRef: extra["sourceBookingRef"] as string }
      : {}),
    ...(typeof extra["sourceQuotationId"] === "string" && extra["sourceQuotationId"]
      ? { sourceQuotationId: extra["sourceQuotationId"] as string }
      : {}),
    ...(typeof extra["quotationNumber"] === "string" && extra["quotationNumber"]
      ? { sourceQuotationNo: extra["quotationNumber"] as string }
      : {}),
  };
}

/*
 * A record id is a string, so the numeric row id is a hash that two invoices
 * can share — especially when both ids end in the same digit. React then reuses
 * one row for both (a row disappears and the other opens twice), so hand out
 * unique ids for this table.
 */
function uniqueInvoiceIds(rows: Invoice[]): Invoice[] {
  const used = new Set<number>();
  return rows.map((row) => {
    let id = row.id;
    while (used.has(id)) id += 1;
    used.add(id);
    return id === row.id ? row : { ...row, id };
  });
}

function invoiceToRecordInput(invoice: Invoice): RecordInput {
  return {
    name: invoice.client,
    ...(invoice.no === "INV-DRAFT" ? {} : { reference: invoice.no }),
    detail: invoice.subject,
    destination: "",
    owner: invoice.salesperson,
    date: invoice.date,
    amount: totals(invoice.items).total,
    status: invoice.status,
    email: invoice.email,
    phone: invoice.phone,
    notes: invoice.notes,
    extra: {
      company: invoice.company,
      due: invoice.due,
      dueISO: invoice.dueISO,
      gstin: invoice.gstin,
      address: invoice.address,
      items: invoice.items,
      quoteItems: invoice.items.map((item) => ({
        label: item.desc,
        hsn: item.hsn,
        qty: item.qty,
        rate: lineNet(item) / Math.max(item.qty, 1),
        gstRate: item.tax,
      })),
      taxMode: invoice.taxMode,
      payments: invoice.payments,
    },
  };
}

/* ------------------------------------------------------------------ */
/* Financial engine                                                    */
/* ------------------------------------------------------------------ */
const lineGross = (it: LineItem) => it.qty * it.rate;
const lineNet = (it: LineItem) => lineGross(it) * (1 - it.disc / 100);

function totals(items: LineItem[]) {
  const subtotal = items.reduce((s, i) => s + lineGross(i), 0);
  const disc = items.reduce((s, i) => s + (lineGross(i) * i.disc) / 100, 0);
  const taxable = subtotal - disc;
  const tax = items.reduce((s, i) => s + (lineNet(i) * i.tax) / 100, 0);
  const total = Math.round(taxable + tax);
  return { subtotal, disc, taxable, tax, total };
}

function collected(inv: Invoice) {
  // The backend ledger's net is authoritative; the local payments array is the fallback.
  return inv.received ?? inv.payments.reduce((s, p) => s + p.amount, 0);
}

/** The invoice's payable total — the backend GST working paper wins when it has a line. */
function invoiceTotalOf(inv: Invoice) {
  return inv.gst?.total ?? totals(inv.items).total;
}

function balance(inv: Invoice) {
  return invoiceTotalOf(inv) - collected(inv);
}

/* ------------------------------------------------------------------ */
/* Aging buckets                                                       */
/* ------------------------------------------------------------------ */
const AGE_COLS = ["0–30 days", "31–60 days", "61–90 days", "90+ days"];
function ageBucket(inv: Invoice): string {
  const diff = Math.floor((Date.now() - new Date(inv.dueISO).getTime()) / (1000 * 60 * 60 * 24));
  if (diff <= 0) return AGE_COLS[0]!;
  if (diff <= 30) return AGE_COLS[0]!;
  if (diff <= 60) return AGE_COLS[1]!;
  if (diff <= 90) return AGE_COLS[2]!;
  return AGE_COLS[3]!;
}

/* ------------------------------------------------------------------ */
/* QR placeholder                                                      */
/* ------------------------------------------------------------------ */
function QrPlaceholder({ size = 80 }: { size?: number }) {
  const on = new Set([
    0, 1, 2, 3, 4, 5, 6, 8, 13, 14, 16, 20, 21, 24, 26, 27, 28, 31, 32, 34, 40, 41, 42, 43, 44, 45,
    46, 48, 10, 11, 18, 25, 30, 36,
  ]);
  return (
    <div
      className="grid shrink-0 grid-cols-7 gap-[2px] rounded border bg-white p-1.5"
      style={{ width: size, height: size }}
    >
      {Array.from({ length: 49 }, (_, i) => (
        <span
          key={i}
          className={cn("rounded-[1px]", on.has(i) ? "bg-slate-800" : "bg-slate-100")}
        />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* A4 invoice document                                                 */
/* ------------------------------------------------------------------ */
function InvoiceDocument({ inv }: { inv: Invoice }) {
  const organizationQuery = useCurrentOrganization();
  const banksQuery = useQuery({
    queryKey: ["organization", "bank-accounts"],
    queryFn: () =>
      api.get<
        Array<{ id: string; name: string; accountNumber: string; ifsc: string; branch: string }>
      >("/organizations/current/bank-accounts"),
  });
  const organization = organizationQuery.data ?? {};
  const companyName = String(
    organization["legalName"] || organization["name"] || "Company profile not set",
  );
  const companyAddress = String(organization["address"] ?? "");
  const companyGstin = String(organization["gstin"] ?? "");
  const companyPhone = String(organization["phone"] ?? "");
  const companyEmail = String(organization["supportEmail"] ?? "");
  const bank = banksQuery.data?.[0];
  const t = totals(inv.items);
  const paid = collected(inv);
  const bal = t.total - paid;
  const taxLabel = inv.taxMode === "igst" ? "IGST" : "CGST + SGST";

  return (
    <div className="mx-auto w-full max-w-[720px] rounded-lg border bg-white p-7 text-slate-800 shadow-sm text-[12px]">
      {/* Header */}
      <div className="flex items-start justify-between border-b-2 border-slate-800 pb-4">
        <div className="flex items-start gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-lg bg-slate-900 text-sm font-black text-white">
            {companyName.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <p className="text-base font-extrabold uppercase tracking-tight text-slate-900">
              {companyName}
            </p>
            {companyAddress && <p className="text-slate-500">{companyAddress}</p>}
            <p className="text-slate-500">
              {[companyGstin ? `GSTIN: ${companyGstin}` : "", companyPhone, companyEmail]
                .filter(Boolean)
                .join(" · ") || "Complete the company profile to show tax and contact details."}
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-xl font-black tracking-wide text-slate-900">TAX INVOICE</p>
          <p className="text-slate-500">No: {inv.no}</p>
          <p className="text-slate-500">Date: {inv.date}</p>
          <p className="text-slate-500">Due: {inv.due}</p>
          <div className="mt-1 inline-flex rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-700">
            {inv.taxMode === "igst" ? "Interstate (IGST)" : "Intrastate (CGST+SGST)"}
          </div>
        </div>
      </div>

      {/* Client + company */}
      <div className="mt-4 grid grid-cols-2 gap-4">
        <div>
          <p className="font-semibold uppercase tracking-wide text-slate-400 text-[10px]">
            Bill To
          </p>
          <p className="mt-1 font-bold text-slate-900">{inv.client}</p>
          <p className="text-slate-500">{inv.company}</p>
          {inv.gstin && <p className="text-slate-500">GSTIN: {inv.gstin}</p>}
          <p className="text-slate-500">{inv.phone}</p>
          <p className="text-slate-500">{inv.email}</p>
          <p className="text-slate-500">{inv.address}</p>
        </div>
        <div className="text-right">
          <p className="font-semibold uppercase tracking-wide text-slate-400 text-[10px]">
            Subject
          </p>
          <p className="mt-1 font-semibold text-slate-700">{inv.subject}</p>
          <p className="text-slate-500 mt-1">Salesperson: {inv.salesperson}</p>
        </div>
      </div>

      {/* Line items */}
      <table className="mt-5 w-full border-collapse">
        <thead>
          <tr className="bg-slate-900 text-white text-left">
            {["#", "Description", "HSN", "Qty", "Rate", "Disc%", "Tax%", "Amount"].map((h) => (
              <th key={h} className="px-2 py-1.5 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {inv.items.map((it, idx) => (
            <tr key={it.id} className="border-b border-slate-200">
              <td className="px-2 py-1.5">{idx + 1}</td>
              <td className="px-2 py-1.5">{it.desc}</td>
              <td className="px-2 py-1.5">{it.hsn}</td>
              <td className="px-2 py-1.5">
                {it.qty} {it.unit}
              </td>
              <td className="px-2 py-1.5">{inr(it.rate)}</td>
              <td className="px-2 py-1.5">{it.disc}%</td>
              <td className="px-2 py-1.5">{it.tax}%</td>
              <td className="px-2 py-1.5 text-right font-medium">{inr(Math.round(lineNet(it)))}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Totals */}
      <div className="mt-3 flex flex-col items-end">
        <div className="w-56 space-y-1">
          <DocRow k="Subtotal" v={inr(Math.round(t.subtotal))} />
          {t.disc > 0 && <DocRow k="Discount" v={`- ${inr(Math.round(t.disc))}`} />}
          <DocRow k="Taxable Value" v={inr(Math.round(t.taxable))} />
          {inv.taxMode === "igst" ? (
            <DocRow k="IGST" v={inr(Math.round(t.tax))} />
          ) : (
            <>
              <DocRow k="CGST" v={inr(Math.round(t.tax / 2))} />
              <DocRow k="SGST" v={inr(Math.round(t.tax / 2))} />
            </>
          )}
          <div className="flex justify-between border-t-2 border-slate-800 pt-1.5 text-sm font-bold text-slate-900">
            <span>Grand Total</span>
            <span>{inr(t.total)}</span>
          </div>
          {paid > 0 && (
            <>
              <DocRow k="Amount Paid" v={`- ${inr(paid)}`} />
              <div className="flex justify-between font-semibold text-slate-900">
                <span>Balance Due</span>
                <span className={bal > 0 ? "text-rose-600" : "text-green-700"}>{inr(bal)}</span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Notes */}
      {inv.notes && (
        <div className="mt-4 rounded border border-slate-200 p-2 text-[10px] text-slate-500">
          <span className="font-semibold text-slate-700">Notes: </span>
          {inv.notes}
        </div>
      )}

      {/* Footer — QR + signature */}
      <div className="mt-6 flex items-end justify-between border-t pt-4">
        <div className="flex items-center gap-3">
          <div className="grid h-[72px] w-[72px] place-items-center rounded border bg-slate-100 text-slate-400">
            <QrCode className="h-8 w-8" />
          </div>
          <div className="text-[10px] text-slate-500">
            {bank ? (
              <>
                <p className="font-semibold text-slate-700">
                  {bank.name}
                  {bank.branch ? ` · ${bank.branch}` : ""}
                </p>
                <p>A/c {bank.accountNumber}</p>
                <p>IFSC {bank.ifsc}</p>
              </>
            ) : (
              <p>
                Payment account not configured. Add a verified company bank account before sending
                this invoice.
              </p>
            )}
          </div>
        </div>
        <div className="text-center text-[10px]">
          <div className="mb-1 h-10 w-40 border-b border-dashed border-slate-400" />
          <p className="font-semibold text-slate-700">For {companyName}</p>
          <p className="text-slate-400">Authorised Signatory</p>
        </div>
      </div>
    </div>
  );
}

function DocRow({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between text-[11px]">
      <span className="text-slate-500">{k}</span>
      <span className="font-medium text-slate-800">{v}</span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Line items editor (inside create/edit drawer)                      */
/* ------------------------------------------------------------------ */
const inp =
  "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";

function LineItemsEditor({
  items,
  onChange,
}: {
  items: LineItem[];
  onChange: (v: LineItem[]) => void;
}) {
  const t = totals(items);
  const update = (id: number, patch: Partial<LineItem>) =>
    onChange(items.map((i) => (i.id === id ? { ...i, ...patch } : i)));
  const add = () =>
    onChange([
      ...items,
      {
        id: (items.at(-1)?.id ?? 0) + 1,
        desc: "",
        hsn: "",
        qty: 1,
        unit: "Nos",
        rate: 0,
        disc: 0,
        tax: 0,
      },
    ]);
  const remove = (id: number) => onChange(items.filter((i) => i.id !== id));

  return (
    <div className="rounded-[16px] border border-border/70 bg-muted/25 p-4">
      <h4 className="mb-3 text-sm font-semibold">Line Items</h4>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-muted-foreground">
            <tr>
              {["Description", "HSN", "Qty", "Unit", "Rate", "Disc%", "Tax%", "Amount", ""].map(
                (h) => (
                  <th key={h} className="py-2 pr-2 font-semibold">
                    {h}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {items.map((it) => (
              <tr key={it.id} className="border-t">
                <td className="py-2 pr-2">
                  <input
                    className={cn(inp, "min-w-[180px]")}
                    value={it.desc}
                    onChange={(e) => update(it.id, { desc: e.target.value })}
                    placeholder="Service"
                  />
                </td>
                <td className="py-2 pr-2">
                  <input
                    className={cn(inp, "w-20")}
                    value={it.hsn}
                    onChange={(e) => update(it.id, { hsn: e.target.value })}
                  />
                </td>
                <td className="py-2 pr-2">
                  <input
                    type="number"
                    className={cn(inp, "w-16")}
                    value={it.qty}
                    onChange={(e) => update(it.id, { qty: Number(e.target.value) })}
                  />
                </td>
                <td className="py-2 pr-2">
                  <input
                    className={cn(inp, "w-16")}
                    value={it.unit}
                    onChange={(e) => update(it.id, { unit: e.target.value })}
                  />
                </td>
                <td className="py-2 pr-2">
                  <input
                    type="number"
                    className={cn(inp, "w-24")}
                    value={it.rate}
                    onChange={(e) => update(it.id, { rate: Number(e.target.value) })}
                  />
                </td>
                <td className="py-2 pr-2">
                  <input
                    type="number"
                    className={cn(inp, "w-16")}
                    value={it.disc}
                    onChange={(e) => update(it.id, { disc: Number(e.target.value) })}
                  />
                </td>
                <td className="py-2 pr-2">
                  <input
                    type="number"
                    className={cn(inp, "w-16")}
                    value={it.tax}
                    onChange={(e) => update(it.id, { tax: Number(e.target.value) })}
                  />
                </td>
                <td className="py-2 pr-2 font-medium text-right">{inr(Math.round(lineNet(it)))}</td>
                <td className="py-2">
                  <button
                    onClick={() => remove(it.id)}
                    disabled={items.length === 1}
                    className="grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 text-muted-foreground hover:bg-accent disabled:opacity-40"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Button variant="outline" size="sm" className="mt-3" onClick={add}>
        <Plus className="h-4 w-4" />
        Add Item
      </Button>
      <div className="mt-4 rounded-lg bg-muted/50 p-3 text-sm space-y-1.5">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Subtotal</span>
          <span>{inr(Math.round(t.subtotal))}</span>
        </div>
        {t.disc > 0 && (
          <div className="flex justify-between">
            <span className="text-muted-foreground">Discount</span>
            <span>- {inr(Math.round(t.disc))}</span>
          </div>
        )}
        <div className="flex justify-between">
          <span className="text-muted-foreground">Taxable</span>
          <span>{inr(Math.round(t.taxable))}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Tax</span>
          <span>{inr(Math.round(t.tax))}</span>
        </div>
        <div className="flex justify-between border-t pt-1.5 font-bold text-base">
          <span>Total</span>
          <span>{inr(t.total)}</span>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Invoice create/edit drawer                                          */
/* ------------------------------------------------------------------ */
const HEAD_SECTIONS: Section[] = [
  {
    title: "Invoice Details",
    fields: [
      { label: "Invoice No" },
      { label: "Invoice Date", type: "date" },
      { label: "Due Date", type: "date" },
      {
        label: "Status",
        type: "select",
        options: ["Pending", "Paid", "Overdue", "Partial", "Cancelled"],
      },
      {
        label: "Tax Mode",
        type: "select",
        options: ["CGST + SGST (Intrastate)", "IGST (Interstate)"],
      },
      { label: "Invoice Description" },
    ],
  },
  {
    title: "Client Details",
    fields: [
      { label: "Lead / Client", type: "select", options: [] },
      { label: "Company" },
      { label: "Email", type: "email" },
      { label: "Phone" },
      { label: "GSTIN" },
      { label: "Billing Address", type: "textarea", full: true },
    ],
  },
  {
    title: "Bank & Payment",
    fields: [
      { label: "Bank Name" },
      { label: "Account Number" },
      { label: "IFSC Code" },
      { label: "UPI ID" },
      { label: "Show QR Code on Invoice", type: "toggle", value: "off" },
    ],
  },
];

function InvoiceDrawer({
  trigger,
  title,
  initial,
  onSave,
}: {
  trigger: ReactNode;
  title: string;
  initial?: Invoice;
  onSave?: (inv: Invoice) => Promise<boolean>;
}) {
  const [open, setOpen] = useState(false);
  const leadsQuery = useModuleRecords("leads", { pageSize: 500 });
  const savedLeads = leadsQuery.data?.items ?? [];
  const today = new Date().toISOString().slice(0, 10);
  const dueDefault = new Date();
  dueDefault.setDate(dueDefault.getDate() + 7);
  const [fields, setFields] = useState<Record<string, string>>(() => ({
    "Invoice No": initial?.no ?? "INV-DRAFT",
    "Invoice Date": today,
    "Due Date": dueDefault.toISOString().slice(0, 10),
    Status: initial?.status ?? "Pending",
    "Tax Mode": initial?.taxMode === "igst" ? "IGST (Interstate)" : "CGST + SGST (Intrastate)",
    "Invoice Description": initial?.subject ?? "",
    "Lead / Client": initial?.client ?? "",
    Company: initial?.company ?? "",
    Email: initial?.email ?? "",
    Phone: initial?.phone ?? "",
    GSTIN: initial?.gstin ?? "",
    "Billing Address": initial?.address ?? "",
    "Bank Name": "",
    "Account Number": "",
    "IFSC Code": "",
    "UPI ID": "",
    "Show QR Code on Invoice": "off",
  }));
  const [items, setItems] = useState<LineItem[]>(initial?.items ?? []);
  const [taxMode, setTaxMode] = useState<TaxMode>(initial?.taxMode ?? "cgst");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [selectedLeadId, setSelectedLeadId] = useState<string | "">("");

  const applyLead = (lead: RecordDto | null) => {
    if (!lead) return;
    setFields((prev) => ({
      ...prev,
      "Lead / Client": lead.name,
      Company: String(lead.extra?.["company"] ?? ""),
      Email: lead.email,
      Phone: lead.phone,
      "Invoice Description": lead.destination && lead.destination !== "—"
        ? `${lead.destination} Tour Package`
        : "Travel services",
    }));
    setSelectedLeadId(lead.id);
    setItems([
      {
        id: 1,
        desc: lead.destination && lead.destination !== "—"
          ? `${lead.destination} travel package`
          : "Travel services",
        hsn: "",
        qty: Math.max(1, Number(lead.pax) || 1),
        unit: "Pax",
        rate: Math.round((Number(lead.amount) || 0) / Math.max(1, Number(lead.pax) || 1)),
        disc: 0,
        tax: 0,
      },
    ]);
  };

  // Read lead draft from sessionStorage (set from leads page "New Invoice" button)
  useEffect(() => {
    const raw = window.sessionStorage.getItem("crm.leadDraft");
    if (!raw) return;
    window.sessionStorage.removeItem("crm.leadDraft");
    try {
      const source = JSON.parse(raw) as {
        id?: string;
        name?: string;
        phone?: string;
        email?: string;
        destination?: string;
        pax?: number;
        budget?: number;
      };
      setFields((prev) => ({
        ...prev,
        "Invoice Description": source.destination
          ? `${source.destination} Tour Package`
          : "Travel services",
        "Lead / Client": source.name ?? "",
        Company: "",
        Email: source.email ?? "",
        Phone: source.phone ?? "",
        GSTIN: "",
        "Billing Address": "",
      }));
      setItems([
        {
          id: 1,
          desc: source.destination ? `${source.destination} travel package` : "Travel services",
          hsn: "",
          qty: Math.max(1, Number(source.pax) || 1),
          unit: "Pax",
          rate: Math.round((Number(source.budget) || 0) / Math.max(1, Number(source.pax) || 1)),
          disc: 0,
          tax: 0,
        },
      ]);
      toast.info(
        "Lead details carried into an invoice draft. Review the client, pricing and GST before saving.",
      );
    } catch {
      toast.error("Could not load the selected lead into an invoice");
    }
  }, []);

  const draft: Invoice = {
    ...(initial ?? ({} as Invoice)),
    id: initial?.id ?? Date.now(),
    no: fields["Invoice No"] || "INV-DRAFT",
    date: fields["Invoice Date"] || today,
    due: fields["Due Date"] || today,
    dueISO: fields["Due Date"] || today,
    subject: fields["Invoice Description"] || "Travel services",
    client: fields["Lead / Client"] || "",
    company: fields["Company"] || "",
    phone: fields["Phone"] || "",
    email: fields["Email"] || "",
    gstin: fields["GSTIN"] || "",
    address: fields["Billing Address"] || "",
    salesperson: "Unassigned",
    status: (fields["Status"] || "Pending") as InvStatus,
    items,
    taxMode,
    payments: [],
    notes: "",
    activity: [],
  };

  return (
    <>
      <Sheet open={open} onOpenChange={setOpen}>
        {/* trigger is wrapped so it opens the Sheet */}
        <div onClick={() => setOpen(true)}>{trigger}</div>
        <SheetContent className="w-full overflow-y-auto sm:max-w-4xl">
          <SheetHeader>
            <SheetTitle>{title}</SheetTitle>
          </SheetHeader>
          <div className="mt-4 space-y-5">
            {leadsQuery.isLoading && (
              <p className="text-sm text-muted-foreground">Loading saved clients…</p>
            )}
            {leadsQuery.isError && (
              <p role="alert" className="text-sm text-destructive">
                Could not load saved leads. You can retry after reconnecting to the workspace.
              </p>
            )}
            <FormBody
              sections={HEAD_SECTIONS.map((section) => ({
                ...section,
                fields: section.fields.map((field) => ({
                  ...field,
                  value: fields[field.label] ?? "",
                  ...(field.label === "Lead / Client"
                    ? { options: savedLeads.map((lead) => lead.name) }
                    : {}),
                  onChange: (value: string) => {
                    setFields((current) => {
                      const next = { ...current, [field.label]: value };
                      return next;
                    });
                    if (field.label === "Lead / Client") {
                      const selected = savedLeads.find((lead) => lead.name === value);
                      if (selected) applyLead(selected);
                    }
                    if (field.label === "Tax Mode")
                      setTaxMode(value.startsWith("IGST") ? "igst" : "cgst");
                  },
                })),
              }))}
            />

            {/* Tax mode toggle */}
            <div className="flex items-center gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3">
              <QrCode className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">Tax Mode</span>
              <div className="ml-auto flex overflow-hidden rounded-lg border">
                {(["cgst", "igst"] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setTaxMode(m)}
                    className={cn(
                      "px-3 py-1.5 text-xs font-medium",
                      taxMode === m
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground",
                    )}
                  >
                    {m === "cgst" ? "CGST + SGST" : "IGST"}
                  </button>
                ))}
              </div>
            </div>

            <LineItemsEditor items={items} onChange={setItems} />
          </div>

          <div className="sticky bottom-0 mt-5 flex flex-wrap gap-2 justify-between border-t bg-card pt-3">
            <Button variant="outline" onClick={() => setPreviewOpen(true)}>
              <Eye className="h-4 w-4" />
              Preview A4
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button
                disabled={!onSave}
                onClick={async () => {
                  if (
                    !draft.client.trim() ||
                    !draft.date ||
                    !draft.dueISO ||
                    draft.dueISO < draft.date ||
                    totals(draft.items).total <= 0
                  ) {
                    toast.error(
                      "Choose a saved client, valid invoice dates and priced line items before saving",
                    );
                    return;
                  }
                  if (draft.status === "Paid" || draft.status === "Partial") {
                    toast.error(
                      "Create the invoice first, then record received money in the payment ledger",
                    );
                    return;
                  }
                  try {
                    const saved = await onSave?.(draft);
                    if (saved) setOpen(false);
                  } catch (error) {
                    toast.error(error instanceof Error ? error.message : "Could not save invoice");
                  }
                }}
              >
                Save Invoice
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* A4 preview sheet */}
      <Sheet open={previewOpen} onOpenChange={setPreviewOpen}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-3xl">
          <SheetHeader>
            <SheetTitle>Invoice Preview — {draft.no}</SheetTitle>
          </SheetHeader>
          <div className="mt-4">
            <InvoiceDocument inv={draft} />
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <Button
              variant="outline"
              disabled={!draft.backendId}
              onClick={() => {
                void api
                  .download(
                    `/finance/invoices/${encodeURIComponent(draft.no)}/invoice.pdf`,
                    `${draft.no}.pdf`,
                  )
                  .then(() => toast.success("Invoice PDF downloaded"))
                  .catch((e: unknown) =>
                    toast.error(e instanceof Error ? e.message : "Could not download invoice"),
                  );
              }}
            >
              <Download className="h-4 w-4" />
              Download PDF
            </Button>
            <Button
              disabled={!draft.phone || !draft.backendId}
              onClick={(event) => {
                if (!draft.phone || !draft.backendId) {
                  toast.error("Save the invoice first and add a customer phone number");
                  return;
                }
                askWhatsApp(
                  {
                    name: draft.client,
                    phone: draft.phone,
                    message: `Hello ${draft.client}, your invoice ${draft.no} is ready. Please contact us if you need help with payment.`,
                  },
                  event.currentTarget,
                );
              }}
            >
              <Send className="h-4 w-4" />
              Send on WhatsApp
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Record payment drawer                                              */
/* ------------------------------------------------------------------ */
function RecordPaymentDrawer({
  inv,
  onRecorded,
}: {
  inv: Invoice;
  onRecorded: (payment: Payment) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const bal = balance(inv);
  const [amount, setAmount] = useState(String(bal));
  const [mode, setMode] = useState<PayMode>("UPI");
  const [ref, setRef] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);

  if (bal <= 0) return null;

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <div onClick={() => setOpen(true)}>
        <Button size="sm" variant="outline">
          <Wallet className="h-3.5 w-3.5" />
          Record Payment
        </Button>
      </div>
      <SheetContent className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Record Payment — {inv.no}</SheetTitle>
        </SheetHeader>
        <div className="mt-4 space-y-3">
          <div className="rounded-lg bg-muted/50 p-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Invoice Total</span>
              <span className="font-semibold">{inr(invoiceTotalOf(inv))}</span>
            </div>
            <div className="flex justify-between mt-1">
              <span className="text-muted-foreground">Already Collected</span>
              <span className="font-semibold text-success">{inr(collected(inv))}</span>
            </div>
            <div className="flex justify-between mt-1 border-t pt-1.5">
              <span className="font-semibold">Balance Due</span>
              <span className="font-bold text-destructive">{inr(bal)}</span>
            </div>
          </div>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">
              Amount Received (₹)
            </span>
            <input
              type="number"
              className={inp}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">
              Payment Mode
            </span>
            <NativeSelect
              value={mode}
              onChange={(v) => setMode(v as PayMode)}
              options={["UPI", "Bank Transfer", "Cash", "Cheque", "Card"]}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">
              Reference / UTR No.
            </span>
            <input
              className={inp}
              value={ref}
              onChange={(e) => setRef(e.target.value)}
              placeholder="e.g. UTR20261105001"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">
              Payment Date
            </span>
            <input
              type="date"
              className={inp}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
        </div>
        <div className="sticky bottom-0 mt-5 flex justify-end gap-2 border-t bg-card pt-3">
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            disabled={
              saving ||
              !Number.isFinite(Number(amount)) ||
              Number(amount) <= 0 ||
              Number(amount) > bal
            }
            onClick={async () => {
              const p: Payment = {
                id: Date.now(),
                amount: Number(amount),
                mode,
                ref,
                date,
                by: "",
              };
              setSaving(true);
              try {
                await onRecorded(p);
                setOpen(false);
              } catch {
                /* The parent reports the API error; keep the drawer open. */
              } finally {
                setSaving(false);
              }
            }}
          >
            Confirm Payment
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

/* ------------------------------------------------------------------ */
/* Invoice detail drawer                                              */
/* ------------------------------------------------------------------ */
const DETAIL_TABS = ["Overview", "Line Items", "Payments", "Credit Notes", "Documents", "Activity"];

/* ------------------------------------------------------------------ */
/* GST e-invoice (IRN + QR)                                            */
/* ------------------------------------------------------------------ */
const GSTIN_RE = /^\d{2}[A-Z]{5}\d{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/;

function EInvoicePanel({ inv }: { inv: Invoice }) {
  const status = useEInvoiceStatus(inv.backendId);
  const generate = useGenerateEInvoice();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(() => {
    const gstin = (inv.gstin || "").trim().toUpperCase();
    return {
      buyerGstin: GSTIN_RE.test(gstin) ? gstin : "",
      buyerName: inv.company || inv.client || "",
      buyerAddr: inv.address || "",
      buyerState: GSTIN_RE.test(gstin) ? gstin.slice(0, 2) : "",
      buyerPincode: "",
    };
  });

  const irn = status.data;
  const hasIrn = Boolean(irn?.hasIrn);

  const downloadQr = () => {
    if (!inv.backendId) return;
    void api
      .get<{ qrDataUrl: string }>(`/einvoice/${inv.backendId}/qr`)
      .then(({ qrDataUrl }) => {
        const link = document.createElement("a");
        link.href = qrDataUrl;
        link.download = `${inv.no}-irn-qr.png`;
        link.click();
      })
      .catch((e: unknown) =>
        toast.error(e instanceof Error ? e.message : "Could not download the IRN QR code"),
      );
  };

  const submit = async () => {
    if (!inv.backendId) {
      toast.error("Save this invoice before generating its IRN.");
      return;
    }
    if (!GSTIN_RE.test(form.buyerGstin.trim().toUpperCase())) {
      toast.error("Enter a valid 15-character buyer GSTIN.");
      return;
    }
    if (!form.buyerName.trim() || !form.buyerAddr.trim()) {
      toast.error("Buyer name and address are required for an IRN.");
      return;
    }
    if (!/^\d{2}$/.test(form.buyerState.trim())) {
      toast.error("Buyer state must be a 2-digit GST state code (e.g. 07 for Delhi).");
      return;
    }
    if (!/^\d{6}$/.test(form.buyerPincode.trim())) {
      toast.error("Buyer pincode must be 6 digits.");
      return;
    }
    setSaving(true);
    try {
      const result = await generate.mutateAsync({
        recordId: inv.backendId,
        buyerGstin: form.buyerGstin.trim().toUpperCase(),
        buyerName: form.buyerName.trim(),
        buyerAddr: form.buyerAddr.trim(),
        buyerState: form.buyerState.trim(),
        buyerPincode: form.buyerPincode.trim(),
      });
      if (result.status === "not_configured") {
        toast.warning(result.message || "e-Invoicing is not configured for this workspace.");
      } else {
        toast.success(`IRN generated: ${result.irn ?? ""}`);
        setOpen(false);
      }
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Could not generate the IRN");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card title="e-Invoice (IRN & QR)">
      {hasIrn ? (
        <div className="space-y-2 text-sm">
          <DescriptionList
            items={[
              { label: "IRN", value: irn?.irn || "—" },
              { label: "Ack No", value: irn?.ackNo || "—" },
              { label: "Ack Date", value: irn?.ackDate || "—" },
              {
                label: "Generated",
                value: irn?.generatedAt ? formatDate(irn.generatedAt) : "—",
              },
            ]}
          />
          <div className="flex items-center gap-2">
            <Pill tone="green">IRN active</Pill>
            <Button size="sm" variant="outline" onClick={downloadQr}>
              <QrCode className="h-3.5 w-3.5" />
              Download QR
            </Button>
          </div>
        </div>
      ) : open ? (
        <div className="space-y-3">
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">Buyer GSTIN</span>
            <input
              className={inp}
              value={form.buyerGstin}
              onChange={(e) => setForm((f) => ({ ...f, buyerGstin: e.target.value.toUpperCase() }))}
              placeholder="07ABCDE1234F1Z5"
              maxLength={15}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">Buyer Name</span>
            <input
              className={inp}
              value={form.buyerName}
              onChange={(e) => setForm((f) => ({ ...f, buyerName: e.target.value }))}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">
              Buyer Address
            </span>
            <input
              className={inp}
              value={form.buyerAddr}
              onChange={(e) => setForm((f) => ({ ...f, buyerAddr: e.target.value }))}
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">
                State Code
              </span>
              <input
                className={inp}
                value={form.buyerState}
                onChange={(e) =>
                  setForm((f) => ({ ...f, buyerState: e.target.value.replace(/\D/g, "") }))
                }
                placeholder="07"
                maxLength={2}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">Pincode</span>
              <input
                className={inp}
                value={form.buyerPincode}
                onChange={(e) =>
                  setForm((f) => ({ ...f, buyerPincode: e.target.value.replace(/\D/g, "") }))
                }
                placeholder="110001"
                maxLength={6}
              />
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" disabled={saving} onClick={submit}>
              Generate IRN
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            No IRN on record. Reporting an invoice to the IRP generates its IRN and signed QR code,
            which this workspace stores for the PDF and GST returns.
          </p>
          <Button size="sm" onClick={() => setOpen(true)} disabled={!inv.backendId}>
            <BadgeCheck className="h-3.5 w-3.5" />
            Generate IRN
          </Button>
          {!inv.backendId && (
            <p className="text-xs text-muted-foreground">Save the invoice first.</p>
          )}
        </div>
      )}
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Credit notes                                                        */
/* ------------------------------------------------------------------ */
function CreditNotesPanel({ inv }: { inv: Invoice }) {
  const notes = useCreditNotes({ invoiceReference: inv.no });
  const create = useCreateCreditNote();
  const apply = useApplyCreditNote();
  const cancel = useCancelCreditNote();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [reason, setReason] = useState("");
  const [amount, setAmount] = useState("");
  const [gstRate, setGstRate] = useState("18");
  const [issuedOn, setIssuedOn] = useState(() => new Date().toISOString().slice(0, 10));

  const rows = notes.data?.items ?? [];
  const credited = rows
    .filter((n) => n.status !== "cancelled")
    .reduce((sum, n) => sum + n.amount, 0);
  const invoiceTotal = invoiceTotalOf(inv);
  const remaining = Math.max(0, invoiceTotal - credited);

  const submit = async () => {
    if (!inv.backendId) {
      toast.error("Save the invoice before issuing a credit note.");
      return;
    }
    const value = Number(amount);
    if (reason.trim().length < 3) {
      toast.error("Give a reason for the credit note.");
      return;
    }
    if (!Number.isFinite(value) || value <= 0) {
      toast.error("Enter a valid credit amount.");
      return;
    }
    if (value > remaining + 0.5) {
      toast.error(`Only ${inr(remaining)} is left on ${inv.no} to credit.`);
      return;
    }
    setSaving(true);
    try {
      await create.mutateAsync({
        invoiceReference: inv.no,
        customerName: inv.client,
        ...(inv.gstin ? { customerGstin: inv.gstin } : {}),
        reason: reason.trim(),
        amount: value,
        currency: "INR",
        gstRate: Number(gstRate) || 0,
        issuedOn,
      });
      toast.success("Credit note issued");
      setOpen(false);
      setReason("");
      setAmount("");
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Could not issue the credit note");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="rounded-lg bg-muted/50 p-3 text-sm space-y-1">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Invoice Total</span>
          <span className="font-semibold">{inr(invoiceTotal)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Credited</span>
          <span className="font-semibold text-destructive">{inr(credited)}</span>
        </div>
        <div className="flex justify-between border-t pt-1.5 font-bold">
          <span>Remaining to Credit</span>
          <span>{inr(remaining)}</span>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="rounded-xl border border-dashed py-10 text-center text-sm text-muted-foreground">
          No credit notes yet.
        </p>
      ) : (
        rows.map((n) => (
          <div
            key={n.id}
            className="flex items-center gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3"
          >
            <div className="grid h-9 w-9 place-items-center rounded-lg bg-danger-soft text-destructive">
              <Receipt className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">
                {n.reference} · {inr(n.amount)}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {n.reason} · GST {n.gstRate}% · {n.issuedOn}
              </p>
            </div>
            <Pill tone={n.status === "applied" ? "green" : n.status === "cancelled" ? "gray" : "blue"}>
              {n.status}
            </Pill>
            {n.status === "issued" && (
              <div className="flex gap-1">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={apply.isPending}
                  onClick={() => {
                    void apply
                      .mutateAsync(n.id)
                      .then(() => toast.success(`Credit note ${n.reference} applied`))
                      .catch((e: unknown) =>
                        toast.error(e instanceof Error ? e.message : "Could not apply"),
                      );
                  }}
                >
                  Apply
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={cancel.isPending}
                  onClick={() => {
                    void cancel
                      .mutateAsync(n.id)
                      .then(() => toast.success(`Credit note ${n.reference} cancelled`))
                      .catch((e: unknown) =>
                        toast.error(e instanceof Error ? e.message : "Could not cancel"),
                      );
                  }}
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}
          </div>
        ))
      )}

      {open ? (
        <div className="space-y-3 rounded-[14px] border border-border/70 p-3">
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">Reason</span>
            <input
              className={inp}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Trip cancelled — hotel downgraded"
            />
          </label>
          <div className="grid grid-cols-3 gap-3">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">
                Amount (₹)
              </span>
              <input
                type="number"
                className={inp}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">GST %</span>
              <input
                type="number"
                className={inp}
                value={gstRate}
                onChange={(e) => setGstRate(e.target.value)}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">Issued On</span>
              <input
                type="date"
                className={inp}
                value={issuedOn}
                onChange={(e) => setIssuedOn(e.target.value)}
              />
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" disabled={saving || !inv.backendId} onClick={submit}>
              Issue Credit Note
            </Button>
          </div>
        </div>
      ) : (
        <Button size="sm" variant="outline" disabled={!inv.backendId} onClick={() => setOpen(true)}>
          <Plus className="h-3.5 w-3.5" />
          New Credit Note
        </Button>
      )}
    </div>
  );
}

function InvoiceDetailDrawer({
  inv,
  open,
  onClose,
  onPayment,
  onStatusChange,
}: {
  inv: Invoice;
  open: boolean;
  onClose: () => void;
  onPayment: (id: number, payment: Payment) => Promise<void>;
  onStatusChange: (id: number, status: InvStatus) => void;
}) {
  const [tab, setTab] = useState("Overview");
  const ledger = usePaymentLedger("finance", inv.backendId ? inv.no : undefined);
  // The backend ledger is authoritative; the invoice's own payments array is the fallback.
  const ledgerRows = ledger.data?.items;
  const paymentRows: Array<Payment & { refund: boolean }> = ledgerRows
    ? ledgerRows.map((row, index) => ({
        id: index + 1,
        amount: row.amount,
        mode: (row.method || "Cash") as PayMode,
        ref: row.referenceNo || row.receiptNo || "",
        date: row.paidOn,
        by: row.kind === "refund" ? "Refund" : "Received",
        refund: row.kind === "refund",
      }))
    : inv.payments.map((p) => ({ ...p, refund: false }));
  const ledgerTotals = ledger.data?.totals ?? null;
  const t = totals(inv.items);
  // The backend GST working paper is authoritative when it has a line for this invoice.
  const grandTotal = invoiceTotalOf(inv);
  const taxableAmt = inv.gst ? inv.gst.taxable : Math.round(t.taxable);
  const taxAmt = inv.gst ? inv.gst.tax : Math.round(t.tax);
  const paid = ledgerTotals ? ledgerTotals.net : collected(inv);
  const bal = ledgerTotals ? ledgerTotals.balance : grandTotal - paid;

  return (
    <Sheet
      open={open}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
    >
      <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
        <SheetHeader>
          <SheetTitle className="flex flex-wrap items-center gap-2">
            {inv.no} <StatusPill v={inv.status} /> <Pill tone="blue">{inv.client}</Pill>
          </SheetTitle>
        </SheetHeader>
        <p className="mt-1 text-sm text-muted-foreground">
          {inv.subject} · {inv.date} → Due {inv.due}
        </p>

        {/* Cross-module back-links */}
        {(inv.sourceBookingId || inv.sourceQuotationId) && (
          <div className="mt-2 flex flex-wrap items-center gap-3 text-[12px] text-muted-foreground">
            {inv.sourceBookingId && (
              <span className="flex items-center gap-1">
                From booking:
                <button
                  type="button"
                  className="font-medium text-primary underline-offset-2 hover:underline"
                  onClick={() => {
                    window.sessionStorage.setItem("crm.openBookingId", inv.sourceBookingId!);
                    window.location.assign("/bookings");
                  }}
                >
                  {inv.sourceBookingRef || inv.sourceBookingId.slice(-8)} →
                </button>
              </span>
            )}
            {inv.sourceQuotationId && (
              <span className="flex items-center gap-1">
                From quotation:
                <Link
                  to="/quotations"
                  className="font-medium text-primary underline-offset-2 hover:underline"
                >
                  {inv.sourceQuotationNo || inv.sourceQuotationId.slice(-8)} →
                </Link>
              </span>
            )}
          </div>
        )}

        {/* Quick actions */}
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              void api
                .download(
                  `/finance/invoices/${encodeURIComponent(inv.no)}/invoice.pdf`,
                  `${inv.no}.pdf`,
                )
                .then(() => toast.success("Invoice PDF downloaded"))
                .catch((e: unknown) =>
                  toast.error(e instanceof Error ? e.message : "Could not download invoice"),
                );
            }}
          >
            <Download className="h-3.5 w-3.5" />
            PDF
          </Button>
          <SendChoice
            name={inv.client}
            phone={inv.phone}
            email={inv.email}
            recordId={inv.backendId}
            subject={`Invoice ${inv.no}`}
            message={`Hello ${inv.client}, your invoice ${inv.no} is ready.`}
            trigger={
              <Button size="sm" variant="outline" disabled={!inv.phone}>
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp
              </Button>
            }
          />
          <Button
            size="sm"
            variant="outline"
            disabled={!inv.email}
            onClick={() => {
              if (!inv.email) return;
              void api
                .post(`/finance/invoices/${encodeURIComponent(inv.no)}/send`, { to: inv.email })
                .then(() => toast.success(`Invoice email queued for ${inv.email}`))
                .catch((e: unknown) =>
                  toast.error(e instanceof Error ? e.message : "Could not send invoice email"),
                );
            }}
          >
            <Send className="h-3.5 w-3.5" />
            Email
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              void api
                .post<{ url: string }>(
                  `/finance/invoices/${encodeURIComponent(inv.no)}/payment-link`,
                  {},
                )
                .then(async (result) => {
                  await navigator.clipboard.writeText(result.url);
                  toast.success("Secure payment link copied");
                })
                .catch((e: unknown) =>
                  toast.error(e instanceof Error ? e.message : "Could not create payment link"),
                );
            }}
          >
            <Share2 className="h-3.5 w-3.5" />
            Share
          </Button>
          {inv.status !== "Paid" && (
            <Button
              size="sm"
              onClick={() => {
                onStatusChange(inv.id, "Paid");
                onClose();
              }}
            >
              <BadgeCheck className="h-3.5 w-3.5" />
              Mark Paid
            </Button>
          )}
        </div>

        <div className="mt-4">
          <TabBar tabs={DETAIL_TABS} value={tab} onChange={setTab} />
        </div>

        {tab === "Overview" && (
          <div className="space-y-4">
            <DescriptionList
              items={[
                { label: "Invoice No", value: inv.no },
                { label: "Client", value: inv.client },
                { label: "Company", value: inv.company },
                { label: "Phone", value: inv.phone },
                { label: "Email", value: inv.email },
                { label: "GSTIN", value: inv.gstin || "—" },
                { label: "Date", value: inv.date },
                { label: "Due Date", value: inv.due },
                {
                  label: "Tax Mode",
                  value: inv.taxMode === "igst" ? "IGST (Interstate)" : "CGST + SGST (Intrastate)",
                },
                { label: "Salesperson", value: inv.salesperson },
              ]}
            />
            <Card title="Financial Summary">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Grand Total</span>
                  <span className="font-bold">{inr(grandTotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Collected</span>
                  <span className="font-semibold text-success">{inr(paid)}</span>
                </div>
                <div className="flex justify-between border-t pt-2">
                  <span className="font-semibold">Balance Due</span>
                  <span className={cn("font-bold", bal > 0 ? "text-destructive" : "text-success")}>
                    {inr(bal)}
                  </span>
                </div>
              </div>
              <div className="mt-3">
                <Progress
                  value={paid}
                  max={grandTotal || 1}
                  tone={bal === 0 ? "green" : "orange"}
                  showLabel
                />
              </div>
            </Card>
            {bal > 0 && <RecordPaymentDrawer inv={inv} onRecorded={(p) => onPayment(inv.id, p)} />}
          </div>
        )}

        {tab === "Line Items" && (
          <div className="space-y-2">
            {inv.items.map((it, idx) => (
              <div
                key={it.id}
                className="flex items-center gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3 text-sm"
              >
                <span className="grid h-7 w-7 place-items-center rounded-md bg-muted text-xs font-semibold">
                  {idx + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium truncate">{it.desc}</p>
                  <p className="text-xs text-muted-foreground">
                    {it.qty} {it.unit} × {inr(it.rate)} · SAC {it.hsn} · GST {it.tax}%
                    {it.disc > 0 ? ` · Disc ${it.disc}%` : ""}
                  </p>
                </div>
                <span className="font-semibold">{inr(Math.round(lineNet(it)))}</span>
              </div>
            ))}
            <div className="rounded-lg bg-muted/50 p-3 text-sm space-y-1">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Taxable</span>
                <span>{inr(taxableAmt)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  {inv.taxMode === "igst" ? "IGST" : "CGST + SGST"}
                  {inv.gst ? ` @ ${inv.gst.rate}%` : ""}
                </span>
                <span>{inr(taxAmt)}</span>
              </div>
              <div className="flex justify-between border-t pt-1.5 font-bold">
                <span>Grand Total</span>
                <span>{inr(grandTotal)}</span>
              </div>
            </div>
          </div>
        )}

        {tab === "Payments" && (
          <div className="space-y-3">
            {paymentRows.length === 0 ? (
              <p className="rounded-xl border border-dashed py-10 text-center text-sm text-muted-foreground">
                No payments recorded yet.
              </p>
            ) : (
              paymentRows.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3"
                >
                  <div
                    className={cn(
                      "grid h-9 w-9 place-items-center rounded-lg",
                      p.refund ? "bg-danger-soft text-destructive" : "bg-success-soft text-success",
                    )}
                  >
                    <Wallet className="h-4 w-4" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold">{inr(p.amount)}</p>
                    <p className="text-xs text-muted-foreground">
                      {p.mode} · Ref: {p.ref || "—"} · {p.date} · {p.by}
                    </p>
                  </div>
                  <Pill tone={p.refund ? "red" : "green"}>{p.refund ? "Refunded" : "Received"}</Pill>
                </div>
              ))
            )}
            {bal > 0 && <RecordPaymentDrawer inv={inv} onRecorded={(p) => onPayment(inv.id, p)} />}
          </div>
        )}

        {tab === "Credit Notes" && <CreditNotesPanel inv={inv} />}

        {tab === "Documents" && (
          <div className="space-y-4">
            <div className="space-y-2">
              {["Invoice PDF", "Payment Receipt"].map((d) => (
                <div
                  key={d}
                  className="flex items-center gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3 text-sm hover:bg-muted/40"
                >
                  <FileText className="h-4 w-4 text-primary" />
                  <span className="flex-1">{d}</span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      if (d === "Invoice PDF") {
                        void api
                          .download(
                            `/finance/invoices/${encodeURIComponent(inv.no)}/invoice.pdf`,
                            `${inv.no}.pdf`,
                          )
                          .catch((e: unknown) =>
                            toast.error(
                              e instanceof Error ? e.message : "Could not download invoice",
                            ),
                          );
                      } else {
                        toast.error(
                          "Open the Payments tab and pick a ledger row to download its receipt.",
                        );
                      }
                    }}
                  >
                    <Download className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
            <EInvoicePanel inv={inv} />
          </div>
        )}

        {tab === "Activity" && <Timeline items={inv.activity} />}
      </SheetContent>
    </Sheet>
  );
}

/* ------------------------------------------------------------------ */
/* Aging report tab                                                    */
/* ------------------------------------------------------------------ */
function AgingReport({ invoices }: { invoices: Invoice[] }) {
  const overdue = invoices.filter((i) => i.status === "Overdue" || i.status === "Pending");
  const buckets = AGE_COLS.map((label) => {
    const rows = overdue.filter((i) => ageBucket(i) === label);
    return { label, count: rows.length, amount: rows.reduce((s, i) => s + balance(i), 0) };
  });
  const totalDue = overdue.reduce((s, i) => s + balance(i), 0);
  const maxAmt = Math.max(...buckets.map((b) => b.amount), 1);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {buckets.map((b) => (
          <Card key={b.label}>
            <p className="text-xs font-semibold text-muted-foreground">{b.label}</p>
            <p className="mt-1 text-xl font-bold text-foreground">{inr(b.amount)}</p>
            <p className="text-xs text-muted-foreground">
              {b.count} invoice{b.count !== 1 ? "s" : ""}
            </p>
            <div className="mt-2">
              <Progress
                value={b.amount}
                max={maxAmt}
                tone={b.label === "90+ days" ? "red" : b.label === "61–90 days" ? "orange" : "blue"}
              />
            </div>
          </Card>
        ))}
      </div>
      <Card title={`Outstanding Invoices (${overdue.length}) · Total Due: ${inr(totalDue)}`}>
        <DataTablePro<Invoice>
          cols={[
            {
              key: "no",
              label: "Invoice No",
              render: (i) => <span className="font-semibold text-primary">{i.no}</span>,
              sortValue: (i) => i.no,
            },
            { key: "client", label: "Client", render: (i) => i.client, sortValue: (i) => i.client },
            {
              key: "due",
              label: "Due Date",
              render: (i) => <span className="text-xs text-muted-foreground">{i.due}</span>,
              sortValue: (i) => i.dueISO,
            },
            {
              key: "total",
              label: "Invoice Amt",
              align: "right",
              render: (i) => <span className="font-medium">{inr(invoiceTotalOf(i))}</span>,
              sortValue: (i) => invoiceTotalOf(i),
            },
            {
              key: "paid",
              label: "Collected",
              align: "right",
              render: (i) => <span className="text-success">{inr(collected(i))}</span>,
              sortValue: (i) => collected(i),
            },
            {
              key: "balance",
              label: "Balance Due",
              align: "right",
              render: (i) => <span className="font-bold text-destructive">{inr(balance(i))}</span>,
              sortValue: (i) => balance(i),
            },
            {
              key: "age",
              label: "Aging Bucket",
              render: (i) => (
                <Pill
                  tone={
                    ageBucket(i) === "90+ days"
                      ? "red"
                      : ageBucket(i) === "61–90 days"
                        ? "orange"
                        : "gray"
                  }
                >
                  {ageBucket(i)}
                </Pill>
              ),
              sortValue: (i) => i.dueISO,
            },
            {
              key: "status",
              label: "Status",
              render: (i) => <StatusPill v={i.status} />,
              sortValue: (i) => i.status,
            },
          ]}
          rows={overdue}
          getRowId={(i) => i.id}
          label="overdue invoices"
          selectable={false}
          empty="No outstanding invoices."
        />
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Main page                                                           */
/* ------------------------------------------------------------------ */
const STATUS_TABS = ["All", "Pending", "Partial", "Paid", "Overdue", "Cancelled"];
const VIEW_OPTS = [
  { value: "table" as const, label: "Invoices" },
  { value: "aging" as const, label: "Aging Report" },
];

function Invoices() {
  const staffOptions = useStaffOptions();
  const invoicesQuery = useAllModuleRecords("finance", {});
  const taxSummary = useFinanceTaxSummary();
  const createInvoice = useCreateRecord("finance");
  const updateInvoice = useUpdateRecord("finance");
  const recordPaymentMut = useRecordPayment();
  const [localRows, setRows] = useState<Invoice[]>([]);
  const gstByRef = useMemo(() => {
    const map = new Map<string, TaxSummaryLine>();
    for (const line of taxSummary.data?.invoices ?? []) map.set(line.reference, line);
    return map;
  }, [taxSummary.data]);
  const rows = invoicesQuery.isSuccess
    ? uniqueInvoiceIds((invoicesQuery.data?.items ?? []).map((record) => recordToInvoice(record, gstByRef)))
    : localRows;
  const [tab, setTab] = useState("All");
  const [view, setView] = useState<"table" | "aging">("table");
  const [q, setQ] = useState("");
  const [fSales, setFSales] = useState("All staff");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [activeId, setActiveId] = useState<number | null>(null);

  const filtered = useMemo(() => {
    return rows.filter((i) => {
      if (tab !== "All" && i.status !== tab) return false;
      if (fSales !== "All staff" && i.salesperson !== fSales) return false;
      if (from && i.date < from) return false;
      if (to && i.date > to) return false;
      if (q && !(i.no + i.client + i.subject).toLowerCase().includes(q.toLowerCase())) return false;
      return true;
    });
  }, [rows, tab, fSales, from, to, q]);

  const activeInv = rows.find((i) => i.id === activeId) ?? null;

  const totalRevenue = rows.reduce((s, i) => s + invoiceTotalOf(i), 0);
  const totalCollected = rows.reduce((s, i) => s + collected(i), 0);
  const totalDue = rows.reduce((s, i) => s + balance(i), 0);
  const paidCount = rows.filter((i) => i.status === "Paid").length;
  const overdueCount = rows.filter((i) => i.status === "Overdue").length;

  const recordPayment = async (invId: number, payment: Payment) => {
    const invoice = rows.find((row) => row.id === invId);
    if (!invoice?.backendId) {
      toast.error("This invoice is not connected to a backend record");
      return;
    }
    try {
      await recordPaymentMut.mutateAsync({
        module: "finance",
        reference: invoice.no,
        amount: payment.amount,
        currency: "INR",
        method: payment.mode,
        ...(payment.ref ? { referenceNo: payment.ref } : {}),
        paidOn: payment.date,
      });
      await invoicesQuery.refetch();
      toast.success(`Payment of ${inr(payment.amount)} recorded`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not record payment");
      throw error;
    }
  };

  const changeStatus = async (invId: number, status: InvStatus) => {
    const invoice = rows.find((row) => row.id === invId);
    if (status === "Paid" && invoice && balance(invoice) > 0) {
      toast.error("Record the received payment in the ledger before marking this invoice paid.");
      return;
    }
    if (invoice?.backendId) {
      try {
        await updateInvoice.mutateAsync({ id: invoice.backendId, input: { status } });
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not update invoice");
        return;
      }
    } else {
      setRows((prev) => prev.map((item) => (item.id === invId ? { ...item, status } : item)));
    }
    toast.success(`Invoice marked ${status}`);
  };

  const openInvoiceWhatsApp = (invoice: Invoice, anchor?: HTMLElement | null) => {
    const phone = invoice.phone.replace(/\D/g, "");
    if (!phone) {
      toast.error("Add a valid customer phone number before opening WhatsApp");
      return;
    }
    const message = `Hello ${invoice.client}, invoice ${invoice.no} for ${inr(invoiceTotalOf(invoice))} has an outstanding balance of ${inr(balance(invoice))}. Please review the invoice and contact us if you have any questions.`;
    askWhatsApp({ name: invoice.client, phone: invoice.phone, message }, anchor ?? null);
  };

  const sendInvoiceReminder = async (invoice: Invoice) => {
    if (!invoice.backendId || !invoice.email)
      throw new Error(`Invoice ${invoice.no} needs a saved record and customer email`);
    await api.post(`/finance/invoices/${encodeURIComponent(invoice.no)}/send`, {
      to: invoice.email,
      note: `Outstanding balance: ${inr(balance(invoice))}. Please let us know if you have already made this payment.`,
    });
  };

  const tabCounts = STATUS_TABS.map((s) => ({
    key: s,
    count: s === "All" ? rows.length : rows.filter((i) => i.status === s).length,
  }));

  const cols: ProCol<Invoice>[] = [
    {
      key: "no",
      label: "Invoice",
      render: (i) => (
        <div>
          <p className="font-semibold text-primary">{i.no}</p>
          <p className="text-xs text-muted-foreground">{i.subject}</p>
        </div>
      ),
      sortValue: (i) => i.no,
    },
    {
      key: "client",
      label: "Client",
      render: (i) => (
        <div className="flex items-center gap-2">
          <Avatar name={i.client} size={28} tone="blue" />
          <div className="min-w-0">
            <p className="font-medium">{i.client}</p>
            <p className="text-xs text-muted-foreground">{i.company}</p>
          </div>
        </div>
      ),
      sortValue: (i) => i.client,
    },
    {
      key: "date",
      label: "Date",
      render: (i) => <span className="text-xs text-muted-foreground">{i.date}</span>,
      sortValue: (i) => i.date,
    },
    {
      key: "due",
      label: "Due Date",
      render: (i) => <span className="text-xs text-muted-foreground">{i.due}</span>,
      sortValue: (i) => i.dueISO,
    },
    {
      key: "total",
      label: "Amount",
      align: "right",
      render: (i) => <span className="font-semibold">{inr(invoiceTotalOf(i))}</span>,
      sortValue: (i) => invoiceTotalOf(i),
    },
    {
      key: "collected",
      label: "Collected",
      align: "right",
      render: (i) => <span className="text-success">{inr(collected(i))}</span>,
      sortValue: (i) => collected(i),
    },
    {
      key: "balance",
      label: "Balance",
      align: "right",
      render: (i) => {
        const bal = balance(i);
        return (
          <span className={cn("font-semibold", bal > 0 ? "text-destructive" : "text-success")}>
            {inr(bal)}
          </span>
        );
      },
      sortValue: (i) => balance(i),
    },
    {
      key: "status",
      label: "Status",
      render: (i) => <StatusPill v={i.status} />,
      sortValue: (i) => i.status,
    },
    {
      key: "salesperson",
      label: "By",
      render: (i) => <Pill tone="violet">{i.salesperson.split(" ")[0]}</Pill>,
      sortValue: (i) => i.salesperson,
    },
    {
      key: "act",
      label: "",
      hideable: false,
      render: (i) => (
        <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            title="View"
            onClick={() => setActiveId(i.id)}
            className="grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-muted-foreground hover:bg-accent"
          >
            <Eye className="h-3.5 w-3.5" />
          </button>
          <SendChoice
            name={i.client}
            phone={i.phone}
            email={i.email}
            recordId={i.backendId}
            subject={`Invoice ${i.no}`}
            message={`Hello ${i.client}, invoice ${i.no} for ${inr(invoiceTotalOf(i))} has an outstanding balance of ${inr(balance(i))}. Please review the invoice and contact us if you have any questions.`}
            trigger={
              <button
                title="Send invoice"
                className="grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-muted-foreground hover:bg-accent"
              >
                <MessageCircle className="h-3.5 w-3.5" />
              </button>
            }
          />
          {i.status !== "Paid" && (
            <button
              title="Mark as Paid"
              onClick={() => changeStatus(i.id, "Paid")}
              className="grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-success hover:bg-success-soft"
            >
              <BadgeCheck className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Invoices"
        subtitle={`${rows.length} invoices · ${inr(totalRevenue)} billed · ${inr(totalDue)} outstanding`}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                downloadCsv(
                  "invoices.csv",
                  [
                    { key: "no", label: "Invoice number" },
                    { key: "client", label: "Client" },
                    { key: "email", label: "Email" },
                    { key: "phone", label: "Phone" },
                    { key: "subject", label: "Description" },
                    { key: "date", label: "Invoice date" },
                    { key: "due", label: "Due date" },
                    { key: "total", label: "Total" },
                    { key: "received", label: "Received" },
                    { key: "balance", label: "Balance" },
                    { key: "status", label: "Status" },
                  ],
                  filtered.map((invoice) => ({
                    ...invoice,
                    total: totals(invoice.items).total,
                    received: collected(invoice),
                    balance: balance(invoice),
                  })),
                );
                toast.success(`${filtered.length} invoices exported`);
              }}
            >
              <Download className="h-4 w-4" />
              Export
            </Button>
            <InvoiceDrawer
              title="Create New Invoice"
              onSave={async (inv) => {
                try {
                  const saved = await createInvoice.mutateAsync(invoiceToRecordInput(inv));
                  toast.success(
                    `Invoice ${saved.reference || saved.name} created as ${saved.status}`,
                  );
                  return true;
                } catch (error) {
                  toast.error(error instanceof Error ? error.message : "Could not create invoice");
                  return false;
                }
              }}
              trigger={
                <Button size="sm">
                  <Plus className="h-4 w-4" />
                  New Invoice
                </Button>
              }
            />
          </>
        }
      />

      {/* Stats */}
      {invoicesQuery.isLoading && (
        <p className="mb-3 text-sm text-muted-foreground">Loading invoices from the backend…</p>
      )}
      {invoicesQuery.isError && (
        <p role="alert" className="mb-3 text-sm text-destructive">
          Could not load invoices:{" "}
          {invoicesQuery.error instanceof Error ? invoicesQuery.error.message : "Please try again."}
        </p>
      )}
      <Stats cols={4}>
        <Stat
          label="Total Billed"
          value={inr(totalRevenue)}
          sub="Across all invoices"
          icon={<IndianRupee className="h-5 w-5" />}
          tone="blue"
        />
        <Stat
          label="Collected"
          value={inr(totalCollected)}
          sub={`${paidCount} invoices fully paid`}
          icon={<TrendingUp className="h-5 w-5" />}
          tone="green"
        />
        <Stat
          label="Outstanding"
          value={inr(totalDue)}
          sub="Pending collection"
          icon={<TrendingDown className="h-5 w-5" />}
          tone="orange"
        />
        <Stat
          label="Overdue"
          value={overdueCount}
          sub="Needs follow-up"
          icon={<Clock className="h-5 w-5" />}
          tone="red"
        />
      </Stats>

      {/* Workbench: views, filters and collections */}
      <div className="mb-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px] xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 px-3 py-2.5">
            <SegmentedControl options={VIEW_OPTS} value={view} onChange={setView} />
            <div className="flex flex-1 flex-wrap justify-end gap-1">
              {tabCounts.map((t) => (
                <button
                  key={t.key}
                  onClick={() => {
                    setTab(t.key);
                    setView("table");
                  }}
                  className={
                    "rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors " +
                    (tab === t.key && view === "table"
                      ? "bg-primary text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.12)]"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground")
                  }
                >
                  {t.key} ({t.count})
                </button>
              ))}
            </div>
          </div>
          {view !== "aging" && (
            <FilterBar
              flush
              right={
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setQ("");
                      setFSales("All staff");
                      setFrom("");
                      setTo("");
                    }}
                  >
                    <RotateCcw className="h-4 w-4" />
                    Clear
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      localStorage.setItem(
                        "crm:invoices:saved-view",
                        JSON.stringify({ tab, view, q, fSales, from, to }),
                      );
                      toast.success("Invoice view saved on this device");
                    }}
                  >
                    <Save className="h-4 w-4" />
                    Save view
                  </Button>
                </>
              }
            >
              <SearchBox
                placeholder="Search by invoice no, client, subject..."
                value={q}
                onChange={setQ}
              />
              <NativeSelect value={fSales} onChange={setFSales} options={["All staff", ...staffOptions]} />
              <input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="h-9 rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04] text-muted-foreground"
              />
              <input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="h-9 rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04] text-muted-foreground"
              />
            </FilterBar>
          )}
        </div>

        <div className="rounded-[20px] border border-border/70 bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[13px] font-semibold tracking-[-0.01em]">Collection progress</p>
              <p className="text-[11.5px] text-muted-foreground">{paidCount} invoices fully paid</p>
            </div>
            <Pill tone="green">
              {totalRevenue > 0 ? Math.round((totalCollected / totalRevenue) * 100) : 0}%
            </Pill>
          </div>
          <Progress className="mt-3" value={totalCollected} max={totalRevenue} tone="green" />
          <div className="mt-4 overflow-hidden rounded-[12px] border border-border/70 bg-border/50">
            {[
              { label: "Billed", value: inr(totalRevenue) },
              { label: "Collected", value: inr(totalCollected) },
              { label: "Outstanding", value: inr(totalDue) },
              { label: "Overdue invoices", value: String(overdueCount) },
            ].map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between border-b border-border/50 bg-card px-3 py-2 text-[12px] last:border-b-0"
              >
                <span className="text-muted-foreground">{row.label}</span>
                <span className="font-semibold text-foreground">{row.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {view === "aging" ? (
        <AgingReport invoices={rows} />
      ) : (
        <>
          <DataTablePro<Invoice>
            cols={cols}
            rows={filtered}
            getRowId={(i) => i.id}
            onRowClick={(i) => setActiveId(i.id)}
            label="invoices"
            empty="No invoices match your filters."
            bulkActions={(ids, clear) => (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    void Promise.all(ids.map((id) => changeStatus(Number(id), "Paid"))).then(() =>
                      clear(),
                    );
                  }}
                >
                  <BadgeCheck className="h-3.5 w-3.5" />
                  Mark Paid
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={(event) => {
                    const picked = filtered.filter((invoice) => ids.includes(String(invoice.id)));
                    if (picked.length !== 1) {
                      toast.error("Open WhatsApp for one customer at a time");
                      return;
                    }
                    openInvoiceWhatsApp(picked[0]!, event.currentTarget);
                    clear();
                  }}
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  Send WhatsApp
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const picked = filtered.filter((invoice) => ids.includes(String(invoice.id)));
                    downloadCsv(
                      "selected-invoices.csv",
                      [
                        { key: "no", label: "Invoice number" },
                        { key: "client", label: "Client" },
                        { key: "email", label: "Email" },
                        { key: "phone", label: "Phone" },
                        { key: "total", label: "Total" },
                        { key: "received", label: "Received" },
                        { key: "balance", label: "Balance" },
                        { key: "status", label: "Status" },
                      ],
                      picked.map((invoice) => ({
                        ...invoice,
                        total: invoiceTotalOf(invoice),
                        received: collected(invoice),
                        balance: balance(invoice),
                      })),
                    );
                    toast.success(`${picked.length} invoices exported`);
                    clear();
                  }}
                >
                  <Download className="h-3.5 w-3.5" />
                  Export
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const picked = filtered.filter((invoice) => ids.includes(String(invoice.id)));
                    void Promise.all(picked.map(sendInvoiceReminder))
                      .then(() => {
                        toast.success(`${picked.length} invoice reminders queued`);
                        clear();
                      })
                      .catch((error: unknown) =>
                        toast.error(
                          error instanceof Error
                            ? error.message
                            : "Could not queue invoice reminders",
                        ),
                      );
                  }}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Send Reminder
                </Button>
              </>
            )}
            toolbar={
              <div className="flex items-center justify-between border-b bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                <span>{filtered.length} invoices in view</span>
                <span>
                  {inr(filtered.reduce((s, i) => s + invoiceTotalOf(i), 0))} total value
                </span>
              </div>
            }
          />
        </>
      )}

      {/* Detail drawer */}
      {activeInv && (
        <InvoiceDetailDrawer
          inv={activeInv}
          open={!!activeId}
          onClose={() => setActiveId(null)}
          onPayment={recordPayment}
          onStatusChange={changeStatus}
        />
      )}
    </div>
  );
}
