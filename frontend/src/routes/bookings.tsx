import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  BedDouble,
  Bus,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  Circle,
  Compass,
  Download,
  FileText,
  FilePlus2,
  IndianRupee,
  LayoutGrid,
  LayoutList,
  MapPin,
  Plane,
  Receipt,
  RotateCcw,
  Save,
  Send,
  Settings2,
  Share2,
  Ticket,
  TrendingUp,
  UserCog,
  Users,
  Wallet,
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
  useCreateRecord,
  useAllModuleRecords,
  useModuleRecords,
  useModuleStatuses,
  usePaymentLedger,
  useRecordPayment,
  useUpdateRecord,
  useTimeline,
} from "@/lib/api/hooks";
import { formatDate, recordToLead } from "@/lib/api/adapters";
import { errorMessage } from "@/lib/api/auth";
import type { RecordDto } from "@/lib/api/types";
import { downloadCsv } from "@/lib/api/export";
import { api } from "@/lib/api/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const Route = createFileRoute("/bookings")({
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
    voucherId?: number;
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

const HOTELS = [
  "The Himalayan, Manali",
  "Taj Exotica, Goa",
  "Dal View Resort, Srinagar",
  "Backwater Bliss, Alleppey",
  "Rixos Premium, Dubai",
  "The Oberoi, Shimla",
];

const TABS = ["All"] as const;

/* Kanban columns come from the workspace-configured booking statuses, so a
   status renamed or reordered in Settings is reflected on the board. */
const KANBAN_COLS: KanbanCol[] = [];

/* ------------------------------------------------------------------ */
/* Main page                                                           */
/* ------------------------------------------------------------------ */

