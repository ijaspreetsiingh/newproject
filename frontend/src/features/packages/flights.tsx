/**
 * Flight inventory (blocked seats) + flight dates linked to packages.
 * Flight inventory: airline, sector, cabin, blocked/sold/available seats,
 * fare, markup, selling, supplier, PNR, blocking validity.
 */
import { useState } from "react";
import { Plane, Plus, Search, Trash2, Calendar } from "lucide-react";
import { toast } from "sonner";
import {
  Card, FilterBar, NativeSelect, PageHeader, Pill, SearchBox, Stat, Stats, StatusPill,
} from "@/components/crm/kit";
import { inr } from "@/lib/crm-data";
import { usePersistentValue } from "@/lib/api/hooks";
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
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [editing, setEditing] = useState<FlightType | null>(null);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<FlightType>(emptyFlight());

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

  function openCreate() { setEditing(null); setDraft(emptyFlight()); setCreating(true); }
  function openEdit(f: FlightType) { setEditing(f); setDraft({ ...f }); setCreating(true); }
  function save() {
    if (!draft.flightNo.trim()) { toast.error("Flight number is required"); return; }
    const final = { ...draft, available: Math.max(0, draft.blocked - draft.sold), selling: sellingFromMarkup(draft.fare, draft.markup) };
    if (editing) {
      setRows((prev) => prev.map((f) => (f.id === editing.id ? { ...final, id: editing.id } : f)));
      toast.success(`Flight ${final.flightNo} updated`);
    } else {
      setRows((prev) => [{ ...final, id: nextId(rows) }, ...prev]);
      toast.success(`Flight ${final.flightNo} created`);
    }
    setCreating(false); setEditing(null);
  }
  function remove(id: number) {
    const f = rows.find((x) => x.id === id);
    setRows((prev) => prev.filter((x) => x.id !== id));
    toast.success(`Flight ${f?.flightNo} deleted`);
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
        title="Flight Inventory"
        subtitle={`${rows.length} flights · ${stats.blockedSeats} seats blocked · ${stats.soldSeats} sold · ${stats.available} open`}
        actions={<button className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors hover:bg-primary/90" onClick={openCreate}><Plus className="h-4 w-4" />New Flight</button>}
      />
      <Stats>
        <Stat label="Flights" value={stats.total} sub="Inventory entries" icon={<Plane className="h-5 w-5" />} tone="blue" />
        <Stat label="Seats Blocked" value={stats.blockedSeats} sub="Allocated" icon={<Plane className="h-5 w-5" />} tone="violet" />
        <Stat label="Seats Sold" value={stats.soldSeats} sub="Booked" icon={<Plane className="h-5 w-5" />} tone="orange" />
        <Stat label="Available" value={stats.available} sub="Open flights" icon={<Plane className="h-5 w-5" />} tone="green" />
      </Stats>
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
        addLabel="New Flight"
      />
      <FormSheet open={creating} onOpenChange={setCreating} title={editing ? `Edit — ${editing.flightNo}` : "New Flight Inventory"} onSave={save} wide>
        <FCard title="Flight Details">
          <div className="grid gap-3">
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
  const [editing, setEditing] = useState<FlightDateType | null>(null);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<FlightDateType>(() => emptyFlightDate([]));

  function openCreate() { setEditing(null); setDraft(emptyFlightDate(packages)); setCreating(true); }
  function openEdit(d: FlightDateType) { setEditing(d); setDraft({ ...d }); setCreating(true); }
  function save() {
    if (!draft.flightNo.trim()) { toast.error("Flight number is required"); return; }
    if (editing) {
      setRows((prev) => prev.map((d) => (d.id === editing.id ? { ...draft, id: editing.id } : d)));
      toast.success(`Flight date updated`);
    } else {
      setRows((prev) => [{ ...draft, id: nextId(rows) }, ...prev]);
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
