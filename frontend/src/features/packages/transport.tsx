/**
 * City transport rates + vehicle-type master.
 * City transport: per-km rate, min km/day, driver allowance, night halt,
 * toll/parking, garage-to-garage flag.
 */
import { useRef, useState } from "react";
import { Bus, Car, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  Card, FilterBar, NativeSelect, PageHeader, Pill, SearchBox, Stat, Stats, StatusPill,
} from "@/components/crm/kit";
import { inr } from "@/lib/crm-data";
import { usePersistentValue } from "@/lib/api/hooks";
import {
  CITY_TRANSPORT, VEHICLE_TYPES,
  type CityTransport as CityTransportType, type VehicleType, type ActiveFlag,
} from "./data";
import {
  inputCls, Field, FieldRow, FieldRow3, FormSheet, SimpleCrudTable, NumInput, nextId, Card as FCard,
} from "./shared";

const CITIES = ["Manali", "Goa", "Srinagar", "Dubai", "Kochi", "Delhi", "Jaipur", "Shimla"];

/* ========================================================================= */
/* City transport tab                                                         */
/* ========================================================================= */
function emptyTransport(vehicleTypes: VehicleType[]): CityTransportType {
  const first = vehicleTypes[0];
  return { id: 0, city: "", vehicleTypeId: first?.id ?? 0, vehicleType: first?.name ?? "", ratePerKm: 0, minKmPerDay: 0, driverAllowance: 0, nightHalt: 0, tollParking: 0, garageToGarage: false, status: "Active" };
}

