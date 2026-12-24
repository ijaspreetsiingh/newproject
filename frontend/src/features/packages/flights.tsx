/**
 * Flight seat blocks and flight dates linked to packages.
 * Flight definitions (airline, flight no, route, base fare) live in Master
 * Listings → Flights; this screen tracks blocked/sold seats, suppliers & PNRs
 * and package departure dates.
 */
import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Plane, Plus } from "lucide-react";
import { toast } from "sonner";
import {
  FilterBar, NativeSelect, PageHeader, Pill, SearchBox, Stat, Stats, StatusPill,
} from "@/components/crm/kit";
import { inr } from "@/lib/crm-data";
import { usePersistentValue } from "@/lib/api/hooks";
import { useMasterListingsCatalog, type MasterListing } from "@/lib/master-listings";
import {
  FLIGHT_INVENTORY, FLIGHT_DATES, TOUR_PACKAGES,
  type FlightInventory as FlightType, type FlightDate as FlightDateType, type TourPackage,
  type Cabin, type InvStatus, type ActiveFlag,
} from "./data";
import { CABINS } from "./types";
import {
  inputCls, Field, FieldRow, FieldRow3, FormSheet, SimpleCrudTable, NumInput, nextId,
  sellingFromMarkup, Card as FCard,
} from "./shared";

const AIRLINES = ["IndiGo", "Air India", "SpiceJet", "Vistara", "Emirates", "Singapore Airlines", "Malaysia Airlines"];
const INV_STATUSES: InvStatus[] = ["Available", "Blocked", "Sold Out"];
const SELECT_CLS =
  "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-[13.5px] text-foreground outline-none transition-shadow focus:border-primary focus:ring-[3.5px] focus:ring-primary/15";

type ParsedFlight = {
  airline: string;
  flightNo: string;
  from: string;
  to: string;
  cabin: Cabin | "";
};

function parseMasterFlight(item: MasterListing, fallbackAirline: string): ParsedFlight {
  const haystack = `${item.name} ${item.tags.join(" ")} ${item.description}`;
  const airline =
    [...AIRLINES]
      .sort((a, b) => b.length - a.length)
      .find((name) => haystack.toLowerCase().includes(name.toLowerCase())) ?? fallbackAirline;
  const flightNoMatch = item.name.match(/\b([A-Z0-9]{2}[- ]?\d{2,5})\b/i);
  const flightNo = (flightNoMatch?.[1] ?? item.name.replace(airline, "").trim()).toUpperCase();
  const routeText = `${item.city} ${item.tags.join(" ")} ${item.description}`;
  const routeMatch = routeText.match(
    /([A-Za-z]{3})\s*(?:→|->|—|–|-|\/|\bto\b)\s*([A-Za-z]{3})/,
  );
  const from = routeMatch?.[1]?.toUpperCase() ?? "";
  const to = routeMatch?.[2]?.toUpperCase() ?? "";
  const cabin =
    CABINS.find(
      (option) =>
        item.name.toLowerCase().includes(option.toLowerCase()) ||
        item.tags.some((tag) => tag.toLowerCase() === option.toLowerCase()),
    ) ?? "";
  return { airline: airline.trim(), flightNo, from, to, cabin };
}

function flightListingName(flight: Pick<FlightType, "airline" | "flightNo" | "from" | "to">): string {
  const route = flight.from.trim() && flight.to.trim() ? `${flight.from.trim()} → ${flight.to.trim()}` : "";
  return [flight.airline.trim(), flight.flightNo.trim(), route].filter(Boolean).join(" ");
}

/* ========================================================================= */
/* Flight inventory tab                                                       */
/* ========================================================================= */
function emptyFlight(): FlightType {
  return { id: 0, airline: AIRLINES[0]!, flightNo: "", from: "", to: "", departDate: "", departTime: "", arriveTime: "", cabin: "Economy", blocked: 0, sold: 0, available: 0, fare: 0, markup: 20, selling: 0, supplier: "", pnr: "", blockingValidTill: "", status: "Available" };
}

