/**
 * City transport rates backed by the normalized /transport-rates API
 * (the legacy `cityTransport` / `vehicleTypes` collections are retired).
 */
import { useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Bus, Car, Plus } from "lucide-react";
import { toast } from "sonner";
import {
  FilterBar, NativeSelect, PageHeader, SearchBox, Stat, Stats, StatusPill,
} from "@/components/crm/kit";
import { inr } from "@/lib/crm-data";
import { useMasterListingsCatalog } from "@/lib/master-listings";
import {
  useCreateTransportRate,
  useDeleteTransportRate,
  useTransportRates,
  useUpdateTransportRate,
} from "@/lib/api/hooks";
import type { TransportRateDto } from "@/lib/api/types";
import {
  inputCls, Field, FieldRow, FieldRow3, FormSheet, SimpleCrudTable, NumInput, Card as FCard,
} from "./shared";

const BASIS_OPTIONS = ["Per km", "Per day", "Per trip", "Per person"];

type TransportDraft = {
  id: string;
  city: string;
  vehicleType: string;
  vehicleCode: string;
  capacity: number;
  ac: boolean;
  basis: string;
  costPrice: number;
  sellingPrice: number;
  minKmPerDay: number;
  driverAllowance: number;
  nightHalt: number;
  tollParking: number;
  currency: string;
  season: string;
  validFrom: string;
  validTo: string;
  notes: string;
  active: boolean;
};

function emptyDraft(): TransportDraft {
  return {
    id: "",
    city: "",
    vehicleType: "",
    vehicleCode: "",
    capacity: 4,
    ac: true,
    basis: "Per km",
    costPrice: 0,
    sellingPrice: 0,
    minKmPerDay: 0,
    driverAllowance: 0,
    nightHalt: 0,
    tollParking: 0,
    currency: "INR",
    season: "All year",
    validFrom: "",
    validTo: "",
    notes: "",
    active: true,
  };
}

function toDraft(rate: TransportRateDto): TransportDraft {
  return {
    id: rate.id,
    city: rate.city,
    vehicleType: rate.vehicleType,
    vehicleCode: rate.vehicleCode,
    capacity: rate.capacity,
    ac: rate.ac,
    basis: rate.basis,
    costPrice: rate.costPrice,
    sellingPrice: rate.sellingPrice,
    minKmPerDay: rate.minKmPerDay,
    driverAllowance: rate.driverAllowance,
    nightHalt: rate.nightHalt,
    tollParking: rate.tollParking,
    currency: rate.currency,
    season: rate.season,
    validFrom: rate.validFrom ?? "",
    validTo: rate.validTo ?? "",
    notes: rate.notes,
    active: rate.active,
  };
}

function toPayload(draft: TransportDraft): Record<string, unknown> {
  return {
    city: draft.city.trim(),
    vehicleType: draft.vehicleType.trim(),
    vehicleCode: draft.vehicleCode.trim(),
    capacity: Math.max(1, Math.round(draft.capacity)),
    ac: draft.ac,
    basis: draft.basis,
    costPrice: draft.costPrice,
    sellingPrice: draft.sellingPrice,
    minKmPerDay: draft.minKmPerDay,
    driverAllowance: draft.driverAllowance,
    nightHalt: draft.nightHalt,
    tollParking: draft.tollParking,
    currency: draft.currency.trim() || "INR",
    season: draft.season.trim() || "All year",
    validFrom: draft.validFrom,
    validTo: draft.validTo,
    notes: draft.notes.trim(),
    active: draft.active,
  };
}

