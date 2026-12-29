import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Bus,
  MapPin,
  Phone,
  Plane,
  Radio,
  UserCheck,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { OperationsDesk } from "@/features/operations/operations-desk";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  Card,
  DataTable,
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
} from "@/components/crm/kit";

export const Route = createFileRoute("/live-operations")({
  head: () =>
    meta(
      "Live Operations",
      "Track live tours, today's arrivals & departures and upcoming movements on the ground.",
    ),
  component: LiveOperations,
});

type MovementStatus = "Live" | "Arriving" | "Departing" | "Upcoming" | "Completed";
type Movement = {
  id: string;
  booking: string;
  customer: string;
  dest: string;
  pax: number;
  arrival: string;
  departure: string;
  ops: string;
  phone?: string;
  status: MovementStatus;
  live: boolean;
  startToday: boolean;
  endToday: boolean;
  upcoming7d: boolean;
};

const TABS = ["All Movements", "Live Now", "Starting Today", "Ending Today", "Upcoming (7D)"];

type TimelineEvent = {
  time: string;
  kind: "Arrival" | "Departure";
  booking: string;
  customer: string;
  dest: string;
  pax: number;
};
const movementCols = (onView: (m: Movement) => void, onOpenInBookings: (m: Movement) => void): Col<Movement>[] => [
  {
    key: "booking",
    label: "Booking",
    render: (m) => (
      <div>
        <button
          onClick={() => onOpenInBookings(m)}
          className="font-semibold text-primary hover:underline"
          title="Open this booking in the Bookings workspace"
        >
          {m.booking}
        </button>
        <p className="text-xs text-muted-foreground">{m.id}</p>
      </div>
    ),
  },
  {
    key: "customer",
    label: "Customer",
    render: (m) => <span className="font-medium">{m.customer}</span>,
  },
  { key: "dest", label: "Destination", render: (m) => <Pill tone="blue">{m.dest}</Pill> },
  { key: "pax", label: "Pax", render: (m) => `${m.pax} travellers` },
  {
    key: "arrival",
    label: "Arrival",
    render: (m) => (
      <span className="text-xs">
        <ArrowDownToLine className="mr-1 inline h-3.5 w-3.5 text-success" />
        {m.arrival}
      </span>
    ),
  },
  {
    key: "departure",
    label: "Departure",
    render: (m) => (
      <span className="text-xs">
        <ArrowUpFromLine className="mr-1 inline h-3.5 w-3.5 text-destructive" />
        {m.departure}
      </span>
    ),
  },
  { key: "ops", label: "Ops Staff", render: (m) => <Pill tone="violet">{m.ops}</Pill> },
  { key: "status", label: "Status", render: (m) => <StatusPill v={m.status} /> },
  {
    key: "act",
    label: "Actions",
    render: (m) => (
      <div className="flex gap-1">
        <Button size="sm" variant="outline" onClick={() => onView(m)}>
          Details
        </Button>
        <Button size="sm" variant="outline" onClick={() => onOpenInBookings(m)}>
          Booking →
        </Button>
      </div>
    ),
  },
];

