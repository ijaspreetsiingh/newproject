import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  BatteryFull,
  Building2,
  Clock,
  LocateFixed,
  MapPin,
  Navigation,
  RefreshCw,
  Route as RouteIcon,
  Wifi,
  WifiOff,
} from "lucide-react";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Card,
  PageHeader,
  Pill,
  SearchBox,
  Stat,
  Stats,
  StatusPill,
  meta,
} from "@/components/crm/kit";
import { STAFF } from "@/lib/crm-data";

export const Route = createFileRoute("/track-location")({
  head: () =>
    meta(
      "Track Location",
      "Live field-staff tracking with last known location, ping history and route timeline.",
    ),
  component: TrackLocation,
});

type FieldStatus = "On field" | "Office" | "Offline";
type StaffLoc = {
  id: string;
  name: string;
  status: FieldStatus;
  location: string;
  ping: string;
  battery: number;
  accuracy: string;
  x: number;
  y: number;
  latitude: number;
  longitude: number;
  recordedAt?: string;
};
type LegacyStaffLoc = Omit<StaffLoc, "id" | "latitude" | "longitude"> & { id: number };

const CYCLE: FieldStatus[] = [
  "On field",
  "On field",
  "Office",
  "Offline",
  "On field",
  "Office",
  "On field",
  "Offline",
  "Office",
  "On field",
  "On field",
  "Office",
];
const PLACES = [
  "Sector 17, Chandigarh",
  "MG Road, Bengaluru",
  "Connaught Place, Delhi",
  "Bandra West, Mumbai",
  "Banjara Hills, Hyderabad",
  "Park Street, Kolkata",
  "Marine Drive, Kochi",
  "C.G. Road, Ahmedabad",
  "Civil Lines, Jaipur",
  "Anna Salai, Chennai",
  "Koregaon Park, Pune",
  "Salt Lake, Kolkata",
];

const STAFF_LOC: LegacyStaffLoc[] = STAFF.slice(0, 12).map((name, i) => {
  const status = CYCLE[i % CYCLE.length]!;
  return {
    id: i + 1,
    name,
    status,
    location:
      status === "Offline"
        ? "— last seen " + PLACES[i % PLACES.length]!
        : PLACES[i % PLACES.length]!,
    ping:
      status === "Offline"
        ? `${3 + (i % 4)} hrs ago`
        : status === "Office"
          ? "3 min ago"
          : `${1 + (i % 5)} min ago`,
    battery: status === "Offline" ? 8 + (i % 10) : 40 + ((i * 7) % 55),
    accuracy: status === "Offline" ? "Low GPS" : status === "Office" ? "±12 m" : "±6 m",
    x: 12 + ((i * 7) % 76),
    y: 14 + ((i * 11) % 68),
  };
});

type Ping = { time: string; place: string; accuracy: string };
const historyFor = (s: LegacyStaffLoc): Ping[] => [
  { time: "10:42 AM", place: s.location, accuracy: "±6 m" },
  { time: "10:18 AM", place: PLACES[(s.id + 3) % PLACES.length]!, accuracy: "±8 m" },
  { time: "09:55 AM", place: PLACES[(s.id + 6) % PLACES.length]!, accuracy: "±10 m" },
  { time: "09:20 AM", place: PLACES[(s.id + 2) % PLACES.length]!, accuracy: "±14 m" },
  { time: "08:47 AM", place: "Head Office, Chandigarh", accuracy: "±5 m" },
];

const statusIcon = (s: FieldStatus) =>
  s === "On field" ? (
    <Navigation className="h-3.5 w-3.5" />
  ) : s === "Office" ? (
    <Building2 className="h-3.5 w-3.5" />
  ) : (
    <WifiOff className="h-3.5 w-3.5" />
  );

