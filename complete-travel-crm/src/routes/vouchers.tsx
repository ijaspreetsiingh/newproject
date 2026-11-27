import { createFileRoute } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import {
  Building2,
  Car,
  Download,
  Eye,
  IndianRupee,
  MessageCircle,
  Plus,
  QrCode,
  Share2,
  Ticket,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  DataTable,
  FormBody,
  FormDrawer,
  PageHeader,
  Pill,
  SearchBox,
  Stat,
  Stats,
  StatusPill,
  TabBar,
  Toolbar,
  meta,
  type Col,
  type Section,
} from "@/components/crm/kit";
import { DESTS, LEADS, inr } from "@/lib/crm-data";
import { api } from "@/lib/api/client";
import { usePersistentValue } from "@/lib/api/hooks";

export const Route = createFileRoute("/vouchers")({
  head: () =>
    meta("Vouchers", "Issue hotel and travel vouchers, record payments and settle balances."),
  component: Vouchers,
});

type VoucherRow = {
  id: number;
  no: string;
  type: "Hotel Voucher" | "Travel Voucher";
  status: string;
  customer: string;
  contact: string;
  lead: string;
  property: string;
  dates: string;
  amount: number;
  balance: number;
  issued: string;
  bookingId?: string;
  bookingReference?: string;
  payments?: Array<{ amount: number; date: string; mode: string; reference: string }>;
};

const VOUCHERS: VoucherRow[] = [
  {
    id: 1,
    no: "VCH-0002",
    type: "Hotel Voucher",
    status: "Confirmed",
    customer: "Tushar Mohan",
    contact: "+91 98123 45670",
    lead: "Tushar Mohan",
    property: "Manali Grand Resort — Deluxe Room",
    dates: "12 Dec – 17 Dec 2026",
    amount: 1200000,
    balance: 1197500,
    issued: "05 Nov 2026",
  },
  {
    id: 2,
    no: "VCH-0001",
    type: "Travel Voucher",
    status: "Pending",
    customer: "Aman Khanna",
    contact: "+91 98200 11223",
    lead: "Aman Khanna",
    property: "Innova Crysta — DL 3C AB 1234",
    dates: "18 Dec – 22 Dec 2026",
    amount: 322300,
    balance: 322300,
    issued: "03 Nov 2026",
  },
];

const iconCls =
  "grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-muted-foreground hover:bg-accent hover:text-accent-foreground";
const inputCls =
  "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";

const HEAD: Section[] = [
  {
    title: "Voucher Details",
    fields: [
      {
        label: "Voucher Type",
        type: "select",
        options: ["Hotel Voucher", "Travel Voucher"],
        value: "Travel Voucher",
      },
      { label: "Voucher Number", value: "VCH-0003" },
      { label: "Issue Date", type: "date", value: "2026-11-05" },
      {
        label: "Status",
        type: "select",
        options: ["Pending", "Confirmed", "Cancelled"],
        value: "Pending",
      },
    ],
  },
  {
    title: "Link to Lead",
    fields: [
      { label: "Lead", type: "select", options: LEADS.slice(0, 8).map((l) => l.name) },
      {
        label: "Linked Itinerary",
        type: "select",
        options: ["Manali Honeymoon Special — 6 Days", "—"],
      },
    ],
  },
  {
    title: "Client Info",
    fields: [
      { label: "Client Name", value: "Tushar Mohan" },
      { label: "Company", value: "Mohan Enterprises" },
      { label: "Email", type: "email", value: "tushar.mohan@gmail.com" },
      { label: "Phone", value: "+91 98123 45670" },
    ],
  },
  {
    title: "Travel / Stay",
    fields: [
      { label: "Destination", type: "select", options: DESTS, value: "Manali" },
      { label: "Total Travel (KM)", type: "number", value: "620" },
      { label: "Travel / Stay From", type: "date", value: "2026-12-12" },
      { label: "Travel / Stay To", type: "date", value: "2026-12-17" },
    ],
  },
];