export function FlightInventoryTab() {
  const [rows, setRows] = usePersistentValue<FlightType[]>(
    "inventory",
    "flightInventory",
    FLIGHT_INVENTORY,
  );
  const { items: masterItems, upsertFromInventory } = useMasterListingsCatalog();
  const masterFlights = useMemo(
    () => masterItems.filter((item) => item.type === "flights"),
    [masterItems],
  );
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [editing, setEditing] = useState<FlightType | null>(null);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<FlightType>(emptyFlight());
  const [pickId, setPickId] = useState("");

  const filtered = rows.filter((f) => {
    if (statusFilter !== "All statuses" && f.status !== statusFilter) return false;
    if (search && !`${f.airline} ${f.flightNo} ${f.from} ${f.to}`.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const stats = {
    total: rows.length,
    available: rows.filter((f) => f.status === "Available").length,
    blockedSeats: rows.reduce((s, f) => s + f.blocked, 0),
    soldSeats: rows.reduce((s, f) => s + f.sold, 0),
  };

  function openCreate() { setPickId(""); setEditing(null); setDraft(emptyFlight()); setCreating(true); }
  function openEdit(f: FlightType) { setPickId(""); setEditing(f); setDraft({ ...f }); setCreating(true); }
  function applyMasterListing(id: string) {
    setPickId(id);
    const listing = masterFlights.find((item) => item.id === id);
    if (!listing) return;
    const parsed = parseMasterFlight(listing, draft.airline);
    const fare = listing.price > 0 ? listing.price : draft.fare;
    setDraft({
      ...draft,
      airline: parsed.airline || draft.airline,
      flightNo: parsed.flightNo || draft.flightNo,
      from: parsed.from || draft.from,
      to: parsed.to || draft.to,
      cabin: parsed.cabin || draft.cabin,
      fare,
      selling: sellingFromMarkup(fare, draft.markup),
    });
  }
  function save() {
    if (!draft.flightNo.trim()) { toast.error("Flight number is required"); return; }
    if (draft.blocked < 0 || draft.sold < 0) {
      toast.error("Seat counts cannot be negative");
      return;
    }
    if (draft.sold > draft.blocked) {
      toast.error("Sold seats cannot be more than blocked seats");
      return;
    }
    const final = { ...draft, airline: draft.airline.trim(), flightNo: draft.flightNo.trim(), from: draft.from.trim().toUpperCase(), to: draft.to.trim().toUpperCase(), available: Math.max(0, draft.blocked - draft.sold), selling: sellingFromMarkup(draft.fare, draft.markup) };
    if (editing) {
      setRows((prev) => prev.map((f) => (f.id === editing.id ? { ...final, id: editing.id } : f)));
      toast.success(`Flight ${final.flightNo} updated`);
    } else {
      setRows((prev) => [{ ...final, id: nextId(prev) }, ...prev]);
      toast.success(`Flight ${final.flightNo} created`);
    }
    const payload: {
      previousName?: string;
      name: string;
      city: string;
      price: number;
      tags: string[];
      description: string;
    } = {
      name: flightListingName(final),
      city: final.from && final.to ? `${final.from} → ${final.to}` : final.from || final.to,
      price: final.fare,
      tags: [final.airline, final.cabin, final.from, final.to].filter(Boolean),
      description: `${final.airline} ${final.flightNo}${final.from || final.to ? ` · ${final.from} → ${final.to}` : ""} · ${final.cabin}`,
    };
    if (editing) payload.previousName = flightListingName(editing);
    upsertFromInventory("flights", payload, { overwritePrice: true });
    setCreating(false); setEditing(null);
  }
  function remove(id: number) {
    const f = rows.find((x) => x.id === id);
    setRows((prev) => prev.filter((x) => x.id !== id));
    toast.success(`Flight ${f?.flightNo ?? "seat block"} deleted`);
  }

  const tableRows = filtered.map((f) => ({
    id: f.id,
    cells: [
      <div key="al"><p className="font-medium">{f.airline}</p><p className="font-mono text-xs text-muted-foreground">{f.flightNo}</p></div>,
      <span key="sec" className="font-medium">{f.from} → {f.to}</span>,
      <span key="dt" className="text-xs">{f.departDate}<br />{f.departTime}–{f.arriveTime}</span>,
      <Pill key="cab" tone="blue">{f.cabin}</Pill>,
      <span key="blk" className="text-center">{f.blocked}</span>,
      <span key="sld" className="text-center">{f.sold}</span>,
      <Pill key="av" tone={f.available > 0 ? "green" : "red"}>{f.available}</Pill>,
      <span key="fare" className="text-right">{inr(f.fare)}</span>,
      <span key="sell" className="text-right font-semibold">{inr(f.selling)}</span>,
      <span key="sup" className="text-xs">{f.supplier}<br /><span className="font-mono">{f.pnr}</span></span>,
      <span key="bv" className="text-xs text-muted-foreground">{f.blockingValidTill}</span>,
      <StatusPill key="st" v={f.status} />,
    ],
  }));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Flight Seat Blocks"
        subtitle={`${rows.length} flights · ${stats.blockedSeats} seats blocked · ${stats.soldSeats} sold · ${stats.available} open`}
        actions={<button className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors hover:bg-primary/90" onClick={openCreate}><Plus className="h-4 w-4" />New Seat Block</button>}
      />
      <Stats>
        <Stat label="Flights" value={stats.total} sub="Inventory entries" icon={<Plane className="h-5 w-5" />} tone="blue" />
        <Stat label="Seats Blocked" value={stats.blockedSeats} sub="Allocated" icon={<Plane className="h-5 w-5" />} tone="violet" />
        <Stat label="Seats Sold" value={stats.soldSeats} sub="Booked" icon={<Plane className="h-5 w-5" />} tone="orange" />
        <Stat label="Available" value={stats.available} sub="Open flights" icon={<Plane className="h-5 w-5" />} tone="green" />
      </Stats>
      <div className="rounded-xl border border-border/70 bg-muted/25 px-3.5 py-2.5 text-xs text-muted-foreground">
        Flight definitions sync with{" "}
        <Link to="/master-listings" className="font-semibold text-primary hover:underline">
          Master Listings
        </Link>{" "}
        so the same flights can be picked in packages, quotations and invoices. Track blocked seats, supplier PNRs and markup here.
        {masterFlights.length > 0 && (
          <span className="ml-1 font-medium text-foreground">
            ({masterFlights.length} flight listing{masterFlights.length === 1 ? "" : "s"} available to pick.)
          </span>
        )}
      </div>
      <FilterBar right={<NativeSelect value={statusFilter} onChange={setStatusFilter} options={["All statuses", ...INV_STATUSES]} placeholder="Status" />}>
        <SearchBox placeholder="Search airline, flight no, sector…" value={search} onChange={setSearch} />
      </FilterBar>
      <SimpleCrudTable
        title="Blocked Seat Inventory"
        description="Airline · sector · cabin · blocked seats · fare → selling with markup"
        columns={[
          { key: "al", label: "Airline / Flight" },
          { key: "sec", label: "Sector" },
          { key: "dt", label: "Date & Time" },
          { key: "cab", label: "Cabin" },
          { key: "blk", label: "Blocked", align: "center" },
          { key: "sld", label: "Sold", align: "center" },
          { key: "av", label: "Avail." },
          { key: "fare", label: "Fare", align: "right" },
          { key: "sell", label: "Selling", align: "right" },
          { key: "sup", label: "Supplier / PNR" },
          { key: "bv", label: "Block Valid Till" },
          { key: "st", label: "Status" },
        ]}
        rows={tableRows}
        items={rows}
        onAdd={openCreate}
        onEdit={openEdit}
        onDelete={(item) => remove(item.id)}
        addLabel="New Seat Block"
      />
      <FormSheet open={creating} onOpenChange={setCreating} title={editing ? `Edit — ${editing.flightNo}` : "New Flight Seat Block"} onSave={save} wide>
        <FCard title="Flight Details">
          <div className="grid gap-3">
            {masterFlights.length > 0 && (
              <Field label="Pick from Master Listings">
                <NativeSelect
                  value={pickId}
                  onChange={applyMasterListing}
                  options={masterFlights.map((item) => ({
                    value: item.id,
                    label: `${item.name}${item.price > 0 ? ` · ${inr(item.price)}` : ""}`,
                  }))}
                  placeholder="Select a flight listing to prefill details"
                />
              </Field>
            )}
            <FieldRow>
              <Field label="Airline"><NativeSelect value={draft.airline} onChange={(v) => setDraft({ ...draft, airline: v })} options={AIRLINES} /></Field>
              <Field label="Flight No *"><input className={inputCls} value={draft.flightNo} onChange={(e) => setDraft({ ...draft, flightNo: e.target.value })} placeholder="6E-2041" /></Field>
            </FieldRow>
            <FieldRow3>
              <Field label="From"><input className={inputCls} value={draft.from} onChange={(e) => setDraft({ ...draft, from: e.target.value })} placeholder="DEL" /></Field>
              <Field label="To"><input className={inputCls} value={draft.to} onChange={(e) => setDraft({ ...draft, to: e.target.value })} placeholder="GOI" /></Field>
              <Field label="Cabin"><NativeSelect value={draft.cabin} onChange={(v) => setDraft({ ...draft, cabin: v as Cabin })} options={CABINS} /></Field>
            </FieldRow3>
            <FieldRow3>
              <Field label="Depart Date"><input type="date" className={inputCls} value={draft.departDate} onChange={(e) => setDraft({ ...draft, departDate: e.target.value })} /></Field>
              <Field label="Depart Time"><input type="time" className={inputCls} value={draft.departTime} onChange={(e) => setDraft({ ...draft, departTime: e.target.value })} /></Field>
              <Field label="Arrive Time"><input type="time" className={inputCls} value={draft.arriveTime} onChange={(e) => setDraft({ ...draft, arriveTime: e.target.value })} /></Field>
            </FieldRow3>
          </div>
        </FCard>
        <FCard title="Seats & Pricing">
          <div className="grid gap-3">
            <FieldRow3>
              <Field label="Blocked Seats"><NumInput value={draft.blocked} onChange={(v) => setDraft({ ...draft, blocked: v, available: Math.max(0, v - draft.sold) })} /></Field>
              <Field label="Sold"><NumInput value={draft.sold} onChange={(v) => setDraft({ ...draft, sold: v, available: Math.max(0, draft.blocked - v) })} /></Field>
              <Field label="Available (auto)"><div className="flex h-9 items-center rounded-lg border bg-muted/40 px-3 text-sm font-bold text-primary">{Math.max(0, draft.blocked - draft.sold)}</div></Field>
            </FieldRow3>
            <FieldRow3>
              <Field label="Fare (₹)"><NumInput value={draft.fare} onChange={(v) => setDraft({ ...draft, fare: v, selling: sellingFromMarkup(v, draft.markup) })} /></Field>
              <Field label="Markup %"><NumInput value={draft.markup} onChange={(v) => setDraft({ ...draft, markup: v, selling: sellingFromMarkup(draft.fare, v) })} /></Field>
              <Field label="Selling (auto)"><div className="flex h-9 items-center rounded-lg border bg-muted/40 px-3 text-sm font-bold text-success">{inr(sellingFromMarkup(draft.fare, draft.markup))}</div></Field>
            </FieldRow3>
          </div>
        </FCard>
        <FCard title="Supplier & Blocking">
          <div className="grid gap-3">
            <FieldRow>
              <Field label="Supplier"><input className={inputCls} value={draft.supplier} onChange={(e) => setDraft({ ...draft, supplier: e.target.value })} placeholder="Travelport" /></Field>
              <Field label="PNR"><input className={inputCls} value={draft.pnr} onChange={(e) => setDraft({ ...draft, pnr: e.target.value })} placeholder="G6E2041" /></Field>
            </FieldRow>
            <FieldRow>
              <Field label="Blocking Valid Till"><input type="date" className={inputCls} value={draft.blockingValidTill} onChange={(e) => setDraft({ ...draft, blockingValidTill: e.target.value })} /></Field>
              <Field label="Status"><NativeSelect value={draft.status} onChange={(v) => setDraft({ ...draft, status: v as InvStatus })} options={INV_STATUSES} /></Field>
            </FieldRow>
          </div>
        </FCard>
      </FormSheet>
    </div>
  );
}

/* ========================================================================= */
/* Flight dates tab                                                           */
/* ========================================================================= */
function emptyFlightDate(pkgs: { id: number; name: string }[]): FlightDateType {
  return { id: 0, packageId: pkgs[0]?.id ?? 0, packageName: pkgs[0]?.name ?? "", airline: AIRLINES[0]!, flightNo: "", sector: "", departDate: "", seats: 0, booked: 0, status: "Active" };
}

export function FlightDatesTab() {
  const [rows, setRows] = usePersistentValue<FlightDateType[]>(
    "inventory",
    "flightDates",
    FLIGHT_DATES,
  );
  const [packages] = usePersistentValue<TourPackage[]>("inventory", "tourPackages", TOUR_PACKAGES);
  const { items: masterItems } = useMasterListingsCatalog();
  const masterFlights = useMemo(
    () => masterItems.filter((item) => item.type === "flights"),
    [masterItems],
  );
  const [editing, setEditing] = useState<FlightDateType | null>(null);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<FlightDateType>(() => emptyFlightDate([]));
  const [pickId, setPickId] = useState("");

  function openCreate() { setPickId(""); setEditing(null); setDraft(emptyFlightDate(packages)); setCreating(true); }
  function openEdit(d: FlightDateType) { setPickId(""); setEditing(d); setDraft({ ...d }); setCreating(true); }
  function applyMasterListing(id: string) {
    setPickId(id);
    const listing = masterFlights.find((item) => item.id === id);
    if (!listing) return;
    const parsed = parseMasterFlight(listing, draft.airline);
    setDraft({
      ...draft,
      airline: parsed.airline || draft.airline,
      flightNo: parsed.flightNo || draft.flightNo,
      sector: parsed.from || parsed.to ? `${parsed.from} → ${parsed.to}` : draft.sector,
    });
  }
  function save() {
    if (!draft.flightNo.trim()) { toast.error("Flight number is required"); return; }
    if (editing) {
      setRows((prev) => prev.map((d) => (d.id === editing.id ? { ...draft, id: editing.id } : d)));
      toast.success(`Flight date updated`);
    } else {
      setRows((prev) => [{ ...draft, id: nextId(prev) }, ...prev]);
      toast.success(`Flight date created`);
    }
    setCreating(false); setEditing(null);
  }
  function remove(id: number) {
    setRows((prev) => prev.filter((x) => x.id !== id));
    toast.success("Flight date deleted");
  }

  const tableRows = rows.map((d) => ({
    id: d.id,
    cells: [
      <div key="pk"><p className="font-medium">{d.packageName}</p></div>,
      <div key="fl"><p>{d.airline}</p><p className="font-mono text-xs text-muted-foreground">{d.flightNo}</p></div>,
      d.sector,
      <span key="dd" className="font-medium">{d.departDate}</span>,
      <span key="s" className="text-center">{d.seats}</span>,
      <span key="b" className="text-center">{d.booked}</span>,
      <Pill key="left" tone={d.seats - d.booked > 0 ? "green" : "red"}>{d.seats - d.booked} left</Pill>,
      <StatusPill key="st" v={d.status} />,
    ],
  }));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Flight Dates"
        subtitle={`${rows.length} departure dates linked to packages`}
        actions={<button className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors hover:bg-primary/90" onClick={openCreate}><Plus className="h-4 w-4" />New Date</button>}
      />
      <div className="rounded-xl border border-border/70 bg-muted/25 px-3.5 py-2.5 text-xs text-muted-foreground">
        Pick flight details from{" "}
        <Link to="/master-listings" className="font-semibold text-primary hover:underline">
          Master Listings
        </Link>{" "}
        and link each departure to a tour package.
      </div>
      <SimpleCrudTable
        title="Package Flight Departures"
        description="Flight sectors linked to specific package departures"
        columns={[
          { key: "pk", label: "Package" },
          { key: "fl", label: "Airline / Flight" },
          { key: "sec", label: "Sector" },
          { key: "dd", label: "Depart Date" },
          { key: "s", label: "Seats", align: "center" },
          { key: "b", label: "Booked", align: "center" },
          { key: "left", label: "Available" },
          { key: "st", label: "Status" },
        ]}
        rows={tableRows}
        items={rows}
        onAdd={openCreate}
        onEdit={openEdit}
        onDelete={(item) => remove(item.id)}
      />
      <FormSheet open={creating} onOpenChange={setCreating} title={editing ? "Edit Flight Date" : "New Flight Date"} onSave={save}>
        <FCard title="Details">
          <div className="grid gap-3">
            <Field label="Package">
              <NativeSelect
                value={draft.packageName}
                onChange={(v) => {
                  const p = packages.find((x) => x.name === v);
                  setDraft({ ...draft, packageId: p?.id ?? 0, packageName: p?.name ?? v });
                }}
                options={packages.map((p) => p.name)}
                placeholder={packages.length === 0 ? "No tour packages yet — create one first" : undefined}
              />
            </Field>
            {masterFlights.length > 0 && (
              <Field label="Pick from Master Listings">
                <NativeSelect
                  value={pickId}
                  onChange={applyMasterListing}
                  options={masterFlights.map((item) => ({
                    value: item.id,
                    label: `${item.name}${item.price > 0 ? ` · ${inr(item.price)}` : ""}`,
                  }))}
                  placeholder="Select a flight listing to prefill details"
                />
              </Field>
            )}
            <FieldRow>
              <Field label="Airline"><NativeSelect value={draft.airline} onChange={(v) => setDraft({ ...draft, airline: v })} options={AIRLINES} /></Field>
              <Field label="Flight No *"><input className={inputCls} value={draft.flightNo} onChange={(e) => setDraft({ ...draft, flightNo: e.target.value })} placeholder="6E-2041" /></Field>
            </FieldRow>
            <FieldRow>
              <Field label="Sector"><input className={inputCls} value={draft.sector} onChange={(e) => setDraft({ ...draft, sector: e.target.value })} placeholder="DEL → GOI" /></Field>
              <Field label="Depart Date"><input type="date" className={inputCls} value={draft.departDate} onChange={(e) => setDraft({ ...draft, departDate: e.target.value })} /></Field>
            </FieldRow>
            <FieldRow3>
              <Field label="Seats"><NumInput value={draft.seats} onChange={(v) => setDraft({ ...draft, seats: v })} /></Field>
              <Field label="Booked"><NumInput value={draft.booked} onChange={(v) => setDraft({ ...draft, booked: v })} /></Field>
              <Field label="Status"><NativeSelect value={draft.status} onChange={(v) => setDraft({ ...draft, status: v as ActiveFlag })} options={["Active", "Inactive"]} /></Field>
            </FieldRow3>
          </div>
        </FCard>
      </FormSheet>
    </div>
  );
}