export function CityTransportTab() {
  const [rows, setRows] = usePersistentValue<CityTransportType[]>(
    "inventory",
    "cityTransport",
    CITY_TRANSPORT,
  );
  const [vehicleTypes] = usePersistentValue<VehicleType[]>("inventory", "vehicleTypes", VEHICLE_TYPES);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<CityTransportType | null>(null);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<CityTransportType>(() => emptyTransport([]));
  const savingRef = useRef(false);

  const filtered = rows.filter((r) => !search || `${r.city} ${r.vehicleType}`.toLowerCase().includes(search.toLowerCase()));

  const stats = {
    total: rows.length,
    active: rows.filter((r) => r.status === "Active").length,
    avgRate: rows.length ? Math.round(rows.reduce((s, r) => s + r.ratePerKm, 0) / rows.length) : 0,
    cities: new Set(rows.map((r) => r.city)).size,
  };

  function openCreate() { savingRef.current = false; setEditing(null); setDraft(emptyTransport(vehicleTypes)); setCreating(true); }
  function openEdit(r: CityTransportType) {
    savingRef.current = false;
    const normalized: CityTransportType = {
      ...r,
      vehicleTypeId: r.vehicleTypeId || vehicleTypes.find((v) => v.name === r.vehicleType)?.id || 0,
    };
    setEditing(normalized);
    setDraft(normalized);
    setCreating(true);
  }
  function save() {
    if (savingRef.current) return;
    const city = draft.city.trim();
    if (!city) { toast.error("City is required"); return; }
    const vt = vehicleTypes.find((v) => v.id === draft.vehicleTypeId);
    if (!vt) { toast.error("Pick a vehicle type. Add one in Vehicle Types if the list is empty."); return; }
    if (draft.ratePerKm <= 0) { toast.error("Rate per km must be greater than 0"); return; }
    if (draft.minKmPerDay < 0 || draft.driverAllowance < 0 || draft.nightHalt < 0 || draft.tollParking < 0) {
      toast.error("Rate values cannot be negative");
      return;
    }
    const duplicate = rows.some(
      (r) =>
        r.id !== editing?.id &&
        r.city.trim().toLowerCase() === city.toLowerCase() &&
        (r.vehicleTypeId === vt.id ||
          r.vehicleType.trim().toLowerCase() === vt.name.trim().toLowerCase()),
    );
    if (duplicate) {
      toast.error(`${city} already has a rate for ${vt.name}. Edit that row instead.`);
      return;
    }
    savingRef.current = true;
    const final = {
      ...draft,
      city,
      vehicleTypeId: vt.id,
      vehicleType: vt.name,
    };
    if (editing) {
      setRows((prev) => prev.map((r) => (r.id === editing.id ? { ...final, id: editing.id } : r)));
      toast.success(`Transport for ${final.city} updated`);
    } else {
      setRows((prev) => [{ ...final, id: nextId(prev) }, ...prev]);
      toast.success(`Transport for ${final.city} created`);
    }
    setCreating(false); setEditing(null);
  }
  function remove(id: number) {
    const r = rows.find((x) => x.id === id);
    setRows((prev) => prev.filter((x) => x.id !== id));
    toast.success(`Transport for ${r?.city} deleted`);
  }

  const tableRows = filtered.map((r) => ({
    id: r.id,
    cells: [
      <span key="city" className="font-medium">{r.city}</span>,
      r.vehicleType,
      <span key="rk" className="font-semibold">{inr(r.ratePerKm)}</span>,
      `${r.minKmPerDay} km`,
      inr(r.driverAllowance),
      inr(r.nightHalt),
      inr(r.tollParking),
      r.garageToGarage ? <Pill key="g" tone="blue">G2G</Pill> : <span key="g" className="text-muted-foreground">—</span>,
      <StatusPill key="st" v={r.status} />,
    ],
  }));

  return (
    <div className="space-y-5">
      <PageHeader
        title="City Transport Rates"
        subtitle={`${rows.length} rate entries · ${stats.cities} cities · ₹${stats.avgRate}/km avg`}
        actions={<button className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors hover:bg-primary/90" onClick={openCreate}><Plus className="h-4 w-4" />New Rate</button>}
      />
      <Stats>
        <Stat label="Rate Entries" value={stats.total} sub="City × vehicle" icon={<Car className="h-5 w-5" />} tone="blue" />
        <Stat label="Active" value={stats.active} sub="Bookable" icon={<Car className="h-5 w-5" />} tone="green" />
        <Stat label="Avg Rate/Km" value={`₹${stats.avgRate}`} sub="Across cities" icon={<Bus className="h-5 w-5" />} tone="violet" />
        <Stat label="Cities" value={stats.cities} sub="Covered" icon={<Bus className="h-5 w-5" />} tone="orange" />
      </Stats>
      <FilterBar><SearchBox placeholder="Search city, vehicle…" value={search} onChange={setSearch} /></FilterBar>
      <SimpleCrudTable
        title="City-wise Transport Rates"
        columns={[
          { key: "city", label: "City" },
          { key: "vt", label: "Vehicle" },
          { key: "rk", label: "Rate/Km", align: "right" },
          { key: "mk", label: "Min Km/Day", align: "center" },
          { key: "da", label: "Driver Allow.", align: "right" },
          { key: "nh", label: "Night Halt", align: "right" },
          { key: "tp", label: "Toll/Parking", align: "right" },
          { key: "g2g", label: "Garage2Garage" },
          { key: "st", label: "Status" },
        ]}
        rows={tableRows}
        items={rows}
        onAdd={openCreate}
        onEdit={openEdit}
        onDelete={(item) => remove(item.id)}
      />
      <FormSheet open={creating} onOpenChange={setCreating} title={editing ? `Edit — ${editing.city}` : "New Transport Rate"} onSave={save}>
        <FCard title="Details">
          <div className="grid gap-3">
            <FieldRow>
              <Field label="City *">
                <input
                  className={inputCls}
                  list="transport-city-list"
                  value={draft.city}
                  onChange={(e) => setDraft({ ...draft, city: e.target.value })}
                  placeholder="Manali"
                />
                <datalist id="transport-city-list">
                  {Array.from(new Set([...rows.map((r) => r.city), ...CITIES])).filter(Boolean).map((city) => (
                    <option key={city} value={city} />
                  ))}
                </datalist>
              </Field>
              <Field label="Vehicle Type *">
                <NativeSelect
                  value={draft.vehicleTypeId ? String(draft.vehicleTypeId) : ""}
                  onChange={(v) => {
                    const vt = vehicleTypes.find((x) => String(x.id) === v);
                    setDraft({ ...draft, vehicleTypeId: vt?.id ?? 0, vehicleType: vt?.name ?? "" });
                  }}
                  options={vehicleTypes.map((x) => ({ value: String(x.id), label: x.name }))}
                  placeholder={vehicleTypes.length === 0 ? "No vehicle types yet" : undefined}
                />
              </Field>
            </FieldRow>
            <FieldRow3>
              <Field label="Rate / Km (₹) *"><NumInput value={draft.ratePerKm} onChange={(v) => setDraft({ ...draft, ratePerKm: v })} /></Field>
              <Field label="Min Km / Day"><NumInput value={draft.minKmPerDay} onChange={(v) => setDraft({ ...draft, minKmPerDay: v })} /></Field>
              <Field label="Driver Allowance (₹)"><NumInput value={draft.driverAllowance} onChange={(v) => setDraft({ ...draft, driverAllowance: v })} /></Field>
            </FieldRow3>
            <FieldRow3>
              <Field label="Night Halt (₹)"><NumInput value={draft.nightHalt} onChange={(v) => setDraft({ ...draft, nightHalt: v })} /></Field>
              <Field label="Toll / Parking (₹)"><NumInput value={draft.tollParking} onChange={(v) => setDraft({ ...draft, tollParking: v })} /></Field>
              <Field label="Status"><NativeSelect value={draft.status} onChange={(v) => setDraft({ ...draft, status: v as ActiveFlag })} options={["Active", "Inactive"]} /></Field>
            </FieldRow3>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={draft.garageToGarage} onChange={(e) => setDraft({ ...draft, garageToGarage: e.target.checked })} className="h-4 w-4 accent-primary" />
              Garage-to-garage billing (charges both ways)
            </label>
          </div>
        </FCard>
      </FormSheet>
    </div>
  );
}

/* ========================================================================= */
/* Vehicle types tab                                                          */
/* ========================================================================= */
function emptyVehicle(): VehicleType {
  return { id: 0, name: "", code: "", capacity: 4, ac: "AC", fuelType: "Diesel", bags: 2, category: "Cab", status: "Active" };
}

export function VehicleTypesTab() {
  const [rows, setRows] = usePersistentValue<VehicleType[]>(
    "inventory",
    "vehicleTypes",
    VEHICLE_TYPES,
  );
  const [editing, setEditing] = useState<VehicleType | null>(null);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<VehicleType>(emptyVehicle());
  const savingRef = useRef(false);

  function openCreate() { savingRef.current = false; setEditing(null); setDraft(emptyVehicle()); setCreating(true); }
  function openEdit(v: VehicleType) { savingRef.current = false; setEditing(v); setDraft({ ...v }); setCreating(true); }
  function save() {
    if (savingRef.current) return;
    if (!draft.name.trim()) { toast.error("Name is required"); return; }
    savingRef.current = true;
    const final = { ...draft, name: draft.name.trim(), code: draft.code.trim() };
    if (editing) {
      setRows((prev) => prev.map((v) => (v.id === editing.id ? { ...final, id: editing.id } : v)));
      toast.success(`Vehicle "${final.name}" updated`);
    } else {
      setRows((prev) => [{ ...final, id: nextId(prev) }, ...prev]);
      toast.success(`Vehicle "${final.name}" created`);
    }
    setCreating(false); setEditing(null);
  }
  function remove(id: number) {
    const v = rows.find((x) => x.id === id);
    setRows((prev) => prev.filter((x) => x.id !== id));
    toast.success(`"${v?.name}" deleted`);
  }

  const tableRows = rows.map((v) => ({
    id: v.id,
    cells: [
      <span key="code" className="font-mono text-xs">{v.code}</span>,
      <span key="name" className="font-medium">{v.name}</span>,
      <span key="cap" className="text-center">{v.capacity}</span>,
      v.ac === "AC" ? <Pill key="ac" tone="blue">AC</Pill> : <Pill key="ac" tone="gray">Non-AC</Pill>,
      v.fuelType,
      v.bags,
      v.category,
      <StatusPill key="st" v={v.status} />,
    ],
  }));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Vehicle Types"
        subtitle={`${rows.length} vehicle types in the fleet master`}
        actions={<button className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors hover:bg-primary/90" onClick={openCreate}><Plus className="h-4 w-4" />New Vehicle</button>}
      />
      <SimpleCrudTable
        title="Vehicle Type Master"
        columns={[
          { key: "code", label: "Code" },
          { key: "name", label: "Vehicle" },
          { key: "cap", label: "Capacity", align: "center" },
          { key: "ac", label: "AC" },
          { key: "fuel", label: "Fuel" },
          { key: "bags", label: "Bags", align: "center" },
          { key: "cat", label: "Category" },
          { key: "st", label: "Status" },
        ]}
        rows={tableRows}
        items={rows}
        onAdd={openCreate}
        onEdit={openEdit}
        onDelete={(item) => remove(item.id)}
      />
      <FormSheet open={creating} onOpenChange={setCreating} title={editing ? `Edit — ${editing.name}` : "New Vehicle Type"} onSave={save}>
        <FCard title="Details">
          <div className="grid gap-3">
            <FieldRow>
              <Field label="Name *"><input className={inputCls} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Innova Crysta" /></Field>
              <Field label="Code"><input className={inputCls} value={draft.code} onChange={(e) => setDraft({ ...draft, code: e.target.value })} placeholder="INV" /></Field>
            </FieldRow>
            <FieldRow3>
              <Field label="Capacity (seats)"><NumInput value={draft.capacity} onChange={(v) => setDraft({ ...draft, capacity: v })} /></Field>
              <Field label="Bags Capacity"><NumInput value={draft.bags} onChange={(v) => setDraft({ ...draft, bags: v })} /></Field>
              <Field label="AC">
                <NativeSelect value={draft.ac} onChange={(v) => setDraft({ ...draft, ac: v as "AC" | "Non-AC" })} options={["AC", "Non-AC"]} />
              </Field>
            </FieldRow3>
            <FieldRow>
              <Field label="Fuel Type"><input className={inputCls} value={draft.fuelType} onChange={(e) => setDraft({ ...draft, fuelType: e.target.value })} placeholder="Diesel" /></Field>
              <Field label="Category"><input className={inputCls} value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })} placeholder="MPV" /></Field>
            </FieldRow>
            <Field label="Status"><NativeSelect value={draft.status} onChange={(v) => setDraft({ ...draft, status: v as ActiveFlag })} options={["Active", "Inactive"]} /></Field>
          </div>
        </FCard>
      </FormSheet>
    </div>
  );
}