const BANK: Section[] = [
  {
    title: "Bank Details & QR Code",
    fields: [
      { label: "Bank Name", value: "" },
      { label: "Account Number", value: "" },
      { label: "IFSC Code", value: "" },
      { label: "UPI ID", value: "" },
      { label: "Show Payment QR Code", type: "toggle", value: "off" },
    ],
  },
];

const DEFAULT_BANK: BankConfig = {
  bankName: "",
  accountNumber: "",
  ifsc: "",
  upi: "",
  showQr: "off",
};

type BankConfig = {
  bankName: string;
  accountNumber: string;
  ifsc: string;
  upi: string;
  showQr: string;
};

function voucherCols(handlers: {
  recordPayment: (row: VoucherRow, values: Record<string, string>) => void | Promise<void>;
  bank: BankConfig;
}): Col<VoucherRow>[] {
  return [
    {
      key: "info",
      label: "Voucher Info",
      render: (r) => (
        <div>
          <p className="font-medium text-foreground">{r.no}</p>
          <p className="text-xs text-muted-foreground">{r.type}</p>
        </div>
      ),
    },
    {
      key: "type",
      label: "Type",
      render: (r) => <Pill tone={r.type === "Hotel Voucher" ? "blue" : "violet"}>{r.type}</Pill>,
    },
    { key: "status", label: "Status", render: (r) => <StatusPill v={r.status} /> },
    {
      key: "customer",
      label: "Customer & Contact",
      render: (r) => (
        <div>
          <p>{r.customer}</p>
          <p className="text-xs text-muted-foreground">{r.contact}</p>
        </div>
      ),
    },
    {
      key: "lead",
      label: "Linked Lead",
      render: (r) => <span className="text-xs text-muted-foreground">{r.lead}</span>,
    },
    {
      key: "property",
      label: "Property / Vehicle",
      render: (r) => <span className="text-xs">{r.property}</span>,
    },
    {
      key: "dates",
      label: "Travel / Stay Dates",
      render: (r) => <span className="text-xs text-muted-foreground">{r.dates}</span>,
    },
    {
      key: "amount",
      label: "Total Amount",
      render: (r) => <span className="font-semibold">{inr(r.amount)}</span>,
    },
    {
      key: "balance",
      label: "Balance Due",
      render: (r) => (
        <span className={cn("font-medium", r.balance > 0 ? "text-destructive" : "text-success")}>
          {inr(r.balance)}
        </span>
      ),
    },
    {
      key: "issued",
      label: "Issue Date",
      render: (r) => <span className="text-xs text-muted-foreground">{r.issued}</span>,
    },
    {
      key: "act",
      label: "Actions",
      render: (r) => (
        <div className="flex gap-1">
          <VoucherPreview
            r={r}
            bank={handlers.bank}
            trigger={
              <button className={iconCls} title="Preview / PDF">
                <Eye className="h-3.5 w-3.5" />
              </button>
            }
          />
          <button
            className={iconCls}
            title="Share on WhatsApp"
            onClick={() => {
              const phone = r.contact.replace(/\D/g, "");
              if (!phone) {
                toast.error("Add a valid customer phone number before sharing");
                return;
              }
              const text = `Hello ${r.customer}, your ${r.type.toLowerCase()} ${r.no} for ${r.dates} is ready. Amount: ${inr(r.amount)}; balance due: ${inr(r.balance)}. Please download the voucher PDF from CRM and attach it before sending.`;
              window.open(
                `https://wa.me/${phone}?text=${encodeURIComponent(text)}`,
                "_blank",
                "noopener,noreferrer",
              );
              toast.info(
                "WhatsApp draft opened. Review the message and attach the downloaded voucher PDF before sending.",
              );
            }}
          >
            <MessageCircle className="h-3.5 w-3.5" />
          </button>
          <RecordPayment
            r={r}
            onSubmit={(values) => handlers.recordPayment(r, values)}
            trigger={
              <button className={iconCls} title="Record Payment">
                <Wallet className="h-3.5 w-3.5" />
              </button>
            }
          />
        </div>
      ),
    },
  ];
}

