import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";

import { useLeadDetails } from "@/components/crm/lead-details-host";

import { buildQuoteHtml, openQuotePrint, type PrintProfile } from "@/components/crm/quote-print";

import { useQuery } from "@tanstack/react-query";

import { useEffect, useMemo, useState, type ReactNode } from "react";

import {

  ArrowRight,

  BadgeCheck,

  Ban,

  CalendarClock,

  Check,

  CheckCircle2,

  ChevronRight,

  Columns3,

  Copy,

  Download,

  ExternalLink,

  Eye,

  FileText,

  Filter,

  IndianRupee,

  LayoutGrid,

  Layers,

  Mail,

  MapPin,

  Map,

  MessageCircle,

  Palette,

  Pencil,

  RefreshCw,

  RotateCcw,

  Save,

  Plane,

  Plus,

  QrCode,

  Rows3,

  Send,

  Share2,

  Sparkles,

  Target,

  Ticket,

  Trash2,

  Trophy,

  TrendingUp,

  User,

  Wallet,

  X,

  Settings2,

  Zap,

} from "lucide-react";

import { toast } from "sonner";

import { askWhatsApp } from "@/components/crm/whatsapp-ask";

import { cn } from "@/lib/utils";

import { Button } from "@/components/ui/button";

import {

  Dialog,

  DialogContent,

  DialogHeader,

  DialogTitle,

  DialogDescription,

} from "@/components/ui/dialog";

import {

  DropdownMenu,

  DropdownMenuContent,

  DropdownMenuItem,

  DropdownMenuLabel,

  DropdownMenuSeparator,

  DropdownMenuTrigger,

} from "@/components/ui/dropdown-menu";

import { PdfImageField } from "@/components/crm/pdf-image-field";

import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";

import {

  Card,

  DataTablePro,

  DescriptionList,

  Empty,

  FormDrawer,

  KanbanBoard,

  ModuleStatusSettings,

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

  toneFor,

  type KanbanCol,

  type ProCol,

  type TimelineItem,

} from "@/components/crm/kit";

import { SendChoice } from "@/components/crm/send-choice";

import { TransitionDialog } from "@/components/crm/TransitionDialog";

import { DESTS, LEADS, STAFF, inr, type Lead } from "@/lib/crm-data";

import QRCode from "qrcode";

import { useStaffOptions } from "@/lib/staff";
import {
  defaultHsnForType,
  defaultTaxForType,
  formatInrPrice,
  groupMasterListingsByType,
  quoteUnitForListingUnit,
  useMasterListingsCatalog,
} from "@/lib/master-listings";

import {

  useCreateRecord,

  useCreateTask,

  useCurrentOrganization,

  useDeleteRecord,

  useAllModuleRecords,

  useModuleRecords,

  useModuleStatuses,

  useRateCardOptions,

  useQuotePricingPreview,

  useQuoteVersions,

  useRestoreQuoteVersion,

  useQuoteOptions,

  useCreateQuoteOption,

  useDeleteQuoteOption,

  usePresentQuoteOption,

  useTasks,

  useTransitionApply,

  useUpdateRecord,

  useUpdateTask,

  usePersistentValue,

} from "@/lib/api/hooks";

import { api } from "@/lib/api/client";

import { useAuth } from "@/lib/api/auth";

import type { TourPackage } from "@/features/packages/types";

import { downloadCsv } from "@/lib/api/export";

import { extraNumber, numericId, recordToLead } from "@/lib/api/adapters";

import type { RateCardOptionDto, RecordDto, RecordInput, TaskDto } from "@/lib/api/types";



export const Route = createFileRoute("/quotations")({
  validateSearch: (search: Record<string, unknown>): { open?: string } => {
    const open = typeof search["open"] === "string" && search["open"] ? search["open"] : undefined;
    return open ? { open } : {};
  },

  head: () =>

    meta(

      "Travel Quotations",

      "Build, send and track travel quotations with live GST totals, A4 preview and one-click invoice conversion.",

    ),

  component: Quotations,

});



/* ---------------- Types ---------------- */

type QuoteStatus = string;



type QuoteItem = {

  id: number;

  desc: string;

  hsn: string;

  qty: number;

  unit: string;

  rate: number;

  discount: number;

  tax: number;

  /** Optional pricing metadata sent to the server-side pricing engine. */
  productType?: string;

  sourceType?: string;

  sourceId?: string;

  supplierNetCost?: number;

  markupType?: "NONE" | "PERCENT" | "FLAT" | "PER_PAX";

  markupValue?: number;

  meta?: Record<string, unknown>;

};



type Quote = {

  id: number;

  recordId?: string;

  no: string;

  subject: string;

  client: string;

  company: string;

  /** "intra" = same state → CGST + SGST split; "inter" = different state → IGST */

  supplyType: "intra" | "inter";

  /** Server-authoritative totals from the quote pricing engine. */
  serverTotals?: {
    supplierNet?: number;
    markup?: number;
    subtotal?: number;
    discount?: number;
    taxable: number;
    tax: number;
    total: number;
    cgst: number;
    sgst: number;
    igst: number;
    tcs?: number;
  };

  phone: string;

  email: string;

  dest: string;

  salesperson: string;

  pax: number;

  status: QuoteStatus;

  date: string;

  validUntil: string;

  items: QuoteItem[];

  inclusions: string[];

  exclusions: string[];

  terms: string;

    notes: string;
  travellers?: Array<{ name: string; type: string; age: string; passport: string; meal: string }>;
  hotels?: Array<{ city: string; hotel: string; category: string; room: string; mealPlan: string; nights: number }>;
  transports?: Array<{ service: string; vehicle: string; route: string; pickup: string }>;
  flightDetails?: string;
  optionalServices?: Array<{ service: string; price: string; notes: string }>;
  occupancyPricing?: Array<{ occupancy: string; perPerson: number; pax: number; amount: number }>;
  cancellationPolicy?: string;
  importantNotes?: string;
  paidAmount?: number;

  costAmount?: number;

  /** Public JPG/PNG link printed as the PDF cover photo. */

  coverImage?: string;

  advancePct: number;

  activity: TimelineItem[];

  convertedTo?: string;

  convertedBookingId?: string;

  sourceLeadId?: string;

  sourceItineraryId?: string;
  sourceItineraryRef?: string;

  sourcePackageId?: string;

  itineraryDays?: Array<Record<string, unknown>>;

  /** PDF template: "classic" = trea (table-heavy navy) | "modern" = trea1 (card-based) */

  template?: "classic" | "modern";

  /** Workspace record extra JSON, used for transition required-field prefill */

  extra?: Record<string, unknown>;

};



/* ---------------- Helpers ---------------- */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];



export function fmtDate(iso: string): string {

  const parts = iso.split("-");

  const y = parts[0] ?? "";

  const m = Number(parts[1] ?? "1");

  const d = parts[2] ?? "";

  return `${d} ${MONTHS[Number.isFinite(m) ? m - 1 : 0] ?? ""} ${y}`;

}



const ONES = [

  "",

  "One",

  "Two",

  "Three",

  "Four",

  "Five",

  "Six",

  "Seven",

  "Eight",

  "Nine",

  "Ten",

  "Eleven",

  "Twelve",

  "Thirteen",

  "Fourteen",

  "Fifteen",

  "Sixteen",

  "Seventeen",

  "Eighteen",

  "Nineteen",

];

const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];



function twoDigit(n: number): string {

  if (n < 20) return ONES[n] ?? "";

  const t = TENS[Math.floor(n / 10)] ?? "";

  const o = ONES[n % 10] ?? "";

  return o ? `${t} ${o}` : t;

}



export function amountInWords(amount: number): string {

  const n = Math.round(amount);

  if (n <= 0) return "Zero Rupees Only";

  const crore = Math.floor(n / 10000000);

  const lakh = Math.floor((n % 10000000) / 100000);

  const thousand = Math.floor((n % 100000) / 1000);

  const hundred = Math.floor((n % 1000) / 100);

  const rest = n % 100;

  const parts: string[] = [];

  if (crore) parts.push(`${twoDigit(crore)} Crore`);

  if (lakh) parts.push(`${twoDigit(lakh)} Lakh`);

  if (thousand) parts.push(`${twoDigit(thousand)} Thousand`);

  if (hundred) parts.push(`${ONES[hundred] ?? ""} Hundred`);

  if (rest) parts.push(twoDigit(rest));

  return `${parts.join(" ")} Rupees Only`;

}



const lineGross = (i: QuoteItem) => i.qty * i.rate;

const lineNet = (i: QuoteItem) => lineGross(i) * (1 - i.discount / 100);



function quoteTotals(items: QuoteItem[], supplyType: "intra" | "inter" = "intra") {

  const subtotal = items.reduce((s, i) => s + lineGross(i), 0);

  const discount = items.reduce((s, i) => s + (lineGross(i) * i.discount) / 100, 0);

  const taxable = subtotal - discount;

  const tax = items.reduce((s, i) => s + (lineNet(i) * i.tax) / 100, 0);

  const total = Math.round(taxable + tax);

  // GST breakdown: intra-state → equal CGST + SGST; inter-state → full IGST

  const cgst = supplyType === "intra" ? tax / 2 : 0;

  const sgst = supplyType === "intra" ? tax / 2 : 0;

  const igst = supplyType === "inter" ? tax : 0;

  return { subtotal, discount, taxable, tax, total, cgst, sgst, igst };

}



/* ---------------- Seed data ---------------- */

const SUBJECTS = [

  "Manali Honeymoon Special — 6 Days",

  "Goa Beach Getaway — 4 Days",

  "Kashmir Winter Escape — 7 Days",

  "Kerala Backwater Tour — 5 Days",

  "Dubai City Break — 5 Days",

  "Bali Island Hopper — 6 Days",

  "Thailand Phuket & Bangkok — 6 Days",

  "Leh Ladakh Road Trip — 8 Days",

  "Shimla Family Break — 4 Days",

  "Andaman Islands Escape — 6 Days",

  "Singapore Family Fun — 5 Days",

  "Rajasthan Heritage Trail — 7 Days",

];



const STATUS_CYCLE: QuoteStatus[] = [

  "Draft",

  "Sent",

  "Accepted",

  "Sent",

  "Viewed",

  "Rejected",

  "Sent",

  "Accepted",

  "Expired",

  "Viewed",

  "Draft",

  "Sent",

  "Accepted",

  "Sent",

  "Rejected",

  "Viewed",

  "Accepted",

  "Sent",

  "Draft",

  "Expired",

  "Accepted",

  "Viewed",

  "Sent",

  "Rejected",

  "Accepted",

  "Sent",

  "Viewed",

  "Draft",

];



const INCLUSIONS = [

  "Accommodation on twin-sharing basis",

  "Daily breakfast & dinner at hotel",

  "All transfers & sightseeing by private car",

  "Assistance on arrival by our representative",

  "All applicable taxes & toll parking",

];



const EXCLUSIONS = [

  "Airfare / train fare unless specified",

  "Lunch, personal expenses & tips",

  "Entry tickets not mentioned in itinerary",

  "Anything not listed under inclusions",

];



const BASE_ITEM_LIB: Omit<QuoteItem, "id">[] = [

  {

    desc: "Hotel — Deluxe Room (per night)",

    hsn: "996311",

    qty: 3,

    unit: "Night",

    rate: 4500,

    discount: 5,

    tax: 12,

  },

  {

    desc: "Airport Transfers — Private Sedan",

    hsn: "996412",

    qty: 2,

    unit: "Trip",

    rate: 2200,

    discount: 0,

    tax: 5,

  },

  {

    desc: "Sightseeing & Activities",

    hsn: "998551",

    qty: 1,

    unit: "Pax",

    rate: 6800,

    discount: 10,

    tax: 18,

  },

  {

    desc: "Travel Insurance (per traveller)",

    hsn: "997133",

    qty: 2,

    unit: "Pax",

    rate: 950,

    discount: 0,

    tax: 18,

  },

];



function mkItems(seed: number): QuoteItem[] {

  const count = 2 + (seed % 3);

  return BASE_ITEM_LIB.slice(0, count).map((it, i) => ({

    ...it,

    id: i + 1,

    qty: it.qty + (seed % 2),

    rate: it.rate + (seed % 5) * 250,

  }));

}



function mkActivity(

  status: QuoteStatus,

  date: string,

  validUntil: string,

  salesperson: string,

): TimelineItem[] {

  const items: TimelineItem[] = [

    {

      title: "Quotation created",

      time: `${fmtDate(date)}, 10:15 AM`,

      description: `Drafted by ${salesperson}`,

      tone: "blue",

    },

  ];

  if (status !== "Draft")

    items.push({

      title: "Sent to client",

      time: `${fmtDate(date)}, 12:40 PM`,

      description: "Shared on WhatsApp & email",

      tone: "violet",

    });

  if (status === "Viewed" || status === "Accepted" || status === "Rejected")

    items.push({

      title: "Client viewed quotation",

      time: `${fmtDate(date)}, 03:05 PM`,

      tone: "orange",

    });

  if (status === "Accepted")

    items.push({

      title: "Quotation accepted",

      time: `${fmtDate(date)}, 06:20 PM`,

      description: "Advance payment link shared",

      tone: "green",

    });

  if (status === "Rejected")

    items.push({

      title: "Quotation rejected",

      time: `${fmtDate(date)}, 05:10 PM`,

      description: "Client selected another vendor",

      tone: "red",

    });

  if (status === "Expired")

    items.push({ title: "Quotation expired", time: fmtDate(validUntil), tone: "red" });

  return items;

}



const INITIAL_QUOTES: Quote[] = LEADS.slice(0, 28).map((l, i) => {

  const dest = DESTS[i % DESTS.length] ?? "Manali";

  const status = STATUS_CYCLE[i % STATUS_CYCLE.length] ?? "Draft";

  const salesperson = STAFF[(i + 1) % STAFF.length] ?? "Rahul Sharma";

  const date = `2026-${String(10 + Math.floor(i / 12)).padStart(2, "0")}-${String(2 + (i % 26)).padStart(2, "0")}`;

  const validUntil = `2026-12-${String(5 + (i % 20)).padStart(2, "0")}`;

  const advancePct = 50;

  const items = mkItems(i);

  return {

    id: i + 1,

    no: `QT-${String(1001 + i).slice(-4)}`,

    subject: SUBJECTS[i % SUBJECTS.length] ?? "Travel Package",

    client: l.name,

    company:

      i % 3 === 0 ? `${l.name.split(" ")[1] ?? "Enterprises"} Pvt. Ltd.` : "Individual Booking",

    phone: l.phone,

    email: l.email,

    dest,

    salesperson,

    pax: l.pax + 1,

    status,

    date,

    validUntil,

    items,

    inclusions: INCLUSIONS.slice(0, 4 + (i % 2)),

    exclusions: EXCLUSIONS.slice(0, 3 + (i % 2)),

    terms:

      "50% advance to confirm booking; balance before departure. Cancellation as per company policy. Rates subject to availability at the time of booking.",

    notes: i % 2 === 0 ? "Client requested a vegetarian meal plan and early check-in." : "",

    advancePct,

    supplyType: "intra" as const,

    activity: mkActivity(status, date, validUntil, salesperson),

    ...(status === "Accepted" ? { convertedTo: "" } : {}),

  };

});



function recordToQuote(record: RecordDto): Quote {

  const extra = record.extra ?? {};

  const items = Array.isArray(extra["items"]) ? (extra["items"] as QuoteItem[]) : [];

  const asStrings = (value: unknown, fallback: string[]) =>

    Array.isArray(value)

      ? value.filter((item): item is string => typeof item === "string")

      : fallback;

  const status: QuoteStatus = record.status;

  const date = record.date?.slice(0, 10) || record.createdAt.slice(0, 10);

  const validUntil = typeof extra["validUntil"] === "string" ? extra["validUntil"] : date;

  const salesperson = record.owner || "Unassigned";

  const rawPricing =
    extra["pricing"] && typeof extra["pricing"] === "object"
      ? (extra["pricing"] as Record<string, unknown>)
      : null;
  const numOr = (value: unknown) => (Number.isFinite(Number(value)) ? Number(value) : 0);
  const serverTotals = rawPricing
    ? {
        ...(rawPricing["supplierNet"] !== undefined ? { supplierNet: numOr(rawPricing["supplierNet"]) } : {}),
        ...(rawPricing["markup"] !== undefined ? { markup: numOr(rawPricing["markup"]) } : {}),
        ...(rawPricing["discount"] !== undefined ? { discount: numOr(rawPricing["discount"]) } : {}),
        taxable: numOr(rawPricing["taxable"]),
        tax: numOr(rawPricing["gst"]),
        total: numOr(rawPricing["total"]),
        cgst: numOr(rawPricing["cgst"]),
        sgst: numOr(rawPricing["sgst"]),
        igst: numOr(rawPricing["igst"]),
        tcs: numOr(rawPricing["tcs"]),
      }
    : undefined;

  return {

    id: numericId(record.id),

    recordId: record.id,

    no: record.reference || `QT-${record.id.slice(-6)}`,

    subject: record.detail || record.name,

    client: record.name,

    company: typeof extra["company"] === "string" ? extra["company"] : "Individual Booking",

    phone: record.phone,

    email: record.email,

    dest: record.destination || "—",

    salesperson,

    pax: record.pax ?? extraNumber(record, "pax", 1),

    status,

    date,

    validUntil,

    items,

    ...(serverTotals ? { serverTotals } : {}),

    inclusions: asStrings(extra["inclusions"], []),

    exclusions: asStrings(extra["exclusions"], []),

    terms: typeof extra["terms"] === "string" ? extra["terms"] : "",

        notes: record.notes,
    travellers: Array.isArray(extra["travellers"]) ? (extra["travellers"] as NonNullable<Quote["travellers"]>) : [],
    hotels: Array.isArray(extra["hotels"]) ? (extra["hotels"] as NonNullable<Quote["hotels"]>) : [],
    transports: Array.isArray(extra["transports"]) ? (extra["transports"] as NonNullable<Quote["transports"]>) : [],
    flightDetails: typeof extra["flightDetails"] === "string" ? extra["flightDetails"] : "",
    optionalServices: Array.isArray(extra["optionalServices"]) ? (extra["optionalServices"] as NonNullable<Quote["optionalServices"]>) : [],
    occupancyPricing: Array.isArray(extra["occupancyPricing"]) ? (extra["occupancyPricing"] as NonNullable<Quote["occupancyPricing"]>) : [],
    cancellationPolicy: typeof extra["cancellationPolicy"] === "string" ? extra["cancellationPolicy"] : "",
    importantNotes: typeof extra["importantNotes"] === "string" ? extra["importantNotes"] : "",
    paidAmount: typeof extra["paidAmount"] === "number" ? (extra["paidAmount"] as number) : 0,

    costAmount: typeof extra["costAmount"] === "number" ? (extra["costAmount"] as number) : 0,

    coverImage: typeof extra["coverImage"] === "string" ? extra["coverImage"] : "",

    advancePct: extraNumber(record, "advancePct", 50),

    supplyType: (extra["supplyType"] === "inter" ? "inter" : "intra") as "intra" | "inter",

    activity: [],

    ...(typeof extra["convertedTo"] === "string" && extra["convertedTo"]

      ? { convertedTo: extra["convertedTo"] }

      : {}),

    ...(typeof extra["convertedBookingId"] === "string" && extra["convertedBookingId"]

      ? { convertedBookingId: extra["convertedBookingId"] }

      : {}),

    ...(typeof extra["sourceLeadId"] === "string" ? { sourceLeadId: extra["sourceLeadId"] } : {}),

    ...(typeof extra["sourceItineraryId"] === "string"

      ? { sourceItineraryId: extra["sourceItineraryId"] }

      : {}),

    ...(typeof extra["sourcePackageId"] === "string"

      ? { sourcePackageId: extra["sourcePackageId"] }

      : {}),

    ...(Array.isArray(extra["itineraryDays"])

      ? { itineraryDays: extra["itineraryDays"] as Array<Record<string, unknown>> }

      : {}),

    template: (extra["template"] === "modern" ? "modern" : "classic") as "classic" | "modern",

    extra,

  };

}