function LiveOperations() {
  const [tab, setTab] = useState("All Movements");
  const [q, setQ] = useState("");
  const [view, setView] = useState<Movement | null>(null);
  const navigate = useNavigate();

  function openInBookings(m: Movement) {
    // Store the booking reference so the Bookings page can pre-select the row.
    // The Bookings page looks for crm.openBookingId (record id) first, then
    // falls back to crm.openBookingRef (reference string) for older records.
    window.sessionStorage.setItem("crm.openBookingRef", m.booking);
    if (m.id) window.sessionStorage.setItem("crm.openBookingId", m.id);
    void navigate({ to: "/bookings" });
  }
  type OpsItem = {
    id: string;
    reference: string;
    name: string;
    destination: string;
    date: string;
    returnDate?: string;
    phone?: string;
    status: string;
    owner?: string;
    pax?: number | null;
  };
  type OpsDashboard = {
    date: string;
    summary: { departuresToday: number; arrivalsToday: number; activeTrips: number };
    departuresToday: OpsItem[];
    arrivalsToday: OpsItem[];
    activeTrips: OpsItem[];
    upcomingDepartures: OpsItem[];
  };
  const dashboardQuery = useQuery({
    queryKey: ["operations", "daily-dashboard"],
    queryFn: () => api.get<OpsDashboard>("/operations-ext/daily-dashboard"),
    refetchInterval: 60_000,
  });
  const dashboard = dashboardQuery.data;
  const movements: Movement[] = [
    ...(dashboard?.activeTrips ?? []).map((item) => ({
      ...item,
      status: "Live" as const,
      live: true,
      startToday: false,
      endToday: false,
      upcoming7d: false,
    })),
    ...(dashboard?.departuresToday ?? []).map((item) => ({
      ...item,
      status: "Departing" as const,
      live: false,
      startToday: true,
      endToday: false,
      upcoming7d: true,
    })),
    ...(dashboard?.upcomingDepartures ?? []).map((item) => ({
      ...item,
      status: "Upcoming" as const,
      live: false,
      startToday: false,
      endToday: false,
      upcoming7d: true,
    })),
    ...(dashboard?.arrivalsToday ?? []).map((item) => ({
      ...item,
      status: "Arriving" as const,
      live: false,
      startToday: false,
      endToday: true,
      upcoming7d: false,
    })),
  ].map((item) => ({
    id: item.id,
    booking: item.reference,
    customer: item.name,
    dest: item.destination || "—",
    pax: item.pax ?? 0,
    arrival: item.returnDate ?? "—",
    departure: item.date || "—",
    ops: item.owner || "Unassigned",
    ...(item.phone ? { phone: item.phone } : {}),
    status: item.status as MovementStatus,
    live: item.live,
    startToday: item.startToday,
    endToday: item.endToday,
    upcoming7d: item.upcoming7d,
  }));
  const timeline: TimelineEvent[] = [
    ...(dashboard?.arrivalsToday ?? []).map((e) => ({
      time: e.returnDate ?? dashboard?.date ?? "—",
      kind: "Arrival" as const,
      booking: e.reference,
      customer: e.name,
      dest: e.destination || "—",
      pax: e.pax ?? 0,
    })),
    ...(dashboard?.departuresToday ?? []).map((e) => ({
      time: e.date || dashboard?.date || "—",
      kind: "Departure" as const,
      booking: e.reference,
      customer: e.name,
      dest: e.destination || "—",
      pax: e.pax ?? 0,
    })),
  ];

  const rows = movements.filter((m) => {
    const matchTab =
      tab === "All Movements" ||
      (tab === "Live Now" && m.live) ||
      (tab === "Starting Today" && m.startToday) ||
      (tab === "Ending Today" && m.endToday) ||
      (tab === "Upcoming (7D)" && m.upcoming7d);
    return (
      matchTab && (m.customer + m.booking + m.dest + m.ops).toLowerCase().includes(q.toLowerCase())
    );
  });

  const liveTours = dashboard?.summary.activeTrips ?? 0;
  const arrivals = dashboard?.summary.arrivalsToday ?? 0;
  const departures = dashboard?.summary.departuresToday ?? 0;
  const upcoming = movements.filter((m) => m.upcoming7d).length;

  return (
    <div>
      <PageHeader title="Live Operations" subtitle="Everything moving on the ground right now" />
      <Stats>
        <Stat
          label="Live Tours Today"
          value={liveTours}
          sub="Active on the ground"
          icon={<Radio className="h-5 w-5" />}
          tone="green"
        />
        <Stat
          label="Arrivals Today"
          value={arrivals}
          sub="Guests landing"
          icon={<ArrowDownToLine className="h-5 w-5" />}
          tone="blue"
        />
        <Stat
          label="Departures Today"
          value={departures}
          sub="Guests returning"
          icon={<ArrowUpFromLine className="h-5 w-5" />}
          tone="orange"
        />
        <Stat
          label="Upcoming (7D)"
          value={upcoming}
          sub="Scheduled movements"
          icon={<Plane className="h-5 w-5" />}
          tone="violet"
        />
      </Stats>

      <Card title="Today's Movements" className="mb-5">
        <div className="flex gap-3 overflow-x-auto pb-1">
          {timeline.length === 0 && (
            <p className="w-full rounded-[14px] border border-dashed border-border/70 bg-muted/20 py-8 text-center text-[13px] text-muted-foreground">
              No arrivals or departures scheduled for today.
            </p>
          )}
          {timeline.map((e) => (
            <div
              key={`${e.booking}-${e.time}`}
              className="min-w-[240px] rounded-[16px] border border-border/70 bg-card p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors hover:bg-muted/30"
            >
              <div className="mb-1 flex items-center justify-between">
                <span className="text-[15px] font-semibold tabular-nums tracking-[-0.01em]">
                  {e.time}
                </span>
                <Pill tone={e.kind === "Arrival" ? "green" : "red"}>{e.kind}</Pill>
              </div>
              <p className="text-sm font-medium">{e.customer}</p>
              <p className="text-xs text-muted-foreground">
                {e.booking} · {e.pax} pax
              </p>
              <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                <MapPin className="h-3 w-3" />
                {e.dest}
              </p>
            </div>
          ))}
        </div>
      </Card>

      <div className="mb-4 overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="border-b border-border/60 px-3 py-2.5">
          <TabBar className="mb-0" tabs={TABS} value={tab} onChange={setTab} />
        </div>
        <Toolbar flush>
          <SearchBox
            placeholder="Search movements by booking, customer, ops staff..."
            value={q}
            onChange={setQ}
          />
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void dashboardQuery.refetch();
              toast.success("Live operations refreshed");
            }}
          >
            <Radio className="h-4 w-4" />
            Sync Live
          </Button>
        </Toolbar>
      </div>
      <DataTable
        cols={movementCols((m) => setView(m), openInBookings)}
        rows={rows}
        total={rows.length}
        label="movements"
      />
      {dashboardQuery.isLoading && (
        <p className="mt-3 text-xs text-muted-foreground">Loading live operations…</p>
      )}
      {dashboardQuery.isError && (
        <p className="mt-3 text-xs text-destructive">
          {dashboardQuery.error instanceof Error
            ? dashboardQuery.error.message
            : "Could not load operations dashboard."}
        </p>
      )}

      <OperationsDesk />

      <Sheet
        open={!!view}
        onOpenChange={(o) => {
          if (!o) setView(null);
        }}
      >
        <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
          {view && <MovementDetail m={view} />}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function MovementDetail({ m }: { m: Movement }) {
  const callGuest = () => {
    const phone = m.phone?.replace(/[^\d+]/g, "");
    if (!phone) return;
    window.location.assign(`tel:${phone}`);
  };
  const copyOpsChecklist = async () => {
    const checklist = [
      `Operations checklist · ${m.booking}`,
      `Guest: ${m.customer}`,
      `Destination: ${m.dest}`,
      `Travellers: ${m.pax}`,
      `Departure: ${m.departure}`,
      `Arrival: ${m.arrival}`,
      `Ops staff: ${m.ops}`,
    ].join("\n");
    try {
      await navigator.clipboard.writeText(checklist);
      toast.success("Operations checklist copied to clipboard");
    } catch {
      toast.error("Could not copy the operations checklist");
    }
  };

  return (
    <div>
      <SheetHeader>
        <SheetTitle className="flex items-center gap-2">
          {m.booking} <StatusPill v={m.status} />
        </SheetTitle>
      </SheetHeader>
      <p className="mt-1 text-sm text-muted-foreground">
        {m.customer} · {m.dest} · {m.pax} travellers
      </p>
      <div className="mt-4 space-y-3">
        {[
          { icon: <ArrowDownToLine className="h-4 w-4" />, k: "Arrival", v: m.arrival },
          { icon: <ArrowUpFromLine className="h-4 w-4" />, k: "Departure", v: m.departure },
          { icon: <UserCheck className="h-4 w-4" />, k: "Ops Staff", v: m.ops },
          { icon: <Bus className="h-4 w-4" />, k: "Vehicle", v: "Not assigned" },
          { icon: <Users className="h-4 w-4" />, k: "Group Size", v: `${m.pax} travellers` },
        ].map((r) => (
          <div
            key={r.k}
            className="flex items-center gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3"
          >
            <span className="text-muted-foreground">{r.icon}</span>
            <span className="text-sm text-muted-foreground">{r.k}</span>
            <span className="ml-auto text-sm font-medium">{r.v}</span>
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          size="sm"
          disabled={!m.phone?.trim()}
          title={m.phone ? "Call guest" : "Guest phone number is not available"}
          onClick={callGuest}
        >
          <Phone className="h-4 w-4" />
          Call Guest
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => void copyOpsChecklist()}
        >
          Copy Ops Checklist
        </Button>
      </div>
    </div>
  );
}
