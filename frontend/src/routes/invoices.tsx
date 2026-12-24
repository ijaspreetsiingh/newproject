import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState, useEffect, type ReactNode } from "react";
import {
  BadgeCheck,
  Building2,
  Copy,
  Download,
  Eye,
  FileText,
  History,
  Landmark,
  MessageCircle,
  MoreVertical,
  Package as PackageIcon,
  Pencil,
  Plus,
  QrCode,
  Receipt,
  RefreshCw,
  RotateCcw,
  Save,
  ScrollText,
  Send,
  Share2,
  StickyNote,
  Trash2,
  User,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { askWhatsApp } from "@/components/crm/whatsapp-ask";
import { useLeadDetails } from "@/components/crm/lead-details-host";
import {
  defaultHsnForType,
  defaultServiceForType,
  defaultTaxForType,
  formatInrPrice,
  groupMasterListingsByType,
  quoteUnitForListingUnit,
  useMasterListingsCatalog,
} from "@/lib/master-listings";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Avatar,
  Card,
  DataTablePro,
  DescriptionList,
  FilterBar,
  NativeSelect,
  PageHeader,
  Pill,
  Progress,
  SearchBox,
  SegmentedControl,
  StatusPill,
  TabBar,
  Timeline,
  meta,
  type ProCol,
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
  usePersistentValue,
  useRecordPayment,
  useUpdateRecord,
} from "@/lib/api/hooks";
import { api } from "@/lib/api/client";
import type { TaxSummaryLine } from "@/lib/api/hooks";
import { downloadCsv } from "@/lib/api/export";
import { extraNumber, formatDate, numericId } from "@/lib/api/adapters";
import type { RecordDto, RecordInput } from "@/lib/api/types";
import { TOUR_PACKAGES, type TourPackage } from "@/features/packages/data";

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
  /** Item name printed on the invoice line. */
  desc: string;
  /** Optional longer description shown beneath the item name. */
  desc2?: string;
  /** Service / item category (Custom Item / Service, Hotel, Flight…). */
  service?: string;
  /** SAC / HSN code. */
  hsn: string;
  qty: number;
  unit: string;
  rate: number;
  disc: number;
  tax: number;
};
type Payment = { id: number; amount: number; mode: PayMode; ref: string; date: string; by: string };

/** A structured postal address used for billing and shipping. */
type Address = {
  street: string;
  city: string;
  state: string;
  pin: string;
  country: string;
};

const EMPTY_ADDRESS: Address = { street: "", city: "", state: "", pin: "", country: "India" };

const DEFAULT_SERVICE = "Custom Item / Service";
const SERVICE_OPTIONS = [
  DEFAULT_SERVICE,
  "Tour Package",
  "Hotel / Stay",
  "Flight",
  "Transfer / Cab",
  "Activity / Sightseeing",
  "Visa & Documentation",
  "Travel Insurance",
  "Meal / Catering",
];

const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat",
  "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh",
  "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan",
  "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
  "Andaman and Nicobar Islands", "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi",
  "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry",
];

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
  /** Structured billing address (falls back to `address` for older records). */
  billing?: Address;
  /** Structured shipping address; equal to billing when `shipSame` is true. */
  shipping?: Address;
  /** True when shipping mirrors the billing address. */
  shipSame?: boolean;
  /** Optional deal / order date (ISO yyyy-mm-dd). */
  dealDate?: string;
  /** Terms & conditions printed on the invoice footer. */
  terms?: string;
  /** Manual adjustment (+/-) added on top of the computed total. */
  adjustment?: number;
  /** Bank account chosen to print on the invoice. */
  bankAccountId?: string;
  /** Whether a payment QR code prints on the invoice. */
  showQr?: boolean;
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
  /** Lead record id this invoice was created from, if any. */
  sourceLeadId?: string;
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

/** Read a structured address out of a stored extra blob, tolerating old shapes. */
function readAddress(value: unknown): Address | undefined {
  if (!value || typeof value !== "object") return undefined;
  const raw = value as Record<string, unknown>;
  const address: Address = {
    street: String(raw["street"] ?? ""),
    city: String(raw["city"] ?? ""),
    state: String(raw["state"] ?? ""),
    pin: String(raw["pin"] ?? ""),
    country: String(raw["country"] ?? "India"),
  };
  return Object.values(address).some(Boolean) ? address : undefined;
}