function quoteToRecordInput(quote: Quote): RecordInput {

  return {

    name: quote.client,

    reference: quote.no,

    detail: quote.subject,

    destination: quote.dest,

    owner: quote.salesperson,

    date: quote.date,

    amount: quoteTotals(quote.items, quote.supplyType).total,

    status: quote.status,

    pax: quote.pax,

    email: quote.email,

    phone: quote.phone,

    notes: quote.notes,

    extra: {

      company: quote.company,

      validUntil: quote.validUntil,

      validTo: quote.validUntil,

      items: quote.items,

      quoteItems: quote.items.map((item) => ({

        label: item.desc,

        hsn: item.hsn,

        qty: item.qty,

        rate: lineNet(item) / Math.max(item.qty, 1),

        gstRate: item.tax,

        productType: item.productType ?? "OTHER",

        sourceType: item.sourceType ?? "manual",

        ...(item.sourceId ? { sourceId: item.sourceId } : {}),

        ...(item.supplierNetCost !== undefined ? { supplierNetCost: item.supplierNetCost } : {}),

        ...(item.markupType ? { markupType: item.markupType } : {}),

        ...(item.markupValue !== undefined ? { markupValue: item.markupValue } : {}),

        ...(item.discount ? { discountPct: item.discount } : {}),

        ...(item.meta ? { meta: item.meta } : {}),

      })),

      inclusions: quote.inclusions,

      exclusions: quote.exclusions,

            terms: quote.terms,
      ...(quote.travellers ? { travellers: quote.travellers } : {}),
      ...(quote.hotels ? { hotels: quote.hotels } : {}),
      ...(quote.transports ? { transports: quote.transports } : {}),
      ...(quote.flightDetails ? { flightDetails: quote.flightDetails } : {}),
      ...(quote.optionalServices ? { optionalServices: quote.optionalServices } : {}),
      ...(quote.occupancyPricing ? { occupancyPricing: quote.occupancyPricing } : {}),
      ...(quote.cancellationPolicy ? { cancellationPolicy: quote.cancellationPolicy } : {}),
      ...(quote.importantNotes ? { importantNotes: quote.importantNotes } : {}),
      ...(quote.coverImage ? { coverImage: quote.coverImage } : {}),

      advancePct: quote.advancePct,

      paidAmount: quote.paidAmount ?? 0,

      costAmount: quote.costAmount ?? 0,

      supplyType: quote.supplyType,

      template: quote.template ?? "classic",

      convertedTo: quote.convertedTo ?? "",

      ...(quote.convertedBookingId ? { convertedBookingId: quote.convertedBookingId } : {}),

      ...(quote.itineraryDays

        ? {

            itinerary: quote.itineraryDays.map((day) => ({

              title: String(day["title"] ?? ""),

              detail: String(day["detail"] ?? day["description"] ?? day["desc"] ?? ""),

              activities: day["activities"],

              meals: day["meals"],

              hotel: day["hotel"],

              transport: day["transport"],

            })),

          }

        : {}),

      ...(quote.sourceLeadId ? { sourceLeadId: quote.sourceLeadId } : {}),

      ...(quote.sourceItineraryId ? { sourceItineraryId: quote.sourceItineraryId } : {}),

      ...(quote.sourcePackageId ? { sourcePackageId: quote.sourcePackageId } : {}),

      ...(quote.itineraryDays ? { itineraryDays: quote.itineraryDays } : {}),

    },

  };

}



const STATUS_TABS = ["All"];

const QUICK_NONE = "All quotations";

const QUICK_VIEWS = [

  "Drafts to send",

  "Awaiting response",

  "Won",

  "Expired / Rejected",

  "High value (₹1L+)",

  "Missing contact",

] as const;



/** Default quotation statuses used by the composer until the workspace configures its own. */

const DEFAULT_QUOTATION_STATUSES = ["Draft", "Sent", "Viewed", "Accepted", "Rejected", "Expired"];

const DEPARTMENTS = "travl.js Travels Pvt. Ltd.";



/* ---------------- Small primitives ---------------- */

const inp =

  "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";



export function QrPlaceholder({

  size = 84,

  upiId = "trevion@hdfcbank",

  amount = 0,

  payee = "Company",

}: {

  size?: number;

  upiId?: string;

  amount?: number;

  payee?: string;

}) {

  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {

    let cancelled = false;

    if (!upiId) {

      setSrc(null);

      return;

    }

    const pa = encodeURIComponent(upiId);

    const pn = encodeURIComponent(payee);

    const am = Number.isFinite(amount) && amount > 0 ? amount.toFixed(2) : "";

    const url = `upi://pay?pa=${pa}&pn=${pn}${am ? `&am=${am}` : ""}&cu=INR`;

    QRCode.toDataURL(url, { width: size * 2, margin: 1, color: { dark: "#0f172a", light: "#ffffff" } })

      .then((dataUrl) => {

        if (!cancelled) setSrc(dataUrl);

      })

      .catch(() => {

        if (!cancelled) setSrc(null);

      });

    return () => {

      cancelled = true;

    };

  }, [upiId, amount, payee, size]);

  if (!src) {

    return (

      <div

        className="grid shrink-0 grid-cols-7 gap-[2px] rounded border bg-white p-1.5"

        style={{ width: size, height: size }}

        aria-label="UPI payment QR"

      >

        {Array.from({ length: 49 }, (_, i) => (

          <span key={i} className="rounded-[1px] bg-slate-200" />

        ))}

      </div>

    );

  }

  return (

    <img

      src={src}

      alt="UPI payment QR"

      width={size}

      height={size}

      className="shrink-0 rounded border bg-white p-1"

    />

  );

}



function BulletEditor({

  title,

  items,

  onChange,

}: {

  title: string;

  items: string[];

  onChange: (v: string[]) => void;

}) {

  const update = (idx: number, v: string) => onChange(items.map((x, i) => (i === idx ? v : x)));

  const remove = (idx: number) => onChange(items.filter((_, i) => i !== idx));

  return (

    <div className="rounded-[16px] border border-border/70 bg-muted/25 p-4">

      <div className="mb-3 flex items-center justify-between">

        <h4 className="text-sm font-semibold text-foreground">{title}</h4>

        <Button variant="outline" size="sm" onClick={() => onChange([...items, ""])}>

          <Plus className="h-3.5 w-3.5" />

          Add

        </Button>

      </div>

      <div className="space-y-2">

        {items.map((it, idx) => (

          <div key={idx} className="flex items-center gap-2">

            <span className="text-muted-foreground">•</span>

            <input

              className={inp}

              value={it}

              onChange={(e) => update(idx, e.target.value)}

              placeholder="Add a point"

            />

            <button

              onClick={() => remove(idx)}

              title="Remove"

              className="grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-muted-foreground hover:bg-accent"

            >

              <X className="h-3.5 w-3.5" />

            </button>

          </div>

        ))}

        {items.length === 0 && (

          <p className="py-2 text-xs text-muted-foreground">No {title.toLowerCase()} added yet.</p>

        )}

      </div>

    </div>

  );

}



/* ---------------- A4 document ---------------- */

function useQuotationBusinessProfile() {

  const organizationQuery = useCurrentOrganization();

  const banksQuery = useQuery({

    queryKey: ["organization", "bank-accounts"],

    queryFn: () =>

      api.get<

        Array<{ id: string; name: string; accountNumber: string; ifsc: string; branch: string }>

      >("/organizations/current/bank-accounts"),

  });

  const organization = organizationQuery.data ?? {};

  return {

    companyName: String(

      organization["legalName"] || organization["name"] || "Company profile not set",

    ),

    address: String(organization["address"] ?? ""),

    gstin: String(organization["gstin"] ?? ""),

    logoUrl: String(organization["logoUrl"] ?? ""),

    phone: String(organization["phone"] ?? ""),

    email: String(organization["supportEmail"] ?? ""),

    bank: banksQuery.data?.[0],

  };

}



function QuoteDoc({ q }: { q: Quote }) {

  const profile = useQuotationBusinessProfile();

  const t = quoteTotals(q.items, q.supplyType);

  return (

    <div className="mx-auto w-full max-w-[720px] rounded-lg border bg-white p-6 text-slate-800 shadow-sm">

      <div className="flex items-start justify-between border-b-2 border-slate-800 pb-3">

        <div className="flex items-start gap-3">

          <div className="grid h-11 w-11 place-items-center rounded-lg bg-slate-900 text-sm font-black text-white">

            {profile.companyName.slice(0, 2).toUpperCase()}

          </div>

          <div>

            <p className="text-base font-extrabold uppercase tracking-tight text-slate-900">

              {profile.companyName}

            </p>

            <p className="text-[11px] text-slate-500">

              {profile.address || "Company address not configured"}

            </p>

            <p className="text-[11px] text-slate-500">

              {[profile.gstin ? `GSTIN: ${profile.gstin}` : "", profile.phone, profile.email]

                .filter(Boolean)

                .join(" · ") || "Complete the company profile to show tax and contact details."}

            </p>

          </div>

        </div>

        <div className="text-right">

          <p className="text-lg font-black tracking-wide text-slate-900">QUOTATION</p>

          <p className="text-[11px] text-slate-500">No: {q.no}</p>

          <p className="text-[11px] text-slate-500">Date: {fmtDate(q.date)}</p>

          <p className="text-[11px] text-slate-500">Valid: {fmtDate(q.validUntil)}</p>

        </div>

      </div>



      <div className="mt-4 grid grid-cols-2 gap-4 text-[11px]">

        <div>

          <p className="font-semibold uppercase tracking-wide text-slate-400">Quotation For</p>

          <p className="mt-1 text-sm font-bold text-slate-900">{q.client}</p>

          <p className="text-slate-500">{q.company}</p>

          <p className="text-slate-500">{q.phone}</p>

          <p className="text-slate-500">{q.email}</p>

        </div>

        <div className="text-right">

          <p className="font-semibold uppercase tracking-wide text-slate-400">Trip Summary</p>

          <p className="mt-1 text-slate-700">

            <b>{q.dest}</b> · {q.pax} Travellers

          </p>

          <p className="text-slate-500">Consultant: {q.salesperson}</p>

          <p className="text-slate-500">Prepared by: {profile.companyName}</p>

        </div>

      </div>



      <p className="mt-4 text-center text-sm font-bold text-slate-900">{q.subject}</p>



      <table className="mt-4 w-full border-collapse text-[11px]">

        <thead>

          <tr className="bg-slate-900 text-left text-white">

            <th className="px-2 py-1.5">#</th>

            <th className="px-2 py-1.5">Description</th>

            <th className="px-2 py-1.5">SAC</th>

            <th className="px-2 py-1.5 text-right">Qty</th>

            <th className="px-2 py-1.5 text-right">Rate</th>

            <th className="px-2 py-1.5 text-right">Disc%</th>

            <th className="px-2 py-1.5 text-right">Tax%</th>

            <th className="px-2 py-1.5 text-right">Amount</th>

          </tr>

        </thead>

        <tbody>

          {q.items.map((i, idx) => (

            <tr key={i.id} className="border-b border-slate-200">

              <td className="px-2 py-1.5">{idx + 1}</td>

              <td className="px-2 py-1.5">{i.desc}</td>

              <td className="px-2 py-1.5">{i.hsn}</td>

              <td className="px-2 py-1.5 text-right">

                {i.qty} {i.unit}

              </td>

              <td className="px-2 py-1.5 text-right">{inr(i.rate)}</td>

              <td className="px-2 py-1.5 text-right">{i.discount}%</td>

              <td className="px-2 py-1.5 text-right">{i.tax}%</td>

              <td className="px-2 py-1.5 text-right font-medium">{inr(Math.round(lineNet(i)))}</td>

            </tr>

          ))}

        </tbody>

      </table>



      <div className="mt-3 flex flex-col items-end">

        <div className="w-full max-w-[260px] space-y-1 text-[11px]">

          <Row k="Subtotal" v={inr(Math.round(t.subtotal))} />

          <Row k="Discount" v={`- ${inr(Math.round(t.discount))}`} />

          <Row k="Taxable Value" v={inr(Math.round(t.taxable))} />

          {q.supplyType === "intra" ? (

            <>

              <Row k={`CGST (avg ${(t.taxable > 0 ? (t.cgst / t.taxable) * 100 : 0).toFixed(1)}%)`} v={inr(Math.round(t.cgst))} />

              <Row k={`SGST (avg ${(t.taxable > 0 ? (t.sgst / t.taxable) * 100 : 0).toFixed(1)}%)`} v={inr(Math.round(t.sgst))} />

            </>

          ) : (

            <Row k={`IGST (avg ${(t.taxable > 0 ? (t.igst / t.taxable) * 100 : 0).toFixed(1)}%)`} v={inr(Math.round(t.igst))} />

          )}

          <div className="flex justify-between border-t-2 border-slate-800 pt-1.5 text-sm font-bold text-slate-900">

            <span>Grand Total</span>

            <span>{inr(t.total)}</span>

          </div>

        </div>

        <p className="mt-2 text-[11px] italic text-slate-600">

          Amount in words: <b>{amountInWords(t.total)}</b>

        </p>

      </div>



      <div className="mt-4 grid grid-cols-2 gap-4 text-[11px]">

        <div>

          <p className="font-semibold uppercase tracking-wide text-slate-400">Inclusions</p>

          <ul className="mt-1 list-disc space-y-0.5 pl-4 text-slate-600">

            {q.inclusions.map((x, i) => (

              <li key={i}>{x}</li>

            ))}

          </ul>

        </div>

        <div>

          <p className="font-semibold uppercase tracking-wide text-slate-400">Exclusions</p>

          <ul className="mt-1 list-disc space-y-0.5 pl-4 text-slate-600">

            {q.exclusions.map((x, i) => (

              <li key={i}>{x}</li>

            ))}

          </ul>

        </div>

      </div>



      <div className="mt-4 rounded border border-slate-200 p-2 text-[10px] leading-relaxed text-slate-500">

        <p className="font-semibold text-slate-700">Terms &amp; Conditions</p>

        <p>{q.terms}</p>

      </div>



      <div className="mt-5 flex items-end justify-between">

        <div className="flex items-center gap-3">

          <QrPlaceholder size={70} upiId="trevion@hdfcbank" amount={t.total} payee={profile.companyName} />

          <p className="text-[10px] text-slate-500">

            {profile.bank ? (

              <>

                <b>{profile.bank.name}</b>

                <br />

                A/c {profile.bank.accountNumber}

                <br />

                IFSC {profile.bank.ifsc}

              </>

            ) : (

              "Payment account not configured. Add a verified company bank account before sending this quotation."

            )}

          </p>

        </div>

        <div className="text-center text-[11px]">

          <div className="mb-1 h-10 w-40 border-b border-dashed border-slate-400" />

          <p className="font-semibold text-slate-700">For {profile.companyName}</p>

          <p className="text-slate-400">Authorised Signatory</p>

        </div>

      </div>

    </div>

  );

}



function Row({ k, v }: { k: string; v: string }) {

  return (

    <div className="flex justify-between">

      <span className="text-slate-500">{k}</span>

      <span className="font-medium text-slate-800">{v}</span>

    </div>

  );

}



/* ---------------- Line items editor ---------------- */

/** The billable unit for a contracted rate, derived from how it is priced. */

function rateUnit(basis: string): string {

  return /night/i.test(basis) ? "Night" : "Stay";

}



/** The line-item wording for a picked rate, e.g. "Taj (Deluxe · MAP) · Mumbai". */

function rateDescription(rate: RateCardOptionDto): string {

  const room = [rate.roomType, rate.mealPlan].filter(Boolean).join(" · ");

  return [rate.hotelName, room && `(${room})`, rate.city].filter(Boolean).join(" · ");

}