export function CityTransportTab() {
  const { data, isLoading } = useTransportRates({ inactive: true });
  const createRate = useCreateTransportRate();
  const updateRate = useUpdateTransportRate();
  const deleteRate = useDeleteTransportRate();
  const { items: masterItems } = useMasterListingsCatalog();
  const rows = useMemo(() => data?.items ?? [], [data]);
  const masterTransports = useMemo(
    () => masterItems.filter((item) => item.type === "transports"),
    [masterItems],
  );

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<TransportRateDto | null>(null);
  const [draft, setDraft] = useState<TransportDraft>(emptyDraft());
  const [busyId, setBusyId] = useState<string | null>(null);
  const savingRef = useRef(false);

  const vehicleOptions = useMemo(() => {
    const names = new Set<string>();
    for (const item of masterTransports) if (item.name.trim()) names.add(item.name.trim());
    for (const row of rows) if (row.vehicleType.trim()) names.add(row.vehicleType.trim());
    return [...names].sort((a, b) => a.localeCompare(b));
  }, [masterTransports, rows]);

  const filtered = useMemo(
    () =>
      rows.filter((r) => {
        if (statusFilter === "Active" && !r.active) return false;
        if (statusFilter === "Inactive" && r.active) return false;
        if (
          search &&
          !`${r.city} ${r.vehicleType} ${r.basis}`.toLowerCase().includes(search.toLowerCase())
        ) {
          return false;
        }
        return true;
      }),
    [rows, search, statusFilter],
  );

  const stats = useMemo(
    () => ({
      total: rows.length,
      active: rows.filter((r) => r.active).length,
      avgRate: rows.length
        ? Math.round(rows.reduce((s, r) => s + r.sellingPrice, 0) / rows.length)
        : 0,
      cities: new Set(rows.map((r) => r.city).filter(Boolean)).size,
    }),
    [rows],
  );

  function openCreate() {
    savingRef.current = false;
    setEditing(null);
    setDraft(emptyDraft());
    setCreating(true);
  }
  function openEdit(rate: TransportRateDto) {
    savingRef.current = false;
    setEditing(rate);
    setDraft(toDraft(rate));
    setCreating(true);
  }

  async function save() {
    if (savingRef.current) return;
    if (!draft.vehicleType.trim()) { toast.error("Pick or type a vehicle"); return; }
    if (draft.sellingPrice <= 0) { toast.error("Selling rate must be greater than 0"); return; }
    if (draft.costPrice < 0 || draft.minKmPerDay < 0 || draft.driverAllowance < 0 || draft.nightHalt < 0 || draft.tollParking < 0) {
      toast.error("Rate values cannot be negative");
      return;
    }
    if (draft.validFrom && draft.validTo && draft.validTo < draft.validFrom) {
      toast.error("Valid-to date cannot be before valid-from date");
      return;
    }
    savingRef.current = true;
    try {
      if (editing) {
        await updateRate.mutateAsync({ id: editing.id, input: toPayload(draft) });
        toast.success(`Transport for ${draft.city || "all cities"} updated`);
      } else {
        await createRate.mutateAsync(toPayload(draft));
        toast.success(`Transport for ${draft.city || "all cities"} created`);
      }
      setCreating(false);
      setEditing(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save transport rate");
    } finally {
      savingRef.current = false;
    }
  }

  async function remove(rate: TransportRateDto) {
    if (!window.confirm(`Delete the ${rate.vehicleType} rate in ${rate.city || "all cities"}?`)) return;
    setBusyId(rate.id);
    try {
      await deleteRate.mutateAsync(rate.id);
      toast.success(`Transport for ${rate.city || "all cities"} deleted`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete transport rate");
    } finally {
      setBusyId(null);
    }
  }

  const tableRows = filtered.map((r, index) => ({
    id: index + 1,
    cells: [
      <span key="city" className="font-medium">{r.city || "All cities"}</span>,
      <div key="v">
        <p className="font-medium">{r.vehicleType}</p>
        <p className="text-xs text-muted-foreground">{r.capacity} pax · {r.ac ? "AC" : "Non-AC"}</p>
      </div>,
      r.basis,
      <span key="sell" className="font-semibold">{inr(r.sellingPrice)}</span>,
      <span key="cost" className="font-mono">{inr(r.costPrice)}</span>,
      `${r.minKmPerDay} km`,
      inr(r.driverAllowance),
      inr(r.nightHalt),
      inr(r.tollParking),
      <StatusPill key="st" v={r.active ? "Active" : "Inactive"} />,
    ],
  }));

  return (
    <div className="space-y-5">
      <PageHeader
        title="City Transport Rates"
        subtitle={`${stats.total} rate entries · ${stats.cities} cities · ₹${stats.avgRate} avg`}
        actions={
          <button
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors hover:bg-primary/90"
            onClick={openCreate}
          >
            <Plus className="h-4 w-4" />New Rate
          </button>
        }
      />
      <Stats>
        <Stat label="Rate Entries" value={stats.total} sub="City × vehicle" icon={<Car className="h-5 w-5" />} tone="blue" />
        <Stat label="Active" value={stats.active} sub="Bookable" icon={<Car className="h-5 w-5" />} tone="green" />
        <Stat label="Avg Rate" value={`₹${stats.avgRate}`} sub="Across vehicles" icon={<Bus className="h-5 w-5" />} tone="violet" />
        <Stat label="Cities" value={stats.cities} sub="Covered" icon={<Bus className="h-5 w-5" />} tone="orange" />
      </Stats>
      <div className="rounded-xl border border-border/70 bg-muted/25 px-3.5 py-2.5 text-xs text-muted-foreground">
        Vehicles are managed in{" "}
        <Link to="/master-listings" className="font-semibold text-primary hover:underline">
          Master Listings
        </Link>
        . Rates now live in the shared transport rate master, so quotations price
        from the same source.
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
      <FilterBar
        right={
          <NativeSelect
            value={statusFilter}
            onChange={setStatusFilter}
            options={["All statuses", "Active", "Inactive"]}
            placeholder="Status"
          />
        }
      >
        <SearchBox placeholder="Search city, vehicle…" value={search} onChange={setSearch} />
      </FilterBar>
      <SimpleCrudTable
        title="Transport Rates"
        description="Per-km / per-day / per-trip pricing with allowances"
        columns={[
          { key: "city", label: "City" },
          { key: "v", label: "Vehicle" },
          { key: "basis", label: "Basis" },
          { key: "sell", label: "Selling", align: "right" },
          { key: "cost", label: "Cost", align: "right" },
          { key: "mk", label: "Min Km/Day", align: "center" },
          { key: "da", label: "Driver Allow.", align: "right" },
          { key: "nh", label: "Night Halt", align: "right" },
          { key: "tp", label: "Toll/Parking", align: "right" },
          { key: "st", label: "Status" },
        ]}
        rows={tableRows}
        items={filtered.map((r, index) => ({ ...r, id: index + 1 }))}
        onAdd={openCreate}
        onEdit={(item) => {
          const real = filtered[item.id - 1];
          if (real) openEdit(real);
        }}
        onDelete={(item) => {
          const real = filtered[item.id - 1];
          if (real && busyId !== real.id) void remove(real);
        }}
        addLabel="New Rate"
        empty={isLoading ? "Loading transport rates…" : "No transport rates yet. Click New Rate to add one."}
      />
      <FormSheet
        open={creating}
        onOpenChange={setCreating}
        title={editing ? `Edit — ${editing.city || "All cities"}` : "New Transport Rate"}
        onSave={() => void save()}
      >
        <FCard title="City & Vehicle">
          <div className="grid gap-3">
            <FieldRow>
              <Field label="City">
                <input
                  className={inputCls}
                  list="transport-city-list"
                  value={draft.city}
                  onChange={(e) => setDraft({ ...draft, city: e.target.value })}
                  placeholder="Manali (leave blank for all cities)"
                />
                <datalist id="transport-city-list">
                  {[...new Set([...rows.map((r) => r.city), ...vehicleOptions.map(() => "")])].filter(Boolean).map((city) => (
                    <option key={city} value={city} />
                  ))}
                </datalist>
              </Field>
              <Field label="Vehicle *">
                <input
                  className={inputCls}
                  list="transport-vehicle-list"
                  value={draft.vehicleType}
                  onChange={(e) => setDraft({ ...draft, vehicleType: e.target.value })}
                  placeholder="Swift Dzire / Innova"
                />
                <datalist id="transport-vehicle-list">
                  {vehicleOptions.map((name) => <option key={name} value={name} />)}
                </datalist>
              </Field>
            </FieldRow>
            <FieldRow3>
              <Field label="Vehicle Code">
                <input className={inputCls} value={draft.vehicleCode} onChange={(e) => setDraft({ ...draft, vehicleCode: e.target.value })} placeholder="SEDAN" />
              </Field>
              <Field label="Capacity (pax)">
                <NumInput value={draft.capacity} onChange={(v) => setDraft({ ...draft, capacity: v })} />
              </Field>
              <Field label="Basis">
                <NativeSelect value={draft.basis} onChange={(v) => setDraft({ ...draft, basis: v })} options={BASIS_OPTIONS} />
              </Field>
            </FieldRow3>
          </div>
        </FCard>
        <FCard title="Pricing & Charges">
          <div className="grid gap-3">
            <FieldRow3>
              <Field label="Supplier Cost *"><NumInput value={draft.costPrice} onChange={(v) => setDraft({ ...draft, costPrice: v })} /></Field>
              <Field label="Selling Rate *"><NumInput value={draft.sellingPrice} onChange={(v) => setDraft({ ...draft, sellingPrice: v })} /></Field>
              <Field label="Currency">
                <input className={inputCls} value={draft.currency} onChange={(e) => setDraft({ ...draft, currency: e.target.value.toUpperCase() })} placeholder="INR" />
              </Field>
            </FieldRow3>
            <FieldRow3>
              <Field label="Min Km / Day"><NumInput value={draft.minKmPerDay} onChange={(v) => setDraft({ ...draft, minKmPerDay: v })} /></Field>
              <Field label="Driver Allowance"><NumInput value={draft.driverAllowance} onChange={(v) => setDraft({ ...draft, driverAllowance: v })} /></Field>
              <Field label="Night Halt"><NumInput value={draft.nightHalt} onChange={(v) => setDraft({ ...draft, nightHalt: v })} /></Field>
            </FieldRow3>
            <FieldRow3>
              <Field label="Toll / Parking"><NumInput value={draft.tollParking} onChange={(v) => setDraft({ ...draft, tollParking: v })} /></Field>
              <Field label="Valid From">
                <input type="date" className={inputCls} value={draft.validFrom} onChange={(e) => setDraft({ ...draft, validFrom: e.target.value })} />
              </Field>
              <Field label="Valid To">
                <input type="date" className={inputCls} value={draft.validTo} onChange={(e) => setDraft({ ...draft, validTo: e.target.value })} />
              </Field>
            </FieldRow3>
            <FieldRow>
              <Field label="Season">
                <input className={inputCls} value={draft.season} onChange={(e) => setDraft({ ...draft, season: e.target.value })} placeholder="All year" />
              </Field>
              <Field label="Status">
                <NativeSelect value={draft.active ? "Active" : "Inactive"} onChange={(v) => setDraft({ ...draft, active: v === "Active" })} options={["Active", "Inactive"]} />
              </Field>
            </FieldRow>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={draft.ac}
                onChange={(e) => setDraft({ ...draft, ac: e.target.checked })}
                className="h-4 w-4 accent-primary"
              />
              Air-conditioned vehicle
            </label>
            <Field label="Notes">
              <input className={inputCls} value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} placeholder="Internal note" />
            </Field>
          </div>
        </FCard>
      </FormSheet>
    </div>
  );
}