function Vouchers() {
  const [tab, setTab] = useState("Hotel Voucher");
  const [q, setQ] = useState("");
  const [vouchers, setVouchers] = usePersistentValue<VoucherRow[]>(
    "vouchers",
    "vouchers",
    VOUCHERS,
  );
  const [bank, setBank] = usePersistentValue<BankConfig>("vouchers", "bank", DEFAULT_BANK);
  const cols = voucherCols({
    bank,
    recordPayment: (row, values) => {
      const received = Number(values["Amount Received (₹)"] ?? 0);
      if (!Number.isFinite(received) || received <= 0) {
        toast.error("Enter the amount received");
        return;
      }
      if (received > row.balance) {
        toast.error(`Amount exceeds the outstanding balance of ${inr(row.balance)}`);
        return;
      }
      if (!row.bookingReference) {
        toast.error(
          "Link this voucher to a saved booking before recording customer money so the finance ledger stays accurate",
        );
        return;
      }
      const mode = values["Payment Mode"] ?? "";
      const reference = (values["Reference / UTR"] ?? "").trim();
      if (!mode || !reference) {
        toast.error("Enter the payment mode and bank or payment reference");
        return;
      }
      const payment = {
        amount: received,
        date: values["Payment Date"] || new Date().toISOString().slice(0, 10),
        mode,
        reference,
      };
      void api
        .post("/payments", {
          module: "bookings",
          reference: row.bookingReference,
          amount: received,
          currency: "INR",
          method: mode,
          referenceNo: reference,
          paidOn: payment.date,
          note: `Voucher ${row.no}`,
        })
        .then(() => {
          setVouchers((prev) =>
            prev.map((item) => {
              if (item.id !== row.id) return item;
              const balance = Math.max(0, item.balance - received);
              return {
                ...item,
                balance,
                payments: [...(item.payments ?? []), payment],
                status: balance === 0 ? "Confirmed" : item.status,
              };
            }),
          );
          toast.success(`${inr(received)} payment recorded in the booking ledger for ${row.no}`);
        })
        .catch((error: unknown) =>
          toast.error(
            error instanceof Error
              ? error.message
              : "Could not record payment in the booking ledger",
          ),
        );
    },
  });
  const rows = vouchers
    .filter((r) => r.type === tab)
    .filter((r) => (r.no + r.customer + r.property).toLowerCase().includes(q.toLowerCase()));
  const value = vouchers.reduce((s, r) => s + r.amount, 0);
  const due = vouchers.reduce((s, r) => s + r.balance, 0);
  const uniqueClients = new Set(vouchers.map((r) => r.customer)).size;
  return (
    <div>
      <PageHeader
        title="Vouchers"
        subtitle="Issue vouchers, collect payments and track outstanding balances."
      />
      <Stats>
        <Stat
          label="Total Vouchers"
          value={String(vouchers.length)}
          icon={<Ticket className="h-5 w-5" />}
        />
        <Stat
          label="Unique Clients"
          value={String(uniqueClients)}
          tone="violet"
          icon={<Users className="h-5 w-5" />}
        />
        <Stat
          label="Voucher Value"
          value={inr(value)}
          tone="green"
          icon={<IndianRupee className="h-5 w-5" />}
        />
        <Stat
          label="Due Balance"
          value={inr(due)}
          tone="red"
          icon={<Wallet className="h-5 w-5" />}
        />
      </Stats>
      <div className="mb-4 overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="border-b border-border/60 px-3 py-2.5">
          <TabBar
            className="mb-0"
            tabs={["Hotel Voucher", "Travel Voucher"]}
            value={tab}
            onChange={setTab}
          />
        </div>
        <Toolbar flush>
          <SearchBox
            placeholder="Search vouchers by number, client or property..."
            value={q}
            onChange={setQ}
          />
          <VoucherDrawer
            title="Create Travel Voucher"
            submit="Create Voucher"
            bank={bank}
            onBankChange={setBank}
            nextNo={`VCH-${String(
              Math.max(0, ...vouchers.map((row) => Number(row.no.replace(/\D/g, "")) || 0)) + 1,
            ).padStart(4, "0")}`}
            onCreate={(row) => {
              setVouchers((prev) => [
                { ...row, id: Math.max(0, ...prev.map((voucher) => voucher.id)) + 1 },
                ...prev,
              ]);
              toast.success(`Voucher ${row.no} created`);
            }}
            trigger={
              <Button size="sm">
                <Plus className="h-4 w-4" />
                Create Travel Voucher
              </Button>
            }
          />
        </Toolbar>
      </div>
      <DataTable cols={cols} rows={rows} label="vouchers" />
    </div>
  );
}

