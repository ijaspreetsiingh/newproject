import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useLeadDetails } from "@/components/crm/lead-details-host";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ArrowRight,
  Ban,
  BedDouble,
  Bus,
  CalendarCheck,
  Check,
  CheckCircle2,
  ChevronDown,
  Circle,
  Compass,
  Copy,
  Download,
  ExternalLink,
  FileText,
  FilePlus2,
  IndianRupee,
  LayoutGrid,
  LayoutList,
  MapPin,
  Pencil,
  Plane,
  Plus,
  Receipt,
  RefreshCcw,
  RotateCcw,
  Save,
  Settings2,
  Share2,
  ShieldCheck,
  Ticket,
  TrendingUp,
  Trash2,
  UserCog,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { askWhatsApp } from "@/components/crm/whatsapp-ask";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  Avatar,
  Card,
  DataTablePro,
  DescriptionList,
  FilterBar,
  FormDrawer,
  KanbanBoard,
  ModuleStatusSettings,
  NativeSelect,
  PageHeader,
  Pill,
  Progress,
  SearchBox,
  SegmentedControl,
  Stat,
  Stats,
  StatusPill,
  Stepper,
  TabBar,
  Timeline,
  meta,
  toneFor,
  type KanbanCol,
  type ProCol,
  type TimelineItem,
} from "@/components/crm/kit";
import { DESTS, inr } from "@/lib/crm-data";
import { useStaffOptions } from "@/lib/staff";
import { WaCall } from "@/routes/leads.index";
import {
  useBulkRecordAction,
  useCreateCreditNote,
  useCreateRecord,
  useAllModuleRecords,
  useModuleRecords,
  useModuleStatuses,
  usePaymentLedger,
  useRecord,
  useRecordPayment,
  useTransitionApply,
  useTransitionRules,
  useUpdateRecord,
  useTimeline,
} from "@/lib/api/hooks";
import { useMutation } from "@tanstack/react-query";
import { formatDate, recordToLead } from "@/lib/api/adapters";
import { errorMessage } from "@/lib/api/auth";
import type { RecordDto } from "@/lib/api/types";
import { downloadCsv } from "@/lib/api/export";
import { api } from "@/lib/api/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { TransitionDialog } from "@/components/crm/TransitionDialog";

export const Route = createFileRoute("/bookings")({
  validateSearch: (search: Record<string, unknown>): { open?: string } => {
    const open = typeof search["open"] === "string" && search["open"] ? search["open"] : undefined;
    return open ? { open } : {};
  },
  head: () =>
    meta(
      "Travel Bookings",
      "Booking workspace with transit tracking, day-wise operations, vendors, payments, vouchers and trip profit.",
    ),
  component: Bookings,
});

/* ------------------------------------------------------------------ */
/* Types & mock data                                                   */
/* ------------------------------------------------------------------ */

type BookingStatus = string;
type PaymentStatus = "Paid" | "Partial" | "Unpaid";

type Booking = {
  id: string;
  recordId?: string;
  tour: string;
  customer: string;
  phone: string;
  email: string;
  guests: number;
  dest: string;
  start: string;
  end: string;
  startISO: string;
  endISO?: string;
  days: number;
  arrival: string;
  arrivalTime: string;
  arrivalPrec: string;
  returnTrain: string;
  dropTime: string;
  dropPrec: string;
  pkg: number;
  paid: number;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  daysTo: number;
  ops: string;
  driver: string;
  vehicle: string;
  extra: Record<string, unknown>;
  documents: Array<{
    id: number;
    name: string;
    kind: string;
    at: string;
    reference?: string;
    voucherId?: string | number;
  }>;
};

function recordToBooking(record: RecordDto): Booking {
  const extra = record.extra ?? {};
  const startISO = (record.date || record.createdAt).slice(0, 10);
  const endISO = String(extra["returnDate"] ?? startISO);
  const daysTo = Math.ceil((new Date(`${startISO}T00:00:00`).getTime() - Date.now()) / 86_400_000);
  const status: BookingStatus = record.status;
  const paid = Number(extra["received"] ?? extra["paid"]) || 0;
  const paymentStatus: PaymentStatus =
    paid >= record.amount && record.amount > 0 ? "Paid" : paid > 0 ? "Partial" : "Unpaid";
  return {
    id: record.reference || record.id,
    recordId: record.id,
    tour: record.detail || record.name,
    customer: record.name,
    phone: record.phone,
    email: record.email,
    guests: record.pax ?? 1,
    dest: record.destination,
    start: formatDate(startISO),
    end: formatDate(endISO),
    startISO,
    endISO,
    days: Math.max(
      1,
      Number(extra["days"]) ||
        Math.ceil(
          (new Date(`${endISO}T00:00:00`).getTime() - new Date(`${startISO}T00:00:00`).getTime()) /
            86_400_000,
        ) ||
        1,
    ),
    arrival: String(extra["arrival"] ?? "—"),
    arrivalTime: String(extra["arrivalTime"] ?? "—"),
    arrivalPrec: String(extra["arrivalPrec"] ?? "—"),
    returnTrain: String(extra["returnTrain"] ?? "—"),
    dropTime: String(extra["dropTime"] ?? "—"),
    dropPrec: String(extra["dropPrec"] ?? "—"),
    pkg: record.amount,
    paid,
    status,
    paymentStatus,
    daysTo,
    ops: record.owner || "Unassigned",
    driver: String(extra["driver"] ?? "—"),
    vehicle: String(extra["vehicle"] ?? "—"),
    extra,
    documents: Array.isArray(extra["documents"])
      ? (extra["documents"] as Booking["documents"])
      : [],
  };
}

const TABS = ["All"] as const;

/* Kanban columns come from the workspace-configured booking statuses, so a
   status renamed or reordered in Settings is reflected on the board. */
const KANBAN_COLS: KanbanCol[] = [];

/* ------------------------------------------------------------------ */
/* Main page                                                           */
/* ------------------------------------------------------------------ */