/** Compose a single-line address string for legacy fields and PDFs. */
function addressText(address: Address): string {
  const cityLine = [address.state, address.pin].filter(Boolean).join(" ");
  return [address.street, address.city, cityLine, address.country].filter(Boolean).join(", ");
}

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
      desc2: String(item["desc2"] ?? ""),
      service: String(item["service"] ?? DEFAULT_SERVICE),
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
    ...(() => {
      const billing = readAddress(extra["billing"]);
      const shipping = readAddress(extra["shipping"]);
      const dealDate = typeof extra["dealDate"] === "string" ? extra["dealDate"] : undefined;
      const terms = typeof extra["terms"] === "string" ? extra["terms"] : undefined;
      const adjustment = typeof extra["adjustment"] === "number" ? extra["adjustment"] : undefined;
      const bankAccountId =
        typeof extra["bankAccountId"] === "string" ? extra["bankAccountId"] : undefined;
      return {
        ...(billing ? { billing } : {}),
        ...(shipping ? { shipping } : {}),
        shipSame: extra["shipSame"] === true,
        showQr: extra["showQr"] === true,
        ...(dealDate ? { dealDate } : {}),
        ...(terms ? { terms } : {}),
        ...(adjustment !== undefined ? { adjustment } : {}),
        ...(bankAccountId ? { bankAccountId } : {}),
      };
    })(),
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
    // The booking→invoice conversion (and its de-dup lookup) stores the parent
    // as `bookingId`/`bookingReference`; older records may use `sourceBooking*`.
    ...(() => {
      const bookingId = extra["sourceBookingId"] ?? extra["bookingId"];
      const bookingRef = extra["sourceBookingRef"] ?? extra["bookingReference"];
      return typeof bookingId === "string" && bookingId
        ? {
            sourceBookingId: bookingId,
            ...(typeof bookingRef === "string" && bookingRef ? { sourceBookingRef: bookingRef } : {}),
          }
        : {};
    })(),
    ...(typeof extra["sourceQuotationId"] === "string" && extra["sourceQuotationId"]
      ? { sourceQuotationId: extra["sourceQuotationId"] as string }
      : {}),
    ...(typeof extra["quotationNumber"] === "string" && extra["quotationNumber"]
      ? { sourceQuotationNo: extra["quotationNumber"] as string }
      : {}),
    ...(typeof extra["sourceLeadId"] === "string" && extra["sourceLeadId"]
      ? { sourceLeadId: extra["sourceLeadId"] as string }
      : typeof extra["leadId"] === "string" && extra["leadId"]
        ? { sourceLeadId: extra["leadId"] as string }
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
    amount: totals(invoice.items).total + (invoice.adjustment ?? 0),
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
      shipSame: invoice.shipSame ?? false,
      showQr: invoice.showQr ?? false,
      adjustment: invoice.adjustment ?? 0,
      ...(invoice.billing ? { billing: invoice.billing } : {}),
      ...(invoice.shipping ? { shipping: invoice.shipping } : {}),
      ...(invoice.dealDate ? { dealDate: invoice.dealDate } : {}),
      ...(invoice.terms ? { terms: invoice.terms } : {}),
      ...(invoice.bankAccountId ? { bankAccountId: invoice.bankAccountId } : {}),
      ...(invoice.sourceLeadId ? { sourceLeadId: invoice.sourceLeadId } : {}),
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
  return (inv.gst?.total ?? totals(inv.items).total) + (inv.adjustment ?? 0);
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
const INV_ONES = [
  "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
  "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen",
  "Eighteen", "Nineteen",
];
const INV_TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
function invTwoDigit(n: number): string {
  if (n < 20) return INV_ONES[n] ?? "";
  const t = INV_TENS[Math.floor(n / 10)] ?? "";
  const o = INV_ONES[n % 10] ?? "";
  return o ? `${t} ${o}` : t;
}
function amountInWords(n: number): string {
  const num = Math.round(n);
  if (num <= 0) return "Zero Rupees Only";
  const crore = Math.floor(num / 10000000);
  const lakh = Math.floor((num % 10000000) / 100000);
  const thousand = Math.floor((num % 100000) / 1000);
  const hundred = Math.floor((num % 1000) / 100);
  const rest = num % 100;
  const parts: string[] = [];
  if (crore) parts.push(`${invTwoDigit(crore)} Crore`);
  if (lakh) parts.push(`${invTwoDigit(lakh)} Lakh`);
  if (thousand) parts.push(`${invTwoDigit(thousand)} Thousand`);
  if (hundred) parts.push(`${INV_ONES[hundred]} Hundred`);
  if (rest) parts.push(invTwoDigit(rest));
  return `${parts.join(" ")} Rupees Only`;
}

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
  const companyPan = String(organization["pan"] ?? "");
  const companyWebsite = String(organization["website"] ?? "");
  const bankList = banksQuery.data ?? [];
  const bank = bankList.find((b) => b.id === inv.bankAccountId) ?? bankList[0];
  const t = totals(inv.items);
  const paid = collected(inv);
  const bal = t.total + (inv.adjustment ?? 0) - paid;
  const grandTotal = t.total + (inv.adjustment ?? 0);
  const advanceDate = inv.payments?.[0]?.date ? formatDate(inv.payments[0].date) : inv.date;

  return (
    <div className="mx-auto w-full max-w-[760px] border-2 border-black bg-white p-4 text-[11px] text-black shadow-sm">
      <div className="border-t-2 border-b-2 border-black py-2 text-center">
        <p className="text-[16px] font-bold uppercase tracking-[0.1em]">Tax Invoice</p>
      </div>

      <div className="mt-3 grid grid-cols-[1.3fr_1fr] gap-4">
        <div>
          <p className="text-[15px] font-bold">{companyName}</p>
          {companyAddress && <p className="text-[10px] leading-relaxed">{companyAddress}</p>}
          <p className="text-[10px]">
            {[companyPhone ? `Tel: ${companyPhone}` : "", companyEmail ? `Email: ${companyEmail}` : "", companyWebsite ? `Website: ${companyWebsite}` : "", companyPan ? `PAN: ${companyPan}` : ""]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {companyGstin && <p className="mt-1.5 text-[10.5px] font-bold">GSTIN: {companyGstin}</p>}
        </div>
        <div className="border border-black">
          <table className="w-full text-[10px]">
            <tbody>
              {[
                ["Invoice No.", inv.no],
                ["Invoice Date", inv.date],
                ["Due Date", inv.due],
                ["Place of Supply", inv.taxMode === "igst" ? "Interstate (IGST)" : "Intrastate (CGST+SGST)"],
                ["Reverse Charge", "No"],
                ["Reference", inv.sourceQuotationNo ?? inv.sourceBookingRef ?? "-"],
              ].map(([k, v]) => (
                <tr key={k} className="border-b border-black last:border-b-0">
                  <td className="px-2 py-1.5">{k}</td>
                  <td className="px-2 py-1.5 text-right font-bold">{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-4">
        <div className="border border-black p-2.5">
          <p className="mb-1.5 border-b border-black pb-1 text-[9px] font-bold uppercase tracking-[0.08em]">Billed To</p>
          <p className="text-[11.5px] font-bold">{inv.client}</p>
          {inv.company && <p className="text-[10px]">{inv.company}</p>}
          <p className="text-[10px] leading-relaxed">{inv.billing ? addressText(inv.billing) : inv.address}</p>
          {inv.phone && <p className="text-[10px]">{inv.phone}</p>}
          {inv.email && <p className="text-[10px]">{inv.email}</p>}
          {inv.gstin && <p className="mt-1.5 text-[10px] font-bold">GSTIN: {inv.gstin}</p>}
          {!inv.shipSame && inv.shipping && (
            <p className="mt-1.5 text-[10px]">
              <span className="font-semibold">Ship To: </span>{addressText(inv.shipping)}
            </p>
          )}
        </div>
        <div className="border border-black p-2.5">
          <p className="mb-1.5 border-b border-black pb-1 text-[9px] font-bold uppercase tracking-[0.08em]">Service Details</p>
          <p className="text-[11.5px] font-bold">{inv.subject}</p>
          <p className="text-[10px]">Travel Dates: {inv.dealDate ? formatDate(inv.dealDate) : inv.date}</p>
          <p className="text-[10px]">Salesperson: {inv.salesperson}</p>
          {inv.sourceBookingRef && <p className="text-[10px]">Booking Ref: {inv.sourceBookingRef}</p>}
        </div>
      </div>

      <table className="mt-3 w-full border-collapse border border-black">
        <thead>
          <tr className="bg-black text-white">
            <th className="border-r border-white px-1.5 py-2 text-center text-[9px] font-bold uppercase" style={{ width: "5%" }}>#</th>
            <th className="border-r border-white px-1.5 py-2 text-left text-[9px] font-bold uppercase" style={{ width: "36%" }}>Description</th>
            <th className="border-r border-white px-1.5 py-2 text-center text-[9px] font-bold uppercase" style={{ width: "9%" }}>HSN/SAC</th>
            <th className="border-r border-white px-1.5 py-2 text-center text-[9px] font-bold uppercase" style={{ width: "6%" }}>Qty</th>
            <th className="border-r border-white px-1.5 py-2 text-right text-[9px] font-bold uppercase" style={{ width: "12%" }}>Rate</th>
            <th className="border-r border-white px-1.5 py-2 text-right text-[9px] font-bold uppercase" style={{ width: "14%" }}>Taxable Value</th>
            <th className="border-r border-white px-1.5 py-2 text-right text-[9px] font-bold uppercase" style={{ width: "8%" }}>GST %</th>
            <th className="px-1.5 py-2 text-right text-[9px] font-bold uppercase">Amount</th>
          </tr>
        </thead>
        <tbody>
          {inv.items.map((it, idx) => {
            const lineTaxable = lineNet(it);
            const lineTax = (lineTaxable * it.tax) / 100;
            return (
              <tr key={it.id} className="border-b border-black">
                <td className="border-r border-black px-1.5 py-2 text-center">{String(idx + 1).padStart(2, "0")}</td>
                <td className="border-r border-black px-1.5 py-2">
                  <span className="block font-bold">{it.desc}</span>
                  {it.service && it.service !== DEFAULT_SERVICE && (
                    <span className="block text-[9px] uppercase tracking-wide text-slate-500">{it.service}</span>
                  )}
                  {it.desc2 && <span className="block text-[10px] text-slate-500">{it.desc2}</span>}
                </td>
                <td className="border-r border-black px-1.5 py-2 text-center">{it.hsn}</td>
                <td className="border-r border-black px-1.5 py-2 text-center">{it.qty}</td>
                <td className="border-r border-black px-1.5 py-2 text-right font-semibold">{inr(it.rate)}</td>
                <td className="border-r border-black px-1.5 py-2 text-right font-semibold">{inr(Math.round(lineTaxable))}</td>
                <td className="border-r border-black px-1.5 py-2 text-right font-semibold">{it.tax}%</td>
                <td className="px-1.5 py-2 text-right font-semibold">{inr(Math.round(lineTax))}</td>
              </tr>
            );
          })}
          <tr className="bg-slate-100 font-bold">
            <td colSpan={5} className="border-r border-black px-1.5 py-2">Total</td>
            <td className="border-r border-black px-1.5 py-2 text-right">{inr(Math.round(t.taxable))}</td>
            <td className="border-r border-black px-1.5 py-2" />
            <td className="px-1.5 py-2 text-right">{inr(Math.round(t.tax))}</td>
          </tr>
        </tbody>
      </table>

      <p className="mt-2 text-[9px]">
        <strong>SAC 9985</strong> — Tour operator services. GST as per applicable notification.
      </p>

      <div className="mt-3 border border-black p-2">
        <p className="text-[8.5px] font-bold uppercase tracking-[0.06em]">Total Invoice Value in Words</p>
        <p className="text-[11px] font-bold">{amountInWords(grandTotal)}</p>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-4">
        <div className="border border-black">
          <p className="border-b border-black bg-slate-100 px-2.5 py-1.5 text-[9px] font-bold uppercase tracking-[0.08em]">Tax Breakup</p>
          <table className="w-full text-[10px]">
            <tbody>
              <tr className="border-b border-slate-200"><td className="px-2.5 py-1.5">Taxable Value</td><td className="px-2.5 py-1.5 text-right font-bold">{inr(Math.round(t.taxable))}</td></tr>
              {inv.taxMode === "igst" ? (
                <tr className="border-b border-slate-200"><td className="px-2.5 py-1.5">IGST</td><td className="px-2.5 py-1.5 text-right font-bold">{inr(Math.round(t.tax))}</td></tr>
              ) : (
                <>
                  <tr className="border-b border-slate-200"><td className="px-2.5 py-1.5">CGST</td><td className="px-2.5 py-1.5 text-right font-bold">{inr(Math.round(t.tax / 2))}</td></tr>
                  <tr className="border-b border-slate-200"><td className="px-2.5 py-1.5">SGST</td><td className="px-2.5 py-1.5 text-right font-bold">{inr(Math.round(t.tax / 2))}</td></tr>
                </>
              )}
              <tr className="border-b border-slate-200"><td className="px-2.5 py-1.5">Total Tax</td><td className="px-2.5 py-1.5 text-right font-bold">{inr(Math.round(t.tax))}</td></tr>
              <tr className="bg-slate-100 font-bold"><td className="px-2.5 py-1.5">Total Invoice Value</td><td className="px-2.5 py-1.5 text-right">{inr(grandTotal)}</td></tr>
            </tbody>
          </table>
        </div>
        <div className="border border-black">
          <p className="border-b border-black bg-slate-100 px-2.5 py-1.5 text-[9px] font-bold uppercase tracking-[0.08em]">Payment Status</p>
          <table className="w-full text-[10px]">
            <tbody>
              <tr className="border-b border-slate-200"><td className="px-2.5 py-1.5">Advance Received ({advanceDate})</td><td className="px-2.5 py-1.5 text-right font-bold">{inr(paid)}</td></tr>
              <tr className="border-b border-slate-200"><td className="px-2.5 py-1.5">Balance Due ({inv.due})</td><td className="px-2.5 py-1.5 text-right font-bold">{inr(bal > 0 ? bal : 0)}</td></tr>
              <tr className="bg-slate-100 font-bold"><td className="px-2.5 py-1.5">Balance Payable</td><td className="px-2.5 py-1.5 text-right">₹ {bal > 0 ? bal.toLocaleString("en-IN", { maximumFractionDigits: 2 }) : "0.00"}</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-4 border-t border-black pt-2 text-[9.5px] leading-relaxed">
        <div>
          <p className="mb-1 text-[8.5px] font-bold uppercase tracking-[0.06em]">Reverse Charge Declaration</p>
          <p>Reverse charge: No. Tax is payable by the recipient on forward charge basis under Section 9(3) of CGST Act, 2017.</p>
        </div>
        <div>
          <p className="mb-1 text-[8.5px] font-bold uppercase tracking-[0.06em]">Place of Supply</p>
          <p>{inv.taxMode === "igst" ? "Interstate supply — IGST applicable." : "Intrastate supply — CGST + SGST applicable."}</p>
        </div>
      </div>

      {inv.terms && (
        <div className="mt-3 border-t border-black pt-2 text-[9px] leading-relaxed">
          <p className="mb-1.5 text-[8.5px] font-bold uppercase tracking-[0.06em]">Terms &amp; Conditions</p>
          <ol className="list-decimal pl-5">
            {inv.terms.split(/\n+/).filter(Boolean).map((l, i) => (
              <li key={i} className="mb-0.5">{l}</li>
            ))}
          </ol>
        </div>
      )}

      {inv.notes && (
        <div className="mt-3 border-t border-black pt-2 text-[9px]">
          <span className="font-semibold">Notes: </span>{inv.notes}
        </div>
      )}

      <div className="mt-5 grid grid-cols-2 gap-8 border-t border-black pt-3">
        <div>
          <p className="mb-12 text-[9px] font-bold uppercase tracking-[0.06em]">For {companyName}</p>
          <div className="mb-1.5 h-10 border-b border-dashed border-slate-400" />
          <p className="text-[10.5px] font-bold">Authorised Signatory</p>
          <p className="text-[9px]">Date: {inv.date}</p>
        </div>
        <div>
          <p className="mb-12 text-[9px] font-bold uppercase tracking-[0.06em]">Received by Client</p>
          <div className="mb-1.5 h-10 border-b border-dashed border-slate-400" />
          <p className="text-[10.5px] font-bold">{inv.client}</p>
          <p className="text-[9px]">Date: _______________</p>
        </div>
      </div>

      {bank && (
        <div className="mt-3 text-[9px] text-slate-600">
          <span className="font-semibold">{bank.name}{bank.branch ? ` · ${bank.branch}` : ""}</span> · A/c {bank.accountNumber} · IFSC {bank.ifsc}
        </div>
      )}

      <div className="mt-4 border-t border-black pt-2 text-center text-[8px] leading-relaxed">
        <p>This is a computer-generated invoice. Valid without physical signature.</p>
        <p>{companyName} · GSTIN {companyGstin || "-"} · {inv.no}</p>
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

/* ------------------------------------------------------------------ */
/* Form primitives (invoice create / edit drawer)                      */
/* ------------------------------------------------------------------ */
function FormField({
  label,
  required,
  children,
  className,
}: {
  label: string;
  required?: boolean | undefined;
  children: ReactNode;
  className?: string | undefined;
}) {
  return (
    <label className={cn("block min-w-0", className)}>
      <span className="mb-1 block text-[11.5px] font-medium text-muted-foreground">
        {label}
        {required && <span className="ml-0.5 text-destructive">*</span>}
      </span>
      {children}
    </label>
  );
}

function FFText({
  label,
  value,
  onChange,
  type = "text",
  required,
  placeholder,
  className,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: "text" | "number" | "date" | "email";
  required?: boolean;
  placeholder?: string;
  className?: string;
}) {
  return (
    <FormField label={label} required={required} className={className}>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder ?? label}
        className={inp}
      />
    </FormField>
  );
}

function FFSelect({
  label,
  value,
  onChange,
  options,
  required,
  placeholder,
  className,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
  required?: boolean;
  placeholder?: string;
  className?: string;
}) {
  return (
    <FormField label={label} required={required} className={className}>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={inp}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </FormField>
  );
}

function FormCard({
  title,
  icon,
  actions,
  children,
  className,
}: {
  title: ReactNode;
  icon?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-[16px] border border-border/70 bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]",
        className,
      )}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h4 className="flex items-center gap-2 text-[13px] font-semibold tracking-[-0.01em] text-foreground">
          {icon && <span className="text-muted-foreground">{icon}</span>}
          {title}
        </h4>
        {actions}
      </div>
      {children}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Line items editor (inside create/edit drawer)                      */
/* ------------------------------------------------------------------ */
function InvoiceLineItems({
  items,
  onChange,
}: {
  items: LineItem[];
  onChange: (v: LineItem[]) => void;
}) {
  const update = (id: number, patch: Partial<LineItem>) =>
    onChange(items.map((i) => (i.id === id ? { ...i, ...patch } : i)));
  const add = () =>
    onChange([
      ...items,
      {
        id: (items.at(-1)?.id ?? 0) + 1,
        desc: "",
        desc2: "",
        service: DEFAULT_SERVICE,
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
    <div className="space-y-3">
      {items.map((it, idx) => (
        <div key={it.id} className="rounded-[14px] border border-border/70 bg-muted/20 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Item {idx + 1}
            </span>
            <button
              type="button"
              onClick={() => remove(it.id)}
              disabled={items.length === 1}
              aria-label={`Remove item ${idx + 1}`}
              className="grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-muted-foreground transition-colors hover:bg-danger-soft hover:text-destructive disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <FFSelect
              label="Service"
              value={it.service ?? DEFAULT_SERVICE}
              onChange={(v) => update(it.id, { service: v })}
              options={SERVICE_OPTIONS}
            />
            <FFText
              label="Item Name"
              required
              value={it.desc}
              onChange={(v) => update(it.id, { desc: v })}
              placeholder="Hotel stay — 3 nights"
            />
            <FFText
              label="SAC Code"
              value={it.hsn}
              onChange={(v) => update(it.id, { hsn: v })}
              placeholder="996311"
            />
            <FFText
              label="Description (Optional)"
              value={it.desc2 ?? ""}
              onChange={(v) => update(it.id, { desc2: v })}
              placeholder="Inclusions, notes…"
            />
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
            <FFText
              label="Qty"
              type="number"
              value={String(it.qty)}
              onChange={(v) => update(it.id, { qty: Number(v) || 0 })}
            />
            <FFText
              label="Unit Rate (₹)"
              type="number"
              value={String(it.rate)}
              onChange={(v) => update(it.id, { rate: Number(v) || 0 })}
            />
            <FFText
              label="Discount (%)"
              type="number"
              value={String(it.disc)}
              onChange={(v) => update(it.id, { disc: Number(v) || 0 })}
            />
            <FFText
              label="Tax (%)"
              type="number"
              value={String(it.tax)}
              onChange={(v) => update(it.id, { tax: Number(v) || 0 })}
            />
            <FormField label="Total">
              <div className="flex h-9 items-center justify-end rounded-[10px] border border-border/70 bg-muted/50 px-3 text-sm font-semibold text-foreground">
                {inr(Math.round(lineNet(it)))}
              </div>
            </FormField>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Invoice create/edit drawer                                          */
/* ------------------------------------------------------------------ */
/** House terms shown on an invoice that has none of its own. */
const DEFAULT_INVOICE_TERMS =
  "1. 25% advance confirms the booking; the balance is due 15 days before departure.\n" +
  "2. Cancellations are subject to supplier and hotel policies.\n" +
  "3. Rates and availability are subject to confirmation at the time of booking.";

type BankAccount = {
  id: string;
  name: string;
  accountNumber: string;
  ifsc: string;
  branch: string;
};

/** Best-effort ISO (yyyy-mm-dd) from a stored display date; empty when unparseable. */
function toIsoDate(value: string | undefined): string {
  if (!value) return "";
  if (/^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");
  return `${parsed.getFullYear()}-${month}-${day}`;
}

/** Read-only label/value row used by the financial summary panel. */
function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-foreground">{value}</span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Recent invoices rail — a numbering/status reference inside the drawer */
/* ------------------------------------------------------------------ */
const RAIL_TABS = ["All", "Paid", "Unpaid / Due"] as const;
type RailTab = (typeof RAIL_TABS)[number];

function RecentInvoicesRail() {
  const financeQuery = useAllModuleRecords("finance", {});
  const [tab, setTab] = useState<RailTab>("All");
  const [q, setQ] = useState("");

  // Newest first, capped — the rail only exists to help pick the next number.
  const invoices = useMemo(() => {
    const records = [...(financeQuery.data?.items ?? [])];
    records.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
    return records.slice(0, 12).map((record) => recordToInvoice(record));
  }, [financeQuery.data]);

  const filtered = invoices.filter((i) => {
    if (tab === "Paid" && i.status !== "Paid") return false;
    if (tab === "Unpaid / Due" && i.status === "Paid") return false;
    if (q && !`${i.no} ${i.client} ${i.company}`.toLowerCase().includes(q.toLowerCase()))
      return false;
    return true;
  });

  const copyNo = (value: string) => {
    void navigator.clipboard
      .writeText(value)
      .then(() => toast.success(`Copied ${value}`))
      .catch(() => toast.error("Could not copy the invoice number"));
  };

  return (
    <aside className="hidden min-w-0 flex-col lg:col-start-1 lg:row-start-2 lg:flex">
      <div className="flex items-center gap-2">
        <History className="h-4 w-4 text-primary" />
        <p className="text-[13px] font-semibold text-foreground">Recent Invoices</p>
        <span className="ml-auto text-[11px] text-muted-foreground">{invoices.length} found</span>
      </div>
      <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
        Reference the prior numbering series &amp; status before entering your invoice number.
      </p>
      <div className="mt-3">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by #, client…"
          className={cn(inp, "h-9 text-[12.5px]")}
        />
      </div>
      <div className="mt-2 flex flex-wrap gap-1">
        {RAIL_TABS.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => setTab(option)}
            className={cn(
              "rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors",
              tab === option
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:text-foreground",
            )}
          >
            {option}
          </button>
        ))}
      </div>
      <div className="mt-3 space-y-2 pb-2">
        {financeQuery.isLoading ? (
          <p className="py-6 text-center text-[12px] text-muted-foreground">Loading invoices…</p>
        ) : filtered.length === 0 ? (
          <p className="rounded-xl border border-dashed py-8 text-center text-[12px] text-muted-foreground">
            No invoices to reference yet.
          </p>
        ) : (
          filtered.map((i) => (
            <button
              key={i.id}
              type="button"
              onClick={() => copyNo(i.no)}
              className="w-full rounded-[12px] border border-border/70 bg-muted/20 p-2.5 text-left transition-colors hover:bg-muted/40"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-1 text-[11.5px] font-semibold text-primary">
                  <span className="truncate">{i.no}</span>
                  <Copy className="h-3 w-3 shrink-0" />
                </span>
                <StatusPill v={i.status} />
              </div>
              <p className="mt-1 truncate text-[12.5px] font-medium text-foreground">{i.client}</p>
              <p className="truncate text-[11px] text-muted-foreground">{i.company}</p>
              <div className="mt-1.5 flex items-center justify-between">
                <span className="text-[11px] text-muted-foreground">{i.date}</span>
                <span className="text-[12px] font-semibold text-foreground">
                  {inr(invoiceTotalOf(i))}
                </span>
              </div>
            </button>
          ))
        )}
      </div>
      <p className="mt-auto pt-2 text-[10.5px] text-muted-foreground">
        Tip: Click any card to copy the invoice #.
      </p>
    </aside>
  );
}

function InvoiceDrawer({
  trigger,
  title,
  initial,
  onSave,
  open: openProp,
  onOpenChange,
}: {
  trigger: ReactNode;
  title: string;
  initial?: Invoice | undefined;
  onSave?: ((inv: Invoice) => Promise<boolean>) | undefined;
  /** Controlled open state (used by the edit flow); uncontrolled when omitted. */
  open?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = openProp ?? internalOpen;
  const setOpen = (next: boolean) => {
    setInternalOpen(next);
    onOpenChange?.(next);
  };
  const leadsQuery = useModuleRecords("leads", { pageSize: 500 });
  const savedLeads = leadsQuery.data?.items ?? [];
  const [tourPackages] = usePersistentValue<TourPackage[]>(
    "inventory",
    "tourPackages",
    TOUR_PACKAGES,
  );
  const savedPackages = useMemo(
    () => (tourPackages ?? []).filter((pkg) => pkg.status !== "Archived"),
    [tourPackages],
  );
  const [selectedPackageId, setSelectedPackageId] = useState<number | "">("");
  const banksQuery = useQuery({
    queryKey: ["organization", "bank-accounts"],
    queryFn: () => api.get<BankAccount[]>("/organizations/current/bank-accounts"),
  });
  const banks = banksQuery.data ?? [];
  const today = new Date().toISOString().slice(0, 10);
  const dueDefault = new Date();
  dueDefault.setDate(dueDefault.getDate() + 7);

  const [linkLead, setLinkLead] = useState("");
  const [sourceLeadId, setSourceLeadId] = useState(initial?.sourceLeadId ?? "");
  const [subject, setSubject] = useState(initial?.subject ?? "");
  const [no, setNo] = useState(initial?.no ?? "INV-DRAFT");
  const [status, setStatus] = useState<InvStatus>(initial?.status ?? "Pending");
  const [invoiceDate, setInvoiceDate] = useState(toIsoDate(initial?.date) || today);
  const [dueDate, setDueDate] = useState(
    initial?.dueISO || dueDefault.toISOString().slice(0, 10),
  );
  const [dealDate, setDealDate] = useState(initial?.dealDate ?? "");
  const [client, setClient] = useState(initial?.client ?? "");
  const [company, setCompany] = useState(initial?.company ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [email, setEmail] = useState(initial?.email ?? "");
  const [gstin, setGstin] = useState(initial?.gstin ?? "");
  const [billing, setBilling] = useState<Address>(
    initial?.billing ?? { ...EMPTY_ADDRESS, street: initial?.address ?? "" },
  );
  const [shipSame, setShipSame] = useState(initial?.shipSame ?? true);
  const [shipping, setShipping] = useState<Address>(
    initial?.shipping ??
      initial?.billing ?? { ...EMPTY_ADDRESS, street: initial?.address ?? "" },
  );
  const [items, setItems] = useState<LineItem[]>(initial?.items ?? []);
  const { items: masterItems, types: masterTypes } = useMasterListingsCatalog();
  const masterGroups = useMemo(
    () => groupMasterListingsByType(masterItems, masterTypes),
    [masterItems, masterTypes],
  );
  const [taxMode, setTaxMode] = useState<TaxMode>(initial?.taxMode ?? "cgst");
  const [terms, setTerms] = useState(initial?.terms ?? DEFAULT_INVOICE_TERMS);
  const [bankAccountId, setBankAccountId] = useState(initial?.bankAccountId ?? "");
  const [showQr, setShowQr] = useState(initial?.showQr ?? true);
  const [adjustment, setAdjustment] = useState(initial?.adjustment ?? 0);
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [previewOpen, setPreviewOpen] = useState(false);

  const applyLead = (lead: RecordDto | null) => {
    setSourceLeadId(lead?.id ?? "");
    if (!lead) return;
    setClient(lead.name);
    setCompany(String(lead.extra?.["company"] ?? ""));
    setEmail(lead.email);
    setPhone(lead.phone);
    const street = String(lead.extra?.["address"] ?? "");
    if (street) setBilling((prev) => ({ ...prev, street }));
    // Selecting a client must not discard a package that is already on the invoice.
    if (selectedPackageId !== "") return;
    setSubject(
      lead.destination && lead.destination !== "-"
        ? `${lead.destination} Tour Package`
        : "Travel services",
    );
    setItems([
      {
        id: 1,
        desc:
          lead.destination && lead.destination !== "-"
            ? `${lead.destination} travel package`
            : "Travel services",
        desc2: "",
        service: "Tour Package",
        hsn: "",
        qty: Math.max(1, Number(lead.pax) || 1),
        unit: "Pax",
        rate: Math.round((Number(lead.amount) || 0) / Math.max(1, Number(lead.pax) || 1)),
        disc: 0,
        tax: 0,
      },
    ]);
  };

  const applyPackage = (pkg: TourPackage | null) => {
    if (!pkg) {
      setSelectedPackageId("");
      return;
    }
    const pax = Math.max(1, Number(pkg.pax) || 1);
    const rate = Math.max(0, Number(pkg.price) || 0);
    setSelectedPackageId(pkg.id);
    setSubject(
      [pkg.destination, pkg.name].filter(Boolean).join(" - ") || "Travel services",
    );
    setItems([
      {
        id: 1,
        desc: pkg.name || "Travel package",
        desc2: [pkg.duration, pkg.destination].filter(Boolean).join(" · "),
        service: "Tour Package",
        hsn: "996311",
        qty: pax,
        unit: "Pax",
        rate,
        disc: 0,
        tax: 5,
      },
    ]);
  };

  // Read handoff drafts from sessionStorage (lead -> invoice, or package -> invoice).
  useEffect(() => {
    const packageRaw = window.sessionStorage.getItem("crm.packageDraft");
    if (packageRaw) {
      window.sessionStorage.removeItem("crm.packageDraft");
      window.sessionStorage.removeItem("crm.leadDraft");
      window.sessionStorage.removeItem("crm.activeLead");
      try {
        const source = JSON.parse(packageRaw) as {
          id?: number;
          name?: string;
          destination?: string;
          duration?: string;
          price?: number;
          pax?: number;
        };
        const pax = Math.max(1, Number(source.pax) || 1);
        const rate = Math.max(0, Number(source.price) || 0);
        setSelectedPackageId(typeof source.id === "number" ? source.id : "");
        setSubject(
          [source.destination, source.name].filter(Boolean).join(" - ") || "Travel services",
        );
        setItems([
          {
            id: 1,
            desc: source.name || "Travel package",
            desc2: [source.duration, source.destination].filter(Boolean).join(" · "),
            service: "Tour Package",
            hsn: "996311",
            qty: pax,
            unit: "Pax",
            rate,
            disc: 0,
            tax: 5,
          },
        ]);
        setOpen(true);
        toast.info(
          "Package carried into an invoice draft. Select the client and review pricing and GST before saving.",
        );
      } catch {
        toast.error("Could not load the selected package into an invoice");
      }
      return;
    }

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
      setSubject(
        source.destination ? `${source.destination} Tour Package` : "Travel services",
      );
      setClient(source.name ?? "");
      setCompany("");
      setEmail(source.email ?? "");
      setPhone(source.phone ?? "");
      setGstin("");
      setBilling((prev) => ({ ...prev, street: "" }));
      setItems([
        {
          id: 1,
          desc: source.destination ? `${source.destination} travel package` : "Travel services",
          desc2: "",
          service: source.destination ? "Tour Package" : DEFAULT_SERVICE,
          hsn: "",
          qty: Math.max(1, Number(source.pax) || 1),
          unit: "Pax",
          rate: Math.round((Number(source.budget) || 0) / Math.max(1, Number(source.pax) || 1)),
          disc: 0,
          tax: 0,
        },
      ]);
      setOpen(true);
      toast.info(
        "Lead details carried into an invoice draft. Review the client, pricing and GST before saving.",
      );
    } catch {
      toast.error("Could not load the selected lead into an invoice");
    }
  }, []);

  const t = totals(items);
  const grandTotal = t.total + adjustment;
  const money = (n: number) => inr(Math.round(n));

  const draft: Invoice = {
    ...(initial ?? ({} as Invoice)),
    id: initial?.id ?? Date.now(),
    no: no || "INV-DRAFT",
    date: invoiceDate || today,
    due: formatDate(dueDate || today),
    dueISO: dueDate || today,
    subject: subject || "Travel services",
    client,
    company,
    phone,
    email,
    gstin,
    address: addressText(billing) || initial?.address || "",
    billing,
    shipping: shipSame ? billing : shipping,
    shipSame,
    ...(sourceLeadId ? { sourceLeadId } : {}),
    ...(dealDate ? { dealDate } : {}),
    terms,
    adjustment,
    ...(bankAccountId ? { bankAccountId } : {}),
    showQr,
    salesperson: initial?.salesperson ?? "Unassigned",
    status,
    items,
    taxMode,
    payments: initial?.payments ?? [],
    notes,
    activity: initial?.activity ?? [],
  };

  return (
    <>
      <Sheet open={open} onOpenChange={setOpen}>
        {/* trigger is wrapped so it opens the Sheet */}
        <div onClick={() => setOpen(true)}>{trigger}</div>
        <SheetContent className="w-full overflow-y-auto sm:max-w-5xl lg:grid lg:grid-cols-[288px_minmax(0,1fr)] lg:items-start lg:gap-x-5">
          <SheetHeader className="lg:col-span-2">
            <SheetTitle className="flex items-center gap-2">
              <Receipt className="h-5 w-5 text-primary" />
              {title}
            </SheetTitle>
            <p className="mt-1 text-[12.5px] text-muted-foreground">
              Generate a tax-compliant GST invoice with live calculations.
            </p>
          </SheetHeader>

          <RecentInvoicesRail />

          <div className="mt-5 min-w-0 space-y-4 pb-2 lg:col-start-2 lg:row-start-2 lg:mt-0">
            {leadsQuery.isError && (
              <p role="alert" className="text-sm text-destructive">
                Could not load saved leads. You can retry after reconnecting to the workspace.
              </p>
            )}

            {/* Invoice details */}
            <FormCard title="Invoice Details" icon={<FileText className="h-4 w-4" />}>
              <div className="space-y-3">
                <FormField label="Link Lead (Optional)">
                  <select
                    value={linkLead}
                    onChange={(e) => {
                      const value = e.target.value;
                      setLinkLead(value);
                      applyLead(savedLeads.find((lead) => lead.id === value) ?? null);
                    }}
                    className={inp}
                  >
                    <option value="">
                      {leadsQuery.isLoading ? "Loading saved clients…" : "None — enter details manually"}
                    </option>
                    {savedLeads.map((lead) => (
                      <option key={lead.id} value={lead.id}>
                        {lead.name}
                        {lead.phone ? ` · ${lead.phone}` : ""}
                      </option>
                    ))}
                  </select>
                </FormField>

                <div className="grid gap-3 sm:grid-cols-3">
                  <FFText
                    label="Invoice Subject"
                    required
                    value={subject}
                    onChange={setSubject}
                    placeholder="Travel services"
                  />
                  <FFText
                    label="Invoice Number"
                    required
                    value={no}
                    onChange={setNo}
                    placeholder="INV-DRAFT"
                  />
                  <FormField label="Status">
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as InvStatus)}
                      className={inp}
                    >
                      {(
                        ["Pending", "Partial", "Paid", "Overdue", "Cancelled"] as InvStatus[]
                      ).map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </FormField>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <FFText
                    label="Invoice Date"
                    type="date"
                    required
                    value={invoiceDate}
                    onChange={setInvoiceDate}
                  />
                  <FFText label="Due Date" type="date" value={dueDate} onChange={setDueDate} />
                  <FFText label="Deal Date" type="date" value={dealDate} onChange={setDealDate} />
                </div>
              </div>
            </FormCard>

            {/* Client details */}
            <FormCard title="Client Details" icon={<User className="h-4 w-4" />}>
              <div className="grid gap-3 sm:grid-cols-3">
                <FFText label="Client Name" required value={client} onChange={setClient} />
                <FFText label="Company Name" value={company} onChange={setCompany} />
                <FFText label="Phone Number" value={phone} onChange={setPhone} />
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <FFText label="Email Address" type="email" value={email} onChange={setEmail} />
                <FFText
                  label="Client GSTIN / Tax ID"
                  value={gstin}
                  onChange={setGstin}
                  placeholder="22AAAAA0000A1Z5"
                />
              </div>

              <div className="mt-4 rounded-[14px] border border-border/70 bg-muted/20 p-3">
                <p className="mb-2 flex items-center gap-2 text-[12px] font-semibold text-foreground">
                  <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                  Billing Address
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <FFText
                    label="Street Address"
                    value={billing.street}
                    onChange={(v) => setBilling({ ...billing, street: v })}
                  />
                  <FFText
                    label="City"
                    value={billing.city}
                    onChange={(v) => setBilling({ ...billing, city: v })}
                  />
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  <FFSelect
                    label="State"
                    value={billing.state}
                    onChange={(v) => setBilling({ ...billing, state: v })}
                    options={INDIAN_STATES}
                    placeholder="Select state"
                  />
                  <FFText
                    label="PIN Code"
                    value={billing.pin}
                    onChange={(v) => setBilling({ ...billing, pin: v })}
                    placeholder="400001"
                  />
                  <FFText
                    label="Country"
                    value={billing.country}
                    onChange={(v) => setBilling({ ...billing, country: v })}
                  />
                </div>
              </div>

              <div className="mt-3 rounded-[14px] border border-border/70 bg-muted/20 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-2 text-[12px] font-semibold text-foreground">
                    <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                    Shipping Address
                  </p>
                  <div className="flex items-center gap-4 text-[12px]">
                    <label className="flex cursor-pointer items-center gap-1.5">
                      <input
                        type="radio"
                        name="ship-mode"
                        checked={shipSame}
                        onChange={() => setShipSame(true)}
                        className="h-3.5 w-3.5 accent-primary"
                      />
                      Same as Billing
                    </label>
                    <label className="flex cursor-pointer items-center gap-1.5">
                      <input
                        type="radio"
                        name="ship-mode"
                        checked={!shipSame}
                        onChange={() => {
                          setShipSame(false);
                          setShipping((prev) =>
                            prev.street || prev.city ? prev : { ...billing },
                          );
                        }}
                        className="h-3.5 w-3.5 accent-primary"
                      />
                      Different Shipping
                    </label>
                  </div>
                </div>
                {!shipSame && (
                  <div className="mt-3">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <FFText
                        label="Street Address"
                        value={shipping.street}
                        onChange={(v) => setShipping({ ...shipping, street: v })}
                      />
                      <FFText
                        label="City"
                        value={shipping.city}
                        onChange={(v) => setShipping({ ...shipping, city: v })}
                      />
                    </div>
                    <div className="mt-3 grid gap-3 sm:grid-cols-3">
                      <FFSelect
                        label="State"
                        value={shipping.state}
                        onChange={(v) => setShipping({ ...shipping, state: v })}
                        options={INDIAN_STATES}
                        placeholder="Select state"
                      />
                      <FFText
                        label="PIN Code"
                        value={shipping.pin}
                        onChange={(v) => setShipping({ ...shipping, pin: v })}
                      />
                      <FFText
                        label="Country"
                        value={shipping.country}
                        onChange={(v) => setShipping({ ...shipping, country: v })}
                      />
                    </div>
                  </div>
                )}
              </div>
            </FormCard>

            {/* Item details */}
            <FormCard
              title="Item Details"
              icon={<Receipt className="h-4 w-4" />}
              actions={
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setItems((prev) => [
                      ...prev,
                      {
                        id: (prev.at(-1)?.id ?? 0) + 1,
                        desc: "",
                        desc2: "",
                        service: DEFAULT_SERVICE,
                        hsn: "",
                        qty: 1,
                        unit: "Nos",
                        rate: 0,
                        disc: 0,
                        tax: 0,
                      },
                    ])
                  }
                >
                  <Plus className="h-4 w-4" />
                  Add Item
                </Button>
              }
            >
              <div className="mb-4 flex flex-wrap items-center gap-3 rounded-[12px] border border-border/70 bg-muted/25 p-3">
                <PackageIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
                <div className="min-w-0">
                  <p className="text-[12.5px] font-medium text-foreground">Use a saved package</p>
                  <p className="text-[11.5px] text-muted-foreground">
                    Fills the line item with package pricing, travellers and 5% GST. The selected
                    client stays unchanged.
                  </p>
                </div>
                <div className="ml-auto flex min-w-[260px] flex-1 items-center gap-2 sm:flex-none">
                  <select
                    value={selectedPackageId === "" ? "" : String(selectedPackageId)}
                    onChange={(e) => {
                      const value = e.target.value;
                      if (!value) {
                        setSelectedPackageId("");
                        return;
                      }
                      const pkg = savedPackages.find((item) => String(item.id) === value);
                      if (pkg) applyPackage(pkg);
                    }}
                    className={cn(inp, "min-w-[260px]")}
                    aria-label="Select a tour package"
                  >
                    <option value="">
                      {savedPackages.length === 0 ? "No saved packages yet" : "Select a package..."}
                    </option>
                    {savedPackages.map((pkg) => (
                      <option key={pkg.id} value={String(pkg.id)}>
                        {pkg.code ? `${pkg.code} - ` : ""}
                        {pkg.name}
                        {pkg.destination ? ` (${pkg.destination})` : ""}
                      </option>
                    ))}
                  </select>
                  {selectedPackageId !== "" && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setSelectedPackageId("")}
                    >
                      <X className="h-3 w-3" />
                      Clear
                    </Button>
                  )}
                </div>
              </div>
              {masterItems.length > 0 && (
                <div className="mb-4 flex flex-wrap items-center gap-3 rounded-[12px] border border-border/70 bg-muted/25 p-3">
                  <PackageIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-medium text-foreground">
                      Pick from Master Listings
                    </p>
                    <p className="text-[11.5px] text-muted-foreground">
                      Locks a snapshot of name, base rate, unit, SAC code and GST onto this invoice.
                    </p>
                  </div>
                  <div className="ml-auto flex min-w-[260px] flex-1 items-center gap-2 sm:flex-none">
                    <select
                      defaultValue=""
                      onChange={(e) => {
                        const picked = masterItems.find((m) => m.id === e.target.value);
                        if (!picked) return;
                        setItems((prev) => {
                          const nextRow: LineItem = {
                            id: (prev.at(-1)?.id ?? 0) + 1,
                            desc: picked.city ? `${picked.name} (${picked.city})` : picked.name,
                            desc2: picked.description,
                            service: defaultServiceForType(picked.type),
                            hsn: defaultHsnForType(picked.type),
                            qty: 1,
                            unit: quoteUnitForListingUnit(picked.unit),
                            rate: picked.price,
                            disc: 0,
                            tax: defaultTaxForType(picked.type),
                          };
                          if (
                            prev.length === 1 &&
                            !prev[0]?.desc.trim() &&
                            (prev[0]?.rate ?? 0) === 0
                          ) {
                            return [nextRow];
                          }
                          return [...prev, nextRow];
                        });
                        toast.success(`Added "${picked.name}" snapshot`);
                        e.target.value = "";
                      }}
                      className={cn(inp, "min-w-[260px]")}
                      aria-label="Pick an item from Master Listings"
                    >
                      <option value="">Select hotel, transport, activity…</option>
                      {masterGroups.map((group) => (
                        <optgroup key={group.type.slug} label={group.type.name}>
                          {group.items.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.name}
                              {m.city ? ` · ${m.city}` : ""} · {formatInrPrice(m.price)}/
                              {quoteUnitForListingUnit(m.unit)}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>
                </div>
              )}
              <InvoiceLineItems items={items} onChange={setItems} />
            </FormCard>

            {/* Terms + financial summary */}
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="space-y-4">
                <FormCard
                  title="Terms & Conditions"
                  icon={<ScrollText className="h-4 w-4" />}
                  actions={
                    <button
                      type="button"
                      onClick={() => setTerms(DEFAULT_INVOICE_TERMS)}
                      className="text-[12px] font-medium text-primary hover:underline"
                    >
                      Reset to Company Default
                    </button>
                  }
                >
                  <textarea
                    value={terms}
                    onChange={(e) => setTerms(e.target.value)}
                    rows={5}
                    placeholder="Enter invoice terms & conditions to appear on the PDF footer…"
                    className={cn(inp, "h-auto min-h-[120px] resize-y py-2")}
                  />
                </FormCard>

                <FormCard title="Bank Account Details" icon={<Landmark className="h-4 w-4" />}>
                  <FormField label="Bank Account">
                    <select
                      value={bankAccountId}
                      onChange={(e) => setBankAccountId(e.target.value)}
                      className={inp}
                    >
                      <option value="">
                        {banksQuery.isLoading
                          ? "Loading bank accounts…"
                          : banks.length
                            ? "Default company account"
                            : "No bank account configured"}
                      </option>
                      {banks.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                          {b.accountNumber ? ` — ${b.accountNumber}` : ""}
                          {b.branch ? ` (${b.branch})` : ""}
                        </option>
                      ))}
                    </select>
                  </FormField>
                  <label className="mt-3 flex cursor-pointer items-center justify-between gap-3 rounded-[12px] border border-border/70 bg-muted/20 p-3">
                    <span>
                      <span className="block text-[12.5px] font-medium text-foreground">
                        Payment QR Code
                      </span>
                      <span className="block text-[11.5px] text-muted-foreground">
                        Show QR code (Remittance / UPI) on this invoice
                      </span>
                    </span>
                    <input
                      type="checkbox"
                      checked={showQr}
                      onChange={(e) => setShowQr(e.target.checked)}
                      className="h-4 w-4 accent-primary"
                    />
                  </label>
                </FormCard>
              </div>

              <FormCard
                title="Financial Summary"
                icon={<Wallet className="h-4 w-4" />}
                className="h-fit"
              >
                <div className="space-y-2.5 text-[13px]">
                  <SummaryRow label="Subtotal" value={money(t.subtotal)} />
                  <SummaryRow label="Total Discount" value={`− ${money(t.disc)}`} />

                  <div className="rounded-[12px] border border-border/70 bg-muted/20 p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[12.5px] font-medium text-foreground">
                        GST Tax Treatment
                      </span>
                      <span className="text-[12.5px] font-semibold text-foreground">
                        {money(t.tax)}
                      </span>
                    </div>
                    <div className="mt-2 grid grid-cols-2 overflow-hidden rounded-lg border border-border/80 text-center text-[11px]">
                      {(["igst", "cgst"] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setTaxMode(m)}
                          className={cn(
                            "px-2 py-2 font-medium transition-colors",
                            taxMode === m
                              ? "bg-primary text-primary-foreground"
                              : "bg-card text-muted-foreground",
                          )}
                        >
                          {m === "igst" ? "IGST (Inter-State)" : "CGST + SGST (Intra-State)"}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[12.5px] text-muted-foreground">Adjustment (+/−)</span>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        value={String(adjustment)}
                        onChange={(e) => setAdjustment(Number(e.target.value) || 0)}
                        className={cn(inp, "h-8 w-24 text-right")}
                      />
                      <span className="w-20 text-right font-medium text-foreground">
                        {money(adjustment)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-border/70 pt-3 text-[15px] font-semibold text-foreground">
                    <span>Grand Total</span>
                    <span>{money(grandTotal)}</span>
                  </div>
                </div>
              </FormCard>
            </div>

            {/* Notes */}
            <FormCard title="Notes & Remarks" icon={<StickyNote className="h-4 w-4" />}>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                placeholder="Specify delivery remarks, client instructions, or payment terms…"
                className={cn(inp, "h-auto min-h-[84px] resize-y py-2")}
              />
            </FormCard>
          </div>

          <div className="sticky bottom-0 mt-5 flex flex-wrap justify-between gap-2 border-t border-border/70 bg-card pt-3 lg:col-span-2">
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
                    !client.trim() ||
                    !invoiceDate ||
                    !dueDate ||
                    dueDate < invoiceDate ||
                    grandTotal <= 0
                  ) {
                    toast.error(
                      "Add a client, valid invoice dates and priced line items before saving",
                    );
                    return;
                  }
                  if (!initial && (status === "Paid" || status === "Partial")) {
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
                {initial ? "Update Invoice" : "Create Invoice"}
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
  open: controlledOpen,
  onOpenChange,
  trigger,
}: {
  inv: Invoice;
  onRecorded: (payment: Payment) => Promise<void>;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: ReactNode;
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;
  const bal = balance(inv);
  const [amount, setAmount] = useState(String(bal));
  const [mode, setMode] = useState<PayMode>("UPI");
  const [ref, setRef] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) setAmount(String(bal));
  }, [open, bal]);

  if (bal <= 0 && !controlledOpen) return null;

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      {trigger === null ? null : trigger ? (
        <div onClick={() => setOpen(true)}>{trigger}</div>
      ) : (
        <div onClick={() => setOpen(true)}>
          <Button size="sm" variant="outline">
            <Wallet className="h-3.5 w-3.5" />
            Record Payment
          </Button>
        </div>
      )}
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
const DETAIL_TABS = ["Invoice", "Overview", "Line Items", "Payments", "Credit Notes", "Documents", "Activity"];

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
  const [tab, setTab] = useState(DETAIL_TABS[0] ?? "Invoice");
  const [payOpen, setPayOpen] = useState(false);
  const { openLead } = useLeadDetails();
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
      <SheetContent className="w-full overflow-y-auto sm:max-w-4xl">
        <SheetHeader>
          <SheetTitle className="flex flex-wrap items-center gap-2">
            {inv.no} <StatusPill v={inv.status} /> <Pill tone="blue">{inv.client}</Pill>
          </SheetTitle>
        </SheetHeader>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-muted-foreground">
            {inv.subject} · {inv.date} → Due {inv.due}
          </p>
          <p className="text-lg font-bold text-foreground">{inr(invoiceTotalOf(inv))}</p>
        </div>

        {/* Cross-module back-links */}
        {(inv.sourceBookingId || inv.sourceQuotationId || inv.sourceLeadId) && (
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
                  search={{ open: inv.sourceQuotationId }}
                  className="font-medium text-primary underline-offset-2 hover:underline"
                >
                  {inv.sourceQuotationNo || inv.sourceQuotationId.slice(-8)} →
                </Link>
              </span>
            )}
            {inv.sourceLeadId && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => openLead(inv.sourceLeadId!)}
              >
                Open lead details
              </Button>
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
            Copy Payment Link
          </Button>
          {inv.status !== "Paid" && (
            <Button
              size="sm"
              onClick={() => setPayOpen(true)}
            >
              <BadgeCheck className="h-3.5 w-3.5" />
              Mark Paid
            </Button>
          )}
        </div>
        <RecordPaymentDrawer
          inv={inv}
          trigger={null}
          open={payOpen}
          onOpenChange={setPayOpen}
          onRecorded={async (payment) => {
            await onPayment(inv.id, payment);
            if (payment.amount >= bal - 0.01) {
              onStatusChange(inv.id, "Paid");
            }
          }}
        />

        <div className="mt-4">
          <TabBar tabs={DETAIL_TABS} value={tab} onChange={setTab} />
        </div>

        {tab === "Invoice" && <InvoiceDocument inv={inv} />}

        {tab === "Overview" && (
          <div className="space-y-4">
            <DescriptionList
              items={[
                { label: "Invoice No", value: inv.no },
                { label: "Client", value: inv.client },
                { label: "Company", value: inv.company || "—" },
                { label: "Phone", value: inv.phone || "—" },
                { label: "Email", value: inv.email || "—" },
                { label: "Client GSTIN", value: inv.gstin || "—" },
                { label: "Invoice Date", value: inv.date },
                { label: "Due Date", value: inv.due },
                { label: "Deal Date", value: inv.dealDate ? formatDate(inv.dealDate) : "—" },
                {
                  label: "Tax Mode",
                  value: inv.taxMode === "igst" ? "IGST (Inter-State)" : "CGST + SGST (Intra-State)",
                },
                { label: "Salesperson", value: inv.salesperson },
                { label: "Status", value: <StatusPill v={inv.status} /> },
              ]}
            />

            <Card title="Billing & Shipping">
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Billing Address
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-foreground">
                    {inv.billing ? addressText(inv.billing) : inv.address || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Shipping Address
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-foreground">
                    {inv.shipSame
                      ? "Same as billing address"
                      : inv.shipping
                        ? addressText(inv.shipping)
                        : "—"}
                  </p>
                </div>
              </div>
            </Card>

            <Card title="Financial Summary">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>{inr(Math.round(t.subtotal))}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Discount</span>
                  <span>− {inr(Math.round(t.disc))}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    {inv.taxMode === "igst" ? "IGST" : "CGST + SGST"}
                    {inv.gst ? ` @ ${inv.gst.rate}%` : ""}
                  </span>
                  <span>{inr(taxAmt)}</span>
                </div>
                {inv.adjustment ? (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Adjustment</span>
                    <span>{inr(inv.adjustment)}</span>
                  </div>
                ) : null}
                <div className="flex justify-between border-t pt-2">
                  <span className="font-semibold">Grand Total</span>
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

            {inv.terms ? (
              <Card title="Terms & Conditions">
                <p className="whitespace-pre-line text-[13px] leading-relaxed text-muted-foreground">
                  {inv.terms}
                </p>
              </Card>
            ) : null}

            {inv.notes ? (
              <Card title="Notes & Remarks">
                <p className="whitespace-pre-line text-[13px] leading-relaxed text-muted-foreground">
                  {inv.notes}
                </p>
              </Card>
            ) : null}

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
                  {it.service && it.service !== DEFAULT_SERVICE ? (
                    <p className="text-[10.5px] font-medium uppercase tracking-wide text-primary/80">
                      {it.service}
                    </p>
                  ) : null}
                  <p className="text-xs text-muted-foreground">
                    {it.qty} {it.unit} × {inr(it.rate)} · SAC {it.hsn || "—"} · GST {it.tax}%
                    {it.disc > 0 ? ` · Disc ${it.disc}%` : ""}
                  </p>
                  {it.desc2 ? (
                    <p className="mt-0.5 text-xs text-muted-foreground">{it.desc2}</p>
                  ) : null}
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
const STATUS_OPTS = STATUS_TABS.filter((s) => s !== "All") as InvStatus[];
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
  const [editId, setEditId] = useState<number | null>(null);

  /* Restore the last saved view on this device. */
  useEffect(() => {
    try {
      const raw = localStorage.getItem("crm:invoices:saved-view");
      if (!raw) return;
      const saved = JSON.parse(raw) as Record<string, string>;
      if (saved["tab"]) setTab(saved["tab"]);
      if (saved["view"] === "table" || saved["view"] === "aging") setView(saved["view"]);
      if (typeof saved["q"] === "string") setQ(saved["q"]);
      if (saved["fSales"]) setFSales(saved["fSales"]);
      if (typeof saved["from"] === "string") setFrom(saved["from"]);
      if (typeof saved["to"] === "string") setTo(saved["to"]);
    } catch { /* ignore a malformed saved view */ }
  }, []);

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
  const editInv = rows.find((i) => i.id === editId) ?? null;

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
    if (!invoice) return;
    if (invoice.backendId) {
      try {
        await updateInvoice.mutateAsync({ id: invoice.backendId, input: { status } });
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not update invoice");
        return;
      }
    } else {
      setRows((prev) => prev.map((item) => (item.id === invId ? { ...item, status } : item)));
    }
    if (invoice.backendId) await invoicesQuery.refetch();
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

  const downloadInvoicePdf = (invoice: Invoice) => {
    void api
      .download(
        `/finance/invoices/${encodeURIComponent(invoice.no)}/invoice.pdf`,
        `${invoice.no}.pdf`,
      )
      .then(() => toast.success("Invoice PDF downloaded"))
      .catch((error: unknown) =>
        toast.error(error instanceof Error ? error.message : "Could not download invoice"),
      );
  };

  const copyInvoiceNumber = (value: string) => {
    void navigator.clipboard
      .writeText(value)
      .then(() => toast.success(`Copied ${value}`))
      .catch(() => toast.error("Could not copy the invoice number"));
  };

  const tabCounts = STATUS_TABS.map((s) => ({
    key: s,
    count: s === "All" ? rows.length : rows.filter((i) => i.status === s).length,
  }));

  const cols: ProCol<Invoice>[] = [
    {
      key: "idx",
      label: "#",
      hideable: false,
      className: "w-10",
      render: (_i, index) => (
        <span className="text-xs tabular-nums text-muted-foreground">{index + 1}</span>
      ),
    },
    {
      key: "no",
      label: "Invoice No",
      render: (i) => (
        <div className="flex items-center gap-2">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-[9px] bg-muted text-muted-foreground">
            <FileText className="h-3.5 w-3.5" />
          </span>
          <span className="font-semibold text-primary">{i.no}</span>
        </div>
      ),
      sortValue: (i) => i.no,
    },
    {
      key: "date",
      label: "Invoice Date",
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
      key: "subject",
      label: "Subject",
      render: (i) => <span className="text-muted-foreground">{i.subject}</span>,
      sortValue: (i) => i.subject,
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
      render: (i) => (
        <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          <StatusPill v={i.status} />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                title="Change status"
                className="grid h-5 w-5 place-items-center rounded-[6px] text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <Pencil className="h-3 w-3" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-40">
              <DropdownMenuLabel className="text-[11px]">Set status</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {STATUS_OPTS.map((s) => (
                <DropdownMenuItem
                  key={s}
                  disabled={s === i.status}
                  onClick={() => void changeStatus(i.id, s)}
                >
                  {s}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
      sortValue: (i) => i.status,
    },
    {
      key: "salesperson",
      label: "Created By",
      render: (i) => <Pill tone="violet">{i.salesperson.split(" ")[0]}</Pill>,
      sortValue: (i) => i.salesperson,
    },
    {
      key: "act",
      label: "",
      hideable: false,
      render: (i) => (
        <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            title="Edit invoice"
            onClick={() => setEditId(i.id)}
            className="grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                title="More actions"
                className="grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <MoreVertical className="h-3.5 w-3.5" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="font-mono text-[11px]">{i.no}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setActiveId(i.id)}>
                <Eye className="mr-2 h-4 w-4" />
                View details
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setEditId(i.id)}>
                <Pencil className="mr-2 h-4 w-4" />
                Edit invoice
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => downloadInvoicePdf(i)}>
                <Download className="mr-2 h-4 w-4" />
                Download PDF
              </DropdownMenuItem>
              <DropdownMenuItem disabled={!i.phone} onClick={() => openInvoiceWhatsApp(i)}>
                <MessageCircle className="mr-2 h-4 w-4" />
                Send on WhatsApp
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={!i.email}
                onClick={() => {
                  void sendInvoiceReminder(i)
                    .then(() => toast.success(`Reminder queued for ${i.no}`))
                    .catch((error: unknown) =>
                      toast.error(
                        error instanceof Error ? error.message : "Could not queue reminder",
                      ),
                    );
                }}
              >
                <Send className="mr-2 h-4 w-4" />
                Send by email
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => copyInvoiceNumber(i.no)}>
                <Copy className="mr-2 h-4 w-4" />
                Copy invoice #
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              {i.status !== "Paid" && (
                <DropdownMenuItem onClick={() => void changeStatus(i.id, "Paid")}>
                  <BadgeCheck className="mr-2 h-4 w-4" />
                  Mark as paid
                </DropdownMenuItem>
              )}
              {i.status !== "Cancelled" && (
                <DropdownMenuItem
                  className="text-destructive focus:text-destructive"
                  onClick={() => void changeStatus(i.id, "Cancelled")}
                >
                  <X className="mr-2 h-4 w-4" />
                  Cancel invoice
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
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
              title="Refresh invoices"
              aria-label="Refresh invoices"
              className="px-2"
              onClick={() => void invoicesQuery.refetch()}
            >
              <RefreshCw className={cn("h-4 w-4", invoicesQuery.isFetching && "animate-spin")} />
            </Button>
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
                  Create Invoice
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

      {/* Workbench: views, filters and collections */}
      <div className="mb-5">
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

      {/* Edit drawer — controlled by the row action so the list stays visible behind it */}
      {editInv && (
        <InvoiceDrawer
          key={editInv.id}
          title={`Edit Invoice ${editInv.no}`}
          initial={editInv}
          open={!!editId}
          onOpenChange={(next) => {
            if (!next) setEditId(null);
          }}
          onSave={async (inv) => {
            if (!inv.backendId) {
              toast.error("This invoice is not connected to a backend record");
              return false;
            }
            try {
              await updateInvoice.mutateAsync({
                id: inv.backendId,
                input: invoiceToRecordInput(inv),
              });
              await invoicesQuery.refetch();
              toast.success(`Invoice ${inv.no} updated`);
              setEditId(null);
              return true;
            } catch (error) {
              toast.error(error instanceof Error ? error.message : "Could not update invoice");
              return false;
            }
          }}
          trigger={<span />}
        />
      )}
    </div>
  );
}