/* ---------------- Items + inclusions + summary ---------------- */
type VItem = { id: number; desc: string; qty: number; rate: number };

function VoucherFormBody({
  items,
  setItems,
  inclusions,
  setInclusions,
  terms,
  setTerms,
  taxRate,
  setTaxRate,
}: {
  items: VItem[];
  setItems: (update: VItem[] | ((previous: VItem[]) => VItem[])) => void;
  inclusions: string[];
  setInclusions: (update: string[] | ((previous: string[]) => string[])) => void;
  terms: string;
  setTerms: (value: string) => void;
  taxRate: number;
  setTaxRate: (value: number) => void;
}) {
  const subtotal = items.reduce((s, i) => s + i.qty * i.rate, 0);
  const tax = Math.round((subtotal * taxRate) / 100);
  const grand = subtotal + tax;

  const update = (id: number, patch: Partial<VItem>) =>
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)));
  const addItem = () =>
    setItems((prev) => [...prev, { id: (prev.at(-1)?.id ?? 0) + 1, desc: "", qty: 1, rate: 0 }]);
  const removeItem = (id: number) => setItems((prev) => prev.filter((i) => i.id !== id));
  const addInclusion = () => setInclusions((prev) => [...prev, ""]);
  const updateInclusion = (idx: number, v: string) =>
    setInclusions((prev) => prev.map((x, i) => (i === idx ? v : x)));
  const removeInclusion = (idx: number) =>
    setInclusions((prev) => prev.filter((_, i) => i !== idx));

  return (
    <div className="space-y-5">
      <div className="rounded-[16px] border border-border/70 bg-muted/25 p-4">
        <h4 className="mb-3 text-sm font-semibold text-foreground">Item Details</h4>
        <div className="space-y-2">
          {items.map((i) => (
            <div key={i.id} className="flex flex-wrap items-end gap-2">
              <label className="min-w-[200px] flex-1">
                <span className="mb-1 block text-xs font-medium text-muted-foreground">
                  Description
                </span>
                <input
                  className={inputCls}
                  value={i.desc}
                  onChange={(e) => update(i.id, { desc: e.target.value })}
                  placeholder="Service / vehicle"
                />
              </label>
              <label className="w-20">
                <span className="mb-1 block text-xs font-medium text-muted-foreground">Qty</span>
                <input
                  type="number"
                  className={inputCls}
                  value={i.qty}
                  onChange={(e) => update(i.id, { qty: Number(e.target.value) })}
                />
              </label>
              <label className="w-28">
                <span className="mb-1 block text-xs font-medium text-muted-foreground">Rate</span>
                <input
                  type="number"
                  className={inputCls}
                  value={i.rate}
                  onChange={(e) => update(i.id, { rate: Number(e.target.value) })}
                />
              </label>
              <span className="pb-2 text-sm font-medium">{inr(i.qty * i.rate)}</span>
              <button
                onClick={() => removeItem(i.id)}
                disabled={items.length === 1}
                title="Remove item"
                className={cn(iconCls, "mb-0.5 disabled:opacity-40")}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
        <Button variant="outline" size="sm" className="mt-3" onClick={addItem}>
          <Plus className="h-4 w-4" />
          Add Item
        </Button>
      </div>

      <div className="rounded-[16px] border border-border/70 bg-muted/25 p-4">
        <h4 className="mb-3 text-sm font-semibold text-foreground">Package Inclusions</h4>
        <div className="space-y-2">
          {inclusions.map((inc, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <span className="text-muted-foreground">•</span>
              <input
                className={inputCls}
                value={inc}
                onChange={(e) => updateInclusion(idx, e.target.value)}
                placeholder="Add inclusion"
              />
              <button
                onClick={() => removeInclusion(idx)}
                title="Remove inclusion"
                className={iconCls}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
        <Button variant="outline" size="sm" className="mt-3" onClick={addInclusion}>
          <Plus className="h-4 w-4" />
          Add Inclusion
        </Button>
      </div>

      <div className="rounded-[16px] border border-border/70 bg-muted/25 p-4">
        <h4 className="mb-3 text-sm font-semibold text-foreground">Terms &amp; Conditions</h4>
        <textarea
          rows={3}
          className="w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
          value={terms}
          onChange={(e) => setTerms(e.target.value)}
        />
      </div>

      <div className="rounded-[16px] border border-border/70 bg-muted/25 p-4">
        <h4 className="mb-3 text-sm font-semibold text-foreground">Financial Summary</h4>
        <label className="mb-3 block max-w-48 text-xs font-medium text-muted-foreground">
          Tax rate (%) · confirm with finance
          <input
            type="number"
            min="0"
            max="100"
            step="0.01"
            className={`${inputCls} mt-1`}
            value={taxRate}
            onChange={(e) => setTaxRate(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
          />
        </label>
        <div className="space-y-1.5 text-sm">
          <Row k="Subtotal" v={inr(Math.round(subtotal))} />
          <Row k={`Tax @ ${taxRate}%`} v={inr(tax)} />
          <div className="flex justify-between border-t pt-1.5 text-base font-bold">
            <span>Grand Total</span>
            <span>{inr(Math.round(grand))}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-muted-foreground">{k}</span>
      <span className="font-medium">{v}</span>
    </div>
  );
}

/* ---------------- Drawer ---------------- */
const DEFAULT_TERMS =
  "Voucher is valid for the travel or stay dates shown. Cancellation and refund terms are subject to the confirmed supplier terms and the company policy shared with the customer.";

const HEAD_DEFAULTS: Record<string, string> = {
  "Voucher Type": "Travel Voucher",
  "Voucher Number": "VCH-0003",
  "Issue Date": new Date().toISOString().slice(0, 10),
  Status: "Pending",
  Lead: "",
  "Linked Itinerary": "",
  "Client Name": "",
  Company: "",
  Email: "",
  Phone: "",
  Destination: "",
  "Total Travel (KM)": "",
  "Travel / Stay From": "",
  "Travel / Stay To": "",
};

function prettyDate(value?: string): string {
  if (!value) return "—";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function wireSections(
  sections: Section[],
  values: Record<string, string>,
  onChange: (label: string, value: string) => void,
): Section[] {
  return sections.map((section) => ({
    ...section,
    fields: section.fields.map((field) => ({
      ...field,
      value: values[field.label] ?? field.value ?? "",
      onChange: (value: string) => onChange(field.label, value),
    })),
  }));
}

function VoucherDrawer({
  trigger,
  title,
  submit,
  bank,
  nextNo,
  onCreate,
  onBankChange,
}: {
  trigger: ReactNode;
  title: string;
  submit: string;
  bank: BankConfig;
  nextNo: string;
  onCreate: (row: VoucherRow) => void;
  onBankChange: (bank: BankConfig) => void;
}) {
  const [open, setOpen] = useState(false);
  const [head, setHead] = useState<Record<string, string>>({
    ...HEAD_DEFAULTS,
    "Voucher Number": nextNo,
  });
  const [bankDraft, setBankDraft] = useState<Record<string, string>>({ ...bank });
  const [items, setItems] = useState<VItem[]>([{ id: 1, desc: "", qty: 1, rate: 0 }]);
  const [inclusions, setInclusions] = useState<string[]>([""]);
  const [terms, setTerms] = useState(DEFAULT_TERMS);
  const [taxRate, setTaxRate] = useState(0);

  const subtotal = items.reduce((sum, item) => sum + item.qty * item.rate, 0);
  const tax = Math.round((subtotal * taxRate) / 100);
  const grand = subtotal + tax;

  const save = () => {
    const client = (head["Client Name"] ?? "").trim();
    if (!client) {
      toast.error("Client name is required");
      return;
    }
    if (!items.some((item) => item.desc.trim() && item.qty > 0) || grand <= 0) {
      toast.error("Add at least one service with a description and positive total");
      return;
    }
    const row: VoucherRow = {
      id: 0,
      no: (head["Voucher Number"] ?? "").trim() || nextNo,
      type: head["Voucher Type"] === "Hotel Voucher" ? "Hotel Voucher" : "Travel Voucher",
      status: head["Status"] ?? "Pending",
      customer: client,
      contact: head["Phone"] ?? "",
      lead: head["Lead"] ?? client,
      property:
        items.find((item) => item.desc.trim())?.desc.trim() ||
        `${head["Destination"] ?? "Custom"} package`,
      dates: `${prettyDate(head["Travel / Stay From"])} – ${prettyDate(head["Travel / Stay To"])}`,
      amount: grand,
      balance: grand,
      issued: prettyDate(head["Issue Date"]),
    };
    onCreate(row);
    onBankChange({
      bankName: bankDraft["Bank Name"] ?? bank.bankName,
      accountNumber: bankDraft["Account Number"] ?? bank.accountNumber,
      ifsc: bankDraft["IFSC Code"] ?? bank.ifsc,
      upi: bankDraft["UPI ID"] ?? bank.upi,
      showQr: bankDraft["Show Payment QR Code"] ?? bank.showQr,
    });
    setOpen(false);
    setHead({ ...HEAD_DEFAULTS, "Voucher Number": nextNo });
    setItems([{ id: 1, desc: "", qty: 1, rate: 0 }]);
    setInclusions([...inclusions]);
    setTerms(DEFAULT_TERMS);
    setTaxRate(0);
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="w-full overflow-y-auto sm:max-w-3xl">
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
        </SheetHeader>
        <div className="mt-4 space-y-5">
          <FormBody
            sections={wireSections(HEAD, head, (label, value) =>
              setHead((current) => ({ ...current, [label]: value })),
            )}
          />
          <VoucherFormBody
            items={items}
            setItems={setItems}
            inclusions={inclusions}
            setInclusions={setInclusions}
            terms={terms}
            setTerms={setTerms}
            taxRate={taxRate}
            setTaxRate={setTaxRate}
          />
          <FormBody
            sections={wireSections(BANK, bankDraft, (label, value) =>
              setBankDraft((current) => ({ ...current, [label]: value })),
            )}
          />
        </div>
        <div className="sticky bottom-0 mt-5 flex justify-end gap-2 border-t bg-card pt-3">
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={save}>{submit}</Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

/* ---------------- Record Payment ---------------- */
function RecordPayment({
  r,
  trigger,
  onSubmit,
}: {
  r: VoucherRow;
  trigger: ReactNode;
  onSubmit: (values: Record<string, string>) => void;
}) {
  return (
    <FormDrawer
      title={`Record Payment — ${r.no}`}
      submit="Record Payment"
      trigger={trigger}
      onSubmit={onSubmit}
      sections={[
        {
          title: "Payment Details",
          fields: [
            { label: "Voucher", value: r.no },
            { label: "Balance Due", value: inr(r.balance) },
            { label: "Amount Received (₹)", type: "number", value: String(r.balance) },
            { label: "Payment Date", type: "date", value: new Date().toISOString().slice(0, 10) },
            {
              label: "Payment Mode",
              type: "select",
              options: ["UPI", "Bank Transfer", "Cash", "Cheque", "Card"],
              value: "",
            },
            { label: "Reference / UTR", value: "" },
          ],
        },
      ]}
    />
  );
}

/* ---------------- Preview ---------------- */
function VoucherPreview({
  r,
  bank,
  trigger,
}: {
  r: VoucherRow;
  bank: BankConfig;
  trigger: ReactNode;
}) {
  const Icon = r.type === "Hotel Voucher" ? Building2 : Car;
  return (
    <Dialog>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Voucher Preview</DialogTitle>
        </DialogHeader>
        <div className="mx-auto w-full max-w-[680px] rounded-lg border bg-white p-8 text-slate-800 shadow-sm">
          <div className="flex items-start justify-between border-b pb-4">
            <div>
              <p className="text-lg font-extrabold text-slate-900">TREVION TRAVELS</p>
              <p className="text-xs text-slate-500">{r.type}</p>
            </div>
            <div className="text-right text-xs text-slate-500">
              <p>{r.no}</p>
              <p>Issued: {r.issued}</p>
            </div>
          </div>
          <div className="mt-5 flex items-center gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-lg bg-slate-100">
              <Icon className="h-6 w-6 text-slate-500" />
            </div>
            <div>
              <p className="text-base font-bold text-slate-900">{r.property}</p>
              <p className="text-xs text-slate-500">{r.dates}</p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
            <p>
              <span className="text-slate-500">Guest:</span> <b>{r.customer}</b>
            </p>
            <p>
              <span className="text-slate-500">Contact:</span> <b>{r.contact}</b>
            </p>
            <p>
              <span className="text-slate-500">Status:</span> <b>{r.status}</b>
            </p>
            <p>
              <span className="text-slate-500">Linked Lead:</span> <b>{r.lead}</b>
            </p>
          </div>
          <div className="mt-4 flex items-center justify-between border-t pt-3 text-sm">
            <p>
              <span className="text-slate-500">Total:</span> <b>{inr(r.amount)}</b>
            </p>
            <p>
              <span className="text-slate-500">Balance Due:</span>{" "}
              <b className="text-rose-600">{inr(r.balance)}</b>
            </p>
          </div>
          <div className="mt-4 flex items-center gap-3 rounded-md border border-slate-200 p-3">
            <div className="grid h-14 w-14 place-items-center rounded bg-slate-100">
              <QrCode className="h-7 w-7 text-slate-400" />
            </div>
            <p className="text-xs text-slate-500">
              {bank.bankName} · A/c {bank.accountNumber} · IFSC {bank.ifsc}
              <br />
              UPI: {bank.upi}
            </p>
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <Button
            variant="outline"
            onClick={() => {
              void api
                .download(`/vouchers/pdf/${r.id}`, `${r.no}.pdf`)
                .then(() => toast.success("PDF downloaded"))
                .catch(() => toast.error("Could not download the PDF"));
            }}
          >
            <Download className="h-4 w-4" />
            Download PDF
          </Button>
          <Button
            onClick={() => {
              const phone = r.contact.replace(/\D/g, "");
              if (!phone) {
                toast.error("Add a valid customer phone number before sharing");
                return;
              }
              const text = `Hello ${r.customer}, your ${r.type.toLowerCase()} ${r.no} for ${r.dates} is ready. Amount: ${inr(r.amount)}; balance due: ${inr(r.balance)}. Download the voucher PDF from CRM and attach it before sending.`;
              window.open(
                `https://wa.me/${phone}?text=${encodeURIComponent(text)}`,
                "_blank",
                "noopener,noreferrer",
              );
              toast.info(
                "WhatsApp draft opened. Review it and attach the downloaded PDF before sending.",
              );
            }}
          >
            <Share2 className="h-4 w-4" />
            Share on WhatsApp
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