function Bookings() {
  const navigate = useNavigate();
  const search = Route.useSearch();
  const staffOptions = useStaffOptions();
  const bookingsQuery = useAllModuleRecords("bookings", {});
  const createBooking = useCreateRecord("bookings");
  const updateBooking = useUpdateRecord("bookings");
  const bulkBookings = useBulkRecordAction("bookings");

  /* Status change dialog — opened from kanban moves, detail drawer, etc. */
  const [bookingTransitionDialog, setBookingTransitionDialog] = useState<{
    booking: Booking;
    open: boolean;
  } | null>(null);

  const openBookingTransitionDialog = (booking: Booking) => {
    setBookingTransitionDialog({ booking, open: true });
  };

  const closeBookingTransitionDialog = () => {
    setBookingTransitionDialog(null);
  };
  const statusQuery = useModuleStatuses();
  const allModuleStatuses = statusQuery.data?.modules;
  const bookingsModule = allModuleStatuses?.find((m) => m.id === "bookings");
  const bookingStatuses = bookingsModule?.statuses.length
    ? bookingsModule.statuses
    : ["Pending", "On hold", "Confirmed", "Completed", "Cancelled"];

  /* Kanban columns are the configured booking statuses, in saved order. */
  const kanbanColumns = useMemo<KanbanCol[]>(
    () =>
      bookingStatuses.map((status) => ({
        key: status,
        title: status,
        tone: toneFor(status),
      })),
    [bookingStatuses],
  );

  const rows = useMemo(
    () => (bookingsQuery.data?.items ?? []).map(recordToBooking),
    [bookingsQuery.data],
  );
  const [view, setView] = useState<"table" | "board">("table");
  const [tab, setTab] = useState<string>("All");
  const [statusOpen, setStatusOpen] = useState(false);
  const [q, setQ] = useState("");
  const [fDest, setFDest] = useState("All");
  const [fOps, setFOps] = useState("All");
  const [fPay, setFPay] = useState("All");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);
  const active = useMemo(
    () => (activeId ? rows.find((b) => b.id === activeId) ?? null : null),
    [rows, activeId],
  );

  /* Restore the last saved view on this device. */
  useEffect(() => {
    try {
      const raw = localStorage.getItem("crm:bookings:saved-view");
      if (!raw) return;
      const saved = JSON.parse(raw) as Record<string, string>;
      if (saved["view"] === "table" || saved["view"] === "board") setView(saved["view"]);
      if (saved["tab"]) setTab(saved["tab"]);
      if (typeof saved["q"] === "string") setQ(saved["q"]);
      if (saved["fDest"]) setFDest(saved["fDest"]);
      if (saved["fOps"]) setFOps(saved["fOps"]);
      if (saved["fPay"]) setFPay(saved["fPay"]);
      if (typeof saved["from"] === "string") setFrom(saved["from"]);
      if (typeof saved["to"] === "string") setTo(saved["to"]);
    } catch { /* ignore a malformed saved view */ }
  }, []);

  // Auto-open a specific booking when navigated here from quotation conversion or live operations.
  useEffect(() => {
    const targetId = window.sessionStorage.getItem("crm.openBookingId");
    const targetRef = window.sessionStorage.getItem("crm.openBookingRef");
    if ((!targetId && !targetRef) || rows.length === 0) return;
    const target = rows.find(
      (b) =>
        (targetId && b.recordId === targetId) ||
        (targetRef && (b.id === targetRef || b.recordId === targetRef)),
    );
    if (target) {
      window.sessionStorage.removeItem("crm.openBookingId");
      window.sessionStorage.removeItem("crm.openBookingRef");
      setActiveId(target.id);
    }
  }, [rows]);

  // Open a specific booking passed as a route search param (?open=recordId).
  useEffect(() => {
    if (!search.open || bookingsQuery.isLoading || bookingsQuery.isFetching) return;
    const target = rows.find(
      (booking) => booking.recordId === search.open || booking.id === search.open,
    );
    if (target) {
      setActiveId(target.id);
      return;
    }
    if (bookingsQuery.isSuccess) {
      toast.error("Booking not found or was deleted");
      void navigate({ to: "/bookings", search: {}, replace: true });
    }
  }, [search.open, rows, bookingsQuery.isLoading, bookingsQuery.isFetching, bookingsQuery.isSuccess, navigate]);

  const tabRows = rows.filter((b) => tab === "All" || b.status === tab);
  const filtered = tabRows.filter(
    (b) =>
      (b.customer + b.id + b.dest + b.tour + b.ops).toLowerCase().includes(q.toLowerCase()) &&
      (fDest === "All" || b.dest === fDest) &&
      (fOps === "All" || b.ops === fOps) &&
      (fPay === "All" || b.paymentStatus === fPay) &&
      (!from || b.startISO >= from) &&
      (!to || b.startISO <= to),
  );

  const confirmed = rows.filter((b) => b.status === "Confirmed").length;
  const onTrip = rows.filter((b) => b.status === "On Trip").length;
  const departures = rows.filter(
    (b) => b.daysTo <= 7 && (b.status === "Confirmed" || b.status === "On Trip"),
  ).length;
  const bookedValue = rows.filter((b) => b.status !== "Cancelled").reduce((s, b) => s + b.pkg, 0);
  const received = rows.filter((b) => b.status !== "Cancelled").reduce((s, b) => s + b.paid, 0);
  const dueBalance = bookedValue - received;
  const avgValue = Math.round(bookedValue / Math.max(1, rows.length));

  const tabCount = (t: string) =>
    t === "All" ? rows.length : rows.filter((b) => b.status === t).length;

  const openDrawer = (b: Booking) => setActiveId(b.id);

  const cols: ProCol<Booking>[] = [
    {
      key: "id",
      label: "Booking ID & Tour",
      render: (b) => (
        <div>
          <p className="text-[13px] font-bold text-primary">{b.id}</p>
          <p className="text-[11px] text-muted-foreground mt-0.5 truncate max-w-[180px]">{b.tour}</p>
          <p className="text-[10px] text-muted-foreground">Agent: {b.ops}</p>
        </div>
      ),
      sortValue: (b) => b.id,
    },
    {
      key: "customer",
      label: "Customer & Guests",
      render: (b) => (
        <div className="flex items-center gap-2">
          <Avatar name={b.customer} size={30} tone="blue" />
          <div className="min-w-0">
            <p className="text-[13px] font-semibold truncate max-w-[130px]">{b.customer}</p>
            <p className="text-[11px] text-muted-foreground">{b.guests} guests · {b.phone}</p>
          </div>
        </div>
      ),
      sortValue: (b) => b.customer,
    },
    {
      key: "dest",
      label: "Destination & Dates",
      render: (b) => (
        <div>
          <p className="text-[13px] font-semibold text-foreground">{b.dest}</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">{b.start} → {b.end}</p>
        </div>
      ),
      sortValue: (b) => b.dest,
    },
    {
      key: "transit",
      label: "Transit Precision (Arrival / Drop)",
      render: (b) => (
        <div className="space-y-1">
          {b.arrivalTime && b.arrivalTime !== "—" && (
            <div className="flex items-center gap-1.5 text-[11px]">
              <Plane className="h-3 w-3 text-primary shrink-0" />
              <span className="font-semibold text-foreground">{b.arrivalTime}</span>
              <span className="text-muted-foreground truncate max-w-[100px]">· {b.arrivalPrec && b.arrivalPrec !== "—" ? b.arrivalPrec : b.arrival}</span>
            </div>
          )}
          {b.dropTime && b.dropTime !== "—" && (
            <div className="flex items-center gap-1.5 text-[11px]">
              <MapPin className="h-3 w-3 text-violet-500 shrink-0" />
              <span className="font-semibold text-foreground">{b.dropTime}</span>
              <span className="text-muted-foreground truncate max-w-[100px]">· {b.dropPrec && b.dropPrec !== "—" ? b.dropPrec : b.returnTrain}</span>
            </div>
          )}
          {(!b.arrivalTime || b.arrivalTime === "—") && (!b.dropTime || b.dropTime === "—") && (
            <span className="text-[11px] text-muted-foreground/50">Not entered</span>
          )}
        </div>
      ),
      sortValue: (b) => b.arrivalTime,
    },
    {
      key: "pkg",
      label: "Package & Balance",
      render: (b) => (
        <div>
          <p className="text-[13px] font-bold text-foreground">{inr(b.pkg)}</p>
          {b.paid > 0 && <p className="text-[11px] text-success">Rec. {inr(b.paid)}</p>}
          {b.pkg - b.paid > 0 && (
            <p className="text-[11px] font-semibold text-destructive">Due: {inr(b.pkg - b.paid)}</p>
          )}
        </div>
      ),
      sortValue: (b) => b.pkg,
    },
    {
      key: "status",
      label: "Status",
      render: (b) => <StatusPill v={b.status} />,
      sortValue: (b) => b.status,
    },
    {
      key: "act",
      label: "Actions",
      hideable: false,
      render: (b) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            title="View booking"
            onClick={() => openDrawer(b)}
            className="grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-muted-foreground hover:bg-accent"
          >
            <FileText className="h-3.5 w-3.5" />
          </button>
          <button
            title="Edit booking"
            className="grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-muted-foreground hover:bg-accent"
            onClick={(e) => { e.stopPropagation(); openDrawer(b); }}
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <span onClick={(e) => e.stopPropagation()}>
            <WaCall phone={b.phone} name={b.customer} />
          </span>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Travel Bookings"
        subtitle={`${rows.length} bookings · ${departures} departures in 7 days · ${inr(dueBalance)} due to collect`}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setStatusOpen(true)}
            >
              <Settings2 className="h-4 w-4" />
              Status Settings
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                downloadCsv(
                  "booking-register.csv",
                  [
                    { key: "id", label: "Booking reference" },
                    { key: "customer", label: "Customer" },
                    { key: "phone", label: "Phone" },
                    { key: "email", label: "Email" },
                    { key: "tour", label: "Tour" },
                    { key: "dest", label: "Destination" },
                    { key: "startISO", label: "Departure" },
                    { key: "endISO", label: "Return" },
                    { key: "guests", label: "Travellers" },
                    { key: "pkg", label: "Booking value" },
                    { key: "paid", label: "Received" },
                    { key: "status", label: "Status" },
                    { key: "ops", label: "Operations owner" },
                  ],
                  filtered,
                )
              }
            >
              <Download className="h-4 w-4" />
              Export
            </Button>
            <BookingWizard
              onSave={(b) => {
                void createBooking
                  .mutateAsync({
                    name: b.customer,
                    detail: b.tour,
                    destination: b.dest,
                    date: b.startISO,
                    amount: b.pkg,
                    pax: b.guests,
                    email: b.email,
                    phone: b.phone,
                    status: bookingStatuses[0] ?? "Pending",
                    owner: b.ops,
                    extra: {
                      ...b.extra,
                      returnDate: b.endISO ?? "",
                      days: b.days,
                      arrival: b.arrival,
                      arrivalTime: b.arrivalTime,
                      arrivalPrec: b.arrivalPrec,
                      returnTrain: b.returnTrain,
                      dropTime: b.dropTime,
                      dropPrec: b.dropPrec,
                      paid: b.paid,
                      driver: b.driver,
                      vehicle: b.vehicle,
                    },
                  })
                  .then(async (saved) => {
                    const sourceLeadId =
                      typeof b.extra["sourceLeadId"] === "string" ? b.extra["sourceLeadId"] : "";
                    if (sourceLeadId)
                      await api.post("/relations", {
                        fromId: sourceLeadId,
                        toId: saved.id,
                        kind: "booked",
                      });
                    toast.success(`Draft booking ${saved.reference} saved and linked`);
                  })
                  .catch((error: unknown) => toast.error(errorMessage(error)));
              }}
              trigger={
                <Button size="sm">
                  <FilePlus2 className="h-4 w-4" />
                  New Booking
                </Button>
              }
            />
          </>
        }
      />
      {bookingsQuery.isLoading && (
        <p className="mb-3 text-xs text-muted-foreground">Loading bookings from your workspace…</p>
      )}
      {bookingsQuery.isError && (
        <p className="mb-3 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          Could not load bookings from the workspace API.
        </p>
      )}

      <Stats cols={4}>
        <Stat
          label="Confirmed"
          value={confirmed}
          sub="Ready to travel"
          icon={<CalendarCheck className="h-5 w-5" />}
          tone="green"
        />
        <Stat
          label="Active On Tour"
          value={onTrip}
          sub="Guests travelling now"
          icon={<Plane className="h-5 w-5" />}
          tone="violet"
        />
        <Stat
          label="Departures (7D)"
          value={departures}
          sub="Next 7 days"
          icon={<MapPin className="h-5 w-5" />}
          tone="orange"
        />
        <Stat
          label="Due Balance"
          value={inr(dueBalance)}
          sub="Pending collection"
          icon={<IndianRupee className="h-5 w-5" />}
          tone="red"
        />
      </Stats>

      <div className="mb-4 overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 px-3 py-2.5">
          <SegmentedControl
            value={view}
            onChange={setView}
            options={[
              { value: "table", label: "Table", icon: <LayoutList className="h-3.5 w-3.5" /> },
              {
                value: "board",
                label: "Timeline / Board",
                icon: <LayoutGrid className="h-3.5 w-3.5" />,
              },
            ]}
          />
          <div className="flex flex-1 flex-wrap justify-end gap-1">
            {["All", ...bookingStatuses].map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={
                  "rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors min-h-[32px] " +
                  (tab === t
                    ? "bg-primary text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.12)]"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground")
                }
              >
                {t} ({tabCount(t)})
              </button>
            ))}
          </div>
        </div>
        <FilterBar
          flush
          right={
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setQ("");
                  setFDest("All");
                  setFOps("All");
                  setFPay("All");
                  setFrom("");
                  setTo("");
                  setTab("All");
                }}
              >
                <RotateCcw className="h-4 w-4" />
                Clear all
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  localStorage.setItem(
                    "crm:bookings:saved-view",
                    JSON.stringify({ view, tab, q, fDest, fOps, fPay, from, to }),
                  );
                  toast.success("Current booking filters saved on this device");
                }}
              >
                <Save className="h-4 w-4" />
                Save view
              </Button>
            </>
          }
        >
          <SearchBox
            placeholder="Search by booking ID, customer, destination..."
            value={q}
            onChange={setQ}
          />
          <NativeSelect value={fDest} onChange={setFDest} options={["All", ...DESTS]} />
          <NativeSelect value={fOps} onChange={setFOps} options={["All", ...staffOptions]} />
          <NativeSelect
            value={fPay}
            onChange={setFPay}
            options={["All", "Paid", "Partial", "Unpaid"]}
          />
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="h-9 rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]"
          />
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="h-9 rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]"
          />
        </FilterBar>
      </div>

      {view === "table" ? (
        <DataTablePro<Booking>
          cols={cols}
          rows={filtered}
          getRowId={(b) => b.id}
          onRowClick={openDrawer}
          label="bookings"
          empty="No bookings match your filters."
          toolbar={
            <div className="flex items-center justify-between border-b px-3 py-2 text-xs text-muted-foreground">
              <span>{filtered.length} bookings in view</span>
              <span>{inr(filtered.reduce((s, b) => s + b.pkg, 0))} pipeline value</span>
            </div>
          }
          bulkActions={(ids, clear) => (
            <>
              {/* #8 fix: FormDrawer with staff select instead of window.prompt */}
              <FormDrawer
                title="Assign Operations Owner"
                submit="Assign"
                trigger={
                  <Button size="sm" variant="outline">
                    <UserCog className="h-3.5 w-3.5" />
                    Assign Ops
                  </Button>
                }
                sections={[
                  {
                    title: "Assignment",
                    fields: [
                      {
                        label: "Operations Owner",
                        type: "select",
                        options: staffOptions.length ? staffOptions : ["Unassigned"],
                        required: true,
                      },
                    ],
                  },
                ]}
                onSubmit={(values) => {
                  const owner = values["Operations Owner"]?.trim();
                  if (!owner) throw new Error("Select a staff member");
                  const recordIds = rows
                    .filter((booking) => ids.includes(booking.id) && booking.recordId)
                    .map((booking) => booking.recordId!);
                  if (!recordIds.length) throw new Error("Select saved bookings to assign");
                  return new Promise<void>((resolve, reject) => {
                    bulkBookings.mutate(
                      { action: "assign", ids: recordIds, value: owner },
                      {
                        onSuccess: () => {
                          toast.success(`${recordIds.length} booking(s) assigned to ${owner}`);
                          clear();
                          resolve();
                        },
                        onError: (error) => reject(error),
                      },
                    );
                  });
                }}
              />
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  const selected = filtered.filter((booking) => ids.includes(booking.id));
                  downloadCsv(
                    "selected-bookings.csv",
                    [
                      { key: "id", label: "Booking reference" },
                      { key: "customer", label: "Customer" },
                      { key: "phone", label: "Phone" },
                      { key: "email", label: "Email" },
                      { key: "dest", label: "Destination" },
                      { key: "startISO", label: "Departure" },
                      { key: "status", label: "Status" },
                      { key: "pkg", label: "Value" },
                    ],
                    selected,
                  );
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
                  const recordIds = rows
                    .filter((booking) => ids.includes(booking.id))
                    .flatMap((booking) => (booking.recordId ? [booking.recordId] : []));
                  bulkBookings.mutate(
                    { action: "status", ids: recordIds, value: "Cancelled" },
                    {
                      onSuccess: () => toast.success(`${ids.length} bookings cancelled`),
                      onError: (error) => toast.error(errorMessage(error)),
                    },
                  );
                  clear();
                }}
              >
                Cancel
              </Button>
            </>
          )}
        />
      ) : (
        <KanbanBoard<Booking>
          columns={kanbanColumns}
          items={filtered}
          getColumn={(b) => b.status}
          getKey={(b) => b.id}
          onCardClick={openDrawer}
          onMove={(id, toCol) => {
            const target = toCol as string;
            const booking = rows.find((item) => item.id === id);
            if (!booking?.recordId) return;
            openBookingTransitionDialog(booking);
          }}
          renderCard={(b) => (
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-primary">{b.id}</span>
                <StatusPill v={b.paymentStatus} />
              </div>
              <p className="mt-1 text-sm font-medium">{b.customer}</p>
              <p className="text-xs text-muted-foreground">
                {b.dest} · {b.guests} pax
              </p>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-sm font-semibold">{inr(b.pkg)}</span>
                <Pill tone="violet">{b.ops}</Pill>
              </div>
              <Progress
                className="mt-2"
                value={b.paid}
                max={b.pkg}
                tone={b.paid >= b.pkg ? "green" : "orange"}
              />
            </div>
          )}
        />
      )}

      <Sheet
        open={!!active}
        onOpenChange={(o) => {
          if (!o) setActiveId(null);
        }}
      >
        <SheetContent className="flex w-full flex-col overflow-hidden p-0 sm:max-w-3xl xl:max-w-5xl">
          {active && <WorkspaceBody key={active.id} b={active} bookingStatuses={bookingStatuses} />}
        </SheetContent>
      </Sheet>

      <ModuleStatusSettings
        moduleId="bookings"
        title="Booking statuses"
        open={statusOpen}
        onOpenChange={setStatusOpen}
      />

      {bookingTransitionDialog && (
        <TransitionDialog
          open={bookingTransitionDialog.open}
          onOpenChange={(o) => {
            if (!o) closeBookingTransitionDialog();
          }}
          moduleId="bookings"
          recordId={bookingTransitionDialog.booking.recordId ?? ""}
          recordName={bookingTransitionDialog.booking.customer}
          currentStatus={bookingTransitionDialog.booking.status}
          recordExtra={bookingTransitionDialog.booking.extra}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Booking Workspace drawer                                            */
/* ------------------------------------------------------------------ */

const WTABS = [
  "Overview & Transit",
  "Day-Wise Ops",
  "Vendors & Payables",
  "Payments & Collections",
  "Documents & Vouchers",
  "Notes & Preferences",
  "Activity",
];

type Day = {
  n: number;
  date: string;
  title: string;
  hotel: string;
  transport: string;
  guide: string;
  activities: string;
  vendor: string;
  status: string;
  tasks: string[];
};

const DAY_TITLES = [
  "Arrival & Hotel Check-in",
  "Sightseeing & Activities",
  "Excursion Day",
  "Leisure & Shopping",
  "Departure & Airport Drop",
];
const DAY_TASKS: string[][] = [
  ["Airport pickup & welcome", "Hotel check-in", "Evening local market walk"],
  ["Adventure activity tour", "Sightseeing & photo stops", "Bonfire dinner"],
  ["Day excursion transfer", "Ticketed activity", "Return to hotel"],
  ["Leisure breakfast", "Handicraft shopping", "Café & local cuisine"],
  ["Hotel check-out", "Airport drop", "Trip feedback call"],
];

function daysFor(b: Booking): Day[] {
  const formatDayDate = (index: number) => {
    const dayDate = new Date(`${b.startISO}T12:00:00`);
    dayDate.setDate(dayDate.getDate() + index);
    return dayDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };
  const topHotel = String(b.extra["hotel"] ?? "").trim();
  const topTransport = [
    String(b.extra["transportVendor"] ?? "").trim(),
    String(b.extra["vehicle"] ?? "").trim(),
    String(b.extra["driver"] ?? "").trim(),
  ]
    .filter(Boolean)
    .join(" · ");
  const topGuide = String(b.extra["guide"] ?? "").trim();
  const topVendor = String(b.extra["activityVendor"] ?? "").trim();

  const saved = b.extra["itineraryDays"];
  if (Array.isArray(saved) && saved.length > 0) {
    return saved.map((entry, index) => {
      const day = entry && typeof entry === "object" ? (entry as Record<string, unknown>) : {};
      const hotel = String(day["hotel"] ?? "").trim();
      const transport = String(day["transport"] ?? "").trim();
      const guide = String(day["guide"] ?? "").trim();
      return {
        n: Number(day["n"] ?? day["id"] ?? index + 1),
        date: String(day["date"] ?? formatDayDate(index)),
        title: String(day["title"] ?? "Travel day"),
        hotel: hotel || topHotel || "Not assigned",
        transport: transport || topTransport || "Not assigned",
        guide: guide || topGuide || "Not assigned",
        activities: String(day["activities"] ?? ""),
        vendor: String(day["vendor"] ?? topVendor ?? "Not assigned"),
        status: String(day["status"] ?? "Scheduled"),
        tasks: Array.isArray(day["tasks"]) ? day["tasks"].map(String) : [],
      };
    });
  }

  // A booking without a saved itinerary still needs an operations day sheet.
  // Generate one row per trip day so hotel / driver assignments can be made
  // directly in the booking workspace.
  const count = Math.max(1, Math.min(30, Number(b.days) || 1));
  return Array.from({ length: count }, (_, index) => {
    const title =
      index === 0
        ? "Arrival & Hotel Check-in"
        : index === count - 1
          ? "Departure & Airport Drop"
          : DAY_TITLES[Math.min(index, DAY_TITLES.length - 2)] ?? "Sightseeing & Activities";
    return {
      n: index + 1,
      date: formatDayDate(index),
      title,
      hotel: index < count - 1 ? topHotel || "Not assigned" : "Not assigned",
      transport: topTransport || "Not assigned",
      guide: topGuide || "Not assigned",
      activities: "",
      vendor: topVendor || "Not assigned",
      status: "Scheduled",
      tasks: [],
    };
  });
}

type Milestone = {
  id: number;
  paymentId?: string;
  milestone: string;
  due: string;
  amount: number;
  received: number;
  status: string;
};
type Payable = {
  id: number;
  vendor: string;
  service: string;
  category: string;
  contact: string;
  phone: string;
  details: string;
  amount: number;
  paid: number;
  balance: number;
  /** Supplier-side state. Kept honest: nothing shows "Confirmed" until ops sets it. */
  confirmation: string;
};

function milestonesFor(b: Booking): Milestone[] {
  const adv = Math.round(b.pkg * 0.3);
  const mid = Math.round(b.pkg * 0.4);
  const bal = b.pkg - adv - mid;
  const midRec = Math.max(0, Math.min(b.paid - adv, mid));
  const balRec = Math.max(0, b.paid - adv - mid);
  return [
    {
      id: 1,
      milestone: "Booking Advance (30%)",
      due: "05 Nov 2026",
      amount: adv,
      received: Math.min(b.paid, adv),
      status: b.paid >= adv ? "Received" : "Pending",
    },
    {
      id: 2,
      milestone: "Mid Trip Payment (40%)",
      due: "01 Dec 2026",
      amount: mid,
      received: midRec,
      status: midRec >= mid ? "Received" : "Pending",
    },
    {
      id: 3,
      milestone: "Balance Before Departure",
      due: b.start,
      amount: bal,
      received: balRec,
      status: balRec >= bal ? "Received" : "Pending",
    },
  ];
}

const VENDOR_CATEGORIES = ["Hotel", "Transport & Driver", "Guide", "Activities", "Other"] as const;
type VendorCategory = (typeof VENDOR_CATEGORIES)[number];

function payablesFor(b: Booking): Payable[] {
  const rows = Array.isArray(b.extra["vendorPayables"]) ? b.extra["vendorPayables"] : [];
  return rows.map((entry, index) => {
    const row = entry && typeof entry === "object" ? (entry as Record<string, unknown>) : {};
    const amount = Number(row["amount"]) || 0;
    const paid = Number(row["paid"]) || 0;
    const rawCategory = String(row["category"] ?? "").trim();
    return {
      id: Number(row["id"]) || index + 1,
      vendor: String(row["vendor"] ?? "Unassigned"),
      service: String(row["service"] ?? "Supplier service"),
      category: rawCategory || "Other",
      contact: String(row["contact"] ?? ""),
      phone: String(row["phone"] ?? ""),
      details: String(row["details"] ?? ""),
      amount,
      paid,
      balance: Math.max(0, amount - paid),
      confirmation: String(row["confirmation"] ?? "Pending confirmation"),
    };
  });
}

type TravellerRow = {
  name: string;
  type: string;
  age?: string;
  passport?: string;
  meal?: string;
};

function readTravellers(b: Booking): TravellerRow[] {
  const saved = b.extra["travellers"];
  if (!Array.isArray(saved)) return [];
  return saved
    .map((entry) => {
      const row = (entry ?? {}) as Record<string, unknown>;
      return {
        name: String(row["name"] ?? "").trim(),
        type: String(row["type"] ?? "Adult"),
        ...(row["age"] ? { age: String(row["age"]) } : {}),
        ...(row["passport"] ? { passport: String(row["passport"]) } : {}),
        ...(row["meal"] ? { meal: String(row["meal"]) } : {}),
      };
    })
    .filter((row) => row.name.length > 0);
}

function TravellersDialog({
  travellers,
  onSave,
}: {
  travellers: TravellerRow[];
  onSave: (next: TravellerRow[]) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<TravellerRow[]>(travellers);
  const [saving, setSaving] = useState(false);
  const patch = (index: number, values: Partial<TravellerRow>) =>
    setRows((current) => current.map((row, i) => (i === index ? { ...row, ...values } : row)));
  const save = async () => {
    const cleaned = rows
      .map((row) => ({ ...row, name: row.name.trim() }))
      .filter((row) => row.name.length > 0);
    if (!cleaned.length) {
      toast.error("Add at least one traveller name");
      return;
    }
    setSaving(true);
    try {
      await onSave(cleaned);
      setOpen(false);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) setRows(travellers);
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          Edit travellers
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit travellers</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          {rows.map((row, index) => (
            <div key={index} className="grid gap-2 rounded-xl border p-3 sm:grid-cols-[1.4fr_0.9fr_0.7fr_1.2fr_auto]">
              <input
                className={inputCls}
                placeholder="Full name (as on passport)"
                value={row.name}
                onChange={(e) => patch(index, { name: e.target.value })}
              />
              <select className={inputCls} value={row.type} onChange={(e) => patch(index, { type: e.target.value })}>
                {["Lead Guest", "Adult", "Child", "Infant", "Senior"].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
              <input
                className={inputCls}
                placeholder="Age"
                value={row.age ?? ""}
                onChange={(e) => patch(index, { age: e.target.value })}
              />
              <input
                className={inputCls}
                placeholder="Passport / ID"
                value={row.passport ?? ""}
                onChange={(e) => patch(index, { passport: e.target.value })}
              />
              <Button
                size="sm"
                variant="ghost"
                aria-label="Remove traveller"
                onClick={() => setRows((current) => current.filter((_, i) => i !== index))}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))}
          <Button
            size="sm"
            variant="outline"
            onClick={() => setRows((current) => [...current, { name: "", type: "Adult" }])}
          >
            <Plus className="h-3.5 w-3.5" />
            Add traveller
          </Button>
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="outline" onClick={() => setOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={() => void save()} disabled={saving}>
              {saving ? "Saving…" : "Save travellers"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

const GUEST_NAMES = [
  "Tushar Mohan",
  "Riya Mohan",
  "Aarav Mohan",
  "Sara Mohan",
  "Kabir Mohan",
  "Anaya Mohan",
];
const PREFERENCES = [
  "Vegetarian meals",
  "Window seat",
  "Early check-in",
  "Honeymoon setup",
  "No adventure sports",
  "English speaking guide",
];

function WorkspaceBody({ b, bookingStatuses }: { b: Booking; bookingStatuses: string[] }) {
  const { openLead } = useLeadDetails();
  const [tab, setTab] = useState(WTABS[0]!);
  const updateBooking = useUpdateRecord("bookings");
  const transitionRulesQuery = useTransitionRules("bookings", b.status);
  const validNextStatuses = useMemo(() => {
    const data = transitionRulesQuery.data as unknown;
    const rules = Array.isArray(data)
      ? (data as Array<{ to: string }>)
      : ((data as { transitions?: Array<{ to: string }> } | undefined)?.transitions ?? []);
    return rules.map((rule) => rule.to);
  }, [transitionRulesQuery.data]);
  const [statusValue, setStatusValue] = useState(b.status);
  const [statusSaving, setStatusSaving] = useState(false);
  useEffect(() => {
    setStatusValue(b.status);
  }, [b.status]);
  const [editOpen, setEditOpen] = useState(false);
  const [voucherOpen, setVoucherOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [refundOpen, setRefundOpen] = useState(false);
  const [travellers, setTravellers] = useState<TravellerRow[]>(() => readTravellers(b));
  const guests: TravellerRow[] = travellers.length
    ? travellers
    : Array.from({ length: Math.max(1, b.guests) }, (_, i) => ({
        name: i === 0 ? b.customer : `Traveller ${i + 1}`,
        type: i === 0 ? "Lead Guest" : "Adult",
      }));
  const saveTravellers = async (next: TravellerRow[]) => {
    if (!b.recordId) {
      toast.error("Save the booking before editing travellers");
      return;
    }
    await updateBooking.mutateAsync({
      id: b.recordId,
      input: { extra: { ...b.extra, travellers: next } },
    });
    setTravellers(next);
    toast.success("Travellers saved to this booking");
  };

  return (
    <div className="-m-4 flex flex-col">
      {/* ── Top header ── */}
      <div className="border-b border-border/60 bg-card px-5 py-3.5 pr-14">
        <div className="flex flex-wrap items-center gap-3">
          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary/10">
            <MapPin className="h-4 w-4 text-primary" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[16px] font-bold text-foreground leading-tight">{b.dest}</p>
              <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${b.status === "On Trip" ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-400" : "bg-muted text-muted-foreground"}`}>
                {b.status}
              </span>
            </div>
            <p className="text-[12px] text-muted-foreground mt-0.5">
              Booking ID: <span className="font-semibold text-foreground">{b.id}</span>
              {" · "}Customer: <span className="font-semibold text-foreground">{b.customer}</span>
              {b.phone && <span className="text-muted-foreground"> ({b.phone})</span>}
            </p>
          </div>
        </div>

        {/* Action bar */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" className="gap-1.5"
            onClick={() => setVoucherOpen(true)}
          >
            <FileText className="h-3.5 w-3.5" />
            Edit Voucher
          </Button>
          <Button size="sm" variant="outline" className="gap-1.5"
            onClick={() => {
              if (!b.recordId) { toast.error("Save this booking before downloading a voucher"); return; }
              void api.download(`/bookings/${encodeURIComponent(b.id)}/voucher`, `${b.id}.pdf`)
                .then(() => toast.success("Voucher downloaded"))
                .catch((e: unknown) => toast.error(e instanceof Error ? e.message : "Could not download"));
            }}
          >
            <Download className="h-3.5 w-3.5" />
            Download Voucher
          </Button>
          <Button size="sm" variant="outline" className="gap-1.5"
            onClick={() => {
              const link = `${window.location.origin}/bookings/${b.id}`;
              void navigator.clipboard.writeText(link).then(() => toast.success("Booking link copied"));
            }}
          >
            <Copy className="h-3.5 w-3.5" />
            Copy Link
          </Button>
          <Button size="sm" variant="outline" className="gap-1.5"
            disabled={!b.phone}
            onClick={(event) => askWhatsApp({ name: b.customer, phone: b.phone, message: `Hello ${b.customer}, your booking ${b.id} for ${b.dest} is confirmed. Travel dates: ${b.start} → ${b.end}.` }, event.currentTarget)}
          >
            <Share2 className="h-3.5 w-3.5" />
            Share WhatsApp
          </Button>
          <Button size="sm" className="gap-1.5 bg-foreground text-background hover:bg-foreground/90"
            onClick={() => setEditOpen(true)}
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit Booking
          </Button>
          {b.status !== "Cancelled" && (
            <Button size="sm" variant="outline" className="gap-1.5 text-destructive"
              onClick={() => setCancelOpen(true)}
            >
              <Ban className="h-3.5 w-3.5" />
              Cancel Booking
            </Button>
          )}
          {b.status !== "Cancelled" && b.paid > 0 && (
            <Button size="sm" variant="outline" className="gap-1.5 text-orange-600"
              onClick={() => setRefundOpen(true)}
            >
              <RefreshCcw className="h-3.5 w-3.5" />
              Refund Request
            </Button>
          )}
          {/* Status transition dropdown */}
          <div className="flex items-center gap-1 ml-auto">
            {statusSaving && <span className="text-[11px] text-muted-foreground">Saving…</span>}
            <select
              value={statusValue}
              disabled={statusSaving || transitionRulesQuery.isLoading}
              onChange={async (e) => {
                const next = e.target.value;
                if (next === b.status) return;
                if (!b.recordId) {
                  toast.error("Save the booking before changing status");
                  setStatusValue(b.status);
                  return;
                }
                setStatusValue(next);
                setStatusSaving(true);
                try {
                  await updateBooking.mutateAsync({ id: b.recordId, input: { status: next } });
                  toast.success(`Booking status changed to ${next}`);
                } catch (error) {
                  setStatusValue(b.status);
                  toast.error(errorMessage(error));
                } finally {
                  setStatusSaving(false);
                }
              }}
              className="h-8 rounded-[9px] border border-border/80 bg-card px-2.5 text-[12px] font-medium outline-none transition-shadow focus:border-primary focus:ring-[3px] focus:ring-primary/15"
            >
              {bookingStatuses.map((s) => {
                const allowed = s === b.status || validNextStatuses.includes(s);
                return (
                  <option key={s} value={s} disabled={!allowed}>
                    {s}
                  </option>
                );
              })}
            </select>
          </div>
        </div>
      </div>

      {/* Source lead back-link */}
      {typeof b.extra["sourceLeadId"] === "string" && b.extra["sourceLeadId"] && (
        <div className="border-b border-border/60 bg-muted/30 px-5 py-2 flex items-center gap-1.5 text-[12px] text-muted-foreground">
          <span>From lead:</span>
          <button
            type="button"
            onClick={() => openLead(b.extra["sourceLeadId"] as string)}
            className="font-medium text-primary underline-offset-2 hover:underline"
          >
            {typeof b.extra["sourceLeadName"] === "string" && b.extra["sourceLeadName"]
              ? String(b.extra["sourceLeadName"])
              : String(b.extra["sourceLeadId"]).slice(-8)}
            {" "}→
          </button>
        </div>
      )}
      {/* Source quotation back-link */}
      {typeof b.extra["sourceQuotationId"] === "string" && b.extra["sourceQuotationId"] && (
        <div className="border-b border-border/60 bg-muted/30 px-5 py-2 flex items-center gap-1.5 text-[12px] text-muted-foreground">
          <span>From quotation:</span>
          <Link
            to="/quotations"
            search={{ open: String(b.extra["sourceQuotationId"]) }}
            className="inline-flex items-center gap-1 font-medium text-primary underline-offset-2 hover:underline"
          >
            View Quotation
            {typeof b.extra["quotationNumber"] === "string" && b.extra["quotationNumber"]
              ? ` — ${String(b.extra["quotationNumber"])}`
              : typeof b.extra["sourceQuotationNumber"] === "string" && b.extra["sourceQuotationNumber"]
                ? ` — ${String(b.extra["sourceQuotationNumber"])}`
                : ""}
            <ExternalLink className="h-3 w-3" />
          </Link>
        </div>
      )}

      {/* Tab bar */}
      <div className="border-b border-border/60 bg-card px-5 py-0">
        <TabBar tabs={WTABS} value={tab} onChange={setTab} className="mb-0 pb-0" />
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-y-auto px-5 py-5">
        {tab === WTABS[0] && (
          <OverviewTransit
            b={b}
            guests={guests}
            onSaveTravellers={saveTravellers}
            onOpenVendors={() => setTab(WTABS[2]!)}
          />
        )}
        {tab === WTABS[1] && <DayWise b={b} onEditVoucher={() => setVoucherOpen(true)} />}
        {tab === WTABS[2] && <VendorsTab b={b} />}
        {tab === WTABS[3] && <Payments b={b} />}
        {tab === WTABS[4] && <Documents b={b} />}
        {tab === WTABS[5] && (
          <NotesPrefs
            booking={b}
            onSave={async (notes, prefs) => {
              if (!b.recordId) throw new Error("Save the booking before saving guest preferences");
              await updateBooking.mutateAsync({
                id: b.recordId,
                input: { extra: { ...b.extra, guestNotes: notes, guestPreferences: prefs } },
              });
            }}
          />
        )}
        {tab === WTABS[6] && <ActivityTab b={b} />}
      </div>

      <EditBookingSheet b={b} open={editOpen} onOpenChange={setEditOpen} />
      <EditVoucherSheet b={b} open={voucherOpen} onOpenChange={setVoucherOpen} />
      <CancelBookingSheet b={b} open={cancelOpen} onOpenChange={setCancelOpen} />
      <RefundRequestSheet b={b} open={refundOpen} onOpenChange={setRefundOpen} />
    </div>
  );
}

function EditBookingSheet({
  b,
  open,
  onOpenChange,
}: {
  b: Booking;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const updateBooking = useUpdateRecord("bookings");
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: b.customer,
    phone: b.phone,
    email: b.email,
    destination: b.dest,
    detail: b.tour,
    startISO: b.startISO,
    endISO: b.endISO ?? b.startISO,
    pax: String(b.guests),
    amount: String(b.pkg),
  });

  useEffect(() => {
    if (!open) return;
    setForm({
      name: b.customer,
      phone: b.phone,
      email: b.email,
      destination: b.dest,
      detail: b.tour,
      startISO: b.startISO,
      endISO: b.endISO ?? b.startISO,
      pax: String(b.guests),
      amount: String(b.pkg),
    });
  }, [open, b]);

  const save = async () => {
    if (!b.recordId) {
      toast.error("Save the booking before editing it");
      return;
    }
    if (!form.name.trim()) {
      toast.error("Customer name is required");
      return;
    }
    if (form.endISO && form.endISO < form.startISO) {
      toast.error("Return date must be after the start date");
      return;
    }
    const days = Math.max(
      1,
      Math.ceil(
        (new Date(`${form.endISO}T00:00:00`).getTime() - new Date(`${form.startISO}T00:00:00`).getTime()) /
          86_400_000,
      ),
    );
    setSaving(true);
    try {
      await updateBooking.mutateAsync({
        id: b.recordId,
        input: {
          name: form.name.trim(),
          phone: form.phone.trim(),
          email: form.email.trim(),
          destination: form.destination,
          detail: form.detail.trim(),
          date: form.startISO,
          amount: Number(form.amount) || 0,
          pax: Math.max(1, Number(form.pax) || 1),
          extra: {
            ...b.extra,
            returnDate: form.endISO,
            days,
          },
        },
      });
      toast.success("Booking updated");
      onOpenChange(false);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>Edit Booking — {b.id}</SheetTitle>
        </SheetHeader>
        <div className="mt-4 grid gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Lbl label="Customer name *">
              <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Lbl>
            <Lbl label="Phone">
              <input className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </Lbl>
            <Lbl label="Email">
              <input className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </Lbl>
            <Lbl label="Destination">
              <select className={inputCls} value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })}>
                {[...new Set([form.destination, ...DESTS].filter(Boolean))].map((d) => <option key={d}>{d}</option>)}
              </select>
            </Lbl>
          </div>
          <Lbl label="Tour name">
            <input className={inputCls} value={form.detail} onChange={(e) => setForm({ ...form, detail: e.target.value })} />
          </Lbl>
          <div className="grid gap-3 sm:grid-cols-2">
            <Lbl label="Start date">
              <input type="date" className={inputCls} value={form.startISO} onChange={(e) => setForm({ ...form, startISO: e.target.value })} />
            </Lbl>
            <Lbl label="Return date">
              <input type="date" className={inputCls} value={form.endISO} onChange={(e) => setForm({ ...form, endISO: e.target.value })} />
            </Lbl>
            <Lbl label="Travellers">
              <input type="number" min={1} className={inputCls} value={form.pax} onChange={(e) => setForm({ ...form, pax: e.target.value })} />
            </Lbl>
            <Lbl label="Booking value (INR)">
              <input type="number" min={0} className={inputCls} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            </Lbl>
          </div>
        </div>
        <div className="sticky bottom-0 mt-5 flex justify-end gap-2 border-t bg-card pt-3">
          <Button variant="outline" disabled={saving} onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button disabled={saving} onClick={() => void save()}>{saving ? "Saving…" : "Save Booking"}</Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function EditVoucherSheet({
  b,
  open,
  onOpenChange,
}: {
  b: Booking;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const vouchersQuery = useAllModuleRecords("vouchers");
  const createVoucher = useCreateRecord("vouchers");
  const updateVoucher = useUpdateRecord("vouchers");
  const linked = useMemo(
    () =>
      (vouchersQuery.data?.items ?? []).find(
        (voucher) =>
          voucher.extra?.["bookingId"] === b.recordId ||
          voucher.extra?.["bookingReference"] === b.id,
      ),
    [vouchersQuery.data, b.recordId, b.id],
  );
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ hotelConfirmations: "", transferDetails: "", dayNotes: "" });

  useEffect(() => {
    if (!open) return;
    const extra = linked?.extra ?? {};
    setForm({
      hotelConfirmations: String(extra["hotelConfirmations"] ?? extra["hotelConfirmation"] ?? b.extra["hotel"] ?? ""),
      transferDetails: String(extra["transferDetails"] ?? b.extra["transportVendor"] ?? ""),
      dayNotes: String(extra["dayNotes"] ?? b.extra["guestNotes"] ?? ""),
    });
  }, [open, linked, b.extra]);

  const save = async () => {
    if (!b.recordId) {
      toast.error("Save this booking before editing a voucher");
      return;
    }
    setSaving(true);
    try {
      if (linked) {
        await updateVoucher.mutateAsync({
          id: linked.id,
          input: {
            extra: {
              ...(linked.extra ?? {}),
              hotelConfirmations: form.hotelConfirmations.trim(),
              transferDetails: form.transferDetails.trim(),
              dayNotes: form.dayNotes.trim(),
            },
          },
        });
      } else {
        await createVoucher.mutateAsync({
          name: b.customer,
          detail: `Accommodation · ${b.dest}`,
          destination: b.dest,
          date: b.startISO,
          amount: b.pkg,
          currency: "INR",
          status: "Draft",
          email: b.email,
          phone: b.phone,
          source: "Booking",
          notes: `Generated from booking ${b.id}`,
          extra: {
            voucherType: "Hotel Voucher",
            leadName: b.customer,
            travelDates: `${b.start} – ${b.end}`,
            balance: Math.max(0, b.pkg - b.paid),
            payments: [],
            bookingId: b.recordId,
            bookingReference: b.id,
            hotelConfirmations: form.hotelConfirmations.trim(),
            transferDetails: form.transferDetails.trim(),
            dayNotes: form.dayNotes.trim(),
          },
        });
      }
      await vouchersQuery.refetch();
      toast.success(linked ? "Voucher details saved" : "Voucher created and saved");
      onOpenChange(false);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>{linked ? `Edit Voucher — ${linked.reference}` : `Edit Voucher — ${b.id}`}</SheetTitle>
        </SheetHeader>
        <div className="mt-4 grid gap-3">
          <Lbl label="Hotel confirmations">
            <textarea
              className={inputCls + " min-h-[70px]"}
              placeholder="Hotel confirmation numbers, room type, check-in details"
              value={form.hotelConfirmations}
              onChange={(e) => setForm({ ...form, hotelConfirmations: e.target.value })}
            />
          </Lbl>
          <Lbl label="Transfer details">
            <textarea
              className={inputCls + " min-h-[70px]"}
              placeholder="Airport pickup, vehicle, driver contact"
              value={form.transferDetails}
              onChange={(e) => setForm({ ...form, transferDetails: e.target.value })}
            />
          </Lbl>
          <Lbl label="Day notes">
            <textarea
              className={inputCls + " min-h-[90px]"}
              placeholder="Day-wise notes for the traveller"
              value={form.dayNotes}
              onChange={(e) => setForm({ ...form, dayNotes: e.target.value })}
            />
          </Lbl>
        </div>
        <div className="sticky bottom-0 mt-5 flex justify-end gap-2 border-t bg-card pt-3">
          <Button variant="outline" disabled={saving} onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button disabled={saving} onClick={() => void save()}>{saving ? "Saving…" : "Save Voucher"}</Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function CancelBookingSheet({
  b,
  open,
  onOpenChange,
}: {
  b: Booking;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const updateBooking = useUpdateRecord("bookings");
  const createCreditNote = useCreateCreditNote();
  const quotationId =
    typeof b.extra["sourceQuotationId"] === "string" && b.extra["sourceQuotationId"]
      ? String(b.extra["sourceQuotationId"])
      : undefined;
  const quoteQuery = useRecord("quotations", open ? quotationId : undefined);
  const financeQuery = useAllModuleRecords("finance", {}, { enabled: open });
  const [saving, setSaving] = useState(false);
  const [reason, setReason] = useState("");
  const [effectiveDate, setEffectiveDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [charges, setCharges] = useState("0");
  const [refund, setRefund] = useState("0");

  const policyText =
    typeof quoteQuery.data?.extra?.["cancellationPolicy"] === "string"
      ? String(quoteQuery.data.extra["cancellationPolicy"])
      : "";

  useEffect(() => {
    if (!open) return;
    const match = /(\d{1,3})\s*%/.exec(policyText);
    const pct = match ? Math.min(100, Number(match[1])) : 0;
    const suggested = Math.round((b.pkg * pct) / 100);
    setCharges(String(suggested));
    setRefund(String(Math.max(0, b.paid - suggested)));
    setReason("");
    setEffectiveDate(new Date().toISOString().slice(0, 10));
  }, [open, policyText, b.pkg, b.paid]);

  const linkedInvoices = useMemo(
    () =>
      (financeQuery.data?.items ?? []).filter((invoice) => {
        const extra = invoice.extra ?? {};
        const bookingId = extra["bookingId"] ?? extra["sourceBookingId"];
        return (
          bookingId === b.recordId &&
          extra["invoice_type"] !== "proforma" &&
          invoice.status !== "Cancelled"
        );
      }),
    [financeQuery.data, b.recordId],
  );

  const save = async () => {
    if (!b.recordId) {
      toast.error("Save the booking before cancelling it");
      return;
    }
    if (reason.trim().length < 3) {
      toast.error("Enter a cancellation reason");
      return;
    }
    const chargeValue = Math.max(0, Number(charges) || 0);
    const refundValue = Math.max(0, Number(refund) || 0);
    setSaving(true);
    try {
      const cancellation = {
        reason: reason.trim(),
        effectiveDate,
        cancellationCharges: chargeValue,
        refundAmount: refundValue,
        cancelledAt: new Date().toISOString(),
        issuedInvoices: linkedInvoices.map((invoice) => invoice.reference),
        creditNotes: [] as Array<{
          id: string;
          reference: string;
          invoiceReference: string;
          amount: number;
        }>,
      };
      await updateBooking.mutateAsync({
        id: b.recordId,
        input: {
          status: "Cancelled",
          extra: {
            ...b.extra,
            cancellation,
            cancellationReason: reason.trim(),
            cancellationEffectiveDate: effectiveDate,
            cancellationCharges: chargeValue,
            refundAmount: refundValue,
          },
        },
      });
      const creditNotes: typeof cancellation.creditNotes = [];
      for (const invoice of linkedInvoices) {
        const amount = refundValue > 0 ? Math.min(refundValue, invoice.amount) : invoice.amount;
        if (amount <= 0) continue;
        try {
          const gstin = String(invoice.extra?.["gstin"] ?? "").trim();
          const note = await createCreditNote.mutateAsync({
            invoiceReference: invoice.reference,
            customerName: b.customer,
            ...(gstin ? { customerGstin: gstin } : {}),
            reason: `Booking ${b.id} cancelled — ${reason.trim()}`,
            amount,
            currency: invoice.currency || "INR",
            gstRate: 0,
            issuedOn: effectiveDate,
          });
          creditNotes.push({
            id: note.id,
            reference: note.reference,
            invoiceReference: invoice.reference,
            amount,
          });
        } catch (error) {
          toast.error(`Booking cancelled, but credit note for ${invoice.reference} failed: ${errorMessage(error)}`);
        }
      }
      if (creditNotes.length) {
        await updateBooking.mutateAsync({
          id: b.recordId,
          input: {
            extra: {
              ...b.extra,
              cancellation: { ...cancellation, creditNotes },
              cancellationReason: reason.trim(),
              cancellationEffectiveDate: effectiveDate,
              cancellationCharges: chargeValue,
              refundAmount: refundValue,
            },
          },
        });
      }
      toast.success(
        creditNotes.length
          ? `Booking cancelled · credit note ${creditNotes.map((note) => note.reference).join(", ")} created`
          : "Booking cancelled",
      );
      onOpenChange(false);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>Cancel Booking — {b.id}</SheetTitle>
        </SheetHeader>
        <div className="mt-4 grid gap-3">
          {policyText && (
            <div className="rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
              Cancellation policy: {policyText}
            </div>
          )}
          <Lbl label="Cancellation reason *">
            <textarea
              className={inputCls + " min-h-[70px]"}
              placeholder="Why is the booking being cancelled?"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </Lbl>
          <div className="grid gap-3 sm:grid-cols-2">
            <Lbl label="Effective date">
              <input type="date" className={inputCls} value={effectiveDate} onChange={(e) => setEffectiveDate(e.target.value)} />
            </Lbl>
            <Lbl label="Cancellation charges (INR)">
              <input
                type="number"
                min={0}
                className={inputCls}
                value={charges}
                onChange={(e) => {
                  const next = e.target.value;
                  setCharges(next);
                  setRefund(String(Math.max(0, b.paid - (Number(next) || 0))));
                }}
              />
            </Lbl>
            <Lbl label="Refund amount (INR)">
              <input type="number" min={0} className={inputCls} value={refund} onChange={(e) => setRefund(e.target.value)} />
            </Lbl>
          </div>
          <div className="rounded-lg bg-muted/40 p-3 text-xs text-muted-foreground">
            Booking value {inr(b.pkg)} · Received {inr(b.paid)}
            {linkedInvoices.length > 0 && (
              <p className="mt-1 font-medium text-foreground">
                Tax invoice {linkedInvoices.map((invoice) => invoice.reference).join(", ")} issued — a credit note will be created on cancellation.
              </p>
            )}
          </div>
        </div>
        <div className="sticky bottom-0 mt-5 flex justify-end gap-2 border-t bg-card pt-3">
          <Button variant="outline" disabled={saving} onClick={() => onOpenChange(false)}>Keep Booking</Button>
          <Button variant="destructive" disabled={saving} onClick={() => void save()}>
            {saving ? "Cancelling…" : "Cancel Booking"}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function OverviewTransit({
  b,
  guests,
  onSaveTravellers,
  onOpenVendors,
}: {
  b: Booking;
  guests: TravellerRow[];
  onSaveTravellers: (next: TravellerRow[]) => Promise<void>;
  onOpenVendors: () => void;
}) {
  const vendorRows = payablesFor(b);
  const hotelRow = vendorRows.find((row) => row.category === "Hotel");
  const transportRow = vendorRows.find((row) => row.category === "Transport & Driver");
  const activityRow = vendorRows.find(
    (row) => row.category === "Activities" || row.category === "Guide",
  );
  const hotelName =
    String(b.extra["hotel"] ?? "").trim() || hotelRow?.details || hotelRow?.vendor || "";
  const hotelVendor =
    String(b.extra["hotelVendor"] ?? "").trim() || (hotelRow?.vendor !== hotelName ? hotelRow?.vendor : "") || "";
  const transportVendor =
    String(b.extra["transportVendor"] ?? "").trim() || transportRow?.vendor || "";
  const driverName = b.driver && b.driver !== "-" ? b.driver : transportRow?.contact || "";
  const driverPhone =
    String(b.extra["driverPhone"] ?? "").trim() || transportRow?.phone || "";
  const vehicle = b.vehicle && b.vehicle !== "-" ? b.vehicle : "";
  const activityVendor =
    String(b.extra["activityVendor"] ?? "").trim() || activityRow?.vendor || "";
  const guideName = String(b.extra["guide"] ?? "").trim() || activityRow?.contact || "";

  return (
    <div className="space-y-4">
      {/* Assigned staff bar */}
      <div className="flex items-center justify-between gap-3 rounded-[14px] border border-primary/20 bg-primary/5 px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="grid h-8 w-8 place-items-center rounded-full bg-primary/15">
            <Users className="h-4 w-4 text-primary" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-primary/70">Assigned Operations Staff / Executive</p>
            <p className="text-[13px] font-semibold text-foreground">{b.ops}
              {b.email && <span className="ml-2 text-[11px] font-normal text-muted-foreground">({b.email})</span>}
            </p>
          </div>
        </div>
        <Button size="sm" variant="outline">Reassign</Button>
      </div>

      {/* Vendor assignment summary */}
      <div className="rounded-[14px] border border-border/60 bg-card p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Vendor Assignments
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Hotel, driver and local guide assigned to this booking.
            </p>
          </div>
          <Button size="sm" variant="outline" onClick={onOpenVendors}>
            <Pencil className="h-3.5 w-3.5" />
            Manage vendors
          </Button>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-[12px] border border-border/50 bg-muted/25 p-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-primary">Hotel</p>
            <p className="mt-1 text-[13px] font-semibold">{hotelName || "Not assigned"}</p>
            {hotelVendor && (
              <p className="mt-0.5 text-[11px] text-muted-foreground">Vendor: {hotelVendor}</p>
            )}
            {hotelRow && (
              <div className="mt-1.5">
                <StatusPill v={hotelRow.confirmation} />
              </div>
            )}
          </div>
          <div className="rounded-[12px] border border-border/50 bg-muted/25 p-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              Transport & Driver
            </p>
            <p className="mt-1 text-[13px] font-semibold">
              {transportVendor || driverName || vehicle || "Not assigned"}
            </p>
            {driverName && (
              <p className="mt-0.5 text-[11px] text-muted-foreground">Driver: {driverName}</p>
            )}
            {driverPhone && (
              <p className="text-[11px] text-muted-foreground">Phone: {driverPhone}</p>
            )}
            {vehicle && (
              <p className="text-[11px] text-muted-foreground">Vehicle: {vehicle}</p>
            )}
            {transportRow && (
              <div className="mt-1.5">
                <StatusPill v={transportRow.confirmation} />
              </div>
            )}
          </div>
          <div className="rounded-[12px] border border-border/50 bg-muted/25 p-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
              Activities & Guide
            </p>
            <p className="mt-1 text-[13px] font-semibold">
              {activityVendor || guideName || "Not assigned"}
            </p>
            {guideName && activityVendor && (
              <p className="mt-0.5 text-[11px] text-muted-foreground">Guide: {guideName}</p>
            )}
            {activityRow && (
              <div className="mt-1.5">
                <StatusPill v={activityRow.confirmation} />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Customer Contact + Tour Pax side-by-side */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-[14px] border border-border/60 bg-card p-4">
          <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Customer Contact</p>
          <div className="space-y-2 text-sm">
            {[
              { label: "Full Name:", value: b.customer },
              { label: "Phone:", value: b.phone || "—" },
              { label: "Email:", value: b.email || "—" },
            ].map((row) => (
              <div key={row.label} className="flex gap-3">
                <span className="w-20 shrink-0 text-muted-foreground text-[12px]">{row.label}</span>
                <span className="font-medium text-foreground text-[12px] truncate">{row.value}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-[14px] border border-border/60 bg-card p-4">
          <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Tour Pax & Duration</p>
          <div className="space-y-2 text-sm">
            {[
              { label: "Destination:", value: b.dest },
              { label: "Travelers:", value: `${b.guests} Adults` },
              { label: "Trip Duration:", value: `${b.days > 0 ? b.days - 1 : "—"} Night${b.days - 1 !== 1 ? "s" : ""} / ${b.days} Days` },
            ].map((row) => (
              <div key={row.label} className="flex gap-3">
                <span className="w-24 shrink-0 text-muted-foreground text-[12px]">{row.label}</span>
                <span className="font-medium text-foreground text-[12px]">{row.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Arrival + Departure Transit side-by-side */}
      <div className="grid gap-4 sm:grid-cols-2">
        {/* Arrival */}
        <div className="rounded-[14px] border border-border/60 bg-card p-4">
          <div className="mb-3 flex items-center gap-2">
            <Plane className="h-4 w-4 text-primary" />
            <p className="text-[12px] font-bold uppercase tracking-wider text-primary">Arrival Transit</p>
          </div>
          <div className="space-y-2.5 text-[12px]">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Date & Time:</span>
              <span className="font-semibold">{b.start}{b.arrivalTime && b.arrivalTime !== "—" ? ` @ ${b.arrivalTime}` : ""}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Hub / Station:</span>
              <span className="font-semibold text-right max-w-[160px] truncate" title={b.arrivalPrec && b.arrivalPrec !== "—" ? b.arrivalPrec : b.arrival || "Not entered"}>
                {b.arrivalPrec && b.arrivalPrec !== "—" ? b.arrivalPrec : b.arrival || "Not entered"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Flight / Train #:</span>
              <span className="font-semibold font-mono">{String(b.extra["pnr"] ?? b.arrival ?? "—")}</span>
            </div>
          </div>
        </div>
        {/* Departure */}
        <div className="rounded-[14px] border border-border/60 bg-card p-4">
          <div className="mb-3 flex items-center gap-2">
            <Plane className="h-4 w-4 rotate-180 text-violet-500" />
            <p className="text-[12px] font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">Departure Transit</p>
          </div>
          <div className="space-y-2.5 text-[12px]">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Date & Time:</span>
              <span className="font-semibold">{b.end}{b.dropTime && b.dropTime !== "—" ? ` @ ${b.dropTime}` : ""}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Hub / Station:</span>
              <span className="font-semibold text-right max-w-[160px] truncate" title={b.dropPrec && b.dropPrec !== "—" ? b.dropPrec : b.returnTrain || "Not entered"}>
                {b.dropPrec && b.dropPrec !== "—" ? b.dropPrec : b.returnTrain || "Not entered"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Flight / Train #:</span>
              <span className="font-semibold font-mono">{b.returnTrain && b.returnTrain !== "—" ? b.returnTrain : "—"}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Travellers list */}
      <div className="rounded-[14px] border border-border/60 bg-card p-4">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-[12px] font-bold uppercase tracking-wider text-muted-foreground">Travellers ({guests.length})</p>
          <TravellersDialog travellers={guests} onSave={onSaveTravellers} />
        </div>
        <div className="space-y-2">
          {guests.map((g, index) => (
            <div key={`${g.name}-${index}`} className="flex items-center gap-3 rounded-[12px] border border-border/50 bg-muted/30 px-3 py-2.5">
              <Avatar name={g.name} size={28} tone="blue" />
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-semibold truncate">{g.name}</p>
                <p className="text-[11px] text-muted-foreground">
                  {g.type}{g.age ? ` · Age ${g.age}` : ""}{g.passport ? ` · ${g.passport}` : ""}
                </p>
              </div>
              {index === 0 && <span className="rounded-full bg-success/15 px-2 py-0.5 text-[10px] font-bold text-success">Lead Guest</span>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function DayWise({ b, onEditVoucher }: { b: Booking; onEditVoucher: () => void }) {
  const days = daysFor(b);
  const updateBooking = useUpdateRecord("bookings");
  const [openDay, setOpenDay] = useState<number | null>(days.length > 0 ? 1 : null);
  const [editingDay, setEditingDay] = useState<number | null>(null);
  const [dayDraft, setDayDraft] = useState({
    hotel: "",
    transport: "",
    guide: "",
    activities: "",
  });
  const [done, setDone] = useState<Record<string, boolean>>(() =>
    b.extra["dayCompletion"] && typeof b.extra["dayCompletion"] === "object"
      ? (b.extra["dayCompletion"] as Record<string, boolean>)
      : {},
  );
  const startEditDay = (d: Day) => {
    setEditingDay(d.n);
    setDayDraft({
      hotel: d.hotel === "Not assigned" ? "" : d.hotel,
      transport: d.transport === "Not assigned" ? "" : d.transport,
      guide: d.guide === "Not assigned" ? "" : d.guide,
      activities: d.activities,
    });
  };
  const saveDay = async (d: Day) => {
    if (!b.recordId) {
      toast.error("Save the booking before assigning hotel or driver");
      return;
    }
    const nextDays = days.map((item) => ({
      n: item.n,
      id: item.n,
      date: item.date,
      title: item.title,
      hotel: item.n === d.n ? dayDraft.hotel.trim() || "Not assigned" : item.hotel,
      transport: item.n === d.n ? dayDraft.transport.trim() || "Not assigned" : item.transport,
      guide: item.n === d.n ? dayDraft.guide.trim() || "Not assigned" : item.guide,
      activities: item.n === d.n ? dayDraft.activities.trim() : item.activities,
      vendor: item.vendor,
      status: item.status,
      tasks: item.tasks,
    }));
    try {
      await updateBooking.mutateAsync({
        id: b.recordId,
        input: { extra: { ...b.extra, itineraryDays: nextDays } },
      });
      setEditingDay(null);
      toast.success(`Day ${d.n} hotel / driver assignment saved`);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };
  const mark = async (key: string, label: string) => {
    if (!b.recordId) { toast.error("Save the booking before updating trip progress"); return; }
    const next = { ...done, [key]: !done[key] };
    try {
      await updateBooking.mutateAsync({ id: b.recordId, input: { extra: { ...b.extra, dayCompletion: next } } });
      setDone(next);
      toast.success(`${label} ${next[key] ? "completed" : "reopened"}`);
    } catch (error) { toast.error(errorMessage(error)); }
  };

  if (!days.length) {
    return (
      <div className="rounded-[16px] border border-dashed border-border p-8 text-center">
        <CalendarCheck className="mx-auto mb-2 h-8 w-8 text-muted-foreground/40" />
        <p className="text-sm text-muted-foreground">No day-wise operations found for this booking.</p>
        <p className="mt-1 text-xs text-muted-foreground">Add valid travel dates to generate the day sheet.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="mb-1">
        <p className="text-[13px] font-bold text-foreground">Day-Wise Movement, Hotel & Cab Operations ({days.length} Days)</p>
        <p className="text-[11px] text-muted-foreground">Operational briefing for hotel stays, meal plans, driver dispatches, and transit movements.</p>
      </div>

      {days.map((d) => {
        const dayKey = `day-${d.n}`;
        const isOpen = openDay === d.n;
        const isDayDone = !!done[dayKey];

        return (
          <div key={d.n} className="rounded-[16px] border border-border/60 bg-card overflow-hidden">
            {/* Day header */}
            <button
              onClick={() => setOpenDay(isOpen ? null : d.n)}
              className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-muted/30 transition-colors"
            >
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-primary/10 text-[13px] font-black text-primary">
                D{d.n}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[13px] font-bold text-foreground">
                    {d.title} ({d.date})
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                  {d.hotel && d.hotel !== "Not assigned" && (
                    <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                      <BedDouble className="h-3 w-3" />{d.hotel}
                    </span>
                  )}
                  {d.transport && d.transport !== "Not assigned" && (
                    <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                      <span>·</span><Bus className="h-3 w-3" />{d.transport}
                    </span>
                  )}
                  {d.activities && (
                    <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                      <span>·</span><Ticket className="h-3 w-3" />{d.activities}
                    </span>
                  )}
                </div>
              </div>
              {isDayDone
                ? <span className="rounded-full bg-success/15 px-2 py-0.5 text-[10px] font-bold text-success">Completed</span>
                : <StatusPill v={d.status} />
              }
              <ChevronDown className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${isOpen ? "rotate-180" : ""}`} />
            </button>

            {isOpen && (
              <div className="border-t border-border/50 px-4 pb-4 pt-3 space-y-3">
                <div className="flex justify-end">
                  {editingDay === d.n ? (
                    <div className="flex items-center gap-2">
                      <Button size="sm" variant="ghost" onClick={() => setEditingDay(null)}>
                        Cancel
                      </Button>
                      <Button
                        size="sm"
                        disabled={updateBooking.isPending}
                        onClick={() => void saveDay(d)}
                      >
                        <Save className="h-3.5 w-3.5" />
                        Save day assignment
                      </Button>
                    </div>
                  ) : (
                    <Button size="sm" variant="outline" onClick={() => startEditDay(d)}>
                      <Pencil className="h-3.5 w-3.5" />
                      Assign hotel & driver
                    </Button>
                  )}
                </div>

                {editingDay === d.n && (
                  <div className="grid gap-2 rounded-[12px] border border-border/60 bg-muted/30 p-3 sm:grid-cols-2">
                    <Lbl label="Hotel property (this day)">
                      <input
                        className={inputCls}
                        placeholder="e.g. Hotel Sunrise, 4-star, MAP"
                        value={dayDraft.hotel}
                        onChange={(event) =>
                          setDayDraft((current) => ({ ...current, hotel: event.target.value }))
                        }
                      />
                    </Lbl>
                    <Lbl label="Vehicle / cab / route">
                      <input
                        className={inputCls}
                        placeholder="e.g. Innova, MH-01-AB-1234, Airport pickup"
                        value={dayDraft.transport}
                        onChange={(event) =>
                          setDayDraft((current) => ({ ...current, transport: event.target.value }))
                        }
                      />
                    </Lbl>
                    <Lbl label="Driver / guide name & phone">
                      <input
                        className={inputCls}
                        placeholder="e.g. Ravi Kumar · 98765 43210"
                        value={dayDraft.guide}
                        onChange={(event) =>
                          setDayDraft((current) => ({ ...current, guide: event.target.value }))
                        }
                      />
                    </Lbl>
                    <Lbl label="Activities / sightseeing">
                      <input
                        className={inputCls}
                        placeholder="e.g. Sightseeing, tickets"
                        value={dayDraft.activities}
                        onChange={(event) =>
                          setDayDraft((current) => ({ ...current, activities: event.target.value }))
                        }
                      />
                    </Lbl>
                  </div>
                )}

                {/* Day sightseeing plan */}
                {d.activities && (
                  <div className="rounded-[12px] bg-muted/40 px-3 py-2.5">
                    <p className="text-[11px] text-muted-foreground">Day Itinerary & Sightseeing Plan:</p>
                    <p className="text-[12px] font-medium text-foreground mt-0.5">{d.activities}</p>
                  </div>
                )}

                {/* Hotel Stay & Accommodation */}
                {d.hotel && d.hotel !== "Not assigned" && (
                  <div className="rounded-[14px] border border-border/60 bg-card overflow-hidden">
                    <div className="flex items-center justify-between gap-2 border-b border-border/40 bg-muted/20 px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        <BedDouble className="h-3.5 w-3.5 text-primary" />
                        <p className="text-[11px] font-bold uppercase tracking-wider text-primary">Hotel Stay & Accommodation</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Button size="sm" variant="outline" className="h-6 px-2 text-[10px] gap-1" onClick={onEditVoucher}>
                          <FileText className="h-3 w-3" /> View / Edit Voucher
                        </Button>
                        <button className="grid h-6 w-6 place-items-center rounded border border-border/60 bg-card text-muted-foreground hover:bg-accent">
                          <Download className="h-3 w-3" />
                        </button>
                        <button className="grid h-6 w-6 place-items-center rounded border border-border/60 bg-card text-muted-foreground hover:bg-accent">
                          <Copy className="h-3 w-3" />
                        </button>
                        <button
                          disabled={!b.phone}
                          className="grid h-6 w-6 place-items-center rounded border border-border/60 bg-card text-success hover:bg-success/10 disabled:opacity-40"
                          onClick={() => askWhatsApp({ name: b.customer, phone: b.phone, message: `Hotel: ${d.hotel} for ${b.dest} tour.` }, document.body)}
                        >
                          <Share2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-x-6 gap-y-2 px-4 py-3 text-[12px] sm:grid-cols-4">
                      <div>
                        <p className="text-muted-foreground text-[10px]">Hotel Property</p>
                        <p className="font-semibold mt-0.5">{d.hotel}</p>
                        <span className="inline-flex items-center rounded-full bg-info-soft px-1.5 py-0.5 text-[9px] font-bold text-primary mt-1">
                          Day {d.n} - Day {Math.min(d.n + 1, days.length)} ({Math.min(2, days.length - d.n)} Night{Math.min(2, days.length - d.n) !== 1 ? "s" : ""})
                        </span>
                      </div>
                      <div>
                        <p className="text-muted-foreground text-[10px]">Stay Dates</p>
                        <p className="font-medium mt-0.5">Check-in: {b.startISO}</p>
                        <p className="font-medium">Check-out: {b.endISO ?? b.startISO}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground text-[10px]">Room & Count</p>
                        <p className="font-medium mt-0.5">Normal ({Math.ceil(b.guests / 2)} Room{Math.ceil(b.guests / 2) !== 1 ? "s" : ""})</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground text-[10px]">Meal Plan</p>
                        <span className="inline-flex items-center rounded-full bg-info-soft px-2 py-0.5 text-[10px] font-bold text-primary mt-0.5">CP</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Transport & Driver Dispatch */}
                {d.transport && d.transport !== "Not assigned" && (
                  <div className="rounded-[14px] border border-border/60 bg-card overflow-hidden">
                    <div className="flex items-center gap-2 border-b border-border/40 bg-muted/20 px-4 py-2.5">
                      <Bus className="h-3.5 w-3.5 text-amber-600" />
                      <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">Transport & Driver Dispatch</p>
                    </div>
                    <div className="grid grid-cols-2 gap-x-6 gap-y-2 px-4 py-3 text-[12px] sm:grid-cols-4">
                      <div>
                        <p className="text-muted-foreground text-[10px]">Vehicle Details</p>
                        <p className="font-semibold mt-0.5">{d.transport}</p>
                        {b.vehicle && b.vehicle !== "—" && <p className="text-muted-foreground text-[10px]">Plate: {b.vehicle}</p>}
                      </div>
                      <div>
                        <p className="text-muted-foreground text-[10px]">Driver Contact</p>
                        <p className="font-medium mt-0.5">{b.driver && b.driver !== "—" ? b.driver : d.guide !== "Not assigned" ? d.guide : "TBD"}</p>
                        {b.phone && <p className="text-primary text-[10px]">{b.phone}</p>}
                      </div>
                      <div>
                        <p className="text-muted-foreground text-[10px]">Pickup & Reporting</p>
                        <p className="font-medium mt-0.5">{b.arrivalTime && b.arrivalTime !== "—" ? b.arrivalTime : "09:00"}</p>
                        <p className="text-muted-foreground text-[10px]">Airport / Station</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground text-[10px]">Duty Slip / Cost</p>
                        <p className="font-semibold mt-0.5 text-primary">DS-{String(d.n).padStart(2, "0")}</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Activity & Sightseeing Pass */}
                {d.activities && (
                  <div className="rounded-[14px] border border-border/60 bg-card overflow-hidden">
                    <div className="flex items-center gap-2 border-b border-border/40 bg-muted/20 px-4 py-2.5">
                      <Ticket className="h-3.5 w-3.5 text-violet-600" />
                      <p className="text-[11px] font-bold uppercase tracking-wider text-violet-700 dark:text-violet-400">Activity & Sightseeing Pass</p>
                    </div>
                    <div className="grid grid-cols-3 gap-x-6 gap-y-2 px-4 py-3 text-[12px]">
                      <div>
                        <p className="text-muted-foreground text-[10px]">Activity</p>
                        <p className="font-semibold mt-0.5">{d.activities}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground text-[10px]">Vendor / Guide</p>
                        <p className="font-medium mt-0.5">{d.guide !== "Not assigned" ? d.guide : d.vendor !== "Not assigned" ? d.vendor : "TBD"}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground text-[10px]">Ticket Cost</p>
                        <p className="font-semibold mt-0.5 text-primary">—</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Day tasks */}
                {d.tasks.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Day Tasks</p>
                    {d.tasks.map((t, ti) => {
                      const taskKey = `${dayKey}-t${ti}`;
                      const isTDone = !!done[taskKey];
                      return (
                        <button
                          key={t}
                          onClick={() => void mark(taskKey, t)}
                          className="flex w-full items-center gap-2.5 rounded-[10px] border border-border/50 px-3 py-2 text-left text-sm hover:bg-muted/40 transition-colors"
                        >
                          {isTDone
                            ? <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                            : <Circle className="h-4 w-4 shrink-0 text-muted-foreground" />
                          }
                          <span className={isTDone ? "text-muted-foreground line-through text-[12px]" : "text-[12px]"}>{t}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="flex justify-end pt-1">
                  <Button
                    size="sm"
                    variant={isDayDone ? "outline" : "default"}
                    disabled={updateBooking.isPending}
                    onClick={() => void mark(dayKey, `Day ${d.n}`)}
                  >
                    {isDayDone ? "Reopen Day" : "Mark Day Complete"}
                  </Button>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function VendorsTab({ b }: { b: Booking }) {
  const updateBooking = useUpdateRecord("bookings");
  const [vendors, setVendors] = useState<Payable[]>(() => payablesFor(b));
  const [category, setCategory] = useState<VendorCategory>("Hotel");
  const [vendor, setVendor] = useState("");
  const [contact, setContact] = useState("");
  const [phone, setPhone] = useState("");
  const [details, setDetails] = useState("");
  const [amount, setAmount] = useState("");
  const [payingId, setPayingId] = useState<number | null>(null);
  const [payAmount, setPayAmount] = useState("");
  // Keep the freshest extra locally so two quick edits (for example add a
  // hotel then mark it confirmed) never overwrite each other while the list
  // query is still refetching.
  const latestExtra = useRef<Record<string, unknown>>(b.extra);
  useEffect(() => {
    latestExtra.current = b.extra;
  }, [b]);

  const persist = async (
    next: Payable[],
    message: string,
    extraPatch: Record<string, unknown> = {},
  ) => {
    if (!b.recordId) {
      toast.error("Save the booking before editing supplier costs");
      return false;
    }
    const nextExtra = {
      ...latestExtra.current,
      ...extraPatch,
      vendorPayables: next.map((p) => ({
        id: p.id,
        vendor: p.vendor,
        service: p.service,
        category: p.category,
        contact: p.contact,
        phone: p.phone,
        details: p.details,
        amount: p.amount,
        paid: p.paid,
        confirmation: p.confirmation,
      })),
    };
    try {
      await updateBooking.mutateAsync({
        id: b.recordId,
        input: { extra: nextExtra },
      });
      latestExtra.current = nextExtra;
      setVendors(next);
      toast.success(message);
      return true;
    } catch (error) {
      toast.error(errorMessage(error));
      return false;
    }
  };

  const addVendor = async () => {
    const name = vendor.trim();
    const parsed = Number(amount);
    if (!name || !Number.isFinite(parsed) || parsed <= 0) {
      toast.error("Enter a supplier name and a cost greater than zero");
      return;
    }
    const nextId = Math.max(0, ...vendors.map((v) => v.id)) + 1;
    const detailText = details.trim();
    const contactText = contact.trim();
    const phoneText = phone.trim();
    const next: Payable[] = [
      ...vendors,
      {
        id: nextId,
        vendor: name,
        service: detailText || `${category} service`,
        category,
        contact: contactText,
        phone: phoneText,
        details: detailText,
        amount: parsed,
        paid: 0,
        balance: parsed,
        confirmation: "Pending confirmation",
      },
    ];
    // Mirror the assigned vendor on the booking so Overview & Day-wise Ops
    // show the chosen hotel, driver and guide immediately.
    const extraPatch: Record<string, unknown> = {};
    if (category === "Hotel") {
      extraPatch["hotel"] = detailText || name;
      extraPatch["hotelVendor"] = name;
    } else if (category === "Transport & Driver") {
      extraPatch["transportVendor"] = name;
      if (contactText) extraPatch["driver"] = contactText;
      if (phoneText) extraPatch["driverPhone"] = phoneText;
      if (detailText) extraPatch["vehicle"] = detailText;
    } else if (category === "Guide" || category === "Activities") {
      extraPatch["activityVendor"] = name;
      if (contactText) extraPatch["guide"] = contactText;
      if (phoneText) extraPatch["guidePhone"] = phoneText;
    }
    if (await persist(next, `${name} added to supplier costs`, extraPatch)) {
      setVendor("");
      setContact("");
      setPhone("");
      setDetails("");
      setAmount("");
    }
  };

  const setConfirmation = (id: number, confirmation: string) => {
    const next = vendors.map((v) => (v.id === id ? { ...v, confirmation } : v));
    void persist(next, `Supplier marked ${confirmation.toLowerCase()}`);
  };

  const removeVendor = (id: number) => {
    void persist(
      vendors.filter((v) => v.id !== id),
      "Supplier cost removed",
    );
  };

  const recordPay = (id: number) => {
    const target = vendors.find((v) => v.id === id);
    const parsed = Number(payAmount);
    if (!target || !Number.isFinite(parsed) || parsed <= 0 || parsed > target.balance + 0.01) {
      toast.error("Enter a payment greater than zero and no more than the balance due");
      return;
    }
    const next = vendors.map((v) =>
      v.id === id
        ? { ...v, paid: v.paid + parsed, balance: Math.max(0, v.amount - (v.paid + parsed)) }
        : v,
    );
    void persist(next, "Supplier payment recorded").then((saved) => {
      if (saved) {
        setPayingId(null);
        setPayAmount("");
      }
    });
  };

  const confirmedCount = vendors.filter((v) => v.confirmation === "Confirmed").length;
  const totalCost = vendors.reduce((sum, v) => sum + v.amount, 0);
  const totalPaid = vendors.reduce((sum, v) => sum + v.paid, 0);

  return (
    <div className="space-y-4">
      <Card
        title="Vendor Assignments & Supplier Costs"
        actions={
          <Pill tone={vendors.length > 0 && confirmedCount === vendors.length ? "green" : "orange"}>
            {confirmedCount} of {vendors.length} confirmed
          </Pill>
        }
      >
        <p className="mb-3 text-xs text-muted-foreground">
          Assign the hotel, driver / transport and local guide for this booking. Each entry creates
          a supplier payable; mark it confirmed only after the vendor accepts, and record payouts
          as you pay them.
        </p>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <select
            className={inputCls}
            aria-label="Vendor category"
            value={category}
            onChange={(event) => setCategory(event.target.value as VendorCategory)}
          >
            {VENDOR_CATEGORIES.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          <input
            className={inputCls}
            placeholder="Vendor / supplier name"
            value={vendor}
            onChange={(event) => setVendor(event.target.value)}
          />
          <input
            className={inputCls}
            placeholder={category === "Transport & Driver" ? "Driver name" : "Contact person"}
            value={contact}
            onChange={(event) => setContact(event.target.value)}
          />
          <input
            className={inputCls}
            placeholder="Phone"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
          />
        </div>
        <div className="mt-2 grid gap-2 sm:grid-cols-[2fr_0.8fr_auto]">
          <input
            className={inputCls}
            placeholder={
              category === "Hotel"
                ? "Hotel property, room type, meal plan"
                : category === "Transport & Driver"
                  ? "Vehicle / cab no. / route"
                  : "Service / details"
            }
            value={details}
            onChange={(event) => setDetails(event.target.value)}
          />
          <input
            className={inputCls}
            type="number"
            min="0"
            placeholder="Agreed cost"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
          />
          <Button size="sm" disabled={updateBooking.isPending} onClick={() => void addVendor()}>
            <Plus className="h-3.5 w-3.5" />
            Add vendor
          </Button>
        </div>
        <div className="mt-3 space-y-2">
          {vendors.map((p) => (
            <div key={p.id} className="rounded-[14px] border border-border/70 bg-muted/25 p-3">
              <div className="flex flex-wrap items-center gap-3">
                <Avatar name={p.vendor} size={34} tone="violet" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-medium">{p.vendor}</p>
                    <Pill tone={p.category === "Hotel" ? "blue" : p.category === "Transport & Driver" ? "orange" : "violet"}>
                      {p.category}
                    </Pill>
                  </div>
                  <p className="text-xs text-muted-foreground">{p.details || p.service}</p>
                  {(p.contact || p.phone) && (
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {[p.contact, p.phone].filter(Boolean).join(" · ")}
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold">{inr(p.amount)}</p>
                  <p className="text-xs text-muted-foreground">
                    Paid {inr(p.paid)} · Balance {inr(p.balance)}
                  </p>
                </div>
                <StatusPill v={p.confirmation} />
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {p.confirmation !== "Confirmed" && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={updateBooking.isPending}
                    onClick={() => setConfirmation(p.id, "Confirmed")}
                  >
                    <Check className="h-3.5 w-3.5" />
                    Confirmed
                  </Button>
                )}
                {p.confirmation !== "Pending confirmation" && (
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={updateBooking.isPending}
                    onClick={() => setConfirmation(p.id, "Pending confirmation")}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Pending
                  </Button>
                )}
                {p.confirmation !== "Declined" && (
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={updateBooking.isPending}
                    onClick={() => setConfirmation(p.id, "Declined")}
                  >
                    <X className="h-3.5 w-3.5" />
                    Declined
                  </Button>
                )}
                {p.balance > 0 && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={updateBooking.isPending}
                    onClick={() => {
                      setPayingId(payingId === p.id ? null : p.id);
                      setPayAmount(String(p.balance));
                    }}
                  >
                    <IndianRupee className="h-3.5 w-3.5" />
                    Pay
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  className="ml-auto text-destructive"
                  disabled={updateBooking.isPending}
                  onClick={() => removeVendor(p.id)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
              {payingId === p.id && (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <input
                    className={`${inputCls} max-w-[160px]`}
                    type="number"
                    min="0"
                    max={p.balance}
                    value={payAmount}
                    onChange={(event) => setPayAmount(event.target.value)}
                  />
                  <Button
                    size="sm"
                    disabled={updateBooking.isPending}
                    onClick={() => recordPay(p.id)}
                  >
                    <Save className="h-3.5 w-3.5" />
                    Save payment
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setPayingId(null)}>
                    Cancel
                  </Button>
                </div>
              )}
            </div>
          ))}
          {!vendors.length && (
            <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
              No vendors assigned yet for this booking. Choose Hotel, Transport & Driver, Guide or
              Activities above and add the supplier with its cost to assign it.
            </p>
          )}
        </div>
        {vendors.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-4 border-t pt-3 text-xs text-muted-foreground">
            <span>
              Total cost: <span className="font-semibold text-foreground">{inr(totalCost)}</span>
            </span>
            <span>
              Paid to suppliers:{" "}
              <span className="font-semibold text-foreground">{inr(totalPaid)}</span>
            </span>
            <span>
              Outstanding:{" "}
              <span className="font-semibold text-foreground">
                {inr(Math.max(0, totalCost - totalPaid))}
              </span>
            </span>
          </div>
        )}
      </Card>
    </div>
  );
}

const milestoneCols: ProCol<Milestone>[] = [
  {
    key: "milestone",
    label: "Milestone",
    render: (m) => <span className="font-medium">{m.milestone}</span>,
  },
  {
    key: "due",
    label: "Due Date",
    render: (m) => <span className="text-muted-foreground">{m.due}</span>,
  },
  { key: "amount", label: "Amount", align: "right", render: (m) => inr(m.amount) },
  {
    key: "received",
    label: "Received",
    align: "right",
    render: (m) => <span className="font-medium text-success">{inr(m.received)}</span>,
  },
  { key: "status", label: "Status", render: (m) => <StatusPill v={m.status} /> },
  {
    key: "receipt",
    label: "Receipt",
    render: (m) => (
      <Button
        size="sm"
        variant="ghost"
        disabled={!m.paymentId}
        onClick={(event) => {
          event.stopPropagation();
          if (m.paymentId)
            void api
              .download(`/payments/${m.paymentId}/receipt`, `${m.milestone}.pdf`)
              .catch((error: unknown) => toast.error(errorMessage(error)));
        }}
      >
        <Download className="h-3.5 w-3.5" />
      </Button>
    ),
  },
];

const payableCols: ProCol<Payable>[] = [
  { key: "vendor", label: "Vendor" },
  {
    key: "service",
    label: "Service",
    render: (p) => <span className="text-muted-foreground">{p.service}</span>,
  },
  {
    key: "confirmation",
    label: "Supplier",
    render: (p) => <StatusPill v={p.confirmation} />,
  },
  { key: "amount", label: "Amount", align: "right", render: (p) => inr(p.amount) },
  {
    key: "paid",
    label: "Paid",
    align: "right",
    render: (p) => <span className="font-medium text-success">{inr(p.paid)}</span>,
  },
  {
    key: "balance",
    label: "Balance",
    align: "right",
    render: (p) => <span className="font-medium text-destructive">{inr(p.balance)}</span>,
  },
];

function Payments({ b }: { b: Booking }) {
  const ledger = usePaymentLedger("bookings", b.recordId ? b.id : undefined);
  const recordPayment = useRecordPayment();
  const [paySubTab, setPaySubTab] = useState<"collections" | "payables">("collections");
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("Bank transfer");
  const [referenceNo, setReferenceNo] = useState("");
  const [paidOn, setPaidOn] = useState(new Date().toISOString().slice(0, 10));
  const saving = recordPayment.isPending;

  const payments = ledger.data?.items ?? [];
  const totalReceived =
    ledger.data?.totals?.received ??
    payments
      .filter((p) => p.status === "paid" || p.status === "recorded")
      .reduce((s, p) => s + p.amount, 0);

  const payables = payablesFor(b);
  const milestones: Milestone[] = payments.map((payment, index) => ({
    id: index + 1,
    paymentId: payment.id,
    milestone: payment.receiptNo || payment.referenceNo || `Payment ${index + 1}`,
    due: payment.paidOn,
    amount: payment.amount,
    received: payment.amount,
    status: payment.status === "paid" || payment.status === "recorded" ? "Received" : payment.status,
  }));

  const totalVendorCost = payables.reduce((s, p) => s + p.amount, 0);
  const totalVendorPaid = payables.reduce((s, p) => s + p.paid, 0);
  const grossProfit = totalReceived - totalVendorCost;
  const profitMargin = b.pkg > 0 ? (grossProfit / b.pkg) * 100 : 0;
  const pendingDue = Math.max(0, b.pkg - totalReceived);

  return (
    <div className="space-y-4">
      {/* 5 stat pills */}
      <div className="grid grid-cols-5 gap-2">
        {[
          { label: "Selling Price", value: inr(b.pkg), color: "text-foreground" },
          { label: "Received", value: inr(totalReceived), color: "text-success" },
          { label: "Pending Due", value: inr(pendingDue), color: pendingDue > 0 ? "text-destructive" : "text-success" },
          { label: "Vendor Cost", value: inr(totalVendorCost), color: "text-warning" },
          { label: "Gross Profit", value: inr(grossProfit), color: grossProfit > 0 ? "text-success" : "text-destructive" },
        ].map((s) => (
          <div key={s.label} className="rounded-[14px] border border-border/60 bg-card px-3 py-3">
            <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">{s.label}</p>
            <p className={`mt-1 text-[14px] font-black leading-tight ${s.color}`}>{s.value}</p>
            {s.label === "Gross Profit" && (
              <p className="text-[10px] text-muted-foreground">{profitMargin.toFixed(1)}% margin</p>
            )}
          </div>
        ))}
      </div>

      {/* Sub-tab switcher */}
      <div className="flex gap-1 rounded-[12px] bg-muted/50 p-1">
        <button
          onClick={() => setPaySubTab("collections")}
          className={`flex-1 rounded-[9px] px-3 py-2 text-[12px] font-semibold transition-all ${paySubTab === "collections" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
        >
          Customer Collections & Milestones ({milestones.length})
        </button>
        <button
          onClick={() => setPaySubTab("payables")}
          className={`flex-1 rounded-[9px] px-3 py-2 text-[12px] font-semibold transition-all ${paySubTab === "payables" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
        >
          Vendor Payables & Purchase Ledger ({payables.length})
        </button>
      </div>

      {/* Customer Collections */}
      {paySubTab === "collections" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[13px] font-bold text-foreground flex items-center gap-2">
                <Receipt className="h-4 w-4 text-primary" />
                Customer Payment Schedule & Milestones ({milestones.length})
              </p>
              <p className="text-[11px] text-muted-foreground">Installment collection stages, receipts, and WhatsApp reminder triggers</p>
            </div>
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5"
              disabled={!b.recordId || b.status === "Cancelled" || saving}
              onClick={() => { setAmount(String(Math.max(0, b.pkg - totalReceived))); setPaymentOpen(true); }}
            >
              <Plus className="h-3.5 w-3.5" />
              Add Milestone
            </Button>
          </div>

          {milestones.length === 0 && (
            <div className="rounded-[14px] border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
              No customer payments recorded yet.
            </div>
          )}

          {milestones.map((m) => {
            const isPaid = m.status === "Received" || m.status === "paid";
            const isOverdue = !isPaid && new Date(m.due) < new Date();
            return (
              <div key={m.id} className="rounded-[14px] border border-border/60 bg-card px-4 py-3.5">
                <div className="flex items-start gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[13px] font-bold text-foreground">{m.milestone}</p>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${isPaid ? "bg-success/15 text-success" : isOverdue ? "bg-destructive/10 text-destructive" : "bg-warning/15 text-warning"}`}>
                        {isPaid ? "PAID" : isOverdue ? "OVERDUE" : "PENDING"}
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      Due {m.due}{isPaid ? ` · Paid on ${m.due}` : ""}
                    </p>
                    <div className="flex items-center gap-1 mt-1">
                      <span className="text-[10px] text-muted-foreground">Automated WhatsApp:</span>
                      <span className="text-[10px] font-semibold text-success">Active ✓</span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[15px] font-black text-foreground">{inr(m.amount)}</p>
                    {isPaid ? (
                      <div className="flex items-center gap-1 justify-end mt-1">
                        <span className="text-[10px] text-success font-semibold">Fully Settled ✓</span>
                        <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 mt-1">
                        {isOverdue && <span className="text-[10px] text-destructive font-semibold">Due: {inr(m.amount)}</span>}
                        <Button size="sm" className="h-7 px-3 text-[11px]"
                          disabled={!b.recordId || saving}
                          onClick={() => { setAmount(String(m.amount)); setPaymentOpen(true); }}
                        >
                          Collect
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {/* Totals footer */}
          {milestones.length > 0 && (
            <div className="flex items-center justify-between rounded-[12px] border border-border/60 bg-muted/30 px-4 py-2.5">
              <span className="text-[12px] text-muted-foreground">Installments Total: <span className="font-bold text-foreground">{inr(milestones.reduce((s, m) => s + m.amount, 0))}</span></span>
              {milestones.reduce((s, m) => s + m.amount, 0) >= b.pkg && (
                <span className="text-[11px] text-success font-semibold">✓ Matches Selling Price ({inr(b.pkg)})</span>
              )}
            </div>
          )}

          {/* WhatsApp reminders note */}
          <div className="rounded-[12px] border border-border/50 bg-muted/20 px-4 py-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Automated WhatsApp Payment Reminders</p>
            <p className="text-[11px] text-muted-foreground">Reminders auto-fire 3 days before each milestone due date and on the due date if unpaid.</p>
          </div>
        </div>
      )}

      {/* Vendor Payables */}
      {paySubTab === "payables" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[13px] font-bold text-foreground flex items-center gap-2">
                <Wallet className="h-4 w-4 text-warning" />
                Vendor Payables & Purchase Ledger ({payables.length})
              </p>
              <p className="text-[11px] text-muted-foreground">Track agreed costs, vendor reference #s, and payout logs to hotels & cab operators</p>
            </div>
            <Button size="sm" variant="outline" className="gap-1.5">
              <Plus className="h-3.5 w-3.5" /> Add Vendor Payable
            </Button>
          </div>

          {payables.length === 0 && (
            <div className="rounded-[14px] border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
              No vendor payables recorded yet.
            </div>
          )}

          {payables.map((p) => {
            const isSettled = p.balance <= 0;
            return (
              <div key={p.id} className="rounded-[14px] border border-border/60 bg-card px-4 py-3.5">
                <div className="flex items-start gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[13px] font-bold text-foreground">{p.vendor}</p>
                      <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold text-muted-foreground uppercase">
                        {p.service.split(" ")[0]}
                      </span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${isSettled ? "bg-success/15 text-success" : "bg-warning/15 text-warning"}`}>
                        {isSettled ? "SETTLED" : "PENDING"}
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-0.5">· {p.service}</p>
                    <button className="mt-1 text-[10px] font-medium text-primary hover:underline">
                      View {p.paid > 0 ? "1" : "0"} Payout Log ↓
                    </button>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[12px] text-muted-foreground">Agreed: <span className="font-bold text-foreground">{inr(p.amount)}</span></p>
                    {isSettled ? (
                      <p className="text-[11px] text-success font-semibold mt-0.5">Fully Settled ✓</p>
                    ) : (
                      <div className="mt-1 flex items-center gap-2 justify-end">
                        <span className="text-[11px] text-destructive font-semibold">Due: {inr(p.balance)}</span>
                        <Button size="sm" variant="outline" className="h-7 px-2.5 text-[11px]">Record Payout</Button>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col gap-1">
                    <button className="grid h-6 w-6 place-items-center rounded border border-border/60 text-muted-foreground hover:bg-accent">
                      <Pencil className="h-3 w-3" />
                    </button>
                    <button className="grid h-6 w-6 place-items-center rounded border border-destructive/30 text-destructive hover:bg-destructive/10">
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}

          {payables.length > 0 && (
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: "Total Agreed", value: inr(payables.reduce((s, p) => s + p.amount, 0)), color: "text-foreground" },
                { label: "Total Paid Out", value: inr(totalVendorPaid), color: "text-success" },
                { label: "Outstanding", value: inr(Math.max(0, totalVendorCost - totalVendorPaid)), color: "text-destructive" },
              ].map((s) => (
                <div key={s.label} className="rounded-[12px] border border-border/60 bg-card px-3 py-2.5">
                  <p className="text-[10px] text-muted-foreground">{s.label}</p>
                  <p className={`text-[14px] font-bold ${s.color}`}>{s.value}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Record Payment dialog */}
      <Dialog open={paymentOpen} onOpenChange={setPaymentOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record Payment · {b.id}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <label className="block text-xs font-medium">Amount (INR)
              <input type="number" min="0.01" value={amount} onChange={(e) => setAmount(e.target.value)}
                className="mt-1 h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15" />
            </label>
            <label className="block text-xs font-medium">Method
              <select value={method} onChange={(e) => setMethod(e.target.value)}
                className="mt-1 h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15">
                {["Bank transfer", "UPI", "Card", "Cash", "Cheque", "Payment gateway"].map((m) => <option key={m}>{m}</option>)}
              </select>
            </label>
            <label className="block text-xs font-medium">Transaction / UTR reference (optional)
              <input value={referenceNo} onChange={(e) => setReferenceNo(e.target.value)}
                className="mt-1 h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15" />
            </label>
            <label className="block text-xs font-medium">Received on
              <input type="date" value={paidOn} onChange={(e) => setPaidOn(e.target.value)}
                className="mt-1 h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15" />
            </label>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setPaymentOpen(false)}>Cancel</Button>
              <Button disabled={saving} onClick={() => {
                const parsed = Number(amount);
                if (!b.recordId || !Number.isFinite(parsed) || parsed <= 0 || parsed > b.pkg - totalReceived) {
                  toast.error("Enter an amount greater than zero and no more than the remaining balance"); return;
                }
                void recordPayment.mutateAsync({
                  module: "bookings", reference: b.id, amount: parsed, currency: "INR", method,
                  ...(referenceNo.trim() ? { referenceNo: referenceNo.trim() } : {}), paidOn,
                })
                  .then(() => { setPaymentOpen(false); toast.success("Payment recorded"); })
                  .catch((e: unknown) => toast.error(errorMessage(e)));
              }}>
                Save Payment
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Documents({ b }: { b: Booking }) {
  const updateBooking = useUpdateRecord("bookings");
  const createInvoice = useCreateRecord("finance");
  const linkedInvoicesQuery = useModuleRecords("finance", { pageSize: 500, tab: "Invoices" });
  /* The invoice raised from a booking belongs to the finance workflow, so it
     must start on that workflow's first stage rather than a legacy "Pending",
     which no finance board column shows. */
  const statusQuery = useModuleStatuses();
  const financeModule = statusQuery.data?.modules.find((m) => m.id === "finance");
  const financeStatuses = financeModule?.statuses.length
    ? financeModule.statuses
    : ["Draft", "Sent", "Partially paid", "Paid", "Overdue"];
  const docs = b.documents;
  const savedVouchersQuery = useAllModuleRecords("vouchers");
  const createVoucherRecord = useCreateRecord("vouchers");
  const [busy, setBusy] = useState(false);
  const [invoiceIssued, setInvoiceIssued] = useState(() => docs.some((document) => document.kind === "Invoice"));
  const saveDocumentReference = async (document: Booking["documents"][number]) => {
    if (!b.recordId) throw new Error("Save this booking before generating documents");
    await updateBooking.mutateAsync({
      id: b.recordId,
      input: { extra: { ...b.extra, documents: [...docs, document] } },
    });
  };
  const createVoucher = async (kind: "Hotel Voucher" | "Travel Voucher") => {
    if (!b.recordId) {
      toast.error("Save this booking before generating a voucher");
      return;
    }
    setBusy(true);
    try {
      const nextId = Math.max(0, ...docs.map((doc) => doc.id)) + 1;
      const no = `VCH-${b.id.replace(/[^a-z0-9]/gi, "").slice(-8)}-${nextId}`;
      if (savedVouchersQuery.isLoading) {
        toast.error("Checking the voucher register. Please try again in a moment.");
        return;
      }
      if (savedVouchersQuery.isError) throw new Error("Could not check the voucher register");
      const existingVoucher = (savedVouchersQuery.data?.items ?? []).find(
        (voucher) => voucher.extra?.["bookingId"] === b.recordId && voucher.extra?.["voucherType"] === kind,
      );
      const row = existingVoucher ?? await createVoucherRecord.mutateAsync({
        name: b.customer,
        detail: kind === "Hotel Voucher" ? `Accommodation · ${b.dest}` : b.tour,
        destination: b.dest,
        date: b.startISO,
        amount: b.pkg,
        currency: "INR",
        status: "Draft",
        email: b.email,
        phone: b.phone,
        source: "Booking",
        notes: `Generated from booking ${b.id}`,
        extra: {
          voucherType: kind,
          leadName: b.customer,
          travelDates: `${b.start} – ${b.end}`,
          balance: Math.max(0, b.pkg - b.paid),
          payments: [],
          bookingId: b.recordId,
          bookingReference: b.id,
          voucherNumber: no,
        },
      });
      const document = {
        id: nextId,
        name: `${kind} — ${b.id}`,
        kind,
        at: new Date().toLocaleDateString("en-IN"),
        voucherId: row.id,
      };
      if (!docs.some((item) => item.voucherId === row.id)) await saveDocumentReference(document);
      toast.success(`${kind} saved to the voucher register`);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };
  const createBookingInvoice = async () => {
    if (!b.recordId) {
      toast.error("Save this booking before creating an invoice");
      return;
    }
    if (linkedInvoicesQuery.isLoading) {
      toast.error("Checking the finance ledger for an existing invoice. Please try again in a moment.");
      return;
    }
    setBusy(true);
    try {
      const result = await api.post<{
        type: string;
        source: RecordDto;
        target: RecordDto;
        relationKinds: string[];
        alreadyProcessed: boolean;
      }>("/conversions", {
        type: "booking-to-invoice",
        sourceId: b.recordId,
        idempotencyKey: crypto.randomUUID(),
        target: {
          name: b.customer,
          detail: b.tour,
          destination: b.dest,
          owner: b.ops,
          date: new Date().toISOString().slice(0, 10),
          amount: b.pkg,
          currency: "INR",
          status: financeStatuses[0] ?? "Draft",
          tab: "Invoices",
          pax: b.guests,
          email: b.email,
          phone: b.phone,
          extra: {
            bookingId: b.recordId,
            bookingReference: b.id,
            receivedAmount: b.paid,
            items: [{ description: b.tour, quantity: 1, rate: b.pkg, amount: b.pkg }],
          },
        },
      });
      const invoice = result.target;
      setInvoiceIssued(true);
      const document = {
        id: Math.max(0, ...docs.map((doc) => doc.id)) + 1,
        name: `Invoice — ${invoice.reference}`,
        kind: "Invoice",
        at: new Date().toLocaleDateString("en-IN"),
        reference: invoice.reference,
      };
      if (!docs.some((item) => item.reference === invoice.reference)) await saveDocumentReference(document);
      await Promise.allSettled([linkedInvoicesQuery.refetch()]);
      toast.success(
        result.alreadyProcessed
          ? `Existing invoice ${invoice.reference} is linked to this booking`
          : `Invoice ${invoice.reference} created in Finance`,
      );
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-4">
      <Card
        title="Generate Documents"
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={busy || b.status === "Cancelled"}
              onClick={() => void createVoucher("Hotel Voucher")}
            >
              <Ticket className="h-3.5 w-3.5" />
              Hotel Voucher
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={busy || b.status === "Cancelled"}
              onClick={() => void createVoucher("Travel Voucher")}
            >
              <Compass className="h-3.5 w-3.5" />
              Travel Voucher
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={busy || invoiceIssued || linkedInvoicesQuery.isLoading || (linkedInvoicesQuery.data?.items ?? []).some((record) => record.extra?.["bookingId"] === b.recordId) || b.status === "Cancelled"}
              onClick={() => void createBookingInvoice()}
            >
              <Receipt className="h-3.5 w-3.5" />
              Invoice
            </Button>
          </div>
        }
      >
        <div className="space-y-2">
          {docs.map((d) => (
            <div
              key={d.id}
              className="flex items-center gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3"
            >
              <div className="grid h-9 w-9 place-items-center rounded-lg bg-info-soft text-primary">
                <FileText className="h-4 w-4" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium">{d.name}</p>
                <p className="text-xs text-muted-foreground">
                  {d.kind} · {d.at}
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                disabled={!d.voucherId && !d.reference}
                onClick={() => {
                  const path = d.voucherId
                    ? `/vouchers/pdf/${d.voucherId}`
                    : `/finance/invoices/${encodeURIComponent(d.reference!)}/invoice.pdf`;
                  void api
                    .download(path, `${d.reference ?? d.name.replace(/[^a-z0-9_-]/gi, "-")}.pdf`)
                    .then(() => toast.success(`${d.kind} PDF downloaded`))
                    .catch((error: unknown) => toast.error(errorMessage(error)));
                }}
              >
                <Download className="h-3.5 w-3.5" />
                Download
              </Button>
              <Button
                size="sm"
                variant="ghost"
                disabled={!b.phone}
                onClick={(event) =>
                  askWhatsApp(
                    {
                      name: b.customer,
                      phone: b.phone,
                      message: `Hello ${b.customer}, your ${d.kind} ${d.reference ?? ""} for booking ${b.id} is ready. Please review the details with us.`,
                    },
                    event.currentTarget,
                  )
                }
              >
                <Share2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))}
          {!docs.length && (
            <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
              No documents have been issued for this booking yet.
            </p>
          )}
        </div>
      </Card>
    </div>
  );
}

function NotesPrefs({
  booking,
  onSave,
}: {
  booking: Booking;
  onSave: (notes: string, prefs: string[]) => Promise<void>;
}) {
  const [notes, setNotes] = useState(String(booking.extra["guestNotes"] ?? ""));
  const storedPrefs = Array.isArray(booking.extra["guestPreferences"])
    ? booking.extra["guestPreferences"].map(String)
    : [];
  const [prefs, setPrefs] = useState<string[]>(storedPrefs);
  const [saving, setSaving] = useState(false);
  const toggle = (p: string) =>
    setPrefs((prev) => (prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]));
  return (
    <div className="space-y-4">
      <Card title="Internal Notes">
        <textarea
          rows={4}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
        />
      </Card>
      <Card title="Guest Preferences">
        <div className="flex flex-wrap gap-2">
          {PREFERENCES.map((p) => {
            const on = prefs.includes(p);
            return (
              <button
                key={p}
                onClick={() => toggle(p)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${on ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent"}`}
              >
                {p}
              </button>
            );
          })}
        </div>
      </Card>
      <div className="flex justify-end">
        <Button
          disabled={saving || !booking.recordId}
          onClick={() => {
            setSaving(true);
            void onSave(notes, prefs)
              .then(() => toast.success("Guest notes and preferences saved to the booking"))
              .catch((error: unknown) => toast.error(errorMessage(error)))
              .finally(() => setSaving(false));
          }}
        >
          <Save className="h-4 w-4" />
          Save
        </Button>
      </div>
    </div>
  );
}

function ActivityTab({ b }: { b: Booking }) {
  const timelineQuery = useTimeline(b.recordId);
  const items: TimelineItem[] = (timelineQuery.data?.events ?? []).map((event) => ({
    title: String(event.meta?.["title"] ?? event.type.replaceAll("_", " ")),
    time: formatDate(event.createdAt),
    description: event.body,
    tone: "blue",
  }));
  return (
    <Card title="Booking Activity">
      {items.length ? (
        <Timeline items={items} />
      ) : (
        <p className="text-sm text-muted-foreground">No booking activity has been recorded yet.</p>
      )}
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Refund Request Sheet                                               */
/* ------------------------------------------------------------------ */

function RefundRequestSheet({
  b,
  open,
  onOpenChange,
}: {
  b: Booking;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const [reason, setReason] = useState("");
  const [amount, setAmount] = useState("");
  const [charges, setCharges] = useState("0");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setReason("");
    setAmount(String(b.paid > 0 ? b.paid : b.pkg));
    setCharges("0");
  }, [open, b.paid, b.pkg]);

  const refundAmt = Math.max(0, (Number(amount) || 0) - (Number(charges) || 0));

  const submit = async () => {
    if (!b.recordId) {
      toast.error("Save this booking before raising a refund request");
      return;
    }
    if (!reason.trim() || reason.trim().length < 5) {
      toast.error("Enter a reason (at least 5 characters)");
      return;
    }
    const reqAmount = Number(amount) || 0;
    if (reqAmount <= 0) {
      toast.error("Refund amount must be greater than zero");
      return;
    }
    if (b.paid > 0 && reqAmount > b.paid) {
      toast.error(`Cannot refund more than amount received (${inr(b.paid)})`);
      return;
    }
    setSaving(true);
    try {
      await api.post("/payments/refund-requests", {
        bookingId: b.recordId,
        bookingReference: b.id,
        amount: reqAmount,
        reason: reason.trim(),
        cancellationCharges: Number(charges) || 0,
      });
      toast.success(
        `Refund request raised for ${inr(refundAmt)} — pending manager approval`,
      );
      onOpenChange(false);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Could not raise refund request");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>Refund Request — {b.id}</SheetTitle>
        </SheetHeader>

        <div className="mt-4 grid gap-3">
          {/* Summary row */}
          <div className="rounded-lg bg-muted/40 px-3 py-2.5 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">Booking value: </span>
            {inr(b.pkg)}{" · "}
            <span className="font-medium text-foreground">Received: </span>
            {inr(b.paid)}
            {b.paid < b.pkg && (
              <span className="ml-1 text-destructive">
                · Balance due {inr(b.pkg - b.paid)}
              </span>
            )}
          </div>

          <Lbl label="Reason for refund *">
            <textarea
              className={inputCls + " min-h-[80px]"}
              placeholder="Why is a refund being requested? (e.g. customer cancelled, service not delivered as promised)"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </Lbl>

          <div className="grid gap-3 sm:grid-cols-2">
            <Lbl label="Amount to refund (INR) *">
              <input
                type="number"
                min={0}
                max={b.paid || b.pkg}
                step={1}
                className={inputCls}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </Lbl>
            <Lbl label="Cancellation charges to deduct (INR)">
              <input
                type="number"
                min={0}
                step={1}
                className={inputCls}
                value={charges}
                onChange={(e) => setCharges(e.target.value)}
              />
            </Lbl>
          </div>

          {/* Net refund preview */}
          <div className="rounded-lg border border-orange-200 bg-orange-50 p-3 dark:border-orange-900/40 dark:bg-orange-950/30">
            <p className="text-xs text-muted-foreground">Net refund to customer</p>
            <p className="mt-0.5 text-xl font-bold text-orange-700 dark:text-orange-400">
              {inr(refundAmt)}
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Requested {inr(Number(amount) || 0)} minus {inr(Number(charges) || 0)} charges.
              No money moves until a manager approves this request.
            </p>
          </div>

          <div className="rounded-lg bg-muted/30 p-3 text-xs text-muted-foreground">
            <p className="font-medium text-foreground">What happens next?</p>
            <ol className="mt-1 list-decimal pl-4 space-y-0.5">
              <li>Your ops manager reviews the request in Finance → Refund Requests.</li>
              <li>On approval, the refund is logged to the payment ledger automatically.</li>
              <li>You&apos;ll see the status update on this booking&apos;s timeline.</li>
            </ol>
          </div>
        </div>

        <div className="sticky bottom-0 mt-5 flex justify-end gap-2 border-t bg-card pt-3">
          <Button variant="outline" disabled={saving} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button disabled={saving} onClick={() => void submit()}>
            {saving ? "Submitting…" : "Submit Refund Request"}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

/* ------------------------------------------------------------------ */
/* Create / Edit Booking wizard                                        */
/* ------------------------------------------------------------------ */

const STEPS = [
  "Select Lead",
  "Trip Details",
  "Guests & Transit",
  "Vendors & Costing",
  "Review & Confirm",
];

function BookingWizard({ onSave, trigger }: { onSave: (b: Booking) => void; trigger: ReactNode }) {
  const leadsQuery = useModuleRecords("leads", { pageSize: 500 });
  const leads = useMemo(
    () => (leadsQuery.data?.items ?? []).map(recordToLead).filter((lead) => lead.status !== "Lost"),
    [leadsQuery.data],
  );
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [leadIdx, setLeadIdx] = useState(0);
  const [dest, setDest] = useState("");
  const [tourName, setTourName] = useState("");
  const [startDate, setStartDate] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() + 14);
    return date.toISOString().slice(0, 10);
  });
  const [endDate, setEndDate] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() + 18);
    return date.toISOString().slice(0, 10);
  });
  const [pax, setPax] = useState(2);
  const [travellerRows, setTravellerRows] = useState<TravellerRow[]>([]);
  const [arrival, setArrival] = useState("");
  const [arrivalTime, setArrivalTime] = useState("");
  const [pnr, setPnr] = useState("");
  const [pickup, setPickup] = useState("");
  const [hotel, setHotel] = useState("");
  const [hotelVendor, setHotelVendor] = useState("");
  const [transport, setTransport] = useState("");
  const [driver, setDriver] = useState("");
  const [driverPhone, setDriverPhone] = useState("");
  const [vehicle, setVehicle] = useState("");
  const [activityVendor, setActivityVendor] = useState("");
  const [guide, setGuide] = useState("");
  const [hotelCost, setHotelCost] = useState(0);
  const [transportCost, setTransportCost] = useState(0);
  const [activityCost, setActivityCost] = useState(0);
  const [guideCost, setGuideCost] = useState(0);
  const [price, setPrice] = useState(0);
  const [sourcePackageId, setSourcePackageId] = useState<number | null>(null);

  useEffect(() => {
    const raw = window.sessionStorage.getItem("crm.packageDraft");
    if (!raw) return;
    window.sessionStorage.removeItem("crm.packageDraft");
    try {
      const pkg = JSON.parse(raw) as {
        id?: number;
        name?: string;
        destination?: string;
        price?: number;
        pax?: number;
      };
      if (Number(pkg.id) > 0) setSourcePackageId(Number(pkg.id));
      if (pkg.destination) setDest(pkg.destination);
      if (pkg.name) setTourName(pkg.name);
      if (Number(pkg.pax) > 0) setPax(Number(pkg.pax));
      if (Number(pkg.price) > 0 && Number(pkg.pax) > 0)
        setPrice(Number(pkg.price) * Number(pkg.pax));
      setOpen(true);
      toast.info("Package loaded. Choose the lead and confirm dates, price and suppliers.");
    } catch {
      toast.error("Could not load the selected package into a booking");
    }
  }, []);

  useEffect(() => {
    const raw = window.sessionStorage.getItem("crm.leadDraft");
    if (!raw || !leads.length) return;
    try {
      const source = JSON.parse(raw) as {
        id?: string;
        destination?: string;
        budget?: number;
        pax?: number;
      };
      const leadIndex = leads.findIndex((lead) => lead.recordId === source.id);
      if (leadIndex < 0) return;
      sessionStorage.removeItem("crm.leadDraft");
      setLeadIdx(leadIndex);
      if (source.destination) setDest(source.destination);
      if (Number(source.pax) > 0) setPax(Number(source.pax));
      if (Number(source.budget) > 0) setPrice(Number(source.budget));
      toast.info(
        "Lead selected in the booking wizard. Confirm travel dates, package price and supplier costs.",
      );
    } catch {
      sessionStorage.removeItem("crm.leadDraft");
      toast.error("Could not load the selected lead into a booking");
    }
  }, [leads]);

  const cost = hotelCost + transportCost + activityCost + guideCost;
  const margin = price - cost;
  const marginPct = price > 0 ? (margin / price) * 100 : 0;

  const reset = () => {
    setStep(0);
    setLeadIdx(0);
  };

  const confirm = () => {
    const lead = leads[leadIdx];
    if (!lead) {
      toast.error("Create or import a lead before creating a booking");
      return;
    }
    if (!dest || !startDate || !endDate || endDate < startDate || pax < 1 || price <= 0) {
      toast.error(
        "Choose a destination, valid travel dates, at least one traveller and a selling price",
      );
      return;
    }
    const dayCount = Math.max(
      1,
      Math.ceil(
        (new Date(`${endDate}T00:00:00`).getTime() -
          new Date(`${startDate}T00:00:00`).getTime()) /
          86_400_000,
      ),
    );
    const hotelText = hotel.trim();
    const hotelVendorName = hotelVendor.trim() || hotelText;
    const transportText = transport.trim();
    const driverText = driver.trim();
    const driverPhoneText = driverPhone.trim();
    const vehicleText = vehicle.trim();
    const activityVendorText = activityVendor.trim();
    const guideText = guide.trim();
    const vendorPayables: Array<Record<string, unknown>> = [];
    const pushVendor = (
      category: string,
      vendorName: string,
      detailText: string,
      contactName: string,
      phoneNumber: string,
      cost: number,
      fallbackService: string,
    ) => {
      if (!vendorName && !detailText && !contactName && cost <= 0) return;
      const safeCost = Number.isFinite(cost) && cost > 0 ? cost : 0;
      vendorPayables.push({
        id: vendorPayables.length + 1,
        vendor: vendorName || detailText || contactName || category,
        service: detailText || fallbackService,
        category,
        contact: contactName,
        phone: phoneNumber,
        details: detailText,
        amount: safeCost,
        paid: 0,
        confirmation: "Pending confirmation",
      });
    };
    pushVendor("Hotel", hotelVendorName, hotelText, "", "", hotelCost, "Hotel stay");
    pushVendor(
      "Transport & Driver",
      transportText || driverText,
      [vehicleText, driverText ? `Driver: ${driverText}` : ""].filter(Boolean).join(" · "),
      driverText,
      driverPhoneText,
      transportCost,
      "Transport & driver",
    );
    pushVendor("Activities", activityVendorText, "", guideText, "", activityCost, "Activities");
    pushVendor("Guide", guideText || activityVendorText, "", guideText, "", guideCost, "Guide & tickets");
    const itineraryDays = Array.from({ length: Math.min(30, dayCount) }, (_, index) => {
      const dayDate = new Date(`${startDate}T12:00:00`);
      dayDate.setDate(dayDate.getDate() + index);
      const dateLabel = dayDate.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
      const title =
        index === 0
          ? "Arrival & Hotel Check-in"
          : index === dayCount - 1
            ? "Departure & Airport Drop"
            : DAY_TITLES[Math.min(index, DAY_TITLES.length - 2)] ?? "Sightseeing & Activities";
      const dayTransport = [transportText, vehicleText, driverText].filter(Boolean).join(" · ");
      return {
        n: index + 1,
        id: index + 1,
        date: dateLabel,
        title,
        hotel: index < dayCount - 1 ? hotelText || "Not assigned" : "Not assigned",
        transport: dayTransport || "Not assigned",
        guide: guideText || "Not assigned",
        activities: "",
        vendor: activityVendorText || "Not assigned",
        status: "Scheduled",
        tasks: [],
      };
    });
    const booking: Booking = {
      id: `Draft-${Date.now()}`,
      tour: tourName.trim() || `${dest} trip`,
      customer: lead.name,
      phone: lead.phone,
      email: lead.email,
      guests: pax,
      dest,
      start: formatDate(startDate),
      end: formatDate(endDate),
      startISO: startDate,
      endISO: endDate,
      days: Math.max(1, dayCount),
      arrival,
      arrivalTime,
      arrivalPrec: "",
      returnTrain: "",
      dropTime: "",
      dropPrec: "",
      pkg: price,
      paid: 0,
      status: "Draft",
      paymentStatus: "Unpaid",
      daysTo: Math.ceil((new Date(`${startDate}T00:00:00`).getTime() - Date.now()) / 86_400_000),
      ops: lead.assigned,
      driver: driverText,
      vehicle: vehicleText,
      extra: {
        sourceLeadId: lead.recordId,
        sourceLeadName: lead.name,
        sourceLeadReference: lead.reference,
        ...(sourcePackageId ? { sourcePackageId: String(sourcePackageId) } : {}),
        pnr,
        pickup,
        hotel: hotelText,
        hotelVendor: hotelVendorName,
        transportVendor: transportText,
        driver: driverText,
        driverPhone: driverPhoneText,
        vehicle: vehicleText,
        activityVendor: activityVendorText,
        guide: guideText,
        vendorPayables,
        itineraryDays,
        estimatedCosts: {
          hotel: hotelCost,
          transport: transportCost,
          activities: activityCost,
          guide: guideCost,
        },
        estimatedMargin: margin,
        travellers: travellerRows
          .slice(0, Math.max(1, pax))
          .map((row, index) => ({
            name: row?.name?.trim() || (index === 0 ? lead.name : `Traveller ${index + 1}`),
            type: row?.type ?? (index === 0 ? "Lead Guest" : "Adult"),
            ...(row?.age ? { age: row.age } : {}),
            ...(row?.passport ? { passport: row.passport } : {}),
            ...(row?.meal ? { meal: row.meal } : {}),
          })),
      },
      documents: [],
    };
    onSave(booking);
    setOpen(false);
    reset();
  };

  return (
    <Sheet
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) reset();
      }}
    >
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="w-full overflow-y-auto sm:max-w-3xl">
        <SheetHeader>
          <SheetTitle>New Booking</SheetTitle>
        </SheetHeader>
        <div className="mt-4">
          <Stepper steps={STEPS} current={step} />
        </div>

        <div className="mt-2">
          {step === 0 && (
            <div className="grid gap-3 sm:grid-cols-2">
              {leads.map((l, i) => (
                <button
                  key={l.id}
                  onClick={() => {
                    setLeadIdx(i);
                    if (l.dest) setDest(l.dest);
                    if (l.budget > 0) setPrice(l.budget);
                    if (!tourName && l.dest) setTourName(`${l.dest} Trip`);
                  }}
                  className={`rounded-[14px] border border-border/70 bg-muted/25 p-3 text-left transition-colors ${leadIdx === i ? "border-primary ring-2 ring-ring/30" : "hover:bg-accent"}`}
                >
                  <div className="flex items-center gap-2">
                    <Avatar name={l.name} size={30} tone="blue" />
                    <div>
                      <p className="text-sm font-semibold">{l.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {l.dest || "Destination not set"} · {l.pax} pax · {inr(l.budget)}
                      </p>
                    </div>
                  </div>
                </button>
              ))}
              {leadsQuery.isLoading && (
                <p className="text-sm text-muted-foreground">Loading saved leads…</p>
              )}
              {!leadsQuery.isLoading && !leads.length && (
                <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                  No eligible leads yet. Save a lead first, then create its booking here.
                </p>
              )}
            </div>
          )}

          {step === 1 && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Lbl label="Destination">
                <select className={inputCls} value={dest} onChange={(e) => setDest(e.target.value)}>
                  {[...new Set([dest, ...DESTS].filter(Boolean))].map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </select>
              </Lbl>
              <Lbl label="Tour Name">
                <input
                  className={inputCls}
                  value={tourName}
                  onChange={(e) => setTourName(e.target.value)}
                />
              </Lbl>
              <Lbl label="Start Date">
                <input
                  type="date"
                  className={inputCls}
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </Lbl>
              <Lbl label="End Date">
                <input
                  type="date"
                  className={inputCls}
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </Lbl>
              <Lbl label="No. of Pax">
                <input
                  type="number"
                  className={inputCls}
                  value={pax}
                  onChange={(e) => setPax(Number(e.target.value))}
                />
              </Lbl>
            </div>
          )}

          {step === 2 && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Lbl label="Arrival Flight / Train">
                <input
                  className={inputCls}
                  value={arrival}
                  onChange={(e) => setArrival(e.target.value)}
                />
              </Lbl>
              <Lbl label="Arrival Time">
                <input
                  className={inputCls}
                  value={arrivalTime}
                  onChange={(e) => setArrivalTime(e.target.value)}
                />
              </Lbl>
              <Lbl label="PNR / Ticket No.">
                <input className={inputCls} value={pnr} onChange={(e) => setPnr(e.target.value)} />
              </Lbl>
              <Lbl label="Pickup Point">
                <input
                  className={inputCls}
                  value={pickup}
                  onChange={(e) => setPickup(e.target.value)}
                />
              </Lbl>
              <div className="sm:col-span-2 space-y-2">
                <p className="text-xs font-medium text-muted-foreground">Travellers ({pax}) — enter names as on passport / ID</p>
                {Array.from({ length: Math.max(1, pax) }, (_, index) => (
                  <div key={index} className="grid gap-2 sm:grid-cols-[1.4fr_0.9fr_0.7fr_1.2fr]">
                    <input
                      className={inputCls}
                      placeholder={index === 0 ? "Lead guest full name" : `Traveller ${index + 1} full name`}
                      value={travellerRows[index]?.name ?? ""}
                      onChange={(e) =>
                        setTravellerRows((current) => {
                          const next = [...current];
                          next[index] = { ...(next[index] ?? { type: index === 0 ? "Lead Guest" : "Adult" }), name: e.target.value, type: next[index]?.type ?? (index === 0 ? "Lead Guest" : "Adult") };
                          return next;
                        })
                      }
                    />
                    <select
                      className={inputCls}
                      value={travellerRows[index]?.type ?? (index === 0 ? "Lead Guest" : "Adult")}
                      onChange={(e) =>
                        setTravellerRows((current) => {
                          const next = [...current];
                          next[index] = { ...(next[index] ?? { name: "" }), type: e.target.value };
                          return next;
                        })
                      }
                    >
                      {["Lead Guest", "Adult", "Child", "Infant", "Senior"].map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                    <input
                      className={inputCls}
                      placeholder="Age"
                      value={travellerRows[index]?.age ?? ""}
                      onChange={(e) =>
                        setTravellerRows((current) => {
                          const next = [...current];
                          next[index] = { ...(next[index] ?? { name: "", type: index === 0 ? "Lead Guest" : "Adult" }), age: e.target.value };
                          return next;
                        })
                      }
                    />
                    <input
                      className={inputCls}
                      placeholder="Passport / ID"
                      value={travellerRows[index]?.passport ?? ""}
                      onChange={(e) =>
                        setTravellerRows((current) => {
                          const next = [...current];
                          next[index] = { ...(next[index] ?? { name: "", type: index === 0 ? "Lead Guest" : "Adult" }), passport: e.target.value };
                          return next;
                        })
                      }
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Hotel
                </p>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Lbl label="Hotel property / room plan">
                    <input
                      className={inputCls}
                      placeholder="e.g. Hotel Sunrise, Deluxe, MAP"
                      value={hotel}
                      onChange={(e) => setHotel(e.target.value)}
                    />
                  </Lbl>
                  <Lbl label="Hotel vendor / supplier">
                    <input
                      className={inputCls}
                      placeholder="e.g. Himachal Holidays"
                      value={hotelVendor}
                      onChange={(e) => setHotelVendor(e.target.value)}
                    />
                  </Lbl>
                  <Lbl label="Hotel cost (INR)">
                    <input
                      type="number"
                      className={inputCls}
                      value={hotelCost}
                      onChange={(e) => setHotelCost(Number(e.target.value))}
                    />
                  </Lbl>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Transport & Driver
                </p>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Lbl label="Transport vendor">
                    <input
                      className={inputCls}
                      placeholder="e.g. Sharma Cabs"
                      value={transport}
                      onChange={(e) => setTransport(e.target.value)}
                    />
                  </Lbl>
                  <Lbl label="Driver name">
                    <input
                      className={inputCls}
                      placeholder="e.g. Ravi Kumar"
                      value={driver}
                      onChange={(e) => setDriver(e.target.value)}
                    />
                  </Lbl>
                  <Lbl label="Driver phone">
                    <input
                      className={inputCls}
                      placeholder="e.g. 98765 43210"
                      value={driverPhone}
                      onChange={(e) => setDriverPhone(e.target.value)}
                    />
                  </Lbl>
                  <Lbl label="Vehicle / cab number">
                    <input
                      className={inputCls}
                      placeholder="e.g. Innova · MH-01-AB-1234"
                      value={vehicle}
                      onChange={(e) => setVehicle(e.target.value)}
                    />
                  </Lbl>
                  <Lbl label="Transport cost (INR)">
                    <input
                      type="number"
                      className={inputCls}
                      value={transportCost}
                      onChange={(e) => setTransportCost(Number(e.target.value))}
                    />
                  </Lbl>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Activities & Guide
                </p>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <Lbl label="Activities vendor">
                    <input
                      className={inputCls}
                      value={activityVendor}
                      onChange={(e) => setActivityVendor(e.target.value)}
                    />
                  </Lbl>
                  <Lbl label="Guide name">
                    <input
                      className={inputCls}
                      value={guide}
                      onChange={(e) => setGuide(e.target.value)}
                    />
                  </Lbl>
                  <Lbl label="Activities cost (INR)">
                    <input
                      type="number"
                      className={inputCls}
                      value={activityCost}
                      onChange={(e) => setActivityCost(Number(e.target.value))}
                    />
                  </Lbl>
                  <Lbl label="Guide & tickets cost (INR)">
                    <input
                      type="number"
                      className={inputCls}
                      value={guideCost}
                      onChange={(e) => setGuideCost(Number(e.target.value))}
                    />
                  </Lbl>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Lbl label="Selling price (INR)">
                  <input
                    type="number"
                    className={inputCls}
                    value={price}
                    onChange={(e) => setPrice(Number(e.target.value))}
                  />
                </Lbl>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-lg bg-warning-soft p-3">
                  <p className="text-xs text-muted-foreground">Total Cost</p>
                  <p className="text-lg font-bold text-warning">{inr(cost)}</p>
                </div>
                <div className="rounded-lg bg-success-soft p-3">
                  <p className="text-xs text-muted-foreground">Margin</p>
                  <p className="text-lg font-bold text-success">{inr(margin)}</p>
                </div>
                <div className="rounded-lg bg-info-soft p-3">
                  <p className="text-xs text-muted-foreground">Margin %</p>
                  <p className="text-lg font-bold text-primary">{marginPct.toFixed(1)}%</p>
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-3">
              <Card title="Review Booking">
                <DescriptionList
                  cols={2}
                  items={[
                    { label: "Lead Guest", value: leads[leadIdx]?.name ?? "-" },
                    { label: "Destination", value: dest },
                    { label: "Tour", value: tourName },
                    { label: "Travel Window", value: `${startDate} → ${endDate}` },
                    { label: "Pax", value: `${pax} travellers` },
                    { label: "Arrival", value: `${arrival} at ${arrivalTime} (PNR ${pnr})` },
                    { label: "Pickup", value: pickup },
                    {
                      label: "Hotel",
                      value:
                        [hotel, hotelVendor && `Vendor: ${hotelVendor}`].filter(Boolean).join(" · ") ||
                        "-",
                    },
                    {
                      label: "Transport / Driver",
                      value:
                        [transport, driver, driverPhone, vehicle].filter(Boolean).join(" · ") || "-",
                    },
                    {
                      label: "Activities / Guide",
                      value: [activityVendor, guide].filter(Boolean).join(" · ") || "-",
                    },
                    { label: "Total Cost", value: inr(cost) },
                    { label: "Selling Price", value: inr(price) },
                    { label: "Margin", value: `${inr(margin)} (${marginPct.toFixed(1)}%)` },
                  ]}
                />
              </Card>
              <div className="flex items-center gap-2 rounded-lg bg-success-soft p-3 text-sm text-success">
                <CheckCircle2 className="h-4 w-4" />
                Save a draft booking. Confirm supplier availability and record actual customer
                payments before confirming travel.
              </div>
            </div>
          )}
        </div>

        <div className="sticky bottom-0 mt-5 flex items-center justify-between gap-2 border-t bg-card pt-3">
          <Button variant="outline" onClick={() => (step > 0 ? setStep(step - 1) : setOpen(false))}>
            {step > 0 ? "Back" : "Cancel"}
          </Button>
          {step < STEPS.length - 1 ? (
            <Button onClick={() => setStep(step + 1)}>Next</Button>
          ) : (
            <Button
              onClick={confirm}
              disabled={leadsQuery.isLoading || !leads.length || price <= 0}
            >
              Save Draft Booking
            </Button>
          )}
        </div>
        </SheetContent>
      </Sheet>
    );
  }

/* ------------------------------------------------------------------ */
/* shared                                                              */
/* ------------------------------------------------------------------ */

const inputCls =
  "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";

function Lbl({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}