function LineItemsEditor({

  items,

  packages = [],

  supplyType = "intra",

  onSupplyTypeChange,

  onChange,

}: {

  items: QuoteItem[];

  packages?: TourPackage[];

  supplyType?: "intra" | "inter";

  onSupplyTypeChange?: (v: "intra" | "inter") => void;

  onChange: (v: QuoteItem[]) => void;

}) {

  const t = quoteTotals(items, supplyType);

  const { roleKey, permissions } = useAuth();

  const canSeeCosts =
    roleKey === "company_admin" ||
    roleKey === "branch_manager" ||
    permissions?.modules === "*" ||
    (Array.isArray(permissions?.modules) &&
      (permissions.modules.includes("hotels") || permissions.modules.includes("finance")));

  const { data: rateData } = useRateCardOptions();

  const { items: masterItems, types: masterTypes } = useMasterListingsCatalog();

  const masterGroups = useMemo(
    () => groupMasterListingsByType(masterItems, masterTypes),
    [masterItems, masterTypes],
  );

  const rates = useMemo(() => rateData?.items ?? [], [rateData]);

  const rateGroups = useMemo((): Array<[string, RateCardOptionDto[]]> => {

    const groups: Record<string, RateCardOptionDto[]> = {};

    for (const rate of rates) {

      const key = rate.city ? `${rate.hotelName} · ${rate.city}` : rate.hotelName;

      groups[key] = [...(groups[key] ?? []), rate];

    }

    return Object.entries(groups);

  }, [rates]);

  const update = (id: number, patch: Record<string, unknown>) =>

    onChange(items.map((i) => (i.id === id ? ({ ...i, ...patch } as QuoteItem) : i)));

  const nextId = () => (items.at(-1)?.id ?? 0) + 1;

  const add = () =>

    onChange([

      ...items,

      {

        id: nextId(),

        desc: "",

        hsn: "",

        qty: 1,

        unit: "Nos",

        rate: 0,

        discount: 0,

        tax: 18,

      },

    ]);

  const remove = (id: number) => onChange(items.filter((i) => i.id !== id));

  return (

    <div className="rounded-[16px] border border-border/70 bg-muted/25 p-4">

      <h4 className="mb-3 text-sm font-semibold text-foreground">Item Details</h4>

      {(packages.length > 0 || rates.length > 0 || masterItems.length > 0) && (

        <div className="mb-3 flex flex-wrap items-center gap-3">

          {masterItems.length > 0 && (

            <div className="flex flex-wrap items-center gap-2">

              <span className="text-xs text-muted-foreground">Add from Master Listings:</span>

              <select

                className={cn(inp, "w-72")}

                defaultValue=""

                onChange={(e) => {

                  const picked = masterItems.find((m) => m.id === e.target.value);

                  if (!picked) return;

                  onChange([

                    ...items,

                    {

                      id: nextId(),

                      desc: picked.city ? `${picked.name} (${picked.city})` : picked.name,

                      hsn: defaultHsnForType(picked.type),

                      qty: 1,

                      unit: quoteUnitForListingUnit(picked.unit),

                      rate: picked.price,

                      discount: 0,

                      tax: defaultTaxForType(picked.type),

                    },

                  ]);

                  e.target.value = "";

                }}

              >

                <option value="">— Pick hotel, transport, activity… —</option>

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

          )}

          {packages.length > 0 && (

            <div className="flex flex-wrap items-center gap-2">

              <span className="text-xs text-muted-foreground">Auto-add from package:</span>

              <select

                className={cn(inp, "w-64")}

                defaultValue=""

                onChange={(e) => {

                  const pkg = packages.find((p) => String(p.id) === e.target.value);

                  if (!pkg) return;

                  onChange([

                    ...items,

                    {

                      id: nextId(),

                      desc: `${pkg.name}${pkg.destination ? ` · ${pkg.destination}` : ""}`,

                      hsn: "",

                      qty: 1,

                      unit: "Package",

                      rate: pkg.price || 0,

                      discount: 0,

                      tax: 5,

                    },

                  ]);

                  e.target.value = "";

                }}

              >

                <option value="">— Select a package —</option>

                {packages.map((p) => (

                  <option key={p.id} value={p.id}>

                    {p.name} · {p.destination} · ₹{p.price}

                  </option>

                ))}

              </select>

            </div>

          )}

          {rates.length > 0 && (

            <div className="flex flex-wrap items-center gap-2">

              <span className="text-xs text-muted-foreground">Add from rate card:</span>

              <select

                className={cn(inp, "w-72")}

                defaultValue=""

                onChange={(e) => {

                  const rate = rates.find((r) => r.id === e.target.value);

                  if (!rate) return;

                  onChange([

                    ...items,

                    {

                      id: nextId(),

                      desc: rateDescription(rate),

                      hsn: "996311",

                      qty: 1,

                      unit: rateUnit(rate.basis),

                      rate: rate.effectiveSellingPrice ?? rate.sellingPrice,

                      discount: 0,

                      tax: 5,

                      productType: "HOTEL",

                      sourceType: "hotel_rate",

                      sourceId: rate.id,

                      meta: {
                        ...(rate.effectiveMealPlan ? { mealPlan: rate.effectiveMealPlan } : {}),
                      },

                    },

                  ]);

                  e.target.value = "";

                }}

              >

                <option value="">— Select a saved rate —</option>

                {rateGroups.map(([hotel, group]) => (

                  <optgroup key={hotel} label={hotel}>

                    {group.map((r: RateCardOptionDto) => (

                      <option key={r.id} value={r.id}>

                        {r.roomType} ({r.mealPlan}) · {r.basis} · {r.currency} {r.sellingPrice}

                      </option>

                    ))}

                  </optgroup>

                ))}

              </select>

            </div>

          )}

        </div>

      )}

      <div className="overflow-x-auto">

        <table className="w-full text-sm">

          <thead className="text-left text-xs text-muted-foreground">

            <tr>

              <th className="py-2 pr-2 font-semibold">Description</th>

              <th className="py-2 pr-2 font-semibold">HSN/SAC</th>

              <th className="py-2 pr-2 font-semibold">Qty</th>

              <th className="py-2 pr-2 font-semibold">Unit</th>

              <th className="py-2 pr-2 font-semibold">Rate</th>

              <th className="py-2 pr-2 font-semibold">Disc%</th>

              <th className="py-2 pr-2 font-semibold">Tax%</th>

              {canSeeCosts && <th className="py-2 pr-2 font-semibold">Cost / Markup</th>}

              <th className="py-2 pr-2 text-right font-semibold">Amount</th>

              <th className="w-8" />

            </tr>

          </thead>

          <tbody>

            {items.map((i) => (

              <tr key={i.id} className="border-t">

                <td className="py-2 pr-2">

                  <input

                    className={inp}

                    value={i.desc}

                    onChange={(e) => update(i.id, { desc: e.target.value })}

                    placeholder="Service description"

                  />

                </td>

                <td className="py-2 pr-2">

                  <input

                    className={cn(inp, "w-20")}

                    value={i.hsn}

                    onChange={(e) => update(i.id, { hsn: e.target.value })}

                  />

                </td>

                <td className="py-2 pr-2">

                  <input

                    type="number"

                    className={cn(inp, "w-16")}

                    value={i.qty}

                    onChange={(e) => update(i.id, { qty: Number(e.target.value) })}

                  />

                </td>

                <td className="py-2 pr-2">

                  <input

                    className={cn(inp, "w-16")}

                    value={i.unit}

                    onChange={(e) => update(i.id, { unit: e.target.value })}

                  />

                </td>

                <td className="py-2 pr-2">

                  <input

                    type="number"

                    className={cn(inp, "w-24")}

                    value={i.rate}

                    onChange={(e) => update(i.id, { rate: Number(e.target.value) })}

                  />

                </td>

                <td className="py-2 pr-2">

                  <input

                    type="number"

                    className={cn(inp, "w-16")}

                    value={i.discount}

                    onChange={(e) => update(i.id, { discount: Number(e.target.value) })}

                  />

                </td>

                <td className="py-2 pr-2">

                  <input

                    type="number"

                    className={cn(inp, "w-16")}

                    value={i.tax}

                    onChange={(e) => update(i.id, { tax: Number(e.target.value) })}

                  />

                </td>

                {canSeeCosts && (
                  <td className="py-2 pr-2">
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        className={cn(inp, "w-20")}
                        value={i.supplierNetCost ?? ""}
                        placeholder="Net"
                        title="Supplier net cost per unit"
                        onChange={(e) =>
                          update(i.id, {
                            supplierNetCost: e.target.value === "" ? undefined : Number(e.target.value),
                          })
                        }
                      />
                      <select
                        className={cn(inp, "w-20")}
                        value={i.markupType ?? "PERCENT"}
                        title="Markup type"
                        onChange={(e) => update(i.id, { markupType: e.target.value as QuoteItem["markupType"] })}
                      >
                        <option value="PERCENT">%</option>
                        <option value="FLAT">Flat</option>
                        <option value="PER_PAX">/pax</option>
                        <option value="NONE">None</option>
                      </select>
                      <input
                        type="number"
                        className={cn(inp, "w-16")}
                        value={i.markupValue ?? ""}
                        placeholder="0"
                        title="Markup value"
                        onChange={(e) => update(i.id, { markupValue: Number(e.target.value) })}
                      />
                    </div>
                  </td>
                )}

                <td className="py-2 pr-2 text-right font-medium">{inr(Math.round(lineNet(i)))}</td>

                <td className="py-2">

                  <button

                    onClick={() => remove(i.id)}

                    disabled={items.length === 1}

                    title="Remove line"

                    className="grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-muted-foreground hover:bg-accent disabled:opacity-40"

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

      <div className="mt-3 flex items-center gap-3">

        <span className="text-xs font-medium text-muted-foreground">Supply type:</span>

        <label className="flex cursor-pointer items-center gap-1.5 text-xs">

          <input

            type="radio"

            name="supplyType"

            value="intra"

            checked={supplyType === "intra"}

            onChange={() => onSupplyTypeChange?.("intra")}

            className="accent-primary"

          />

          Intra-state (CGST + SGST)

        </label>

        <label className="flex cursor-pointer items-center gap-1.5 text-xs">

          <input

            type="radio"

            name="supplyType"

            value="inter"

            checked={supplyType === "inter"}

            onChange={() => onSupplyTypeChange?.("inter")}

            className="accent-primary"

          />

          Inter-state (IGST)

        </label>

      </div>

      <div className="mt-4 rounded-lg bg-muted/50 p-3">

        <h5 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">

          Financial Summary

        </h5>

        <div className="space-y-1.5 text-sm">

          <SummaryRow k="Subtotal" v={inr(Math.round(t.subtotal))} />

          <SummaryRow k="Discount" v={`- ${inr(Math.round(t.discount))}`} />

          <SummaryRow k="Taxable Value" v={inr(Math.round(t.taxable))} />

          {supplyType === "intra" ? (

            <>

              <SummaryRow k={`CGST (avg ${(t.tax > 0 ? (t.cgst / t.taxable) * 100 : 0).toFixed(1)}%)`} v={inr(Math.round(t.cgst))} />

              <SummaryRow k={`SGST (avg ${(t.tax > 0 ? (t.sgst / t.taxable) * 100 : 0).toFixed(1)}%)`} v={inr(Math.round(t.sgst))} />

            </>

          ) : (

            <SummaryRow k={`IGST (avg ${(t.tax > 0 && t.taxable > 0 ? (t.igst / t.taxable) * 100 : 0).toFixed(1)}%)`} v={inr(Math.round(t.igst))} />

          )}

          <div className="flex justify-between border-t pt-1.5 text-base font-bold">

            <span>Grand Total</span>

            <span>{inr(t.total)}</span>

          </div>

          <p className="pt-1 text-xs italic text-muted-foreground">{amountInWords(t.total)}</p>

        </div>

      </div>

    </div>

  );

}



function SummaryRow({ k, v }: { k: string; v: string }) {

  return (

    <div className="flex justify-between">

      <span className="text-muted-foreground">{k}</span>

      <span className="font-medium">{v}</span>

    </div>

  );

}



/* ---------------- Template Picker Dialog ---------------- */

type QuoteTemplate = "classic" | "modern";



const TEMPLATE_META: Record<QuoteTemplate, {

  label: string;

  tagline: string;

  features: string[];

  accentBg: string;

  accentText: string;

  badgeBg: string;

  preview: ReactNode;

}> = {

  classic: {

    label: "Classic",

    tagline: "Clean, table-driven A4 — trusted by travel agencies",

    features: ["Navy professional header", "GST-compliant line-item table", "Compact 2-page layout", "Includes/excludes block"],

    accentBg: "bg-[#1a3a5c]",

    accentText: "text-white",

    badgeBg: "bg-[#1a3a5c]/10 text-[#1a3a5c]",

    preview: (

      <div className="relative h-full w-full overflow-hidden rounded bg-white p-2 text-[6px] leading-tight select-none">

        {/* header */}

        <div className="flex items-start justify-between border-b-2 border-[#1a3a5c] pb-1 mb-1">

          <div>

            <div className="text-[8px] font-bold text-[#1a3a5c]">YOUR COMPANY</div>

            <div className="text-[5px] text-gray-400 leading-tight">123 Business Rd, City · GST: 29XXXXX</div>

          </div>

          <div className="text-right">

            <div className="text-[8px] font-bold text-[#1a3a5c]">QUOTATION</div>

            <div className="text-[5px] text-gray-400">No: QT-0001</div>

            <div className="text-[5px] text-gray-400">Date: 01 Jan 2026</div>

          </div>

        </div>

        {/* title bar */}

        <div className="bg-[#1a3a5c] text-white px-1.5 py-0.5 mb-1 flex justify-between">

          <span className="text-[6px] font-bold tracking-wide uppercase">Travel Proposal</span>

          <span className="text-[5px]">Valid: 15 Jan 2026</span>

        </div>

        {/* meta boxes */}

        <div className="grid grid-cols-2 gap-0.5 mb-1">

          <div className="border border-gray-200 p-0.5">

            <div className="text-[4.5px] uppercase text-gray-400 font-bold mb-0.5">Quoted To</div>

            <div className="text-[6px] font-semibold">Mr. Abhay Sharma</div>

            <div className="text-[5px] text-gray-400">+91 98765 43210</div>

          </div>

          <div className="border border-gray-200 p-0.5">

            <div className="text-[4.5px] uppercase text-gray-400 font-bold mb-0.5">Trip Details</div>

            <div className="text-[6px] font-semibold">Manali · 4 Pax</div>

            <div className="text-[5px] text-gray-400">6 Nights / 7 Days</div>

          </div>

        </div>

        {/* table */}

        <table className="w-full border-collapse mb-1">

          <thead>

            <tr className="bg-gray-100">

              <th className="text-left p-0.5 text-[4.5px] text-gray-500 border-b border-gray-300">#</th>

              <th className="text-left p-0.5 text-[4.5px] text-gray-500 border-b border-gray-300">Description</th>

              <th className="text-right p-0.5 text-[4.5px] text-gray-500 border-b border-gray-300">Qty</th>

              <th className="text-right p-0.5 text-[4.5px] text-gray-500 border-b border-gray-300">Rate</th>

              <th className="text-right p-0.5 text-[4.5px] text-gray-500 border-b border-gray-300">Amt</th>

            </tr>

          </thead>

          <tbody>

            {[["1","Hotel · Deluxe","3N","₹4,500","₹13,500"],["2","Transfers","2T","₹2,200","₹4,400"],["3","Sightseeing","1P","₹6,800","₹6,800"]].map(([n,d,q,r,a]) => (

              <tr key={n} className="border-b border-gray-100">

                <td className="p-0.5 text-[4.5px]">{n}</td>

                <td className="p-0.5 text-[4.5px]">{d}</td>

                <td className="text-right p-0.5 text-[4.5px]">{q}</td>

                <td className="text-right p-0.5 text-[4.5px]">{r}</td>

                <td className="text-right p-0.5 text-[4.5px] font-medium">{a}</td>

              </tr>

            ))}

          </tbody>

        </table>

        {/* total */}

        <div className="flex justify-end">

          <div className="border-t-2 border-[#1a3a5c] pt-0.5 text-[6px] font-bold text-[#1a3a5c]">Total: ₹27,676</div>

        </div>

      </div>

    ),

  },

  modern: {

    label: "Modern",

    tagline: "Bold cards & hero banner — stands out in the inbox",

    features: ["Hero section with trip highlight", "Numbered info cards layout", "Visual payment flow", "Richer typography & spacing"],

    accentBg: "bg-[#1e3a5f]",

    accentText: "text-white",

    badgeBg: "bg-[#1e3a5f]/10 text-[#1e3a5f]",

    preview: (

      <div className="relative h-full w-full overflow-hidden rounded bg-white p-2 text-[6px] leading-tight select-none">

        {/* header */}

        <div className="flex items-start justify-between border-b-2 border-[#1e3a5f] pb-1 mb-1.5">

          <div>

            <div className="text-[9px] font-extrabold text-[#1e3a5f] leading-none">YOUR COMPANY</div>

            <div className="text-[5px] text-gray-400 mt-0.5">123 Business Rd, City</div>

          </div>

          <div className="text-right">

            <div className="text-[4.5px] font-bold uppercase tracking-widest text-gray-400">Quotation</div>

            <div className="text-[7px] font-bold text-[#1e3a5f]">QT-0001</div>

            <div className="text-[5px] text-gray-500">01 Jan 2026</div>

          </div>

        </div>

        {/* hero */}

        <div className="bg-[#1e3a5f] text-white rounded px-2 py-1.5 mb-1.5 flex justify-between items-center">

          <div>

            <div className="text-[8px] font-bold leading-none mb-0.5">Manali Honeymoon Special</div>

            <div className="text-[5px] opacity-80">6 Nights · 4 Travellers · Premium Package</div>

          </div>

          <div className="bg-white/15 rounded px-1 py-0.5 text-center border border-white/25">

            <div className="text-[7px] font-bold">₹27k</div>

            <div className="text-[4px] opacity-80 uppercase tracking-wide">Total</div>

          </div>

        </div>

        {/* info cards */}

        <div className="grid grid-cols-2 gap-0.5 mb-1">

          <div className="border border-gray-100 rounded p-0.5 bg-gray-50/60">

            <div className="flex items-center gap-0.5 mb-0.5">

              <div className="w-2.5 h-2.5 rounded-full bg-[#1e3a5f] text-white text-[4px] flex items-center justify-center font-bold">1</div>

              <span className="text-[4.5px] font-bold text-[#1e3a5f]">Client</span>

            </div>

            <div className="text-[5.5px] font-semibold">Mr. Abhay Sharma</div>

            <div className="text-[4.5px] text-gray-400">+91 98765 43210</div>

          </div>

          <div className="border border-gray-100 rounded p-0.5 bg-gray-50/60">

            <div className="flex items-center gap-0.5 mb-0.5">

              <div className="w-2.5 h-2.5 rounded-full bg-[#1e3a5f] text-white text-[4px] flex items-center justify-center font-bold">2</div>

              <span className="text-[4.5px] font-bold text-[#1e3a5f]">Itinerary</span>

            </div>

            <div className="text-[5.5px] font-semibold">Manali, Himachal</div>

            <div className="text-[4.5px] text-gray-400">6N · Departs Jan 15</div>

          </div>

        </div>

        {/* items compact */}

        <div className="border border-gray-100 rounded p-0.5 mb-1">

          {[["Hotel · Deluxe Room","₹13,500"],["Private Transfers","₹4,400"],["Sightseeing","₹6,800"]].map(([d,a]) => (

            <div key={d} className="flex justify-between py-0.5 border-b border-gray-50">

              <span className="text-[4.5px]">{d}</span>

              <span className="text-[4.5px] font-medium">{a}</span>

            </div>

          ))}

          <div className="flex justify-between pt-0.5">

            <span className="text-[5px] font-bold text-[#1e3a5f]">Grand Total</span>

            <span className="text-[5px] font-bold text-[#1e3a5f]">₹27,676</span>

          </div>

        </div>

        {/* payment bar */}

        <div className="flex gap-0.5">

          <div className="flex-1 rounded bg-[#ecfdf5] border border-[#059669]/20 p-0.5">

            <div className="text-[4px] text-[#059669] font-bold uppercase">Advance 50%</div>

            <div className="text-[5.5px] font-bold text-[#059669]">₹13,838</div>

          </div>

          <div className="flex-1 rounded bg-gray-50 border border-gray-200 p-0.5">

            <div className="text-[4px] text-gray-500 font-bold uppercase">Balance</div>

            <div className="text-[5.5px] font-bold text-gray-700">₹13,838</div>

          </div>

        </div>

      </div>

    ),

  },

};



function TemplatePickerDialog({

  open,

  onOpenChange,

  onSelect,

}: {

  open: boolean;

  onOpenChange: (o: boolean) => void;

  onSelect: (t: QuoteTemplate) => void;

}) {

  const [hovered, setHovered] = useState<QuoteTemplate | null>(null);



  return (

    <Dialog open={open} onOpenChange={onOpenChange}>

      <DialogContent className="sm:max-w-2xl p-0 overflow-hidden gap-0">

        {/* Header */}

        <div className="flex items-start gap-3 border-b border-border/60 bg-card px-6 py-5">

          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/10">

            <Palette className="h-4.5 w-4.5 text-primary" />

          </div>

          <div>

            <DialogTitle className="text-[16px] font-bold leading-tight">

              Choose a quotation design

            </DialogTitle>

            <DialogDescription className="mt-0.5 text-[13px]">

              Pick the PDF template your client will receive. You can change it any time before sending.

            </DialogDescription>

          </div>

        </div>



        {/* Template cards */}

        <div className="grid grid-cols-2 gap-4 p-6">

          {(["classic", "modern"] as QuoteTemplate[]).map((t) => {

            const meta = TEMPLATE_META[t];

            const isHovered = hovered === t;

            return (

              <button

                key={t}

                type="button"

                onClick={() => { onOpenChange(false); onSelect(t); }}

                onMouseEnter={() => setHovered(t)}

                onMouseLeave={() => setHovered(null)}

                className={cn(

                  "group relative flex flex-col rounded-2xl border-2 bg-card text-left outline-none transition-all duration-150",

                  isHovered

                    ? "border-primary shadow-lg shadow-primary/10 -translate-y-0.5"

                    : "border-border/60 hover:border-primary/40",

                )}

              >

                {/* Template label */}

                <div className="flex items-center justify-between px-4 pt-3.5 pb-2">

                  <div className="flex items-center gap-2">

                    <span className={cn("rounded-lg px-2.5 py-0.5 text-[11px] font-bold", meta.badgeBg)}>

                      {meta.label}

                    </span>

                    {t === "modern" && (

                      <span className="flex items-center gap-0.5 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-600 border border-amber-200">

                        <Sparkles className="h-2.5 w-2.5" />

                        Popular

                      </span>

                    )}

                  </div>

                  <div className={cn(

                    "grid h-5 w-5 place-items-center rounded-full border-2 transition-colors",

                    isHovered ? "border-primary bg-primary" : "border-border/60",

                  )}>

                    {isHovered && <Check className="h-3 w-3 text-white" />}

                  </div>

                </div>



                {/* Preview area */}

                <div className="mx-4 mb-3 h-[220px] overflow-hidden rounded-xl border border-border/50 bg-gray-50 shadow-sm">

                  {meta.preview}

                </div>



                {/* Tagline */}

                <p className="px-4 pb-2 text-[12px] font-medium text-foreground leading-snug">{meta.tagline}</p>



                {/* Features */}

                <ul className="px-4 pb-4 space-y-1">

                  {meta.features.map((f) => (

                    <li key={f} className="flex items-center gap-1.5 text-[11px] text-muted-foreground">

                      <Check className="h-3 w-3 shrink-0 text-primary/70" />

                      {f}

                    </li>

                  ))}

                </ul>



                {/* Choose CTA */}

                <div className={cn(

                  "flex items-center justify-between rounded-b-[14px] border-t border-border/60 px-4 py-2.5 transition-colors",

                  isHovered ? "bg-primary/5" : "bg-muted/30",

                )}>

                  <span className={cn("text-[12px] font-semibold", isHovered ? "text-primary" : "text-muted-foreground")}>

                    Use {meta.label} template

                  </span>

                  <ChevronRight className={cn("h-4 w-4 transition-colors", isHovered ? "text-primary" : "text-muted-foreground/50")} />

                </div>

              </button>

            );

          })}

        </div>



        {/* Footer hint */}

        <div className="flex items-center gap-2 border-t border-border/60 bg-muted/20 px-6 py-3 text-[11px] text-muted-foreground">

          <Zap className="h-3.5 w-3.5 shrink-0 text-primary/60" />

          Both templates include GST-compliant totals, UPI QR code, inclusions / exclusions and your company details.

        </div>

      </DialogContent>

    </Dialog>

  );

}



/* ---------------- Composer ---------------- */

const COMPOSER_TABS = [

  "Client & Trip Info",

  "Line Items",

  "Inclusions & Exclusions",

  "Terms & Conditions",

  "Payment Schedule",

  "Bank & UPI",

  "Notes",

];



function QuoteComposer({

  open,

  onOpenChange,

  initial,

  onSave,

}: {

  open: boolean;

  onOpenChange: (o: boolean) => void;

  initial: Quote;

  onSave: (q: Quote) => Promise<boolean>;

}) {

  const staffOptions = useStaffOptions();

  const profile = useQuotationBusinessProfile();

  const leadsQuery = useModuleRecords("leads", { pageSize: 500 });

  const customersQuery = useModuleRecords("customers", { pageSize: 500 });

  const [tourPackages] = usePersistentValue<TourPackage[]>("inventory", "tourPackages", []);

  const { items: masterItems, types: masterTypes } = useMasterListingsCatalog();

  const masterGroups = useMemo(
    () => groupMasterListingsByType(masterItems, masterTypes),
    [masterItems, masterTypes],
  );

  const leads = useMemo<Lead[]>(

    () => (leadsQuery.data?.items ?? []).map(recordToLead),

    [leadsQuery.data],

  );

  const customers = useMemo<Array<{ id: number; recordId: string; name: string; phone: string; email: string; company: string; dest: string }>>(

    () =>

      (customersQuery.data?.items ?? []).map((r) => ({

        id: numericId(r.id),

        recordId: r.id,

        name: r.name,

        phone: r.phone,

        email: r.email,

        company: String((r.extra as Record<string, unknown>)?.["companyName"] ?? ""),

        dest: r.destination || "—",

      })),

    [customersQuery.data],

  );

  const [draft, setDraft] = useState<Quote>(initial);

  const [tab, setTab] = useState(COMPOSER_TABS[0] ?? "Client & Trip Info");

  const [upiId, setUpiId] = useState("trevion@hdfcbank");

  const [clientSource, setClientSource] = useState<"manual" | "lead" | "customer">("manual");

  const [selectedLeadId, setSelectedLeadId] = useState<number | "">("");

  const [selectedCustomerId, setSelectedCustomerId] = useState<number | "">("");

  const t = quoteTotals(draft.items, draft.supplyType);

  const pricingPreview = useQuotePricingPreview();

  const previewMutate = pricingPreview.mutate;

  useEffect(() => {
    const lines = draft.items.map((item) => ({
      description: item.desc || "Item",
      quantity: item.qty,
      rate: item.rate,
      taxRate: item.tax,
      productType: item.productType ?? "OTHER",
      sourceType: item.sourceType ?? "manual",
      ...(item.sourceId ? { sourceId: item.sourceId } : {}),
      ...(item.supplierNetCost !== undefined ? { supplierNetCost: item.supplierNetCost } : {}),
      ...(item.markupType ? { markupType: item.markupType } : {}),
      ...(item.markupValue !== undefined ? { markupValue: item.markupValue } : {}),
      discountPct: item.discount,
      ...(item.meta ? { meta: item.meta } : {}),
    }));
    if (lines.length === 0) return;
    const handle = window.setTimeout(() => {
      previewMutate({
        ...(draft.recordId ? { recordId: draft.recordId } : {}),
        lines,
        taxMode: draft.supplyType === "inter" ? "inter" : "intra",
        pax: Math.max(1, draft.pax),
      });
    }, 400);
    return () => window.clearTimeout(handle);
  }, [draft.items, draft.supplyType, draft.pax, draft.recordId, previewMutate]);

  const applyLead = (lead: Lead | null) => {

    if (!lead) return;

    set("client", lead.name);

    set("company", "Individual Booking");

    set("phone", lead.phone);

    set("email", lead.email);

    if (lead.dest && lead.dest !== "—") set("dest", lead.dest);

    if (lead.pax) set("pax", lead.pax);

    set("subject", `Travel package${lead.dest && lead.dest !== "—" ? ` to ${lead.dest}` : ""}`);

    set("items", [

      {

        id: 1,

        desc: `Travel package${lead.dest && lead.dest !== "—" ? ` · ${lead.dest}` : ""}`,

        hsn: "",

        qty: 1,

        unit: "Package",

        rate: lead.budget || 0,

        discount: 0,

        tax: 5,

      },

    ]);

    /* Keep the lead link so the quotation, and any booking made from it,

     * stay connected to the enquiry instead of becoming a standalone record. */

    if (lead.recordId) set("sourceLeadId", lead.recordId);

  };

  const applyCustomer = (c: { name: string; phone: string; email: string; company: string; dest: string } | null) => {

    if (!c) return;

    set("client", c.name);

    set("company", c.company || "Individual Booking");

    set("phone", c.phone);

    set("email", c.email);

    if (c.dest && c.dest !== "—") set("dest", c.dest);

  };

  const serverPricedTotal = pricingPreview.data?.totals.total ?? t.total;

  const advance = Math.round((serverPricedTotal * draft.advancePct) / 100);

  const balance = serverPricedTotal - advance;

  const set = <K extends keyof Quote>(k: K, v: Quote[K]) => setDraft((d) => ({ ...d, [k]: v }));



  return (

    <Sheet open={open} onOpenChange={onOpenChange}>

      <SheetContent className="w-full overflow-y-auto sm:max-w-3xl p-0">

        {/* Header */}

        <div className="flex items-center justify-between gap-3 border-b border-border/60 bg-card px-5 py-3.5 pr-14">

          <div className="flex items-center gap-2 min-w-0">

            <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary/10">

              <FileText className="h-4 w-4 text-primary" />

            </div>

            <div className="min-w-0">

              <div className="flex items-center gap-2 flex-wrap">

                <p className="text-[15px] font-bold text-foreground leading-tight">

                  {initial.recordId ? "Edit Quotation" : "New Quotation"}

                  <span className="ml-2 text-[13px] font-normal text-muted-foreground">#{draft.no}</span>

                </p>

                {/* Template badge */}

                <button

                  type="button"

                  onClick={() => {

                    /* Allow switching template inline */

                    const next = draft.template === "modern" ? "classic" : "modern";

                    set("template", next);

                  }}

                  title="Click to switch template"

                  className={cn(

                    "flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold transition-colors",

                    draft.template === "modern"

                      ? "border-[#1e3a5f]/30 bg-[#1e3a5f]/8 text-[#1e3a5f]"

                      : "border-[#1a3a5c]/30 bg-[#1a3a5c]/8 text-[#1a3a5c]",

                  )}

                >

                  <Palette className="h-2.5 w-2.5" />

                  {draft.template === "modern" ? "Modern" : "Classic"} PDF

                </button>

              </div>

              <p className="text-[11px] text-muted-foreground">

                {initial.recordId

                  ? "Live GST totals · A4 preview · one-click booking conversion"

                  : "Fill in details below — inclusions, terms & payment schedule are pre-filled"}

              </p>

            </div>

          </div>

          <div className="flex items-center gap-2 shrink-0">

            <span className="rounded-full bg-primary/10 px-3 py-1 text-[13px] font-bold text-primary">{inr(t.total)}</span>

          </div>

        </div>



        {/* Scrollable body */}

        <div className="overflow-y-auto px-5 py-5 space-y-5" style={{ maxHeight: "calc(100vh - 130px)" }}>



          {/* Client source selector */}

          <div className="rounded-[14px] border border-border/60 bg-muted/20 px-4 py-3.5">

            <p className="mb-2 text-[13px] font-semibold text-foreground">Link to existing record</p>

            <div className="flex flex-wrap gap-2 mb-3">

              {(["manual", "lead", "customer"] as const).map((src) => (

                <button

                  key={src}

                  type="button"

                  onClick={() => {

                    setClientSource(src);

                    setSelectedLeadId("");

                    setSelectedCustomerId("");

                  }}

                  className={cn(

                    "rounded-full border px-3 py-1 text-[12px] font-medium transition-colors",

                    clientSource === src

                      ? "border-primary bg-primary/8 text-primary"

                      : "border-border/60 bg-card text-muted-foreground hover:border-primary/40",

                  )}

                >

                  {src === "manual" ? "Enter manually" : src === "lead" ? "From a Lead" : "From a Customer"}

                </button>

              ))}

            </div>

            {clientSource === "lead" && (

              <select

                className={inp}

                value={selectedLeadId}

                onChange={(e) => {

                  const id = e.target.value === "" ? "" : Number(e.target.value);

                  setSelectedLeadId(id);

                  applyLead(leads.find((l) => l.id === id) ?? null);

                }}

              >

                <option value="">— Select a lead to auto-fill client details —</option>

                {leads.map((l) => (

                  <option key={l.id} value={l.id}>

                    {l.name} · {l.dest !== "—" ? l.dest : "no destination"} · {l.phone}

                  </option>

                ))}

              </select>

            )}

            {clientSource === "customer" && (

              <select

                className={inp}

                value={selectedCustomerId}

                onChange={(e) => {

                  const id = e.target.value === "" ? "" : Number(e.target.value);

                  setSelectedCustomerId(id);

                  applyCustomer(customers.find((c) => c.id === id) ?? null);

                }}

              >

                <option value="">— Select a customer to auto-fill client details —</option>

                {customers.map((c) => (

                  <option key={c.id} value={c.id}>

                    {c.name} · {c.dest !== "—" ? c.dest : "no destination"} · {c.phone}

                  </option>

                ))}

              </select>

            )}

            {clientSource === "manual" && (

              <p className="text-[11px] text-muted-foreground">Fill in the client details below — or switch to &quot;From a Lead&quot; to auto-populate from an existing enquiry.</p>

            )}

          </div>



          {/* Quote meta row */}

          <div className="grid gap-3 sm:grid-cols-3">

            <Field label="Quotation No *">

              <input className={cn(inp, "font-semibold")} value={draft.no} readOnly />

            </Field>

            <Field label="Quotation Subject *">

              <input

                className={inp}

                value={draft.subject}

                onChange={(e) => set("subject", e.target.value)}

                placeholder="e.g. Gilded Peaks: The Ultimate Heli-Pilgrimage"

              />

            </Field>

            <div />

            <Field label="Quotation Date">

              <input type="date" className={inp} value={draft.date} onChange={(e) => set("date", e.target.value)} />

            </Field>

            <Field label="Valid Until">

              <input type="date" className={inp} value={draft.validUntil} onChange={(e) => set("validUntil", e.target.value)} />

            </Field>

            <Field label="Status">

              <NativeSelect value={draft.status} onChange={(v) => set("status", v as QuoteStatus)} options={DEFAULT_QUOTATION_STATUSES} className="w-full h-9" />

            </Field>

          </div>



          {/* Client info */}

          <div className="grid gap-3 sm:grid-cols-2">

            <Field label="Client Name *">

              <input className={inp} value={draft.client} onChange={(e) => set("client", e.target.value)} placeholder="Mr. Abhay Sharma" />

            </Field>

            <Field label="Client Company">

              <input className={inp} value={draft.company} onChange={(e) => set("company", e.target.value)} placeholder="Majestic Global Corp" />

            </Field>

            <Field label="Phone Number">

              <input className={inp} value={draft.phone} onChange={(e) => set("phone", e.target.value)} placeholder="08700381153" />

            </Field>

            <Field label="Email Address">

              <input className={inp} value={draft.email} onChange={(e) => set("email", e.target.value)} placeholder="client@example.com" />

            </Field>

          </div>



          {/* Billing Address */}

          <div className="rounded-[14px] border border-border/60 bg-muted/20 px-4 py-3.5">

            <p className="mb-3 text-[13px] font-semibold text-foreground">Billing Address</p>

            <div className="grid gap-3 sm:grid-cols-2">

              <Field label="Street Address" full>

                <input className={inp} placeholder="House / Flat / Street" />

              </Field>

              <Field label="City">

                <input className={inp} placeholder="City" />

              </Field>

              <Field label="State">

                <input className={inp} placeholder="State" />

              </Field>

              <Field label="PIN / Zip Code">

                <input className={inp} placeholder="PIN Code" />

              </Field>

              <Field label="Country">

                <input className={inp} placeholder="India" />

              </Field>

            </div>

          </div>



          {/* Item Details */}

          <div className="rounded-[14px] border border-border/60 bg-muted/20 px-4 py-3.5">

            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">

              <p className="text-[13px] font-semibold text-foreground">Item Details ({draft.items.length})</p>

              <div className="flex flex-wrap items-center gap-2">

                {masterItems.length > 0 && (

                  <select

                    className={cn(inp, "h-8 w-56 text-xs")}

                    defaultValue=""

                    aria-label="Add item from Master Listings"

                    onChange={(e) => {

                      const picked = masterItems.find((m) => m.id === e.target.value);

                      if (!picked) return;

                      set("items", [

                        ...draft.items,

                        {

                          id: (draft.items.at(-1)?.id ?? 0) + 1,

                          desc: picked.city ? `${picked.name} (${picked.city})` : picked.name,

                          hsn: defaultHsnForType(picked.type),

                          qty: 1,

                          unit: quoteUnitForListingUnit(picked.unit),

                          rate: picked.price,

                          discount: 0,

                          tax: defaultTaxForType(picked.type),

                        },

                      ]);

                      e.target.value = "";

                    }}

                  >

                    <option value="">+ Pick from Master Listings</option>

                    {masterGroups.map((group) => (

                      <optgroup key={group.type.slug} label={group.type.name}>

                        {group.items.map((m) => (

                          <option key={m.id} value={m.id}>

                            {m.name}

                            {m.city ? ` · ${m.city}` : ""} · {formatInrPrice(m.price)}

                          </option>

                        ))}

                      </optgroup>

                    ))}

                  </select>

                )}

                <Button

                  size="sm"

                  variant="outline"

                  onClick={() => set("items", [

                    ...draft.items,

                    { id: (draft.items.at(-1)?.id ?? 0) + 1, desc: "", hsn: "", qty: 1, unit: "Nos", rate: 0, discount: 0, tax: 18 },

                  ])}

                >

                  <Plus className="h-3.5 w-3.5" />

                  Add Item

                </Button>

              </div>

            </div>

            <div className="space-y-3">

              {draft.items.map((item) => (

                <div key={item.id} className="rounded-[12px] border border-border/50 bg-card p-3">

                  <div className="grid gap-2 sm:grid-cols-[1fr_auto]">

                    <div className="grid gap-2 sm:grid-cols-2">

                      <Field label="Item / Service Name *">

                        <input

                          className={inp}

                          value={item.desc}

                          onChange={(e) => set("items", draft.items.map((i) => i.id === item.id ? { ...i, desc: e.target.value } : i))}

                          placeholder="e.g. Stay: The Westin Resorts"

                        />

                      </Field>

                      <Field label="Description">

                        <input

                          className={inp}

                          value={item.hsn}

                          onChange={(e) => set("items", draft.items.map((i) => i.id === item.id ? { ...i, hsn: e.target.value } : i))}

                          placeholder="2 Nights accommodation"

                        />

                      </Field>

                    </div>

                    <button

                      onClick={() => set("items", draft.items.filter((i) => i.id !== item.id))}

                      disabled={draft.items.length === 1}

                      className="mt-5 grid h-8 w-8 shrink-0 place-items-center rounded-[9px] border border-destructive/30 bg-destructive/5 text-destructive hover:bg-destructive/10 disabled:opacity-30"

                    >

                      <X className="h-3.5 w-3.5" />

                    </button>

                  </div>

                  <div className="mt-2 grid grid-cols-4 gap-2">

                    <Field label="Qty">

                      <input type="number" className={inp} value={item.qty} min={1}

                        onChange={(e) => set("items", draft.items.map((i) => i.id === item.id ? { ...i, qty: Number(e.target.value) } : i))} />

                    </Field>

                    <Field label="Unit Rate (₹)">

                      <input type="number" className={inp} value={item.rate} min={0}

                        onChange={(e) => set("items", draft.items.map((i) => i.id === item.id ? { ...i, rate: Number(e.target.value) } : i))} />

                    </Field>

                    <Field label="Discount (₹)">

                      <input type="number" className={inp} value={item.discount} min={0}

                        onChange={(e) => set("items", draft.items.map((i) => i.id === item.id ? { ...i, discount: Number(e.target.value) } : i))} />

                    </Field>

                    <Field label="Total">

                      <div className={cn(inp, "flex items-center bg-muted/60 font-semibold text-foreground cursor-default select-none")}>

                        {inr(Math.round(item.qty * item.rate - item.discount))}

                      </div>

                    </Field>

                  </div>

                </div>

              ))}

            </div>

          </div>



          {/* Terms & Financial Summary side by side */}

          <div className="grid gap-4 sm:grid-cols-2">

            {/* Terms */}

            <div className="rounded-[14px] border border-border/60 bg-muted/20 px-4 py-3.5">

              <p className="mb-3 text-[13px] font-semibold text-foreground flex items-center gap-2">

                <FileText className="h-3.5 w-3.5 text-muted-foreground" />

                Terms &amp; Conditions

              </p>

              <textarea

                rows={6}

                className="w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"

                value={draft.terms}

                onChange={(e) => set("terms", e.target.value)}

                placeholder="e.g. No refund&#10;No cash payments"

              />

              <div className="mt-3">

                <p className="mb-2 text-xs font-medium text-muted-foreground">Inclusions</p>

                {draft.inclusions.map((inc, idx) => (

                  <div key={idx} className="mb-1.5 flex items-center gap-1.5">

                    <CheckCircle2 className="h-3 w-3 shrink-0 text-success" />

                    <input

                      className="h-7 flex-1 rounded-[8px] border border-input bg-card px-2 text-xs outline-none focus:border-primary focus:ring-[2px] focus:ring-primary/15"

                      value={inc}

                      onChange={(e) => set("inclusions", draft.inclusions.map((x, i) => i === idx ? e.target.value : x))}

                    />

                    <button onClick={() => set("inclusions", draft.inclusions.filter((_, i) => i !== idx))} className="grid h-5 w-5 place-items-center rounded text-muted-foreground hover:text-destructive">

                      <X className="h-3 w-3" />

                    </button>

                  </div>

                ))}

                <button onClick={() => set("inclusions", [...draft.inclusions, ""])} className="mt-1 text-[11px] font-medium text-primary hover:underline">

                  + Add inclusion

                </button>

              </div>

            </div>



            {/* Financial Summary */}

            <div className="rounded-[14px] border border-border/60 bg-muted/20 px-4 py-3.5">

              <p className="mb-3 text-[13px] font-semibold text-foreground flex items-center gap-2">

                <IndianRupee className="h-3.5 w-3.5 text-muted-foreground" />

                Financial Summary

              </p>

              <div className="space-y-2.5 text-sm">

                <div className="flex justify-between">

                  <span className="text-muted-foreground">Subtotal</span>

                  <span className="font-medium">{inr(Math.round(t.subtotal))}</span>

                </div>

                <div className="flex justify-between text-destructive/80">

                  <span>Discount</span>

                  <span className="font-medium">- {inr(Math.round(t.discount))}</span>

                </div>

                <div className="flex justify-between text-primary">

                  <span>Tax</span>

                  <span className="font-medium">+ {inr(Math.round(t.tax))}</span>

                </div>

                {draft.supplyType === "intra" ? (

                  <>

                    <div className="flex justify-between text-xs text-muted-foreground">

                      <span className="pl-3">CGST</span>

                      <span>{inr(Math.round(t.cgst))}</span>

                    </div>

                    <div className="flex justify-between text-xs text-muted-foreground">

                      <span className="pl-3">SGST</span>

                      <span>{inr(Math.round(t.sgst))}</span>

                    </div>

                  </>

                ) : (

                  <div className="flex justify-between text-xs text-muted-foreground">

                    <span className="pl-3">IGST</span>

                    <span>{inr(Math.round(t.igst))}</span>

                  </div>

                )}

                <Field label="Adjustment (₹)">

                  <input type="number" className={cn(inp, "h-8 text-xs")} placeholder="0" />

                </Field>

                <div className="flex justify-between rounded-[10px] border border-primary/20 bg-primary/5 px-3 py-2.5">

                  <div>

                    <p className="text-[11px] text-muted-foreground">Grand Total</p>

                    <p className="text-[9px] text-muted-foreground">Inclusive of all taxes</p>

                  </div>

                  <span className="text-lg font-black text-primary">{inr(t.total)}</span>

                </div>

              </div>

              <div className="mt-3 grid gap-2 sm:grid-cols-2">

                <Field label="Cost Amount (₹)">

                  <input type="number" className={inp} value={draft.costAmount ?? 0} onChange={(e) => set("costAmount", Number(e.target.value))} />

                </Field>

                <div className="flex items-end justify-end text-sm">

                  <span className="text-muted-foreground">Margin: {t.total > 0 && draft.costAmount ? Math.round(((t.total - (draft.costAmount ?? 0)) / t.total) * 100) : 0}%</span>

                </div>

              </div>

              <div className="mt-3">

                <div className="flex items-center gap-3 text-xs">

                  <span className="text-muted-foreground">Supply type:</span>

                  <label className="flex cursor-pointer items-center gap-1">

                    <input type="radio" name={`supplyType-${draft.no}`} checked={draft.supplyType === "intra"} onChange={() => set("supplyType", "intra")} className="accent-primary" />

                    Intra-state

                  </label>

                  <label className="flex cursor-pointer items-center gap-1">

                    <input type="radio" name={`supplyType-${draft.no}`} checked={draft.supplyType === "inter"} onChange={() => set("supplyType", "inter")} className="accent-primary" />

                    Inter-state

                  </label>

                </div>

              </div>

            </div>

          </div>



          {/* Bank & Payment Settlement */}

          <div className="rounded-[14px] border border-border/60 bg-muted/20 px-4 py-3.5">

            <p className="mb-3 text-[13px] font-semibold text-foreground flex items-center gap-2">

              <QrCode className="h-3.5 w-3.5 text-muted-foreground" />

              Bank &amp; Payment Settlement

            </p>

            <div className="grid gap-4 sm:grid-cols-[1fr_auto]">

              <div className="space-y-2">

                <div className="flex items-center gap-2">

                  <label className="w-32 shrink-0 text-xs text-muted-foreground">Select Account</label>

                  <select className={cn(inp, "flex-1 text-xs")}>

                    <option>{profile.bank ? `${profile.bank.name} — ${profile.bank.accountNumber}` : "No bank account configured"}</option>

                  </select>

                </div>

                {profile.bank && (

                  <div className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1.5 rounded-[10px] bg-card border border-border/50 p-3 text-xs">

                    <div>

                      <p className="text-muted-foreground">Account Name</p>

                      <p className="font-semibold">{profile.companyName}</p>

                    </div>

                    <div>

                      <p className="text-muted-foreground">Bank Name</p>

                      <p className="font-semibold">{profile.bank.name}</p>

                    </div>

                    <div>

                      <p className="text-muted-foreground">Account Number</p>

                      <p className="font-semibold font-mono">{profile.bank.accountNumber}</p>

                    </div>

                    <div>

                      <p className="text-muted-foreground">IFSC Code</p>

                      <p className="font-semibold font-mono">{profile.bank.ifsc}</p>

                    </div>

                    {profile.bank.branch && (

                      <div className="col-span-2">

                        <p className="text-muted-foreground">Branch</p>

                        <p className="font-semibold">{profile.bank.branch}</p>

                      </div>

                    )}

                  </div>

                )}

              </div>

              <div className="flex flex-col items-center gap-2">

                <QrPlaceholder size={100} upiId={upiId} amount={t.total} payee={profile.companyName} />

                <p className="text-center text-[10px] text-muted-foreground">Scan to pay via UPI</p>

                <input

                  className={cn(inp, "w-32 text-center text-xs")}

                  value={upiId}

                  onChange={(e) => setUpiId(e.target.value)}

                  placeholder="UPI ID"

                />

              </div>

            </div>

          </div>



          {/* Payment schedule */}

          <div className="rounded-[14px] border border-border/60 bg-muted/20 px-4 py-3.5">

            <p className="mb-3 text-[13px] font-semibold text-foreground">Payment Schedule</p>

            <div className="grid gap-3 sm:grid-cols-2">

              <Field label="Advance %">

                <input type="number" className={inp} value={draft.advancePct} onChange={(e) => set("advancePct", Number(e.target.value))} />

              </Field>

              <Field label="Advance Due Date">

                <input type="date" className={inp} defaultValue={draft.validUntil} />

              </Field>

            </div>

            <div className="mt-3 grid gap-2 sm:grid-cols-2">

              <div className="flex items-center justify-between rounded-[12px] border border-border/60 bg-card px-3.5 py-3">

                <div>

                  <p className="text-sm font-semibold">Booking Advance ({draft.advancePct}%)</p>

                  <p className="text-[11px] text-muted-foreground">Due {fmtDate(draft.validUntil)}</p>

                </div>

                <span className="text-sm font-bold text-primary">{inr(advance)}</span>

              </div>

              <div className="flex items-center justify-between rounded-[12px] border border-border/60 bg-card px-3.5 py-3">

                <div>

                  <p className="text-sm font-semibold">Balance Before Departure</p>

                  <p className="text-[11px] text-muted-foreground">Due on confirmation</p>

                </div>

                <span className="text-sm font-bold">{inr(balance)}</span>

              </div>

            </div>

          </div>



          {/* Notes & cover */}

          <div className="grid gap-3 sm:grid-cols-2">

            <Field label="Cover Photo (PDF)">

              <PdfImageField value={draft.coverImage ?? ""} onChange={(v) => set("coverImage", v)} placeholder="https://…/cover.jpg" />

            </Field>

            <Field label="Internal / Client Notes">

              <textarea

                rows={3}

                className="w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"

                value={draft.notes}

                onChange={(e) => set("notes", e.target.value)}

              />

            </Field>

          </div>

          {/* Travel details for PDF */}
          <div className="rounded-[14px] border border-border/60 bg-muted/20 px-4 py-3.5 space-y-3">
            <p className="text-[13px] font-semibold text-foreground">Travel Details (PDF sections)</p>
            <Field label="Travellers (one per line: Name | Type | Age | Passport/ID | Meal)">
              <textarea rows={3} className={inp} value={(draft.travellers ?? []).map(t => [t.name,t.type,t.age,t.passport,t.meal].join(" | ")).join("\n")} onChange={(e) => set("travellers", e.target.value.split("\n").filter(Boolean).map(line => { const p = line.split("|").map(x=>x.trim()); return { name: p[0]??"", type: p[1]??"", age: p[2]??"", passport: p[3]??"", meal: p[4]??"" }; }))} />
            </Field>
            <Field label="Hotels (one per line: City | Hotel | Category | Room Type | Meal Plan | Nights)">
              <textarea rows={3} className={inp} value={(draft.hotels ?? []).map(h => [h.city,h.hotel,h.category,h.room,h.mealPlan,h.nights].join(" | ")).join("\n")} onChange={(e) => set("hotels", e.target.value.split("\n").filter(Boolean).map(line => { const p = line.split("|").map(x=>x.trim()); return { city: p[0]??"", hotel: p[1]??"", category: p[2]??"", room: p[3]??"", mealPlan: p[4]??"", nights: Number(p[5]??0) }; }))} />
            </Field>
            <Field label="Transport (one per line: Service | Vehicle | Route | Pickup/Drop)">
              <textarea rows={3} className={inp} value={(draft.transports ?? []).map(t => [t.service,t.vehicle,t.route,t.pickup].join(" | ")).join("\n")} onChange={(e) => set("transports", e.target.value.split("\n").filter(Boolean).map(line => { const p = line.split("|").map(x=>x.trim()); return { service: p[0]??"", vehicle: p[1]??"", route: p[2]??"", pickup: p[3]??"" }; }))} />
            </Field>
            <Field label="Flight Details (text)">
              <textarea rows={2} className={inp} value={draft.flightDetails ?? ""} onChange={(e) => set("flightDetails", e.target.value)} />
            </Field>
            <Field label="Optional Services (one per line: Service | Price | Notes)">
              <textarea rows={3} className={inp} value={(draft.optionalServices ?? []).map(o => [o.service,o.price,o.notes].join(" | ")).join("\n")} onChange={(e) => set("optionalServices", e.target.value.split("\n").filter(Boolean).map(line => { const p = line.split("|").map(x=>x.trim()); return { service: p[0]??"", price: p[1]??"", notes: p[2]??"" }; }))} />
            </Field>
            <Field label="Occupancy Pricing (one per line: Occupancy | Per Person | Pax | Amount)">
              <textarea rows={3} className={inp} value={(draft.occupancyPricing ?? []).map(o => [o.occupancy,o.perPerson,o.pax,o.amount].join(" | ")).join("\n")} onChange={(e) => set("occupancyPricing", e.target.value.split("\n").filter(Boolean).map(line => { const p = line.split("|").map(x=>x.trim()); return { occupancy: p[0]??"", perPerson: Number(p[1]??0), pax: Number(p[2]??0), amount: Number(p[3]??0) }; }))} />
            </Field>
            <Field label="Cancellation Policy (text)">
              <textarea rows={3} className={inp} value={draft.cancellationPolicy ?? ""} onChange={(e) => set("cancellationPolicy", e.target.value)} />
            </Field>
            <Field label="Important Notes (text)">
              <textarea rows={3} className={inp} value={draft.importantNotes ?? ""} onChange={(e) => set("importantNotes", e.target.value)} />
            </Field>
          </div>

        </div>



        {/* Footer */}

        <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 bg-card px-5 py-3">

          <Button variant="outline" onClick={() => onOpenChange(false)}>

            Cancel

          </Button>

          <div className="flex flex-wrap gap-2">

            <SendChoice

              name={draft.client} phone={draft.phone} email={draft.email} recordId={draft.recordId}

              subject={`Quotation ${draft.no}`}

              message={`Hello ${draft.client}, your travel quotation ${draft.no} for ${draft.dest} is ready for review.`}

              trigger={<Button variant="outline"><MessageCircle className="h-4 w-4" /> WhatsApp</Button>}

            />

            <Button

              variant="outline"

              disabled={!draft.email || !draft.recordId}

              onClick={() => {

                if (!draft.recordId || !draft.email) { toast.error("Save the quotation and add the customer's email before sending."); return; }

                void api.post(`/finance/quotations/${encodeURIComponent(draft.no)}/send`, { to: draft.email })

                  .then(() => toast.success(`Quotation email queued for ${draft.email}`))

                  .catch((e: unknown) => toast.error(e instanceof Error ? e.message : "Could not send quotation"));

              }}

            >

              <Mail className="h-4 w-4" /> Email

            </Button>

            <Button

              variant="outline"

              onClick={() => {

                openQuotePrint(draft, {

                  companyName: profile.companyName,

                  address: profile.address,

                  gstin: profile.gstin,

                  logoUrl: profile.logoUrl,

                  phone: profile.phone,

                  email: profile.email,

                  ...(profile.bank?.name ? { bankName: profile.bank.name } : {}),

                  ...(profile.bank?.accountNumber ? { accountNumber: profile.bank.accountNumber } : {}),

                  ...(profile.bank?.ifsc ? { ifsc: profile.bank.ifsc } : {}),

                  ...(profile.bank?.branch ? { branch: profile.bank.branch } : {}),

                });

              }}

            >

              <Download className="h-4 w-4" /> PDF

            </Button>

            <Button

              onClick={async () => {

                if (!draft.client.trim() || !draft.dest.trim() || !draft.date || !draft.validUntil || draft.validUntil < draft.date) {

                  toast.error("Enter a customer, destination and valid quotation dates before saving"); return;

                }

                if (!draft.items.length || draft.items.some((item) => !item.desc.trim() || item.qty <= 0 || item.rate < 0)) {

                  toast.error("Add valid priced quotation items before saving"); return;

                }

                if (await onSave(draft)) onOpenChange(false);

              }}

            >

              <BadgeCheck className="h-4 w-4" /> {initial.recordId ? "Update Quote" : "Save Quote"}

            </Button>

          </div>

        </div>

      </SheetContent>

    </Sheet>

  );

}



function Field({ label, children, full }: { label: string; children: ReactNode; full?: boolean }) {

  return (

    <label className={cn("block", full && "sm:col-span-2")}>

      <span className="mb-1 block text-xs font-medium text-muted-foreground">{label}</span>

      {children}

    </label>

  );

}



/* ---------------- Detail drawer ---------------- */

const DETAIL_TABS = ["Overview", "Activity", "Line Items", "Documents", "Notes & Tasks"];



function QuoteDetailDrawer({

  quote,

  onClose,

  onConvert,

  converting,

  onEdit,

  onStatusChange,

  printProfile,

}: {

  quote: Quote | null;

  onClose: () => void;

  onConvert: (id: number) => void;

  converting: boolean;

  onEdit: (q: Quote) => void;

  onStatusChange: (q: Quote) => void;

  printProfile: PrintProfile;

}) {

  const { openLead } = useLeadDetails();

  const [tab, setTab] = useState(DETAIL_TABS[0] ?? "Overview");

  const [newFollowUp, setNewFollowUp] = useState("");
  const createFinance = useCreateRecord("finance");
  const updateQuoteDetail = useUpdateRecord("quotations");
  const [advanceOpen, setAdvanceOpen] = useState(false);
  const [advancePct, setAdvancePct] = useState("30");
  const [advanceSaving, setAdvanceSaving] = useState(false);
  const sourceItineraryRef =
    typeof quote?.extra?.["sourceItineraryRef"] === "string" && quote.extra["sourceItineraryRef"]
      ? String(quote.extra["sourceItineraryRef"])
      : quote?.sourceItineraryId;

  const createAdvanceInvoice = async () => {
    if (!quote?.recordId) {
      toast.error("Save this quotation to the workspace before creating an advance invoice");
      return;
    }
    const pct = Number(advancePct);
    if (!Number.isFinite(pct) || pct <= 0 || pct > 100) {
      toast.error("Advance percentage must be between 1 and 100");
      return;
    }
    const total = quoteTotals(quote.items, quote.supplyType).total;
    const advanceAmount = Math.round((total * pct) / 100);
    if (advanceAmount <= 0) {
      toast.error("Quotation total must be greater than zero");
      return;
    }
    setAdvanceSaving(true);
    try {
      const created = await createFinance.mutateAsync({
        name: quote.client,
        detail: `Advance (${pct}%) — Quotation ${quote.no}`,
        destination: quote.dest,
        owner: quote.salesperson,
        date: new Date().toISOString().slice(0, 10),
        amount: advanceAmount,
        currency: "INR",
        status: "Draft",
        email: quote.email,
        phone: quote.phone,
        notes: `Proforma advance invoice for quotation ${quote.no}`,
        extra: {
          invoice_type: "proforma",
          proforma: true,
          sourceQuotationId: quote.recordId,
          sourceQuotationNo: quote.no,
          quotationNumber: quote.no,
          company: quote.company,
          gstin: typeof quote.extra?.["gstin"] === "string" ? quote.extra["gstin"] : "",
          advancePct: pct,
          advanceAmount,
          quoteTotal: total,
          dueISO: quote.validUntil,
          items: [
            {
              id: 1,
              desc: `Advance payment (${pct}%) against quotation ${quote.no}`,
              hsn: "",
              qty: 1,
              unit: "Advance",
              rate: advanceAmount,
              disc: 0,
              discount: 0,
              tax: 0,
            },
          ],
          payments: [],
          taxMode: quote.supplyType === "inter" ? "igst" : "cgst",
        },
      });
      await updateQuoteDetail.mutateAsync({
        id: quote.recordId,
        input: {
          extra: {
            ...(quote.extra ?? {}),
            advanceInvoiceId: created.id,
            advanceInvoiceRef: created.reference,
            advanceInvoiceAmount: advanceAmount,
            advancePct: pct,
          },
        },
      });
      toast.success(`Proforma advance invoice ${created.reference} created for ${inr(advanceAmount)}`);
      setAdvanceOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create the advance invoice");
    } finally {
      setAdvanceSaving(false);
    }
  };

  const open = !!quote;



  /* Follow-ups for this quotation. They live in the shared task list so the

   * same item shows on the quotation, the follow-ups screen and the calendar. */

  const tasksQuery = useTasks({ pageSize: 200, relatedModule: "quotations" });

  const createTask = useCreateTask();

  const updateTask = useUpdateTask();

  const quoteTasks = useMemo(

    () => (tasksQuery.data?.items ?? []).filter((t) => t.relatedRecordId === quote?.recordId),

    [tasksQuery.data, quote?.recordId],

  );



  const openLinkedBooking = () => {

    if (!quote?.convertedBookingId) return;

    window.sessionStorage.setItem("crm.openBookingId", quote.convertedBookingId);

    if (quote.convertedTo) window.sessionStorage.setItem("crm.openBookingRef", quote.convertedTo);

  };



  const addFollowUp = async () => {

    const title = newFollowUp.trim();

    if (!title) return;

    if (!quote?.recordId) {

      toast.error("Save the quotation before adding a follow-up");

      return;

    }

    const due = new Date();

    due.setDate(due.getDate() + 1);

    try {

      await createTask.mutateAsync({

        title,

        type: "Follow-up",

        date: due.toISOString().slice(0, 10),

        relatedModule: "quotations",

        relatedRecordId: quote.recordId,

        contactPhone: quote.phone,

      });

      setNewFollowUp("");

      toast.success("Follow-up added");

    } catch (error) {

      toast.error(error instanceof Error ? error.message : "Could not add the follow-up");

    }

  };



  const toggleFollowUp = async (task: TaskDto) => {

    try {

      await updateTask.mutateAsync({ id: task.id, input: { done: !task.done } });

    } catch (error) {

      toast.error(error instanceof Error ? error.message : "Could not update the follow-up");

    }

  };



  return (

    <Sheet

      open={open}

      onOpenChange={(o) => {

        if (!o) onClose();

      }}

    >

      <SheetContent className="flex w-full flex-col overflow-y-auto sm:max-w-2xl">

        {quote && (

          <>

            <SheetHeader>

              <SheetTitle className="flex flex-wrap items-center gap-2">

                {quote.no} <StatusPill v={quote.status} /> <Pill tone="violet">{quote.dest}</Pill>

              </SheetTitle>

            </SheetHeader>

            <p className="mt-1 text-sm text-muted-foreground">

              {quote.subject} · {quote.client} · {inr(quoteTotals(quote.items).total)}

            </p>



            <div className="mt-3 flex flex-wrap gap-2">

              <Button size="sm" variant="outline" onClick={() => onEdit(quote)}>

                <Pencil className="h-3.5 w-3.5" />

                Edit

              </Button>

              <SendChoice

                name={quote.client}

                phone={quote.phone}

                email={quote.email}

                recordId={quote.recordId}

                subject={`Quotation ${quote.no}`}

                message={`Hello ${quote.client}, your travel quotation ${quote.no} for ${quote.dest} is ready for review.`}

                trigger={

                  <Button size="sm" variant="outline">

                    <MessageCircle className="h-3.5 w-3.5" />

                    WhatsApp

                  </Button>

                }

              />

              <Button

                size="sm"

                variant="outline"

                disabled={!quote.email || !quote.recordId}

                onClick={() => {

                  if (!quote.recordId || !quote.email) return;

                  void api

                    .post(`/finance/quotations/${encodeURIComponent(quote.no)}/send`, {

                      to: quote.email,

                    })

                    .then(() => toast.success(`Quotation email queued for ${quote.email}`))

                    .catch((e: unknown) =>

                      toast.error(e instanceof Error ? e.message : "Could not send quotation"),

                    );

                }}

              >

                <Mail className="h-3.5 w-3.5" />

                Email

              </Button>

              <Button

                size="sm"

                variant="outline"

                onClick={() => { openQuotePrint(quote, printProfile); }}

              >

                <Download className="h-3.5 w-3.5" />

                PDF

              </Button>

            </div>



            <div className="mt-4">

              <TabBar tabs={DETAIL_TABS} value={tab} onChange={setTab} />

            </div>



            {tab === "Overview" && (

              <div className="space-y-4">

                <Card title="Workflow">

                  <div className="flex flex-wrap gap-2">

                    <Button

                      size="sm"

                      variant="outline"

                      onClick={() => onStatusChange(quote)}

                    >

                      <ArrowRight className="h-3.5 w-3.5" />

                      Change Status

                    </Button>

                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setAdvancePct(String(quote.advancePct || 30));
                        setAdvanceOpen(true);
                      }}
                    >
                      <Wallet className="h-3.5 w-3.5" />
                      Advance Invoice
                    </Button>
                    <Button size="sm" disabled={converting} onClick={() => onConvert(quote.id)}>

                      <FileText className="h-3.5 w-3.5" />

                      Create Booking Draft

                    </Button>

                  </div>

                  {typeof quote.extra?.["advanceInvoiceRef"] === "string" && quote.extra["advanceInvoiceRef"] && (
                    <p className="mt-3 rounded-lg bg-primary/10 p-2 text-xs font-medium text-primary">
                      Proforma advance invoice {String(quote.extra["advanceInvoiceRef"])} · {inr(Number(quote.extra["advanceInvoiceAmount"] ?? 0))}
                    </p>
                  )}
                  {quote.convertedTo && (

                    <p className="mt-3 rounded-lg bg-success-soft p-2 text-xs font-medium text-success">

                      Linked booking {quote.convertedTo}

                    </p>

                  )}

                </Card>



                <Card title="Linked records">

                  {quote.sourceLeadId ||

                  quote.sourceItineraryId ||

                  quote.convertedBookingId ||

                  quote.convertedTo ? (

                    <div className="flex flex-wrap gap-2">

                      {quote.sourceLeadId && (

                        <button

                          type="button"

                          onClick={() => openLead(quote.sourceLeadId!)}

                          className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-card px-3 py-1.5 text-xs font-medium hover:bg-accent"

                        >

                          <User className="h-3.5 w-3.5 text-primary" />

                          Source lead

                          <ExternalLink className="h-3 w-3 opacity-60" />

                        </button>

                      )}

                      {quote.sourceItineraryId && (

                        <Link

                          to="/itineraries" search={{ open: quote.sourceItineraryId }}

                          className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-card px-3 py-1.5 text-xs font-medium hover:bg-accent"

                        >

                          <MapPin className="h-3.5 w-3.5 text-primary" />

                          From Itinerary — {sourceItineraryRef ?? quote.sourceItineraryId}

                          <ExternalLink className="h-3 w-3 opacity-60" />

                        </Link>

                      )}

                      {(quote.convertedBookingId || quote.convertedTo) && (

                        <Link

                          to="/bookings"

                          onClick={openLinkedBooking}

                          className="inline-flex items-center gap-2 rounded-full border border-success/40 bg-success-soft px-3 py-1.5 text-xs font-medium text-success hover:bg-success/15"

                        >

                          <Plane className="h-3.5 w-3.5" />

                          {quote.convertedTo ? `Booking ${quote.convertedTo}` : "Linked booking"}

                          <ExternalLink className="h-3 w-3 opacity-60" />

                        </Link>

                      )}

                    </div>

                  ) : (

                    <p className="text-sm text-muted-foreground">

                      Not linked to a lead, itinerary or booking yet. Create it from a lead or

                      itinerary so the same customer and trip details carry through to the booking.

                    </p>

                  )}

                </Card>



                {quote.itineraryDays && quote.itineraryDays.length > 0 && (

                  <Card title={`Day-wise itinerary (${quote.itineraryDays.length} days)`}>

                    <div className="space-y-2">

                      {quote.itineraryDays.map((day, idx) => (

                        <div

                          key={idx}

                          className="rounded-[12px] border border-border/70 bg-muted/25 p-3"

                        >

                          <p className="text-sm font-semibold">

                            Day {idx + 1}

                            {typeof day["title"] === "string" && day["title"]

                              ? ` · ${day["title"]}`

                              : ""}

                          </p>

                          {typeof day["desc"] === "string" && day["desc"] && (

                            <p className="mt-0.5 text-xs text-muted-foreground">{day["desc"]}</p>

                          )}

                          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">

                            {typeof day["hotel"] === "string" && day["hotel"] && (

                              <span>

                                <span className="font-medium text-foreground">Hotel:</span>{" "}

                                {day["hotel"]}

                              </span>

                            )}

                            {typeof day["meals"] === "string" && day["meals"] && (

                              <span>

                                <span className="font-medium text-foreground">Meals:</span>{" "}

                                {day["meals"]}

                              </span>

                            )}

                            {typeof day["transport"] === "string" && day["transport"] && (

                              <span>

                                <span className="font-medium text-foreground">Transport:</span>{" "}

                                {day["transport"]}

                              </span>

                            )}

                            {typeof day["activities"] === "string" && day["activities"] && (

                              <span>

                                <span className="font-medium text-foreground">Activities:</span>{" "}

                                {day["activities"]}

                              </span>

                            )}

                          </div>

                        </div>

                      ))}

                    </div>

                  </Card>

                )}



                <Card title="Quotation Details">

                  <DescriptionList

                    items={[

                      { label: "Client", value: quote.client },

                      { label: "Company", value: quote.company },

                      { label: "Phone", value: quote.phone },

                      { label: "Email", value: quote.email },

                      { label: "Destination", value: quote.dest },

                      { label: "Travellers", value: `${quote.pax} pax` },

                      { label: "Salesperson", value: quote.salesperson },

                      { label: "Quotation Date", value: fmtDate(quote.date) },

                      { label: "Valid Until", value: fmtDate(quote.validUntil) },

                      { label: "Grand Total", value: inr(quoteTotals(quote.items).total) },

                    ]}

                  />

                </Card>

              </div>

            )}



            {tab === "Activity" && <Timeline items={quote.activity} />}



            {tab === "Line Items" && (

              <div className="space-y-3">

                {quote.items.map((i, idx) => (

                  <div

                    key={i.id}

                    className="flex items-center gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3 text-sm"

                  >

                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-muted text-xs font-semibold">

                      {idx + 1}

                    </span>

                    <div className="min-w-0 flex-1">

                      <p className="truncate font-medium">{i.desc}</p>

                      <p className="text-xs text-muted-foreground">

                        {i.qty} {i.unit} × {inr(i.rate)} · SAC {i.hsn} · GST {i.tax}%

                      </p>

                    </div>

                    <span className="font-semibold">{inr(Math.round(lineNet(i)))}</span>

                  </div>

                ))}

                <div className="rounded-lg bg-muted/50 p-3 text-sm">

                  <SummaryRow

                    k="Taxable Value"

                    v={inr(Math.round(quoteTotals(quote.items).taxable))}

                  />

                  <SummaryRow k="GST" v={inr(Math.round(quoteTotals(quote.items).tax))} />

                  <div className="mt-1 flex justify-between border-t pt-1.5 font-bold">

                    <span>Grand Total</span>

                    <span>{inr(quoteTotals(quote.items).total)}</span>

                  </div>

                </div>

              </div>

            )}



            {tab === "Documents" && (

              <div className="space-y-2">

                <div className="flex items-center gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3 text-sm">

                  <FileText className="h-4 w-4 text-primary" />

                  <div className="min-w-0 flex-1">

                    <p className="font-medium">Quotation PDF — {quote.no}</p>

                    <p className="text-xs text-muted-foreground">

                      Client copy with line items, GST totals and terms.

                    </p>

                  </div>

                  <Button

                    size="sm"

                    variant="outline"

                    onClick={() => { openQuotePrint(quote, printProfile); }}

                  >

                    <Download className="h-3.5 w-3.5" />

                    PDF

                  </Button>

                </div>



                {quote.sourceItineraryId && (

                  <Link

                    to="/itineraries" search={{ open: quote.sourceItineraryId }}

                    className="flex items-center gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3 text-sm hover:bg-muted/40"

                  >

                    <MapPin className="h-4 w-4 text-primary" />

                    <span className="flex-1">From Itinerary — {sourceItineraryRef ?? quote.sourceItineraryId} (day-wise plan)</span>

                    <ExternalLink className="h-3.5 w-3.5 opacity-60" />

                  </Link>

                )}



                {(quote.convertedBookingId || quote.convertedTo) && (

                  <Link

                    to="/bookings"

                    onClick={openLinkedBooking}

                    className="flex items-center gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3 text-sm hover:bg-muted/40"

                  >

                    <Plane className="h-4 w-4 text-success" />

                    <span className="flex-1">

                      {quote.convertedTo ? `Booking ${quote.convertedTo}` : "Linked booking"}

                    </span>

                    <ExternalLink className="h-3.5 w-3.5 opacity-60" />

                  </Link>

                )}

              </div>

            )}



            {tab === "Notes & Tasks" && (

              <div className="space-y-4">

                <Card title="Notes">

                  <p className="text-sm text-muted-foreground">

                    {quote.notes || "No notes added for this quotation."}

                  </p>

                </Card>

                <Card title="Follow-up Tasks">

                  <div className="flex gap-2">

                    <input

                      className={inp}

                      placeholder="Add a follow-up and press Enter..."

                      value={newFollowUp}

                      onChange={(e) => setNewFollowUp(e.target.value)}

                      onKeyDown={(e) => {

                        if (e.key === "Enter") {

                          e.preventDefault();

                          void addFollowUp();

                        }

                      }}

                    />

                    <Button

                      size="sm"

                      disabled={createTask.isPending || !newFollowUp.trim()}

                      onClick={() => void addFollowUp()}

                    >

                      <Plus className="h-3.5 w-3.5" />

                      Add

                    </Button>

                  </div>

                  <div className="mt-3 space-y-2">

                    {quoteTasks.length === 0 ? (

                      <p className="text-sm text-muted-foreground">

                        No follow-up is scheduled for this quotation yet.

                      </p>

                    ) : (

                      quoteTasks.map((task) => (

                        <div

                          key={task.id}

                          className="flex items-center gap-2 rounded-lg border p-2.5 text-sm"

                        >

                          <button

                            type="button"

                            aria-label={

                              task.done ? "Mark follow-up as pending" : "Mark follow-up as done"

                            }

                            className={cn(

                              "grid h-4 w-4 shrink-0 place-items-center rounded border",

                              task.done ? "border-success bg-success text-white" : "border-input",

                            )}

                            disabled={updateTask.isPending}

                            onClick={() => void toggleFollowUp(task)}

                          >

                            {task.done && <Check className="h-3 w-3" />}

                          </button>

                          <CalendarClock className="h-4 w-4 text-warning" />

                          <span

                            className={cn(

                              "flex-1",

                              task.done && "text-muted-foreground line-through",

                            )}

                          >

                            {task.title}

                          </span>

                          <span className="text-xs text-muted-foreground">{fmtDate(task.date)}</span>

                        </div>

                      ))

                    )}

                  </div>

                </Card>

              </div>

            )}

          </>

        )}
        <Dialog open={advanceOpen} onOpenChange={setAdvanceOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Advance / Proforma Invoice</DialogTitle>
              <DialogDescription>
                Create a proforma invoice for the advance amount against quotation {quote?.no}. No full tax invoice is created before booking confirmation.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <label className="block text-sm">
                <span className="font-medium">Advance percentage</span>
                <input
                  type="number"
                  min={1}
                  max={100}
                  className="mt-1 h-9 w-full rounded-lg border border-border bg-card px-3 text-sm"
                  value={advancePct}
                  onChange={(e) => setAdvancePct(e.target.value)}
                />
              </label>
              <div className="rounded-lg bg-muted/50 p-3 text-sm">
                Advance amount:{" "}
                <span className="font-semibold">
                  {inr(
                    quote
                      ? Math.round(
                          (quoteTotals(quote.items, quote.supplyType).total * (Number(advancePct) || 0)) / 100,
                        )
                      : 0,
                  )}
                </span>
                {quote && (
                  <span className="ml-2 text-xs text-muted-foreground">
                    of {inr(quoteTotals(quote.items, quote.supplyType).total)}
                  </span>
                )}
              </div>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="outline" disabled={advanceSaving} onClick={() => setAdvanceOpen(false)}>
                Cancel
              </Button>
              <Button disabled={advanceSaving} onClick={() => void createAdvanceInvoice()}>
                {advanceSaving ? "Creating…" : "Create Proforma Invoice"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </SheetContent>

    </Sheet>

  );

}



/* ---------------- Detail preview dialog ---------------- */

/**
 * Server-backed quotation versions and options (Budget / Standard / Luxury).
 * Replaces the old browser-written extra.versions array.
 */
function QuoteVersionsAndOptions({ quote }: { quote: Quote | null }) {
  const recordId = quote?.recordId;
  const versionsQuery = useQuoteVersions(recordId);
  const optionsQuery = useQuoteOptions(recordId);
  const restoreVersion = useRestoreQuoteVersion();
  const createOption = useCreateQuoteOption();
  const deleteOption = useDeleteQuoteOption();
  const presentOption = usePresentQuoteOption();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  if (!quote || !recordId) return null;

  const versions = versionsQuery.data?.items ?? [];
  const options = optionsQuery.data?.items ?? [];

  const baseLines = quote.items.map((item, index) => ({
    description: item.desc || `Item ${index + 1}`,
    quantity: item.qty,
    rate: item.rate,
    taxRate: item.tax,
    productType: item.productType ?? "OTHER",
    sourceType: item.sourceType ?? "manual",
    ...(item.sourceId ? { sourceId: item.sourceId } : {}),
    ...(item.supplierNetCost !== undefined ? { supplierNetCost: item.supplierNetCost } : {}),
    ...(item.markupType ? { markupType: item.markupType } : {}),
    ...(item.markupValue !== undefined ? { markupValue: item.markupValue } : {}),
    discountPct: item.discount,
    ...(item.meta ? { meta: item.meta } : {}),
    order: index,
  }));

  const restore = async (version: number) => {
    if (!window.confirm(`Restore version v${version}? This creates a new version and keeps the history.`)) return;
    setBusy(`v${version}`);
    try {
      await restoreVersion.mutateAsync({ recordId, version });
      toast.success(`Restored from v${version} as a new version`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not restore version");
    } finally {
      setBusy(null);
    }
  };

  const addOption = async () => {
    const clean = name.trim();
    if (!clean) {
      toast.error("Give this option a name (Budget, Standard, Luxury…)");
      return;
    }
    setBusy("new-option");
    try {
      await createOption.mutateAsync({
        recordId,
        input: { name: clean, lines: baseLines },
      });
      setName("");
      toast.success(`Option "${clean}" added from the base quote`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not add option");
    } finally {
      setBusy(null);
    }
  };

  const removeOption = async (optionId: string, optionName: string) => {
    if (!window.confirm(`Delete option "${optionName}"?`)) return;
    setBusy(optionId);
    try {
      await deleteOption.mutateAsync({ recordId, optionId });
      toast.success(`Option "${optionName}" deleted`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete option");
    } finally {
      setBusy(null);
    }
  };

  const present = async (optionId: string, optionName: string) => {
    setBusy(optionId);
    try {
      await presentOption.mutateAsync({ recordId, optionId });
      toast.success(`Option "${optionName}" marked as presented`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not present option");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="mt-4 space-y-4">
      <div className="rounded-[12px] border border-border/60 bg-muted/20 p-3">
        <p className="mb-2 text-[12px] font-semibold text-foreground">Quote options (Budget / Standard / Luxury)</p>
        <div className="mb-2 flex gap-2">
          <input
            className={cn(inp, "h-8")}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Option name (e.g. Deluxe)"
          />
          <Button size="sm" variant="outline" disabled={busy === "new-option"} onClick={() => void addOption()}>
            <Plus className="h-3.5 w-3.5" /> Add from base
          </Button>
        </div>
        {options.length === 0 ? (
          <p className="text-xs text-muted-foreground">No options yet. Add Budget, Standard or Luxury alternatives from the base quote.</p>
        ) : (
          <div className="space-y-2">
            {options.map((option) => (
              <div key={option.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-card px-3 py-2 text-xs">
                <div>
                  <span className="font-semibold">{option.name}</span>
                  {option.isRecommended && <Pill tone="green">Recommended</Pill>}
                  <span className="ml-2 text-muted-foreground">{option.status}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-medium">{inr(option.total)}</span>
                  {option.status === "draft" && (
                    <Button size="sm" variant="outline" disabled={busy === option.id} onClick={() => void present(option.id, option.name)}>
                      Present
                    </Button>
                  )}
                  {option.status !== "accepted" && (
                    <Button size="sm" variant="outline" disabled={busy === option.id} onClick={() => void removeOption(option.id, option.name)}>
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-[12px] border border-border/60 bg-muted/20 p-3">
        <p className="mb-2 text-[12px] font-semibold text-foreground">Version history</p>
        {versions.length === 0 ? (
          <p className="text-xs text-muted-foreground">No saved versions yet. Saving the quotation creates the first immutable version.</p>
        ) : (
          <div className="space-y-1.5">
            {versions.map((version) => (
              <div key={version.id} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-muted-foreground">
                  v{version.version}{version.isCurrent ? " (current)" : ""} · {version.label || "Saved"} · {new Date(version.createdAt).toLocaleString("en-IN")} · {version.createdByName}
                </span>
                <span className="flex items-center gap-2">
                  <span className="font-medium">{inr(version.total)}</span>
                  {!version.isCurrent && (
                    <Button size="sm" variant="outline" disabled={busy === `v${version.version}`} onClick={() => void restore(version.version)}>
                      Restore
                    </Button>
                  )}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function PreviewDialog({

  quote,

  open,

  onOpenChange,

}: {

  quote: Quote | null;

  open: boolean;

  onOpenChange: (o: boolean) => void;

}) {

  const profile = useQuotationBusinessProfile();

  const printProfile: PrintProfile = {

    companyName: profile.companyName,

    address: profile.address,

    gstin: profile.gstin,

    logoUrl: profile.logoUrl,

    phone: profile.phone,

    email: profile.email,

    ...(profile.bank?.name ? { bankName: profile.bank.name } : {}),

    ...(profile.bank?.accountNumber ? { accountNumber: profile.bank.accountNumber } : {}),

    ...(profile.bank?.ifsc ? { ifsc: profile.bank.ifsc } : {}),

    ...(profile.bank?.branch ? { branch: profile.bank.branch } : {}),

  };

  return (

    <Sheet open={open} onOpenChange={onOpenChange}>

      <SheetContent className="w-full overflow-y-auto sm:max-w-[920px]">

        <SheetHeader>

          <SheetTitle>Quotation Preview — {quote?.no ?? ""}</SheetTitle>

        </SheetHeader>

        <div className="mt-4">

          {quote && (

            <iframe

              title={`Quotation Preview ${quote.no}`}

              srcDoc={buildQuoteHtml(quote, printProfile)}

              className="h-[78vh] w-full rounded-lg border border-border/60 bg-white"

            />

          )}

        </div>

        {quote && <QuoteVersionsAndOptions quote={quote} />}
        <div className="mt-4 flex justify-end gap-2">

          <Button

            variant="outline"

            onClick={() => {

              if (!quote) return;

              openQuotePrint(quote, printProfile);

            }}

          >

            <Download className="h-4 w-4" />

            Download PDF

          </Button>

          <Button

            disabled={!quote?.recordId}

            onClick={() => {

              if (!quote?.recordId) return;

              void api

                .post<{ url: string }>(

                  `/finance/quotations/${encodeURIComponent(quote.no)}/share-link`,

                  {},

                )

                .then(async ({ url }) => {

                  await navigator.clipboard.writeText(url);

                  toast.success("Secure customer quote link copied");

                })

                .catch((e: unknown) =>

                  toast.error(e instanceof Error ? e.message : "Could not create quotation link"),

                );

            }}

          >

            <Share2 className="h-4 w-4" />

            Share

          </Button>

        </div>

      </SheetContent>

    </Sheet>

  );

}



/* ---------------- Main ---------------- */

function Quotations() {
  const navigate = useNavigate();
  const search = Route.useSearch();

  const staffOptions = useStaffOptions();

  const orgProfile = useQuotationBusinessProfile();

  const printProfile: PrintProfile = {

    companyName: orgProfile.companyName,

    address: orgProfile.address,

    gstin: orgProfile.gstin,

    logoUrl: orgProfile.logoUrl,

    phone: orgProfile.phone,

    email: orgProfile.email,

    ...(orgProfile.bank?.name ? { bankName: orgProfile.bank.name } : {}),

    ...(orgProfile.bank?.accountNumber ? { accountNumber: orgProfile.bank.accountNumber } : {}),

    ...(orgProfile.bank?.ifsc ? { ifsc: orgProfile.bank.ifsc } : {}),

    ...(orgProfile.bank?.branch ? { branch: orgProfile.bank.branch } : {}),

  };

  const quotesQuery = useAllModuleRecords("quotations", {});

  const createQuote = useCreateRecord("quotations");

  const updateQuote = useUpdateRecord("quotations");

  const deleteQuote = useDeleteRecord("quotations");

  const applyTransition = useTransitionApply();

  const createBookingFromQuote = useCreateRecord("bookings");

  const bookingsForConversion = useModuleRecords("bookings", { pageSize: 500 });

  const statusQuery = useModuleStatuses();

  const allModuleStatuses = statusQuery.data?.modules;

  const quotesModule = allModuleStatuses?.find((m) => m.id === "quotations");

  const quotationStatuses = quotesModule?.statuses.length

    ? quotesModule.statuses

    : ["Draft", "Sent", "Accepted", "Expired", "Declined"];

  const bookingsModule = allModuleStatuses?.find((m) => m.id === "bookings");

  const bookingStatuses = bookingsModule?.statuses.length

    ? bookingsModule.statuses

    : ["Pending", "On hold", "Confirmed", "Completed", "Cancelled"];



  const statusTabs = useMemo(() => ["All", ...quotationStatuses], [quotationStatuses]);



  const boardCols: KanbanCol[] = useMemo(

    () =>

      quotationStatuses.map((status) => ({

        key: status,

        title: status,

        tone: toneFor(status),

      })),

    [quotationStatuses],

  );

  const [localQuotes, setLocalQuotes] = useState<Quote[]>([]);

  const quotes = quotesQuery.isSuccess

    ? (quotesQuery.data?.items ?? []).map(recordToQuote)

    : localQuotes;

  useEffect(() => {
    if (!search.open || quotesQuery.isLoading || quotesQuery.isFetching) return;
    const target = quotes.find((row) => row.recordId === search.open);
    if (target) {
      setActiveId(target.id);
      return;
    }
    if (quotesQuery.isSuccess) {
      toast.error("Quotation not found or was deleted");
      void navigate({ to: "/quotations", search: {}, replace: true });
    }
  }, [search.open, quotes, quotesQuery.isLoading, quotesQuery.isFetching, quotesQuery.isSuccess, navigate]);

  const [tab, setTab] = useState("All");

  const [statusOpen, setStatusOpen] = useState(false);

  const [view, setView] = useState<"table" | "board">("table");

  const [q, setQ] = useState("");

  const [quickFilter, setQuickFilter] = useState<string>(QUICK_NONE);

  const [hiddenCols, setHiddenCols] = useState<Set<string>>(new Set());

  const [fClient, setFClient] = useState("");

  const [fDest, setFDest] = useState("");

  const [fSales, setFSales] = useState("");

  const [from, setFrom] = useState("");

  const [to, setTo] = useState("");

  const [minAmt, setMinAmt] = useState("");

  const [maxAmt, setMaxAmt] = useState("");

  const [activeId, setActiveId] = useState<number | null>(null);

  const [composer, setComposer] = useState<{ mode: "new" | "edit"; quote: Quote } | null>(null);

  const [templatePickerOpen, setTemplatePickerOpen] = useState(false);

  const [previewId, setPreviewId] = useState<number | null>(null);

  const [convertingQuoteId, setConvertingQuoteId] = useState<number | null>(null);

  const [statusDialog, setStatusDialog] = useState<{

    quote: Quote;

    open: boolean;

  } | null>(null);



  const openStatusDialog = (quote: Quote) => setStatusDialog({ quote, open: true });

  const closeStatusDialog = () => setStatusDialog(null);



  /* Restore the last saved view on this device. */

  useEffect(() => {

    try {

      const raw = localStorage.getItem("crm:quotations:saved-view");

      if (!raw) return;

      const saved = JSON.parse(raw) as Record<string, string>;

      if (saved["tab"]) setTab(saved["tab"]);

      if (saved["view"] === "table" || saved["view"] === "board") setView(saved["view"]);

      if (typeof saved["q"] === "string") setQ(saved["q"]);

      if (typeof saved["fClient"] === "string") setFClient(saved["fClient"]);

      if (typeof saved["fDest"] === "string") setFDest(saved["fDest"]);

      if (typeof saved["fSales"] === "string") setFSales(saved["fSales"]);

      if (typeof saved["from"] === "string") setFrom(saved["from"]);

      if (typeof saved["to"] === "string") setTo(saved["to"]);

      if (typeof saved["minAmt"] === "string") setMinAmt(saved["minAmt"]);

      if (typeof saved["maxAmt"] === "string") setMaxAmt(saved["maxAmt"]);

      if (typeof saved["quickFilter"] === "string") setQuickFilter(saved["quickFilter"]);

      if (Array.isArray(saved["hiddenCols"])) {

        setHiddenCols(new Set(saved["hiddenCols"].filter((v): v is string => typeof v === "string")));

      }

    } catch { /* ignore a malformed saved view */ }

  }, []);



  const valueOf = (r: Quote) => quoteTotals(r.items, r.supplyType).total;



  const filtered = useMemo(() => {

    return quotes.filter((r) => {

      const total = valueOf(r);

      let statusOk = tab === "All" || r.status === tab;

      if (quickFilter !== QUICK_NONE) {

        if (quickFilter === "Drafts to send") statusOk = r.status === "Draft";

        else if (quickFilter === "Awaiting response") statusOk = r.status === "Sent" || r.status === "Viewed";

        else if (quickFilter === "Won") statusOk = r.status === "Accepted";

        else if (quickFilter === "Expired / Rejected")

          statusOk = r.status === "Expired" || r.status === "Rejected" || r.status === "Declined";

      }

      if (!statusOk) return false;

      if (!(r.no + r.subject + r.client + r.dest).toLowerCase().includes(q.toLowerCase())) return false;

      if (fClient && r.client !== fClient) return false;

      if (fDest && r.dest !== fDest) return false;

      if (fSales && r.salesperson !== fSales) return false;

      if (from && r.date < from) return false;

      if (to && r.date > to) return false;

      if (minAmt && total < Number(minAmt)) return false;

      if (maxAmt && total > Number(maxAmt)) return false;

      if (quickFilter === "High value (₹1L+)") return total >= 100000;

      if (quickFilter === "Missing contact") return !r.phone && !r.email;

      return true;

    });

  }, [quotes, tab, q, fClient, fDest, fSales, from, to, minAmt, maxAmt, quickFilter]);



  const counts = useMemo(() => {

    const map: Record<string, number> = { All: quotes.length };

    for (const s of statusTabs.slice(1)) map[s] = quotes.filter((r) => r.status === s).length;

    return map;

  }, [quotes]);



  const tabLabels = statusTabs.map((s) => `${s} (${counts[s] ?? 0})`);

  const tabDefs = statusTabs.map((s) => ({ key: s, label: `${s} (${counts[s] ?? 0})` }));

  const activeQuick = quickFilter !== QUICK_NONE ? quickFilter : tab !== "All" ? tab : "";



  const totalValue = quotes.reduce((s, r) => s + valueOf(r), 0);

  const accepted = quotes.filter((r) => r.status === "Accepted").length;

  const rejected = quotes.filter((r) => r.status === "Rejected").length;

  const decided = accepted + rejected;

  const winRate = decided ? Math.round((accepted / decided) * 100) : 0;

  const avg = quotes.length ? Math.round(totalValue / quotes.length) : 0;



  const clients = Array.from(new Set(quotes.map((r) => r.client)));

  const sales = Array.from(new Set(quotes.map((r) => r.salesperson)));



  const active = quotes.find((x) => x.id === activeId) ?? null;

  const previewQuote = quotes.find((x) => x.id === previewId) ?? null;



  const patch = (id: number, p: Partial<Quote>) =>

    setLocalQuotes((prev) => prev.map((x) => (x.id === id ? { ...x, ...p } : x)));



  const pushActivity = (id: number, item: TimelineItem) =>

    setLocalQuotes((prev) =>

      prev.map((x) => (x.id === id ? { ...x, activity: [item, ...x.activity] } : x)),

    );



  const onConvert = async (id: number) => {

    const quote = quotes.find((row) => row.id === id);

    if (!quote?.recordId) {

      toast.error("Save this quotation to the workspace before converting it");

      return;

    }

    if (quote.convertedTo) {

      toast.error(`This quotation was already converted to ${quote.convertedTo}`);

      return;

    }

    if (bookingsForConversion.isLoading) {

      toast.error("Checking for an existing booking. Please try again in a moment.");

      return;

    }

    if (convertingQuoteId !== null) return;

    setConvertingQuoteId(id);

    try {

      const result = await api.post<{

        type: string;

        source: RecordDto;

        target: RecordDto;

        relationKinds: string[];

        alreadyProcessed: boolean;

      }>("/conversions", {

        type: "quotation-to-booking",

        sourceId: quote.recordId,

        idempotencyKey: crypto.randomUUID(),

        target: {

          name: quote.client,

          detail: quote.subject,

          destination: quote.dest,

          owner: quote.salesperson,

          date: new Date().toISOString().slice(0, 10),

          amount: quoteTotals(quote.items).total,

          currency: "INR",

          status: bookingStatuses[0] ?? "Pending",

          pax: quote.pax,

          email: quote.email,

          phone: quote.phone,

          notes: quote.notes,

          extra: {

            sourceQuotationId: quote.recordId,

            sourceQuotationNumber: quote.no,

            sourceLeadId: quote.sourceLeadId ?? "",

            sourceLeadName: quote.client,

            sourceItineraryId: quote.sourceItineraryId ?? "",

            sourcePackageId: quote.sourcePackageId ?? "",

            itineraryDays: quote.itineraryDays ?? [],

            quotationNumber: quote.no,

            items: quote.items,

            advancePct: quote.advancePct,

            terms: quote.terms,

            bookingStage: "Needs travel dates and supplier confirmation",

          },

        },

      });

      const booking = result.target;

      const bookingNumber = booking.reference || booking.name;

      const bookingRecordId = booking.id;

      await Promise.allSettled([quotesQuery.refetch(), bookingsForConversion.refetch()]);

      patch(id, { status: "Accepted", convertedTo: bookingNumber, convertedBookingId: bookingRecordId });

      pushActivity(id, {

        title: `Booking draft ${bookingNumber} created`,

        time: "Just now",

        description:

          "Quotation linked to a draft booking. Add confirmed travel dates and suppliers before issuing an invoice.",

        tone: "green",

      });

      // Store the booking record id so the Bookings page can pre-select it.

      window.sessionStorage.setItem("crm.openBookingId", bookingRecordId);

      toast.success(

        result.alreadyProcessed

          ? `Existing booking ${bookingNumber} is linked to the quotation`

          : `Booking draft ${bookingNumber} created`,

        {

          action: {

            label: "Open booking →",

            onClick: () => {

              window.sessionStorage.setItem("crm.openBookingId", bookingRecordId);

              window.location.assign("/bookings");

            },

          },

          duration: 8000,

        },

      );

    } catch (error) {

      toast.error(error instanceof Error ? error.message : "Could not convert quotation");

    } finally {

      setConvertingQuoteId(null);

    }

  };



  const sendQuoteEmail = async (quote: Quote) => {

    if (!quote.recordId || !quote.email)

      throw new Error("Save the quotation and add the customer's email first");

    await api.post(`/finance/quotations/${encodeURIComponent(quote.no)}/send`, { to: quote.email });

    // Mark as Sent through the workflow transition so required fields and roles are enforced.

    await applyTransition.mutateAsync({

      moduleId: "quotations",

      recordId: quote.recordId,

      toStatus: "Sent",

      notes: "Quotation emailed to customer",

    });

  };



  const exportQuotes = (picked: Quote[]) => {

    downloadCsv(

      "quotations.csv",

      [

        { key: "no", label: "Quotation number" },

        { key: "client", label: "Client" },

        { key: "email", label: "Email" },

        { key: "phone", label: "Phone" },

        { key: "subject", label: "Description" },

        { key: "dest", label: "Destination" },

        { key: "pax", label: "Travellers" },

        { key: "date", label: "Date" },

        { key: "validUntil", label: "Valid until" },

        { key: "total", label: "Total" },

        { key: "status", label: "Status" },

        { key: "salesperson", label: "Salesperson" },

      ],

      picked.map((quote) => ({ ...quote, total: quoteTotals(quote.items).total })),

    );

    toast.success(`${picked.length} quotation${picked.length === 1 ? "" : "s"} exported`);

  };



  const resetFilters = () => {

    setQ("");

    setFClient("");

    setFDest("");

    setFSales("");

    setFrom("");

    setTo("");

    setMinAmt("");

    setMaxAmt("");

    setQuickFilter(QUICK_NONE);

    setTab("All");

    toast("Filters cleared");

  };



  const saveView = () => {

    localStorage.setItem(

      "crm:quotations:saved-view",

      JSON.stringify({

        q,

        fClient,

        fDest,

        fSales,

        from,

        to,

        minAmt,

        maxAmt,

        tab,

        quickFilter,

        view,

        hiddenCols: [...hiddenCols],

      }),

    );

    toast.success("Quotation view saved on this device");

  };



  const blankQuote = (packageDraft?: {

    id?: number;

    name?: string;

    destination?: string;

    price?: number;

    pax?: number;

    itinerary?: Array<Record<string, unknown>>;

    inclusions?: string[];

    exclusions?: string[];

    terms?: string;

    advancePct?: number;

    gstRate?: number;

    validityDays?: number;

  }, template: QuoteTemplate = "modern"): Quote => {

    const salesperson = staffOptions[0] ?? "";

    const date = new Date().toISOString().slice(0, 10);

    const expires = new Date();

    expires.setDate(expires.getDate() + (Number(packageDraft?.validityDays) || 15));

    const validUntil = expires.toISOString().slice(0, 10);

    const packageName = packageDraft?.name?.trim() ?? "";

    const packagePrice = Number(packageDraft?.price) || 0;

    const gstRate = Number(packageDraft?.gstRate ?? 5);



    const defaultInclusions = packageDraft?.inclusions?.length

      ? packageDraft.inclusions

      : [

          "Accommodation on twin-sharing basis",

          "Daily breakfast & dinner at hotel",

          "All transfers & sightseeing by private vehicle",

          "Welcome & assistance on arrival",

          "All applicable hotel taxes",

        ];



    const defaultExclusions = packageDraft?.exclusions?.length

      ? packageDraft.exclusions

      : [

          "Airfare / train fare unless specified",

          "Lunch & personal expenses",

          "Entry tickets not listed in itinerary",

        ];



    const defaultTerms = packageDraft?.terms?.trim()

      ? packageDraft.terms

      : "50% advance required to confirm booking; balance payable 7 days before departure. Cancellation charges apply as per company policy. Rates are subject to availability at the time of booking. The company is not liable for delays caused by third-party suppliers, weather, or force majeure.";



    return {

      id: Math.max(0, ...quotes.map((x) => x.id)) + 1,

      no: `QT-${String(1001 + quotes.length).slice(-4)}`,

      subject: packageName || "New Travel Quotation",

      client: "",

      company: "",

      phone: "",

      email: "",

      dest: packageDraft?.destination ?? "",

      salesperson,

      pax: Math.max(1, Number(packageDraft?.pax) || 1),

      status: quotationStatuses[0] ?? "Draft",

      date,

      validUntil,

      items: packageName

        ? [

            {

              id: 1,

              desc: packageName,

              hsn: "",

              qty: Math.max(1, Number(packageDraft?.pax) || 1),

              unit: "Traveller",

              rate: packagePrice,

              discount: 0,

              tax: gstRate,

            },

          ]

        : [],

      inclusions: defaultInclusions,

      exclusions: defaultExclusions,

      terms: defaultTerms,

      notes: "",

      advancePct: Number(packageDraft?.advancePct ?? 50),

      supplyType: "intra" as const,

      template,

      activity: mkActivity("Draft", date, validUntil, salesperson),

      ...(packageDraft?.id

        ? { sourcePackageId: String(packageDraft.id), itineraryDays: packageDraft.itinerary ?? [] }

        : {}),

    };

  };



  useEffect(() => {

    const raw = window.sessionStorage.getItem("crm.packageDraft");

    if (!raw) return;

    window.sessionStorage.removeItem("crm.packageDraft");

    try {

      const packageDraft = JSON.parse(raw) as {

        id?: number;

        name?: string;

        destination?: string;

        price?: number;

        pax?: number;

        itinerary?: Array<Record<string, unknown>>;

        inclusions?: string[];

        exclusions?: string[];

        terms?: string;

        advancePct?: number;

        gstRate?: number;

        validityDays?: number;

      };

      setComposer({ mode: "new", quote: blankQuote(packageDraft) });

      toast.info("Review the package quotation, then choose a customer before saving.");

    } catch {

      toast.error("Could not load the selected package into a quotation");

    }

  }, []);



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

      const quote = blankQuote();

      const pax = Math.max(1, Number(source.pax) || 1);

      const budget = Number(source.budget) || 0;

      setComposer({

        mode: "new",

        quote: {

          ...quote,

          client: source.name ?? "",

          phone: source.phone ?? "",

          email: source.email ?? "",

          dest: source.destination ?? "",

          pax,

          subject: source.destination ? `${source.destination} Travel Quotation` : quote.subject,

          items:

            budget > 0

              ? [

                  {

                    id: 1,

                    desc: source.destination

                      ? `${source.destination} travel package`

                      : "Travel package",

                    hsn: "",

                    qty: 1,

                    unit: "Package",

                    rate: budget,

                    discount: 0,

                    tax: 0,

                  },

                ]

              : [],

          ...(source.id ? { sourceLeadId: source.id } : {}),

        },

      });

      toast.info(

        "Lead details carried into a quotation draft. Review the client, item pricing and validity before saving.",

      );

    } catch {

      toast.error("Could not load the selected lead into a quotation");

    }

  }, []);



  const saveComposer = async (draftQuote: Quote): Promise<boolean> => {

    const existing = quotes.find((row) => row.id === draftQuote.id);

    let savedRecord: RecordDto;

    try {

      if (existing?.recordId)

        savedRecord = await updateQuote.mutateAsync({

          id: existing.recordId,

          input: (() => {
            const payload = quoteToRecordInput(draftQuote);
            const { versions: _legacyVersions, ...cleanExtra } = payload.extra ?? {};
            void _legacyVersions;
            return { ...payload, extra: cleanExtra };
          })(),

        });

      else savedRecord = await createQuote.mutateAsync(quoteToRecordInput(draftQuote));

    } catch (error) {

      toast.error(error instanceof Error ? error.message : "Could not save quotation");

      return false;

    }

    const savedQuote = {

      ...draftQuote,

      recordId: savedRecord.id,

      no: savedRecord.reference || draftQuote.no,

    };

    if (savedQuote.sourceLeadId) {

      try {

        await api.post("/relations", {

          fromId: savedQuote.sourceLeadId,

          toId: savedRecord.id,

          kind: "quoted",

        });

      } catch {

        toast.info(

          "Quotation saved. The lead reference is retained in its details; a relationship link could not be added.",

        );

      }

    }

    setLocalQuotes((prev) => {

      const exists = prev.some((x) => x.id === draftQuote.id);

      if (exists) {

        return prev.map((x) =>

          x.id === draftQuote.id

            ? {

                ...savedQuote,

                activity: [

                  { title: "Quotation updated", time: "Just now", tone: "orange" },

                  ...x.activity,

                ],

              }

            : x,

        );

      }

      return [savedQuote, ...prev];

    });

    toast.success(

      composer?.mode === "edit"

        ? `Quotation ${draftQuote.no} updated`

        : `Quotation ${draftQuote.no} created`,

    );

    return true;

  };



  const duplicateQuote = async (q: Quote) => {

    try {

      const input = quoteToRecordInput({ ...q, id: 0, status: "Draft", no: "" });

      const created = await createQuote.mutateAsync(input);

      const newQuote: Quote = { ...q, id: Date.now(), recordId: created.id, no: created.reference || q.no, status: "Draft" };

      setLocalQuotes((prev) => [newQuote, ...prev]);

      toast.success(`Quotation duplicated as ${newQuote.no}`);

    } catch (error) {

      toast.error(error instanceof Error ? error.message : "Could not duplicate quotation");

    }

  };



  const cols: ProCol<Quote>[] = [

    {

      key: "no",

      label: "Quote No & Subject",

      render: (r) => (

        <div>

          <div className="flex items-center gap-1.5">

            <p className="text-[13px] font-bold text-primary">{r.no}</p>

            <span className={cn(

              "rounded-full border px-1.5 py-0.5 text-[9px] font-semibold leading-none",

              r.template === "modern"

                ? "border-[#1e3a5f]/25 bg-[#1e3a5f]/8 text-[#1e3a5f]"

                : "border-[#1a3a5c]/25 bg-[#1a3a5c]/8 text-[#1a3a5c]",

            )}>

              {r.template === "modern" ? "Modern" : "Classic"}

            </span>

          </div>

          <p className="max-w-[200px] truncate text-[11px] text-muted-foreground mt-0.5">{r.subject}</p>

        </div>

      ),

      sortValue: (r) => r.no,

    },

    {

      key: "client",

      label: "Client & Company",

      render: (r) => (

        <div className="flex items-center gap-2">

          <div className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-info-soft text-[11px] font-bold text-primary uppercase">

            {r.client.split(" ").map((w) => w[0]).slice(0, 2).join("")}

          </div>

          <div className="min-w-0">

            <p className="text-[13px] font-medium truncate max-w-[140px]">{r.client}</p>

            <p className="text-[11px] text-muted-foreground truncate max-w-[140px]">{r.company}</p>

          </div>

        </div>

      ),

      sortValue: (r) => r.client,

    },

    {

      key: "amount",

      label: "Total Amount",

      align: "right",

      render: (r) => (

        <div className="text-right">

          <p className="text-[13px] font-bold text-foreground">{inr(valueOf(r))}</p>

          <p className="text-[11px] text-muted-foreground">{r.pax} pax</p>

        </div>

      ),

      sortValue: (r) => valueOf(r),

    },

    {

      key: "payment",

      label: "Paid / Margin",

      render: (r) => {

        const total = valueOf(r);

        const paid = r.paidAmount ?? 0;

        const cost = r.costAmount ?? 0;

        const margin = total > 0 && cost > 0 ? Math.round(((total - cost) / total) * 100) : null;

        return (

          <div className="text-right text-[11px]">

            <p className="font-semibold text-foreground">{inr(paid)} / {inr(total)}</p>

            {margin !== null && <p className="text-muted-foreground">Margin {margin}%</p>}

          </div>

        );

      },

      sortValue: (r) => r.paidAmount ?? 0,

    },

    {

      key: "status",

      label: "Status",

      render: (r) => <StatusPill v={r.status} />,

      sortValue: (r) => r.status,

    },

    {

      key: "linkedItinerary",

      label: "Linked Itinerary",

      render: (r) => r.sourceItineraryId ? (

        <span className="inline-flex items-center gap-1 rounded-full border border-border/60 bg-muted/60 px-2.5 py-0.5 text-[11px] font-medium text-foreground">

          <Map className="h-3 w-3 text-primary shrink-0" />

          <span className="truncate max-w-[120px]">{r.subject.split(" ").slice(0, 4).join(" ")}…</span>

        </span>

      ) : (

        <span className="text-[11px] text-muted-foreground/50">—</span>

      ),

      sortValue: (r) => r.sourceItineraryId ?? "",

    },

    {

      key: "date",

      label: "Quotation Date",

      render: (r) => (

        <div>

          <p className="text-[12px] text-foreground">{fmtDate(r.date)}</p>

          <p className="text-[11px] text-muted-foreground">Valid: {fmtDate(r.validUntil)}</p>

        </div>

      ),

      sortValue: (r) => r.date,

    },

    {

      key: "act",

      label: "Actions",

      hideable: false,

      render: (r) => (

        <div className="flex items-center justify-end gap-1">

          <button

            title="Edit"

            onClick={(e) => {

              e.stopPropagation();

              setComposer({ mode: "edit", quote: r });

            }}

            className="grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-muted-foreground hover:bg-accent"

          >

            <Pencil className="h-3.5 w-3.5" />

          </button>

          <button

            title="Preview"

            onClick={(e) => {

              e.stopPropagation();

              setPreviewId(r.id);

            }}

            className="grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-muted-foreground hover:bg-accent"

          >

            <Eye className="h-3.5 w-3.5" />

          </button>

          <button

            title="Download PDF"

            onClick={(e) => {

              e.stopPropagation();

              openQuotePrint(r, printProfile);

            }}

            className="grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-muted-foreground hover:bg-accent"

          >

            <Download className="h-3.5 w-3.5" />

          </button>

          <button

            title="Duplicate"

            onClick={(e) => {

              e.stopPropagation();

              void duplicateQuote(r);

            }}

            className="grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-muted-foreground hover:bg-accent"

          >

            <Copy className="h-3.5 w-3.5" />

          </button>

          <button

            title="Mark payment"

            onClick={(e) => {

              e.stopPropagation();

              const val = window.prompt(`Paid amount for ${r.no} (total ${inr(valueOf(r))})`, String(r.paidAmount ?? 0));

              if (val === null) return;

              const amt = Number(val);

              if (!Number.isFinite(amt) || amt < 0) { toast.error("Invalid amount"); return; }

              void (async () => {

                try {

                  if (r.recordId) {

                    await updateQuote.mutateAsync({ id: r.recordId, input: { ...quoteToRecordInput({ ...r, paidAmount: amt }), status: r.status } });

                  }

                  setLocalQuotes((prev) => prev.map((x) => (x.id === r.id ? { ...x, paidAmount: amt } : x)));

                  toast.success(`Payment updated for ${r.no}`);

                } catch (error) {

                  toast.error(error instanceof Error ? error.message : "Could not update payment");

                }

              })();

            }}

            className="grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-muted-foreground hover:bg-accent"

          >

            <Wallet className="h-3.5 w-3.5" />

          </button>

          <SendChoice

            name={r.client}

            phone={r.phone}

            email={r.email}

            recordId={r.recordId}

            subject={`Quotation ${r.no}`}

            message={`Hello ${r.client}, your travel quotation ${r.no} for ${r.dest} is ready for review.`}

            trigger={

              <button

                title="Send quotation"

                className="grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-muted-foreground hover:bg-accent"

              >

                <MessageCircle className="h-3.5 w-3.5" />

              </button>

            }

          />

        </div>

      ),

    },

  ];



  const visibleCols = cols.filter((c) => !hiddenCols.has(c.key));

  const toggleColumn = (key: string) =>

    setHiddenCols((current) => {

      const next = new Set(current);

      if (next.has(key)) next.delete(key);

      else next.add(key);

      return next;

    });



  return (

    <div>

      <PageHeader

        title="Travel Quotations"

        subtitle="Build, send and track professional travel proposals."

        tutorials={[

          { title: "Create a quotation", body: "Click 'New Quotation', choose a PDF design, fill client and trip details, add line items, then save and send." },

          { title: "Convert to booking", body: "Open a quotation and click 'Convert to Booking' once the client accepts." },

        ]}

        actions={

          <>

            <Button

              variant="outline"

              size="sm"

              onClick={() => void quotesQuery.refetch()}

              title="Refresh quotations"

              aria-label="Refresh quotations"

            >

              <RefreshCw className={quotesQuery.isFetching ? "h-4 w-4 animate-spin" : "h-4 w-4"} />

            </Button>

            <Button variant="outline" size="sm" onClick={saveView} title="Save current view" aria-label="Save current view">

              <Save className="h-4 w-4" />

            </Button>

            <Button

              variant="outline"

              size="sm"

              onClick={() => setStatusOpen(true)}

            >

              <Settings2 className="h-4 w-4" />

              <span className="hidden sm:inline">Status Settings</span>

            </Button>

            <Button variant="outline" size="sm" onClick={() => exportQuotes(filtered)}>

              <Download className="h-4 w-4" />

              <span className="hidden sm:inline">Export</span>

            </Button>

            <Button size="sm" onClick={() => setTemplatePickerOpen(true)}>

              <Plus className="h-4 w-4" />

              New Quotation

            </Button>

          </>

        }

      />

      {quotesQuery.isLoading && (

        <p className="mb-3 text-sm text-muted-foreground">Loading quotations from the backend…</p>

      )}

      {quotesQuery.isError && (

        <p role="alert" className="mb-3 text-sm text-destructive">

          Could not load quotations:{" "}

          {quotesQuery.error instanceof Error ? quotesQuery.error.message : "Please try again."}

        </p>

      )}



      <TabBar

        tabs={tabDefs.map((t) => t.label)}

        value={tabDefs.find((t) => t.key === tab)?.label ?? ""}

        onChange={(value) => {

          const picked = tabDefs.find((t) => t.label === value);

          if (picked) {

            setTab(picked.key);

            setQuickFilter(QUICK_NONE);

          }

        }}

        className="mb-4"

      />



      <div className="mb-4 overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]">

        <div className="flex flex-wrap items-center gap-2 border-b border-border/60 p-3">

          <div className="min-w-[220px] flex-1 sm:max-w-md">

            <SearchBox

              placeholder="Search by number, subject, client, destination…"

              value={q}

              onChange={setQ}

            />

          </div>

          <div className="flex flex-wrap items-center gap-2 sm:ml-auto">

            <SegmentedControl

            options={[

              { value: "table", label: "Table", icon: <Rows3 className="h-3.5 w-3.5" /> },

              { value: "board", label: "Board", icon: <LayoutGrid className="h-3.5 w-3.5" /> },

            ]}

            value={view}

            onChange={setView}

          />



        {view === "table" && (

          <DropdownMenu>

            <DropdownMenuTrigger asChild>

              <Button size="sm" variant="outline">

                <Columns3 className="h-4 w-4" />

                Columns

              </Button>

            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="w-48">

              <DropdownMenuLabel>Show columns</DropdownMenuLabel>

              <DropdownMenuSeparator />

              {cols

                .filter((c) => c.hideable !== false)

                .map((c) => (

                  <DropdownMenuItem key={c.key} onClick={() => toggleColumn(c.key)}>

                    <span

                      className={

                        "mr-2 grid h-4 w-4 place-items-center rounded border " +

                        (!hiddenCols.has(c.key) ? "bg-primary text-primary-foreground" : "")

                      }

                    >

                      {!hiddenCols.has(c.key) && <Check className="h-3 w-3" />}

                    </span>

                    {c.label}

                  </DropdownMenuItem>

                ))}

              {hiddenCols.size > 0 && (

                <>

                  <DropdownMenuSeparator />

                  <DropdownMenuItem onClick={() => setHiddenCols(new Set())}>

                    Show all columns

                  </DropdownMenuItem>

                </>

              )}

            </DropdownMenuContent>

          </DropdownMenu>

        )}



        <DropdownMenu>

          <DropdownMenuTrigger asChild>

            <Button size="sm" variant="outline">

              <Zap className="h-3.5 w-3.5" />

              Quick{activeQuick ? ` · ${activeQuick}` : ""}

            </Button>

          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" className="max-h-96 w-60 overflow-y-auto">

            <DropdownMenuLabel>Status</DropdownMenuLabel>

            {tabDefs.map((t) => (

              <DropdownMenuItem

                key={t.key}

                onClick={() => {

                  setTab(t.key);

                  setQuickFilter(QUICK_NONE);

                }}

              >

                {t.key === "All" ? "All statuses" : <StatusPill v={t.key} />}

                <span className="ml-auto pl-2 text-[11px] text-muted-foreground">

                  {t.label.match(/\((\d+)\)$/)?.[1] ?? ""}

                </span>

                {tab === t.key && quickFilter === QUICK_NONE && (

                  <Check className="ml-1 h-3.5 w-3.5 text-primary" />

                )}

              </DropdownMenuItem>

            ))}

            <DropdownMenuSeparator />

            <DropdownMenuLabel>Quick views</DropdownMenuLabel>

            <DropdownMenuItem

              onClick={() => {

                setQuickFilter(QUICK_NONE);

                setTab("All");

              }}

            >

              All quotations

              {quickFilter === QUICK_NONE && tab === "All" && (

                <Check className="ml-auto h-3.5 w-3.5 text-primary" />

              )}

            </DropdownMenuItem>

            {QUICK_VIEWS.map((f) => (

              <DropdownMenuItem

                key={f}

                onClick={() => {

                  setQuickFilter(f);

                  setTab("All");

                }}

              >

                {f}

                {quickFilter === f && <Check className="ml-auto h-3.5 w-3.5 text-primary" />}

              </DropdownMenuItem>

            ))}

          </DropdownMenuContent>

        </DropdownMenu>



        <FormDrawer

          title="Advanced Filters"

          submit="Apply Filters"

          trigger={

            <Button size="sm" variant="outline">

              <Filter className="h-4 w-4" />

              Filters

            </Button>

          }

          onSubmit={(values) => {

            const status = values["Status"] ?? "All";

            setTab(status !== "All" ? status : "All");

            setQuickFilter(QUICK_NONE);

            const client = values["Client"] ?? "All";

            setFClient(client === "All" ? "" : client);

            const dest = values["Destination"] ?? "All";

            setFDest(dest === "All" ? "" : dest);

            const salesp = values["Salesperson"] ?? "All";

            setFSales(salesp === "All" ? "" : salesp);

            setFrom(values["From Date"] ?? "");

            setTo(values["To Date"] ?? "");

            setMinAmt(values["Min Amount (₹)"] ?? "");

            setMaxAmt(values["Max Amount (₹)"] ?? "");

          }}

          sections={[

            {

              title: "Quotation Filters",

              fields: [

                { label: "Status", type: "select", options: ["All", ...quotationStatuses], value: tab !== "All" ? tab : "All" },

                { label: "Client", type: "select", options: ["All", ...clients], value: fClient || "All" },

                { label: "Destination", type: "select", options: ["All", ...DESTS], value: fDest || "All" },

                { label: "Salesperson", type: "select", options: ["All", ...sales], value: fSales || "All" },

                { label: "From Date", type: "date", value: from },

                { label: "To Date", type: "date", value: to },

                { label: "Min Amount (₹)", type: "number", value: minAmt },

                { label: "Max Amount (₹)", type: "number", value: maxAmt },

              ],

            },

          ]}

        />



        <Button size="sm" variant="outline" onClick={resetFilters}>

          <RotateCcw className="h-4 w-4" />

          Reset

        </Button>

      </div>

    </div>

  </div>



      {view === "table" ? (

        <DataTablePro

          cols={visibleCols}

          rows={filtered}

          getRowId={(r) => r.id}

          onRowClick={(r) => setActiveId(r.id)}

                    label="quotations"

          empty="No quotations match the current filters."



          bulkActions={(ids, clear) => (

            <>

              <Button

                size="sm"

                variant="outline"

                onClick={(event) => {

                  const picked = quotes.filter((quote) => ids.includes(quote.id));

                  if (picked.length !== 1 || !picked[0]?.phone) {

                    toast.error(

                      "Open WhatsApp for one quotation at a time so the customer can review it.",

                    );

                    return;

                  }

                  const quote = picked[0];

                  askWhatsApp(

                    {

                      name: quote.client,

                      phone: quote.phone,

                      message: `Hello ${quote.client}, your travel quotation ${quote.no} for ${quote.dest} is ready for review.`,

                    },

                    event.currentTarget,

                  );

                  clear();

                }}

              >

                <MessageCircle className="h-3.5 w-3.5" />

                WhatsApp

              </Button>

              <Button

                size="sm"

                variant="outline"

                onClick={() => {

                  const picked = quotes.filter((quote) => ids.includes(quote.id));

                  void Promise.all(picked.map(sendQuoteEmail))

                    .then(() => {

                      toast.success(`${picked.length} quotation email(s) queued`);

                      clear();

                    })

                    .catch((error: unknown) =>

                      toast.error(

                        error instanceof Error

                          ? error.message

                          : "Could not send selected quotations",

                      ),

                    );

                }}

              >

                <Mail className="h-3.5 w-3.5" />

                Email

              </Button>

              <Button

                size="sm"

                variant="outline"

                onClick={() => {

                  const picked = quotes.filter((quote) => ids.includes(quote.id));

                  const saved = picked.filter((quote): quote is Quote & { recordId: string } => Boolean(quote.recordId));

                  if (!saved.length) {

                    toast.error("Save the selected quotation(s) before marking them Sent");

                    return;

                  }

                  void Promise.allSettled(

                    saved.map((quote) =>

                      applyTransition.mutateAsync({

                        moduleId: "quotations",

                        recordId: quote.recordId,

                        toStatus: "Sent",

                        notes: "Quotation marked sent",

                      }),

                    ),

                  ).then((results) => {

                    const ok = results.filter((r) => r.status === "fulfilled").length;

                    const failed = results.length - ok;

                    void quotesQuery.refetch();

                    if (ok) toast.success(`${ok} quotation(s) marked Sent${failed ? ` · ${failed} failed` : ""}`);

                    else toast.error("Could not mark the selected quotations as Sent");

                    clear();

                  });

                }}

              >

                <Send className="h-3.5 w-3.5" />

                Send

              </Button>

              <Button

                size="sm"

                variant="outline"

                onClick={() => {

                  const picked = quotes.filter((quote) => ids.includes(quote.id));

                  const saved = picked.filter((quote): quote is Quote & { recordId: string } => Boolean(quote.recordId));

                  if (!saved.length) {

                    toast.error("Save the selected quotation(s) before marking them Accepted");

                    return;

                  }

                  void Promise.allSettled(

                    saved.map((quote) =>

                      applyTransition.mutateAsync({

                        moduleId: "quotations",

                        recordId: quote.recordId,

                        toStatus: "Accepted",

                        notes: "Quotation marked accepted",

                      }),

                    ),

                  ).then((results) => {

                    const ok = results.filter((r) => r.status === "fulfilled").length;

                    const failed = results.length - ok;

                    void quotesQuery.refetch();

                    if (ok) toast.success(`${ok} quotation(s) marked Accepted${failed ? ` · ${failed} failed` : ""}`);

                    else toast.error("Could not mark the selected quotations as Accepted");

                    clear();

                  });

                }}

              >

                <CheckCircle2 className="h-3.5 w-3.5" />

                Mark Accepted

              </Button>

              <Button

                size="sm"

                variant="outline"

                onClick={() => {

                  const picked = quotes.filter((x) => ids.includes(x.id));

                  void Promise.all(

                    picked.map((quote) => {

                      const copy = {

                        ...quote,

                        no: "",

                        status: quotationStatuses[0] ?? "Draft",

                        convertedTo: "",

                        convertedBookingId: "",

                        activity: [],

                      };

                      const input = quoteToRecordInput(copy);

                      delete input.reference;

                      return createQuote.mutateAsync({

                        ...input,

                        status: quotationStatuses[0] ?? "Draft",

                      });

                    }),

                  )

                    .then(() => {

                      toast.success(`${picked.length} quotation(s) duplicated as drafts`);

                      clear();

                    })

                    .catch((error: unknown) =>

                      toast.error(

                        error instanceof Error ? error.message : "Could not duplicate quotations",

                      ),

                    );

                }}

              >

                <Copy className="h-3.5 w-3.5" />

                Duplicate

              </Button>

              <Button

                size="sm"

                variant="outline"

                onClick={() => {

                  exportQuotes(quotes.filter((quote) => ids.includes(quote.id)));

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

                  const matches = quotes

                    .filter((x) => ids.includes(x.id))

                    .filter((x): x is Quote & { recordId: string } => Boolean(x.recordId));

                  void Promise.all(matches.map((x) => deleteQuote.mutateAsync(x.recordId)))

                    .then(() => {

                      toast.success(`Deleted ${matches.length} quotation(s)`);

                      clear();

                    })

                    .catch((error: unknown) =>

                      toast.error(

                        error instanceof Error ? error.message : "Could not delete quotations",

                      ),

                    );

                }}

              >

                <Trash2 className="h-3.5 w-3.5" />

                Delete

              </Button>

            </>

          )}

        />

      ) : (

        <div>

          <div className="mb-3 text-xs text-muted-foreground">

            Showing {filtered.length} quotation{filtered.length === 1 ? "" : "s"}

            {activeQuick ? ` · ${activeQuick}` : ""}

          </div>

          <KanbanBoard

          columns={boardCols}

          items={filtered}

          getColumn={(r) => r.status}

          getKey={(r) => r.id}

          onMove={(id, to) => {

            const quote = quotes.find((r) => r.id === id);

            if (quote) openStatusDialog(quote);

          }}

          onCardClick={(r) => setActiveId(r.id)}

          renderCard={(r) => (

            <div>

              <div className="flex items-center justify-between gap-2">

                <span className="text-xs font-semibold text-primary">{r.no}</span>

                <span className="text-xs font-bold">{inr(valueOf(r))}</span>

              </div>

              <p className="mt-1 truncate text-sm font-medium">{r.subject}</p>

              <p className="text-xs text-muted-foreground">{r.client}</p>

              <div className="mt-2 flex items-center justify-between">

                <Pill tone="blue">{r.dest}</Pill>

                <span className="text-[11px] text-muted-foreground">{r.pax} pax</span>

              </div>

              <div className="mt-2">

                <Progress

                  value={

                    r.status === "Draft"

                      ? 15

                      : r.status === "Sent"

                        ? 45

                        : r.status === "Viewed"

                          ? 65

                          : r.status === "Accepted"

                            ? 100

                            : 30

                  }

                  tone={toneFor(r.status)}

                  showLabel

                />

              </div>

            </div>

          )}

        />

        </div>

      )}



      {filtered.length === 0 && view === "table" && (

        <div className="mt-4">

          <Empty text="No quotations to show" />

        </div>

      )}



      <QuoteDetailDrawer

        quote={active}

        onClose={() => setActiveId(null)}

        onConvert={onConvert}

        onStatusChange={openStatusDialog}

        converting={createBookingFromQuote.isPending || convertingQuoteId !== null || bookingsForConversion.isLoading}

        printProfile={printProfile}

        onEdit={(quote) => {

          setActiveId(null);

          setComposer({ mode: "edit", quote });

        }}

      />



      <PreviewDialog

        quote={previewQuote}

        open={!!previewQuote}

        onOpenChange={(o) => {

          if (!o) setPreviewId(null);

        }}

      />



      {composer && (

        <QuoteComposer

          key={`${composer.mode}-${composer.quote.id}`}

          open

          onOpenChange={(o) => {

            if (!o) setComposer(null);

          }}

          initial={composer.quote}

          onSave={saveComposer}

        />

      )}



      {/* Template picker — opens before the composer for new quotations */}

      <TemplatePickerDialog

        open={templatePickerOpen}

        onOpenChange={setTemplatePickerOpen}

        onSelect={(template) => {

          setComposer({ mode: "new", quote: blankQuote(undefined, template) });

        }}

      />



      <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">

        <Layers className="h-3.5 w-3.5 text-primary/50" />

        Choose between Classic (table-driven) and Modern (card-based) PDF templates when creating a

        new quotation. Both include UPI QR, GST totals and amount-in-words.

      </div>



      <ModuleStatusSettings

        moduleId="quotations"

        title="Quotation statuses"

        open={statusOpen}

        onOpenChange={setStatusOpen}

      />



      {statusDialog && (

        <TransitionDialog

          open={statusDialog.open}

          onOpenChange={(o) => {

            if (!o) closeStatusDialog();

          }}

          moduleId="quotations"

          recordId={statusDialog.quote.recordId ?? ""}

          recordName={statusDialog.quote.subject}

          currentStatus={statusDialog.quote.status}

          recordExtra={statusDialog.quote.extra}

        />

      )}

    </div>

  );

}

