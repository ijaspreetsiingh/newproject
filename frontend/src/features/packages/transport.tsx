/**
 * City transport rates.
 * Vehicles live in Master Listings; this screen configures city-wise
 * per-km rates, minimum km/day, driver allowance and night halt charges.
 */
import { useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Bus, Car, Plus } from "lucide-react";
import { toast } from "sonner";
import {
  FilterBar, NativeSelect, PageHeader, Pill, SearchBox, Stat, Stats, StatusPill,
} from "@/components/crm/kit";
import { inr } from "@/lib/crm-data";
import { usePersistentValue } from "@/lib/api/hooks";
import { useMasterListingsCatalog } from "@/lib/master-listings";
import {
  CITY_TRANSPORT,
  type CityTransport as CityTransportType, type ActiveFlag,
} from "./data";
import {
  inputCls, Field, FieldRow, FieldRow3, FormSheet, SimpleCrudTable, NumInput, nextId, Card as FCard,
} from "./shared";

const CITIES = ["Manali", "Goa", "Srinagar", "Dubai", "Kochi", "Delhi", "Jaipur", "Shimla"];

type VehicleOption = { id: number; name: string };

/* ========================================================================= */
/* City transport tab                                                         */
/* ========================================================================= */
function emptyTransport(vehicleOptions: VehicleOption[]): CityTransportType {
  const first = vehicleOptions[0];
  return {
    id: 0,
    city: "",
    vehicleTypeId: first?.id ?? 0,
    vehicleType: first?.name ?? "",
    ratePerKm: 0,
    minKmPerDay: 0,
    driverAllowance: 0,
    nightHalt: 0,
    tollParking: 0,
    garageToGarage: false,
    status: "Active",
  };
}

export function CityTransportTab() {
  const [rows, setRows] = usePersistentValue<CityTransportType[]>(
    "inventory",
    "cityTransport",
    CITY_TRANSPORT,
  );
  const { items: masterItems } = useMasterListingsCatalog();
  const masterTransports = useMemo(
    () => masterItems.filter((item) => item.type === "transports"),
    [masterItems],
  );
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<CityTransportType | null>(null);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<CityTransportType>(() => emptyTransport([]));
  const savingRef = useRef(false);

  // Master Listings transports are the primary source; existing saved rows (and
  // the row being edited) stay selectable so older rate cards never break.
  const vehicleOptions = useMemo<VehicleOption[]>(() => {
    const seen = new Set<string>();
    const out: VehicleOption[] = [];
    const add = (name: string) => {
      const clean = name.trim();
      const key = clean.toLowerCase();
      if (!clean || seen.has(key)) return;
      seen.add(key);
      out.push({ id: out.length + 1, name: clean });
    };
    for (const item of masterTransports) add(item.name);
    for (const row of rows) add(row.vehicleType);
    if (draft.vehicleType) add(draft.vehicleType);
    return out;
  }, [masterTransports, rows, draft.vehicleType]);

  const filtered = rows.filter(
    (r) => !search || `${r.city} ${r.vehicleType}`.toLowerCase().includes(search.toLowerCase()),
  );

  const stats = {
    total: rows.length,
    active: rows.filter((r) => r.status === "Active").length,
    avgRate: rows.length ? Math.round(rows.reduce((s, r) => s + r.ratePerKm, 0) / rows.length) : 0,
    cities: new Set(rows.map((r) => r.city)).size,
  };

  function openCreate() {
    savingRef.current = false;
    setEditing(null);
    setDraft(emptyTransport(vehicleOptions));
    setCreating(true);
  }
  function openEdit(r: CityTransportType) {
    savingRef.current = false;
    const match = vehicleOptions.find(
      (v) => v.name.trim().toLowerCase() === r.vehicleType.trim().toLowerCase(),
    );
    const normalized: CityTransportType = {
      ...r,
      vehicleTypeId: match?.id ?? r.vehicleTypeId,
      vehicleType: match?.name ?? r.vehicleType,
    };
    setEditing(normalized);
    setDraft(normalized);
    setCreating(true);
  }
  function save() {
    if (savingRef.current) return;
    const city = draft.city.trim();
    if (!city) { toast.error("City is required"); return; }
    const vt =
      vehicleOptions.find((v) => v.id === draft.vehicleTypeId) ??
      vehicleOptions.find(
        (v) => v.name.trim().toLowerCase() === draft.vehicleType.trim().toLowerCase(),
      );
    if (!vt) {
      toast.error("Pick a vehicle from Master Listings. Add one there if the list is empty.");
      return;
    }
    if (draft.ratePerKm <= 0) { toast.error("Rate per km must be greater than 0"); return; }
    if (draft.minKmPerDay < 0 || draft.driverAllowance < 0 || draft.nightHalt < 0 || draft.tollParking < 0) {
      toast.error("Rate values cannot be negative");
      return;
    }
    const duplicate = rows.some(
      (r) =>
        r.id !== editing?.id &&
        r.city.trim().toLowerCase() === city.toLowerCase() &&
        r.vehicleType.trim().toLowerCase() === vt.name.trim().toLowerCase(),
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
      <div className="rounded-xl border border-border/70 bg-muted/25 px-3.5 py-2.5 text-xs text-muted-foreground">
        Vehicles are managed in{" "}
        <Link to="/master-listings" className="font-semibold text-primary hover:underline">
          Master Listings
        </Link>
        . Configure city-wise per-km rates, driver allowance and night halt charges here.
        {masterTransports.length > 0 ? (
          <span className="ml-1 font-medium text-foreground">
            ({masterTransports.length} transport option{masterTransports.length === 1 ? "" : "s"} available to pick.)
          </span>
        ) : (
          <span className="ml-1 font-medium text-foreground">
            Add transport vehicles in Master Listings first.
          </span>
        )}
      </div>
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
              <Field label="Vehicle *">
                <NativeSelect
                  value={draft.vehicleTypeId ? String(draft.vehicleTypeId) : ""}
                  onChange={(v) => {
                    const vt = vehicleOptions.find((x) => String(x.id) === v);
                    setDraft({ ...draft, vehicleTypeId: vt?.id ?? 0, vehicleType: vt?.name ?? "" });
                  }}
                  options={vehicleOptions.map((x) => ({ value: String(x.id), label: x.name }))}
                  placeholder={
                    vehicleOptions.length === 0
                      ? "Add transport vehicles in Master Listings first"
                      : undefined
                  }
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