function TrackLocation() {
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState("");
  const [history, setHistory] = useState<StaffLoc | null>(null);
  const locationsQuery = useQuery({ queryKey: ["location", "live"], queryFn: () => api.get<Array<{ userId: string; name: string; latitude: number; longitude: number; status: FieldStatus; address: string; ping: string; battery: number | null; accuracyM: number | null }>>("/location/live"), refetchInterval: 30_000 });
  const rawRows = locationsQuery.data ?? [];
  const lats = rawRows.map((r) => r.latitude), lons = rawRows.map((r) => r.longitude);
  const minLat = Math.min(...lats), maxLat = Math.max(...lats), minLon = Math.min(...lons), maxLon = Math.max(...lons);
  const staffLocs: StaffLoc[] = rawRows.map((r) => ({ id: r.userId, name: r.name, status: r.status,
    location: r.address || `${r.latitude.toFixed(5)}, ${r.longitude.toFixed(5)}`,
    ping: `${Math.max(0, Math.floor((Date.now() - new Date(r.ping).getTime()) / 60_000))} min ago`, battery: r.battery ?? 0,
    accuracy: r.accuracyM === null ? "Accuracy unavailable" : `±${Math.round(r.accuracyM)} m`,
    x: maxLon === minLon ? 50 : 8 + ((r.longitude - minLon) / (maxLon - minLon)) * 84,
    y: maxLat === minLat ? 50 : 8 + ((maxLat - r.latitude) / (maxLat - minLat)) * 84,
    latitude: r.latitude, longitude: r.longitude, recordedAt: r.ping }));

  const rows = staffLocs.filter((s) =>
    (s.name + s.location).toLowerCase().includes(q.toLowerCase()),
  );
  const onField = staffLocs.filter((s) => s.status === "On field").length;
  const office = staffLocs.filter((s) => s.status === "Office").length;
  const offline = staffLocs.filter((s) => s.status === "Offline").length;
  const pins = staffLocs.filter((s) => s.status === "On field");
  const selectedId = selected || staffLocs[0]?.id || "";

  return (
    <div>
      <PageHeader
        title="Track Location"
        subtitle="Field staff live tracking"
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => { void locationsQuery.refetch(); toast.success("Live location data refreshed"); }}
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        }
      />
      <Stats>
        <Stat
          label="Staff On Field"
          value={onField}
          sub="Active GPS pings"
          icon={<Navigation className="h-5 w-5" />}
          tone="green"
        />
        <Stat
          label="In Office"
          value={office}
          sub="Checked in"
          icon={<Building2 className="h-5 w-5" />}
          tone="blue"
        />
        <Stat
          label="Offline"
          value={offline}
          sub="No recent ping"
          icon={<WifiOff className="h-5 w-5" />}
          tone="red"
        />
        <Stat
          label="Last Sync"
          value={staffLocs.length ? `${Math.max(0, Math.floor((Date.now() - Math.max(...staffLocs.map((r) => new Date(r.recordedAt ?? "").getTime()))) / 60_000))} min ago` : "—"}
          sub="All devices"
          icon={<Wifi className="h-5 w-5" />}
          tone="violet"
        />
      </Stats>

      <div className="grid gap-4 lg:grid-cols-[400px_1fr]">
        <div>
          <div className="mb-3">
            <SearchBox
              placeholder="Search staff by name or location..."
              value={q}
              onChange={setQ}
            />
          </div>
          <div className="space-y-2 lg:max-h-[560px] lg:overflow-y-auto lg:pr-1">
            {rows.map((s) => (
              <div
                key={s.id}
                onClick={() => setSelected(s.id)}
                className={`cursor-pointer rounded-[18px] border border-border/80 bg-card p-3 shadow-card transition-colors ${selectedId === s.id ? "border-primary" : "hover:bg-muted/40"}`}
              >
                <div className="flex items-center gap-3">
                  <div className="grid h-9 w-9 place-items-center rounded-full bg-accent text-xs font-bold text-accent-foreground">
                    {s.name
                      .split(" ")
                      .map((x) => x[0])
                      .join("")}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{s.name}</p>
                    <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
                      <MapPin className="h-3 w-3 shrink-0" />
                      {s.location}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1">
                    <span className="text-muted-foreground">{statusIcon(s.status)}</span>
                    <StatusPill v={s.status} />
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    Ping {s.ping}
                  </span>
                  <span className="flex items-center gap-1">
                    <BatteryFull className="h-3 w-3" />
                    {s.battery}%
                  </span>
                  <span className="flex items-center gap-1">
                    <LocateFixed className="h-3 w-3" />
                    {s.accuracy}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    className="ml-auto h-7"
                    onClick={(e) => {
                      e.stopPropagation();
                      setHistory(s);
                    }}
                  >
                    <RouteIcon className="h-3.5 w-3.5" />
                    View Route History
                  </Button>
                </div>
              </div>
            ))}
            {rows.length === 0 && (
              <Card>
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No staff match your search.
                </p>
              </Card>
            )}
          </div>
        </div>

        <Card
          title="Live Map"
          actions={<Pill tone="green">{pins.length} on field</Pill>}
          className="lg:sticky lg:top-20"
        >
          <div
            className="relative h-[520px] overflow-hidden rounded-xl border bg-gradient-to-br from-primary/10 via-transparent to-info-soft"
            style={{
              backgroundColor: "var(--muted)",
              backgroundImage:
                "linear-gradient(rgba(148,163,184,0.22) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.22) 1px, transparent 1px)",
              backgroundSize: "40px 40px",
            }}
          >
            {pins.map((s) => (
              <button
                key={s.id}
                onClick={() => {
                  setSelected(s.id);
                  toast(`${s.name} · ${s.location} (${s.accuracy})`);
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${s.x}%`, top: `${s.y}%` }}
                title={`${s.name} — ${s.location}`}
              >
                <span
                className={`grid h-9 w-9 place-items-center rounded-full border-2 shadow-md ${selectedId === s.id ? "border-primary bg-primary text-primary-foreground" : "border-card bg-success text-white"}`}
                >
                  <MapPin className="h-4 w-4" />
                </span>
                <span className="mt-1 block whitespace-nowrap rounded bg-card/90 px-1.5 py-0.5 text-[10px] font-medium shadow-sm">
                  {s.name.split(" ")[0]}
                </span>
              </button>
            ))}
            <div className="absolute bottom-3 left-3 flex items-center gap-2 rounded-[10px] border border-input bg-card/90 px-3 py-1.5 text-xs text-muted-foreground backdrop-blur">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-success" /> On field
              <span className="ml-2 inline-block h-2.5 w-2.5 rounded-full bg-primary" /> Selected
            </div>
          </div>
          {locationsQuery.isLoading && <p className="mt-2 text-xs text-muted-foreground">Loading live locations…</p>}
          {locationsQuery.isError && <p className="mt-2 text-xs text-destructive">{locationsQuery.error instanceof Error ? locationsQuery.error.message : "Could not load live locations."}</p>}
        </Card>
      </div>

      <Dialog
        open={!!history}
        onOpenChange={(o) => {
          if (!o) setHistory(null);
        }}
      >
        <DialogContent className="sm:max-w-lg">
          {history && <HistoryBody s={history} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function HistoryBody({ s }: { s: StaffLoc }) {
  const historyQuery = useQuery({ queryKey: ["location", s.id, "history"], queryFn: () => api.get<Array<{ recordedAt: string; address: string; latitude: number; longitude: number; accuracyM: number | null }>>(`/location/${s.id}/history`), enabled: Boolean(s.id) });
  const pings: Ping[] = (historyQuery.data ?? []).map((p) => ({ time: new Date(p.recordedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), place: p.address || `${p.latitude.toFixed(5)}, ${p.longitude.toFixed(5)}`, accuracy: p.accuracyM === null ? "Accuracy unavailable" : `±${Math.round(p.accuracyM)} m` }));
  return (
    <>
      <DialogHeader>
        <DialogTitle>Route History · {s.name}</DialogTitle>
      </DialogHeader>
      <p className="text-xs text-muted-foreground">
        Location pings for today · {s.ping} ago last ping · Battery {s.battery}%
      </p>
      <div className="space-y-3 border-l-2 border-primary/30 pl-4">
        {pings.map((p) => (
          <div key={p.time} className="relative">
            <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-primary" />
            <p className="text-sm font-medium">{p.place}</p>
            <p className="text-xs text-muted-foreground">
              {p.time} · {p.accuracy}
            </p>
          </div>
        ))}
        {historyQuery.isLoading && <p className="text-xs text-muted-foreground">Loading route history…</p>}
        {historyQuery.isError && <p className="text-xs text-destructive">{historyQuery.error instanceof Error ? historyQuery.error.message : "Could not load route history."}</p>}
        {!historyQuery.isLoading && pings.length === 0 && <p className="text-xs text-muted-foreground">No route pings recorded for today.</p>}
      </div>
      <div className="flex justify-end">
        <Button
          variant="outline"
          disabled
          title="Route replay on a real map is coming soon. The pings above list the recorded route."
        >
          Replay on Map (coming soon)
        </Button>
      </div>
    </>
  );
}