function Bookings() {
  const staffOptions = useStaffOptions();
  const bookingsQuery = useAllModuleRecords("bookings", {});
  const createBooking = useCreateRecord("bookings");
  const updateBooking = useUpdateRecord("bookings");
  const bulkBookings = useBulkRecordAction("bookings");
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
  const [active, setActive] = useState<Booking | null>(null);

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
      setActive(target);
    }
  }, [rows]);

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

  const openDrawer = (b: Booking) => setActive(b);

  const cols: ProCol<Booking>[] = [
    {
      key: "id",
      label: "Booking / Tour",
      render: (b) => (
        <div>
          <p className="font-semibold text-primary">{b.id}</p>
          <p className="text-xs text-muted-foreground">{b.tour}</p>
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
          <div>
            <p className="font-medium">{b.customer}</p>
            <p className="text-xs text-muted-foreground">
              {b.guests} pax · {b.phone}
            </p>
          </div>
        </div>
      ),
      sortValue: (b) => b.customer,
    },
    {
      key: "dest",
      label: "Destination",
      render: (b) => (
        <div>
          <Pill tone="blue">{b.dest}</Pill>
          <p className="mt-1 text-xs text-muted-foreground">
            {b.start} → {b.end}
          </p>
        </div>
      ),
      sortValue: (b) => b.dest,
    },
    {
      key: "pkg",
      label: "Booked Value",
      align: "right",
      render: (b) => <span className="font-medium">{inr(b.pkg)}</span>,
      sortValue: (b) => b.pkg,
    },
    {
      key: "balance",
      label: "Balance Due",
      align: "right",
      render: (b) => (
        <span
          className={
            b.pkg - b.paid > 0 ? "font-medium text-destructive" : "font-medium text-success"
          }
        >
          {inr(b.pkg - b.paid)}
        </span>
      ),
      sortValue: (b) => b.pkg - b.paid,
    },
    {
      key: "pay",
      label: "Payment",
      render: (b) => <StatusPill v={b.paymentStatus} />,
      sortValue: (b) => b.paymentStatus,
    },
    {
      key: "status",
      label: "Status",
      render: (b) => <StatusPill v={b.status} />,
      sortValue: (b) => b.status,
    },
    {
      key: "ops",
      label: "Ops Owner",
      render: (b) => <Pill tone="violet">{b.ops}</Pill>,
      sortValue: (b) => b.ops,
    },
    {
      key: "act",
      label: "Quick",
      render: (b) => (
        <span onClick={(e) => e.stopPropagation()}>
          <WaCall phone={b.phone} name={b.customer} />
        </span>
      ),
      hideable: false,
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
          label="On Trip"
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
          label="Total Booked Value"
          value={inr(bookedValue)}
          sub="Active bookings"
          icon={<IndianRupee className="h-5 w-5" />}
          tone="blue"
        />
        <Stat
          label="Received"
          value={inr(received)}
          sub="Collections to date"
          icon={<Wallet className="h-5 w-5" />}
          tone="green"
        />
        <Stat
          label="Due Balance"
          value={inr(dueBalance)}
          sub="Pending collection"
          icon={<Wallet className="h-5 w-5" />}
          tone="red"
        />
        <Stat
          label="Avg Booking Value"
          value={inr(avgValue)}
          sub="Per booking"
          icon={<TrendingUp className="h-5 w-5" />}
          tone="violet"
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
            {TABS.map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={
                  "rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors " +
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
              {/* #7 fix: removed toast+redirect — these actions require opening the booking workspace */}
              <Button
                size="sm"
                variant="outline"
                disabled
                title="Open a booking to issue and send its voucher from the booking workspace"
              >
                <Ticket className="h-3.5 w-3.5" />
                Send Voucher
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled
                title="Open a booking to share its itinerary from the booking workspace"
              >
                <Share2 className="h-3.5 w-3.5" />
                Share Itinerary
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled
                title="Open a booking to send a reminder from the booking workspace"
              >
                <Send className="h-3.5 w-3.5" />
                Send Reminder
              </Button>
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
            updateBooking.mutate(
              {
                id: booking.recordId,
                input: { status: target },
              },
              {
                onSuccess: () => toast.success(`${id} moved to ${target}`),
                onError: (error) => toast.error(errorMessage(error)),
              },
            );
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
          if (!o) setActive(null);
        }}
      >
        <SheetContent className="flex w-full flex-col overflow-y-auto sm:max-w-3xl xl:max-w-5xl">
          {active && <WorkspaceBody key={active.id} b={active} />}
        </SheetContent>
      </Sheet>

      <ModuleStatusSettings
        moduleId="bookings"
        title="Booking statuses"
        open={statusOpen}
        onOpenChange={setStatusOpen}
      />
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
  const saved = b.extra["itineraryDays"];
  if (!Array.isArray(saved)) return [];
  return saved.map((entry, index) => {
    const day = entry && typeof entry === "object" ? (entry as Record<string, unknown>) : {};
    const dayDate = new Date(`${b.startISO}T12:00:00`);
    dayDate.setDate(dayDate.getDate() + index);
    const derivedDate = dayDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
    return {
      n: Number(day["n"] ?? day["id"] ?? index + 1),
      date: String(day["date"] ?? derivedDate),
      title: String(day["title"] ?? "Travel day"),
      hotel: String(day["hotel"] ?? "Not assigned"),
      transport: String(day["transport"] ?? "Not assigned"),
      guide: String(day["guide"] ?? "Not assigned"),
      activities: String(day["activities"] ?? ""),
      vendor: String(day["vendor"] ?? "Not assigned"),
      status: String(day["status"] ?? "Scheduled"),
      tasks: Array.isArray(day["tasks"]) ? day["tasks"].map(String) : [],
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
  amount: number;
  paid: number;
  balance: number;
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

function payablesFor(b: Booking): Payable[] {
  const rows = Array.isArray(b.extra["vendorPayables"]) ? b.extra["vendorPayables"] : [];
  return rows.map((entry, index) => {
    const row = entry && typeof entry === "object" ? (entry as Record<string, unknown>) : {};
    const amount = Number(row["amount"]) || 0;
    const paid = Number(row["paid"]) || 0;
    return {
      id: Number(row["id"]) || index + 1,
      vendor: String(row["vendor"] ?? "Unassigned"),
      service: String(row["service"] ?? "Supplier service"),
      amount,
      paid,
      balance: Math.max(0, amount - paid),
    };
  });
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

function WorkspaceBody({ b }: { b: Booking }) {
  const [tab, setTab] = useState(WTABS[0]!);
  const updateBooking = useUpdateRecord("bookings");
  const guests = Array.from({ length: b.guests }, (_, i) => ({
    name: i === 0 ? b.customer : `Traveller ${i + 1}`,
    type: i === 0 ? "Lead Guest" : "Traveller",
  }));

  return (
    <div>
      <SheetHeader>
        <SheetTitle className="flex flex-wrap items-center gap-2">
          {b.id} <StatusPill v={b.status} /> <Pill tone="violet">{b.dest}</Pill>
        </SheetTitle>
      </SheetHeader>
      {/* Source lead back-link — only shown when this booking was created from a lead */}
      {typeof b.extra["sourceLeadId"] === "string" && b.extra["sourceLeadId"] && (
        <div className="mt-2 flex items-center gap-1.5 text-[12px] text-muted-foreground">
          <span>From lead:</span>
          <Link
            to="/leads/$id"
            params={{ id: b.extra["sourceLeadId"] as string }}
            className="font-medium text-primary underline-offset-2 hover:underline"
          >
            {typeof b.extra["sourceLeadName"] === "string" && b.extra["sourceLeadName"]
              ? String(b.extra["sourceLeadName"])
              : String(b.extra["sourceLeadId"]).slice(-8)}
            {" "}→
          </Link>
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl border bg-muted/40 p-3">
        <Avatar name={b.customer} size={44} tone="green" />
        <div className="min-w-0">
          <p className="font-semibold">{b.customer}</p>
          <p className="text-xs text-muted-foreground">
            {b.tour} · {b.start} → {b.end} · {b.guests} pax
          </p>
        </div>
        <div className="ml-auto flex flex-wrap gap-2">
          <Pill tone="violet">Ops: {b.ops}</Pill>
          <a
            className="inline-flex h-8 items-center rounded-md border px-3 text-sm hover:bg-accent"
            href={b.phone ? `tel:${b.phone.replace(/[^+\d]/g, "")}` : undefined}
            aria-disabled={!b.phone}
          >
            Call
          </a>
          <Button
            size="sm"
            variant="outline"
            disabled={!b.phone}
            onClick={(event) => askWhatsApp({ name: b.customer, phone: b.phone }, event.currentTarget)}
          >
            WhatsApp
          </Button>
          <a
            className="inline-flex h-8 items-center rounded-md border px-3 text-sm hover:bg-accent"
            href={b.email ? `mailto:${b.email}` : undefined}
            aria-disabled={!b.email}
          >
            Email
          </a>
        </div>
      </div>
      <div className="mt-4">
        <TabBar tabs={WTABS} value={tab} onChange={setTab} />
      </div>
      {tab === WTABS[0] && <OverviewTransit b={b} guests={guests} />}
      {tab === WTABS[1] && <DayWise b={b} />}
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
  );
}

function OverviewTransit({ b, guests }: { b: Booking; guests: { name: string; type: string }[] }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="space-y-4">
        <Card title="Customer Details">
          <DescriptionList
            cols={2}
            items={[
              { label: "Booking ID", value: b.id },
              { label: "Tour", value: b.tour },
              { label: "Lead Guest", value: b.customer },
              { label: "Phone", value: b.phone },
              { label: "Email", value: b.email },
              { label: "Ops Owner", value: b.ops },
            ]}
          />
        </Card>
        <Card title={`Guests (${guests.length})`}>
          <div className="space-y-2">
            {guests.map((g) => (
              <div key={g.name} className="flex items-center gap-3 rounded-lg border p-2.5">
                <Avatar name={g.name} size={30} tone="blue" />
                <div className="flex-1">
                  <p className="text-sm font-medium">{g.name}</p>
                  <p className="text-xs text-muted-foreground">{g.type}</p>
                </div>
                {g.type === "Lead Guest" && <Pill tone="green">Primary</Pill>}
              </div>
            ))}
          </div>
        </Card>
      </div>
      <div className="space-y-4">
        <Card title="Transit — Arrival & Return">
          <div className="space-y-3">
            <div className="flex items-start gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3">
              <div className="grid h-9 w-9 place-items-center rounded-lg bg-info-soft text-primary">
                <Plane className="h-4 w-4" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold">Arrival · {b.arrival || "Not entered"}</p>
                <p className="text-xs text-muted-foreground">
                  PNR {String(b.extra["pnr"] ?? "Not entered")} · {b.start}
                  {b.arrivalTime ? ` at ${b.arrivalTime}` : ""}
                </p>
              </div>
              {b.arrivalPrec && (
                <Pill tone={b.arrivalPrec === "On time" ? "green" : "orange"}>{b.arrivalPrec}</Pill>
              )}
            </div>
            <div className="flex items-start gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3">
              <div className="grid h-9 w-9 place-items-center rounded-lg bg-violet-soft text-violet">
                <Bus className="h-4 w-4" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold">Return · {b.returnTrain || "Not entered"}</p>
                <p className="text-xs text-muted-foreground">
                  {b.end}
                  {b.dropTime ? ` · Reporting ${b.dropTime}` : ""}
                </p>
              </div>
              {b.dropPrec && (
                <Pill tone={b.dropPrec === "On time" ? "green" : "blue"}>{b.dropPrec}</Pill>
              )}
            </div>
          </div>
        </Card>
        <Card title="Pickup & Drop">
          <DescriptionList
            cols={1}
            items={[
              { label: "Pickup Point", value: String(b.extra["pickup"] ?? "Not entered") },
              { label: "Drop Point", value: String(b.extra["dropPoint"] ?? "Not entered") },
              { label: "Assigned Driver", value: b.driver || "Not assigned" },
              { label: "Vehicle", value: b.vehicle || "Not assigned" },
              {
                label: "Emergency Contact",
                value: String(b.extra["emergencyContact"] ?? "Not entered"),
              },
            ]}
          />
        </Card>
      </div>
    </div>
  );
}

function DayWise({ b }: { b: Booking }) {
  const days = daysFor(b);
  const updateBooking = useUpdateRecord("bookings");
  const [openDay, setOpenDay] = useState<number | null>(1);
  const [done, setDone] = useState<Record<string, boolean>>(() =>
    b.extra["dayCompletion"] && typeof b.extra["dayCompletion"] === "object"
      ? (b.extra["dayCompletion"] as Record<string, boolean>)
      : {},
  );
  const mark = async (key: string, label: string) => {
    if (!b.recordId) {
      toast.error("Save the booking before updating trip progress");
      return;
    }
    const next = { ...done, [key]: !done[key] };
    try {
      await updateBooking.mutateAsync({
        id: b.recordId,
        input: { extra: { ...b.extra, dayCompletion: next } },
      });
      setDone(next);
      toast.success(`${label} ${next[key] ? "completed" : "reopened"}`);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };
  return (
    <div className="space-y-3">
      {!days.length && (
        <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
          No approved day-wise itinerary is linked to this booking yet.
        </p>
      )}
      {days.map((d) => {
        const dayKey = `day-${d.n}`;
        const isOpen = openDay === d.n;
        return (
          <div key={d.n} className="rounded-[20px] border border-border/70 bg-card">
            <button
              onClick={() => setOpenDay(isOpen ? null : d.n)}
              className="flex w-full items-center gap-3 p-3 text-left"
            >
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-sm font-bold text-primary">
                D{d.n}
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold">
                  Day {d.n} · {d.title}
                </p>
                <p className="text-xs text-muted-foreground">
                  {d.date} · {d.tasks.length} tasks · {d.hotel}
                </p>
              </div>
              {done[dayKey] ? <Pill tone="green">Completed</Pill> : <StatusPill v={d.status} />}
              <ChevronDown
                className={`h-4 w-4 text-muted-foreground transition-transform ${isOpen ? "rotate-180" : ""}`}
              />
            </button>
            {isOpen && (
              <div className="border-t p-3">
                <div className="grid gap-2 sm:grid-cols-2">
                  {[
                    { icon: <BedDouble className="h-4 w-4" />, k: "Hotel", v: d.hotel },
                    { icon: <Bus className="h-4 w-4" />, k: "Transport", v: d.transport },
                    { icon: <Users className="h-4 w-4" />, k: "Guide", v: d.guide },
                    { icon: <Compass className="h-4 w-4" />, k: "Activities", v: d.activities },
                    { icon: <FileText className="h-4 w-4" />, k: "Vendor", v: d.vendor },
                    {
                      icon: <CalendarCheck className="h-4 w-4" />,
                      k: "Status",
                      v: done[dayKey] ? "Completed" : d.status,
                    },
                  ].map((r) => (
                    <div
                      key={r.k}
                      className="flex items-center gap-2 rounded-lg bg-muted p-2.5 text-sm"
                    >
                      <span className="text-muted-foreground">{r.icon}</span>
                      <span className="text-xs text-muted-foreground">{r.k}:</span>
                      <span className="font-medium">{r.v}</span>
                    </div>
                  ))}
                </div>
                <p className="mb-2 mt-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Day Tasks
                </p>
                <div className="space-y-1.5">
                  {d.tasks.map((t, ti) => {
                    const taskKey = `${dayKey}-t${ti}`;
                    const isDone = !!done[taskKey];
                    return (
                      <button
                        key={t}
                        onClick={() => void mark(taskKey, t)}
                        className="flex w-full items-center gap-2 rounded-lg border p-2 text-left text-sm hover:bg-muted/40"
                      >
                        {isDone ? (
                          <CheckCircle2 className="h-4 w-4 text-success" />
                        ) : (
                          <Circle className="h-4 w-4 text-muted-foreground" />
                        )}
                        <span className={isDone ? "text-muted-foreground line-through" : ""}>
                          {t}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-3 flex justify-end">
                  <Button
                    size="sm"
                    variant={done[dayKey] ? "outline" : "default"}
                    disabled={updateBooking.isPending}
                    onClick={() => void mark(dayKey, `Day ${d.n}`)}
                  >
                    {done[dayKey] ? "Reopen Day" : "Mark Day Complete"}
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
  const payables = payablesFor(b);
  return (
    <div className="space-y-4">
      <Card
        title="Assigned Vendors"
        actions={
          <Button
            size="sm"
            variant="outline"
            disabled={!payables.length}
            onClick={() =>
              toast.info(
                "Supplier confirmation workflow will be available after vendor contacts are linked to these payable records.",
              )
            }
          >
            Request Confirmations
          </Button>
        }
      >
        <div className="space-y-2">
          {payables.map((p) => (
            <div
              key={p.id}
              className="flex flex-wrap items-center gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3"
            >
              <Avatar name={p.vendor} size={34} tone="violet" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{p.vendor}</p>
                <p className="text-xs text-muted-foreground">{p.service}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold">{inr(p.amount)}</p>
                <p className="text-xs text-muted-foreground">Balance {inr(p.balance)}</p>
              </div>
              <Pill tone={p.balance === 0 ? "green" : "orange"}>
                {p.balance === 0 ? "Settled" : "Due"}
              </Pill>
            </div>
          ))}
        </div>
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
      .filter((payment) => payment.status === "paid" || payment.status === "recorded")
      .reduce((sum, payment) => sum + payment.amount, 0);
  const payables = (
    Array.isArray(b.extra["vendorPayables"]) ? b.extra["vendorPayables"] : []
  ) as Payable[];
  const milestones: Milestone[] = payments.map((payment, index) => ({
    id: index + 1,
    paymentId: payment.id,
    milestone: payment.receiptNo || payment.referenceNo || "Payment " + (index + 1),
    due: payment.paidOn,
    amount: payment.amount,
    received: payment.amount,
    status:
      payment.status === "paid" || payment.status === "recorded" ? "Received" : payment.status,
  }));
  const totalPaid = payables.reduce((s, p) => s + p.paid, 0);
  const profit = totalReceived - totalPaid;
  const margin = b.pkg > 0 ? (profit / b.pkg) * 100 : 0;
  const collected = b.pkg > 0 ? Math.min(100, (totalReceived / b.pkg) * 100) : 0;
  return (
    <div className="space-y-4">
      <Card
        title="Customer Collections & Milestones"
        actions={
          <Button
            size="sm"
            disabled={!b.recordId || b.status === "Cancelled" || saving}
            onClick={() => {
              setAmount(String(Math.max(0, b.pkg - totalReceived)));
              setPaymentOpen(true);
            }}
          >
            <IndianRupee className="h-3.5 w-3.5" />
            Record Payment
          </Button>
        }
      >
        {milestones.length ? (
          <DataTablePro<Milestone>
            cols={milestoneCols}
            rows={milestones}
            getRowId={(m) => m.id}
            selectable={false}
            label="payments"
            defaultPerPage={5}
            perPageOptions={[5, 10]}
          />
        ) : (
          <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
            No customer payments have been recorded for this booking.
          </p>
        )}
      </Card>
      <Card title="Vendor Payables & Purchase Ledger">
        {payables.length ? (
          <DataTablePro<Payable>
            cols={payableCols}
            rows={payables}
            getRowId={(p) => p.id}
            selectable={false}
            label="payables"
            defaultPerPage={5}
            perPageOptions={[5, 10]}
          />
        ) : (
          <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
            No supplier payables are recorded yet. Add confirmed supplier costs before using the
            trip profit figures.
          </p>
        )}
      </Card>
      <Card title="Trip Profit">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg bg-success-soft p-3">
            <p className="text-xs text-muted-foreground">Received from Customer</p>
            <p className="text-lg font-bold text-success">{inr(totalReceived)}</p>
          </div>
          <div className="rounded-lg bg-warning-soft p-3">
            <p className="text-xs text-muted-foreground">Paid to Vendors</p>
            <p className="text-lg font-bold text-warning">{inr(totalPaid)}</p>
          </div>
          <div className="rounded-lg bg-info-soft p-3">
            <p className="text-xs text-muted-foreground">Trip Profit</p>
            <p className="text-lg font-bold text-primary">{inr(profit)}</p>
          </div>
        </div>
        <div className="mt-4 space-y-3">
          <div>
            <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <TrendingUp className="h-3.5 w-3.5" />
                Collection progress
              </span>
              <span>
                {Math.round(collected)}% of {inr(b.pkg)}
              </span>
            </div>
            <Progress value={collected} tone="blue" />
          </div>
          <div>
            <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
              <span>Profit margin</span>
              <span className="font-semibold text-foreground">{margin.toFixed(1)}%</span>
            </div>
            <Progress value={margin} tone="green" />
          </div>
        </div>
      </Card>
      <Dialog open={paymentOpen} onOpenChange={setPaymentOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record Booking Payment · {b.id}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <label className="block text-xs font-medium">
              Amount (INR)
              <input
                type="number"
                min="0.01"
                max={Math.max(0, b.pkg - totalReceived)}
                step="0.01"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                className="mt-1 h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]"
              />
            </label>
            <label className="block text-xs font-medium">
              Method
              <select
                value={method}
                onChange={(event) => setMethod(event.target.value)}
                className="mt-1 h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]"
              >
                <option>Bank transfer</option>
                <option>UPI</option>
                <option>Card</option>
                <option>Cash</option>
                <option>Cheque</option>
                <option>Payment gateway</option>
              </select>
            </label>
            <label className="block text-xs font-medium">
              Transaction / UTR reference (optional)
              <input
                value={referenceNo}
                onChange={(event) => setReferenceNo(event.target.value)}
                className="mt-1 h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]"
              />
            </label>
            <label className="block text-xs font-medium">
              Received on
              <input
                type="date"
                value={paidOn}
                onChange={(event) => setPaidOn(event.target.value)}
                className="mt-1 h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]"
              />
            </label>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setPaymentOpen(false)}>
                Cancel
              </Button>
              <Button
                disabled={saving}
                onClick={() => {
                  const parsed = Number(amount);
                  if (
                    !b.recordId ||
                    !Number.isFinite(parsed) ||
                    parsed <= 0 ||
                    parsed > b.pkg - totalReceived
                  ) {
                    toast.error(
                      "Enter an amount greater than zero and no more than the remaining booking balance",
                    );
                    return;
                  }
                  void recordPayment
                    .mutateAsync({
                      module: "bookings",
                      reference: b.id,
                      amount: parsed,
                      currency: "INR",
                      method,
                      ...(referenceNo.trim() ? { referenceNo: referenceNo.trim() } : {}),
                      paidOn,
                    })
                    .then(() => {
                      setPaymentOpen(false);
                      toast.success("Payment recorded in the booking ledger");
                    })
                    .catch((error: unknown) => toast.error(errorMessage(error)));
                }}
              >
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
  const docs = b.documents;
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
      const savedVouchers = await api.get<Array<{ id: number; no: string; type: string; bookingId?: string }>>(
        "/vouchers/vouchers",
      );
      const existingVoucher = (savedVouchers ?? []).find(
        (voucher) => voucher.bookingId === b.recordId && voucher.type === kind,
      );
      const row = existingVoucher ?? await api.post<{ id: number }>("/vouchers/vouchers", {
        item: {
          no,
          type: kind,
          status: b.status === "Cancelled" ? "Cancelled" : "Pending",
          customer: b.customer,
          contact: b.phone,
          lead: b.customer,
          property: kind === "Hotel Voucher" ? `Accommodation · ${b.dest}` : b.tour,
          dates: `${b.start} – ${b.end}`,
          amount: b.pkg,
          balance: Math.max(0, b.pkg - b.paid),
          issued: new Date().toLocaleDateString("en-IN"),
          bookingId: b.recordId,
          bookingReference: b.id,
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
          status: "Pending",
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
  const [arrival, setArrival] = useState("");
  const [arrivalTime, setArrivalTime] = useState("");
  const [pnr, setPnr] = useState("");
  const [pickup, setPickup] = useState("");
  const [hotel, setHotel] = useState("");
  const [transport, setTransport] = useState("");
  const [activityVendor, setActivityVendor] = useState("");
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
      days: Math.max(
        1,
        Math.ceil(
          (new Date(`${endDate}T00:00:00`).getTime() -
            new Date(`${startDate}T00:00:00`).getTime()) /
            86_400_000,
        ),
      ),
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
      driver: "",
      vehicle: "",
      extra: {
        sourceLeadId: lead.recordId,
        sourceLeadName: lead.name,
        sourceLeadReference: lead.reference,
        ...(sourcePackageId ? { sourcePackageId: String(sourcePackageId) } : {}),
        pnr,
        pickup,
        hotel,
        transportVendor: transport,
        activityVendor,
        estimatedCosts: {
          hotel: hotelCost,
          transport: transportCost,
          activities: activityCost,
          guide: guideCost,
        },
        estimatedMargin: margin,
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
              <Lbl label="Hotel">
                <select
                  className={inputCls}
                  value={hotel}
                  onChange={(e) => setHotel(e.target.value)}
                >
                  {HOTELS.map((h) => (
                    <option key={h}>{h}</option>
                  ))}
                </select>
              </Lbl>
              <Lbl label="Guests">
                <input
                  className={inputCls}
                  value={`${pax} travellers (${pax - 1} adults, 1 lead)`}
                  readOnly
                />
              </Lbl>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <Lbl label="Hotel Vendor">
                  <input
                    className={inputCls}
                    value={hotel}
                    onChange={(e) => setHotel(e.target.value)}
                  />
                </Lbl>
                <Lbl label="Transport Vendor">
                  <input
                    className={inputCls}
                    value={transport}
                    onChange={(e) => setTransport(e.target.value)}
                  />
                </Lbl>
                <Lbl label="Activities Vendor">
                  <input
                    className={inputCls}
                    value={activityVendor}
                    onChange={(e) => setActivityVendor(e.target.value)}
                  />
                </Lbl>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Lbl label="Hotel Cost (₹)">
                  <input
                    type="number"
                    className={inputCls}
                    value={hotelCost}
                    onChange={(e) => setHotelCost(Number(e.target.value))}
                  />
                </Lbl>
                <Lbl label="Transport Cost (₹)">
                  <input
                    type="number"
                    className={inputCls}
                    value={transportCost}
                    onChange={(e) => setTransportCost(Number(e.target.value))}
                  />
                </Lbl>
                <Lbl label="Activities Cost (₹)">
                  <input
                    type="number"
                    className={inputCls}
                    value={activityCost}
                    onChange={(e) => setActivityCost(Number(e.target.value))}
                  />
                </Lbl>
                <Lbl label="Guide & Tickets (₹)">
                  <input
                    type="number"
                    className={inputCls}
                    value={guideCost}
                    onChange={(e) => setGuideCost(Number(e.target.value))}
                  />
                </Lbl>
                <Lbl label="Selling Price (₹)">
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
                    { label: "Hotel", value: hotel },
                    { label: "Vendors", value: `${transport}, ${activityVendor}` },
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
