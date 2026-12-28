/**
 * Hotel-side inventory backed by the normalized Phase 1 APIs.
 *
 * - Room Rates    -> GET/POST/PATCH/DELETE /hotel-rates (meal supplements,
 *                    season window, occupancy pricing, supplier link).
 * - Room Types    -> derived from the configured hotel rates (the legacy
 *                    roomCategories collection is retired).
 * - Availability  -> /hotel-allotments (total rooms, holds and releases).
 */
import { useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { BedDouble, Hotel as HotelIcon, Plus } from "lucide-react";
import { toast } from "sonner";
import {
  FilterBar, NativeSelect, PageHeader, Pill, SearchBox, Stat, Stats, StatusPill,
} from "@/components/crm/kit";
import { inr } from "@/lib/crm-data";
import { useMasterListingsCatalog } from "@/lib/master-listings";
import {
  useCreateHotelAllotment,
  useCreateHotelRate,
  useDeleteHotelAllotment,
  useDeleteHotelRate,
  useHoldHotelAllotment,
  useHotelAllotments,
  useHotelRates,
  useReleaseHotelAllotment,
  useUpdateHotelAllotment,
  useUpdateHotelRate,
} from "@/lib/api/hooks";
import type { HotelAllotmentDto, HotelRateDto } from "@/lib/api/types";
import { MEAL_PLANS, MEAL_PLAN_LABEL } from "./types";
import {
  inputCls, Field, FieldRow, FieldRow3, FormSheet, SimpleCrudTable, NumInput,
  Card as FCard,
} from "./shared";

const BASIS_OPTIONS = [
  "Per room per night",
  "Per person per night",
  "Per room per stay",
  "Per person per stay",
];
const MEAL_CODES = ["EP", "CP", "MAP", "AP"] as const;
type MealCode = (typeof MEAL_CODES)[number];

type RateDraft = {
  id: string;
  hotelName: string;
  city: string;
  country: string;
  roomType: string;
  mealPlan: MealCode;
  season: string;
  seasonFrom: string;
  seasonTo: string;
  validFrom: string;
  validTo: string;
  costPrice: number;
  sellingPrice: number;
  currency: string;
  basis: string;
  cancellation: string;
  supplierName: string;
  mealSupplements: Record<string, number>;
  single: number;
  double: number;
  triple: number;
  extraBed: number;
  childWithBed: number;
  childNoBed: number;
  notes: string;
  active: boolean;
};

function emptyRate(): RateDraft {
  return {
    id: "",
    hotelName: "",
    city: "",
    country: "",
    roomType: "Standard",
    mealPlan: "CP",
    season: "All year",
    seasonFrom: "",
    seasonTo: "",
    validFrom: "",
    validTo: "",
    costPrice: 0,
    sellingPrice: 0,
    currency: "INR",
    basis: "Per room per night",
    cancellation: "",
    supplierName: "",
    mealSupplements: {},
    single: 0,
    double: 0,
    triple: 0,
    extraBed: 0,
    childWithBed: 0,
    childNoBed: 0,
    notes: "",
    active: true,
  };
}

function rateToDraft(rate: HotelRateDto): RateDraft {
  const occ = rate.occupancyPricing ?? {};
  return {
    id: rate.id,
    hotelName: rate.hotelName,
    city: rate.city,
    country: rate.country,
    roomType: rate.roomType,
    mealPlan: (MEAL_CODES as readonly string[]).includes(rate.mealPlan)
      ? (rate.mealPlan as MealCode)
      : "EP",
    season: rate.season,
    seasonFrom: rate.seasonFrom ?? "",
    seasonTo: rate.seasonTo ?? "",
    validFrom: rate.validFrom ?? "",
    validTo: rate.validTo ?? "",
    costPrice: rate.costPrice,
    sellingPrice: rate.sellingPrice,
    currency: rate.currency,
    basis: rate.basis,
    cancellation: rate.cancellation,
    supplierName: rate.supplierName,
    mealSupplements: { ...(rate.mealSupplements ?? {}) },
    single: Number(occ["single"] ?? 0),
    double: Number(occ["double"] ?? 0),
    triple: Number(occ["triple"] ?? 0),
    extraBed: Number(occ["extraBed"] ?? 0),
    childWithBed: Number(occ["childWithBed"] ?? 0),
    childNoBed: Number(occ["childNoBed"] ?? 0),
    notes: rate.notes,
    active: rate.active,
  };
}

function draftToPayload(draft: RateDraft): Record<string, unknown> {
  const supplements: Record<string, number> = {};
  for (const plan of MEAL_CODES) {
    const value = Number(draft.mealSupplements[plan] ?? 0);
    if (Number.isFinite(value) && value > 0) supplements[plan] = value;
  }
  return {
    hotelName: draft.hotelName.trim(),
    city: draft.city.trim(),
    country: draft.country.trim(),
    roomType: draft.roomType.trim() || "Standard",
    mealPlan: draft.mealPlan,
    season: draft.season.trim() || "All year",
    seasonFrom: draft.seasonFrom.trim(),
    seasonTo: draft.seasonTo.trim(),
    validFrom: draft.validFrom,
    validTo: draft.validTo,
    costPrice: draft.costPrice,
    sellingPrice: draft.sellingPrice,
    currency: draft.currency.trim() || "INR",
    basis: draft.basis,
    cancellation: draft.cancellation.trim(),
    supplierName: draft.supplierName.trim(),
    mealSupplements: supplements,
    occupancyPricing: {
      single: draft.single,
      double: draft.double,
      triple: draft.triple,
      extraBed: draft.extraBed,
      childWithBed: draft.childWithBed,
      childNoBed: draft.childNoBed,
    },
    notes: draft.notes.trim(),
    active: draft.active,
  };
}

/* ========================================================================= */
/* Room rates tab (normalized HotelRate)                                      */
/* ========================================================================= */
export function PackageHotelsTab() {
  const { data, isLoading } = useHotelRates({ inactive: true });
  const createRate = useCreateHotelRate();
  const updateRate = useUpdateHotelRate();
  const deleteRate = useDeleteHotelRate();
  const { items: masterItems } = useMasterListingsCatalog();
  const rows = useMemo(() => data?.items ?? [], [data]);

  const hotelMaster = useMemo(() => {
    const seen = new Set<string>();
    const out: Array<{ id: string; name: string; city: string }> = [];
    for (const item of masterItems) {
      if (item.type !== "hotels") continue;
      const key = item.name.trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      out.push({ id: item.id, name: item.name, city: item.city });
    }
    return out;
  }, [masterItems]);

  const [search, setSearch] = useState("");
  const [mealFilter, setMealFilter] = useState("All meal plans");
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<HotelRateDto | null>(null);
  const [draft, setDraft] = useState<RateDraft>(emptyRate());
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const savingRef = useRef(false);

  const filtered = useMemo(
    () =>
      rows.filter((r) => {
        if (mealFilter !== "All meal plans" && r.mealPlan !== mealFilter) return false;
        if (
          search &&
          !`${r.hotelName} ${r.city} ${r.roomType} ${r.season} ${r.supplierName}`
            .toLowerCase()
            .includes(search.toLowerCase())
        ) {
          return false;
        }
        return true;
      }),
    [rows, search, mealFilter],
  );

  const stats = useMemo(
    () => ({
      total: rows.length,
      hotels: new Set(rows.map((r) => r.hotelName)).size,
      cities: new Set(rows.map((r) => r.city).filter(Boolean)).size,
      avgMargin: rows.length
        ? Math.round(rows.reduce((s, r) => s + (r.marginPercent ?? 0), 0) / rows.length)
        : 0,
    }),
    [rows],
  );

  function openCreate() {
    savingRef.current = false;
    setEditing(null);
    setDraft(emptyRate());
    setCreating(true);
  }
  function openEdit(rate: HotelRateDto) {
    savingRef.current = false;
    setEditing(rate);
    setDraft(rateToDraft(rate));
    setCreating(true);
  }

  async function save() {
    if (savingRef.current) return;
    if (!draft.hotelName.trim()) { toast.error("Hotel name is required"); return; }
    if (draft.sellingPrice <= 0) { toast.error("Selling price must be greater than 0"); return; }
    if (draft.costPrice < 0) { toast.error("Cost cannot be negative"); return; }
    if (draft.validFrom && draft.validTo && draft.validTo < draft.validFrom) {
      toast.error("Valid-to date cannot be before valid-from date");
      return;
    }
    if (draft.seasonFrom && !/^\d{2}-\d{2}$/.test(draft.seasonFrom)) {
      toast.error("Season from must be MM-DD");
      return;
    }
    if (draft.seasonTo && !/^\d{2}-\d{2}$/.test(draft.seasonTo)) {
      toast.error("Season to must be MM-DD");
      return;
    }
    savingRef.current = true;
    try {
      if (editing) {
        await updateRate.mutateAsync({ id: editing.id, input: draftToPayload(draft) });
        toast.success(`Rate for ${draft.hotelName} updated`);
      } else {
        await createRate.mutateAsync(draftToPayload(draft));
        toast.success(`Rate for ${draft.hotelName} created`);
      }
      setCreating(false);
      setEditing(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save rate");
    } finally {
      savingRef.current = false;
    }
  }

  async function remove(rate: HotelRateDto) {
    if (!window.confirm(`Delete the rate for ${rate.hotelName} (${rate.roomType})?`)) return;
    setDeletingId(rate.id);
    try {
      await deleteRate.mutateAsync(rate.id);
      toast.success(`Rate for ${rate.hotelName} deleted`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete rate");
    } finally {
      setDeletingId(null);
    }
  }

  const tableRows = filtered.map((r, index) => ({
    id: index + 1,
    cells: [
      <div key="h">
        <p className="font-medium">{r.hotelName}</p>
        <p className="text-xs text-muted-foreground">
          {r.city || "—"} · {r.supplierName || "No supplier"}
        </p>
      </div>,
      r.roomType || "—",
      MEAL_PLAN_LABEL[r.mealPlan as keyof typeof MEAL_PLAN_LABEL] ?? r.mealPlan,
      <Pill key="s" tone="blue">{r.season || "All year"}</Pill>,
      `${r.validFrom || "—"} → ${r.validTo || "—"}`,
      <span key="cost" className="font-mono">{inr(r.costPrice)}</span>,
      <span key="sell" className="font-mono font-medium">{inr(r.sellingPrice)}</span>,
      r.marginPercent !== null ? `${r.marginPercent}%` : "—",
      <StatusPill key="st" v={r.active ? "Active" : "Inactive"} />,
    ],
  }));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Room Rates"
        subtitle={`${stats.total} contracted rates · ${stats.hotels} hotels · ${stats.cities} cities · avg margin ${stats.avgMargin}%`}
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
        <Stat label="Rate Entries" value={stats.total} sub="Normalized hotel rates" icon={<HotelIcon className="h-5 w-5" />} tone="blue" />
        <Stat label="Hotels" value={stats.hotels} sub="Distinct properties" icon={<BedDouble className="h-5 w-5" />} tone="green" />
        <Stat label="Cities" value={stats.cities} sub="Covered" icon={<BedDouble className="h-5 w-5" />} tone="violet" />
        <Stat label="Avg Margin" value={`${stats.avgMargin}%`} sub="Selling vs cost" icon={<BedDouble className="h-5 w-5" />} tone="orange" />
      </Stats>

      <div className="rounded-xl border border-border/70 bg-muted/25 px-3.5 py-2.5 text-xs text-muted-foreground">
        Hotel properties come from{" "}
        <Link to="/master-listings" className="font-semibold text-primary hover:underline">
          Master Listings
        </Link>
        . Room rates now live in the shared hotel rate card, so quotations price from
        the same source — {hotelMaster.length} propert{hotelMaster.length === 1 ? "y" : "ies"} available to pick.
      </div>

      <FilterBar
        right={
          <NativeSelect
            value={mealFilter}
            onChange={setMealFilter}
            options={["All meal plans", ...MEAL_PLANS]}
            placeholder="Meal plan"
          />
        }
      >
        <SearchBox placeholder="Search hotel, city, room, supplier…" value={search} onChange={setSearch} />
      </FilterBar>

      <SimpleCrudTable
        title="Hotel Rates"
        description="Cost, selling price, meal supplements, season and occupancy pricing"
        columns={[
          { key: "hotel", label: "Hotel / Supplier" },
          { key: "room", label: "Room Type" },
          { key: "meal", label: "Meal Plan" },
          { key: "season", label: "Season" },
          { key: "valid", label: "Validity" },
          { key: "cost", label: "Cost", align: "right" },
          { key: "sell", label: "Selling", align: "right" },
          { key: "margin", label: "Margin", align: "right" },
          { key: "status", label: "Status" },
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
          if (real && deletingId !== real.id) void remove(real);
        }}
        addLabel="New Rate"
        empty={isLoading ? "Loading hotel rates…" : "No hotel rates yet. Click New Rate to add one."}
      />

      <FormSheet
        open={creating}
        onOpenChange={setCreating}
        title={editing ? `Edit Rate — ${editing.hotelName}` : "New Hotel Rate"}
        onSave={() => void save()}
        wide
      >
        <FCard title="Hotel & Room">
          <div className="grid gap-3">
            <FieldRow>
              <Field label="Hotel Name *">
                <input
                  className={inputCls}
                  list="hotel-list"
                  value={draft.hotelName}
                  onChange={(e) => {
                    const value = e.target.value;
                    const match = hotelMaster.find((h) => h.name.toLowerCase() === value.trim().toLowerCase());
                    setDraft({
                      ...draft,
                      hotelName: value,
                      ...(match ? { city: draft.city || match.city } : {}),
                    });
                  }}
                  placeholder="Pick a saved hotel or type a new one"
                />
                <datalist id="hotel-list">{hotelMaster.map((h) => <option key={h.id} value={h.name} />)}</datalist>
              </Field>
              <Field label="City">
                <input className={inputCls} value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} placeholder="Manali" />
              </Field>
            </FieldRow>
            <FieldRow3>
              <Field label="Room Type *">
                <input className={inputCls} value={draft.roomType} onChange={(e) => setDraft({ ...draft, roomType: e.target.value })} placeholder="Deluxe" />
              </Field>
              <Field label="Meal Plan">
                <NativeSelect value={draft.mealPlan} onChange={(v) => setDraft({ ...draft, mealPlan: v as MealCode })} options={[...MEAL_CODES]} />
              </Field>
              <Field label="Basis">
                <NativeSelect value={draft.basis} onChange={(v) => setDraft({ ...draft, basis: v })} options={BASIS_OPTIONS} />
              </Field>
            </FieldRow3>
            <FieldRow>
              <Field label="Supplier Name">
                <input className={inputCls} value={draft.supplierName} onChange={(e) => setDraft({ ...draft, supplierName: e.target.value })} placeholder="Hotel / DMC name" />
              </Field>
              <Field label="Cancellation Policy">
                <input className={inputCls} value={draft.cancellation} onChange={(e) => setDraft({ ...draft, cancellation: e.target.value })} placeholder="Free cancellation up to 48h" />
              </Field>
            </FieldRow>
            <FieldRow3>
              <Field label="Season Label">
                <input className={inputCls} value={draft.season} onChange={(e) => setDraft({ ...draft, season: e.target.value })} placeholder="Peak / Summer" />
              </Field>
              <Field label="Season From (MM-DD)">
                <input className={inputCls} value={draft.seasonFrom} onChange={(e) => setDraft({ ...draft, seasonFrom: e.target.value })} placeholder="11-01" />
              </Field>
              <Field label="Season To (MM-DD)">
                <input className={inputCls} value={draft.seasonTo} onChange={(e) => setDraft({ ...draft, seasonTo: e.target.value })} placeholder="02-28" />
              </Field>
            </FieldRow3>
            <FieldRow>
              <Field label="Valid From">
                <input type="date" className={inputCls} value={draft.validFrom} onChange={(e) => setDraft({ ...draft, validFrom: e.target.value })} />
              </Field>
              <Field label="Valid To">
                <input type="date" className={inputCls} value={draft.validTo} onChange={(e) => setDraft({ ...draft, validTo: e.target.value })} />
              </Field>
            </FieldRow>
          </div>
        </FCard>

        <FCard title="Pricing (per unit)">
          <div className="grid gap-3">
            <FieldRow3>
              <Field label="Supplier Cost *"><NumInput value={draft.costPrice} onChange={(v) => setDraft({ ...draft, costPrice: v })} /></Field>
              <Field label="Selling Price *"><NumInput value={draft.sellingPrice} onChange={(v) => setDraft({ ...draft, sellingPrice: v })} /></Field>
              <Field label="Currency">
                <input className={inputCls} value={draft.currency} onChange={(e) => setDraft({ ...draft, currency: e.target.value.toUpperCase() })} placeholder="INR" />
              </Field>
            </FieldRow3>
            <FieldRow>
              <Field label="Status">
                <NativeSelect value={draft.active ? "Active" : "Inactive"} onChange={(v) => setDraft({ ...draft, active: v === "Active" })} options={["Active", "Inactive"]} />
              </Field>
              <Field label="Notes">
                <input className={inputCls} value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} placeholder="Internal note" />
              </Field>
            </FieldRow>
          </div>
        </FCard>

        <FCard title="Meal Supplements (per person / night, over base plan)">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {MEAL_CODES.map((plan) => (
              <Field key={plan} label={MEAL_PLAN_LABEL[plan]}>
                <NumInput
                  value={Number(draft.mealSupplements[plan] ?? 0)}
                  onChange={(v) =>
                    setDraft({ ...draft, mealSupplements: { ...draft.mealSupplements, [plan]: v } })
                  }
                />
              </Field>
            ))}
          </div>
        </FCard>

        <FCard title="Occupancy Pricing (per night)">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Field label="Single"><NumInput value={draft.single} onChange={(v) => setDraft({ ...draft, single: v })} /></Field>
            <Field label="Double"><NumInput value={draft.double} onChange={(v) => setDraft({ ...draft, double: v })} /></Field>
            <Field label="Triple"><NumInput value={draft.triple} onChange={(v) => setDraft({ ...draft, triple: v })} /></Field>
            <Field label="Extra Bed"><NumInput value={draft.extraBed} onChange={(v) => setDraft({ ...draft, extraBed: v })} /></Field>
            <Field label="Child w/ Bed"><NumInput value={draft.childWithBed} onChange={(v) => setDraft({ ...draft, childWithBed: v })} /></Field>
            <Field label="Child w/o Bed"><NumInput value={draft.childNoBed} onChange={(v) => setDraft({ ...draft, childNoBed: v })} /></Field>
          </div>
        </FCard>
      </FormSheet>
    </div>
  );
}

/* ========================================================================= */
/* Room types tab (read-only derivation from hotel rates)                     */
/* ========================================================================= */
export function RoomCategoriesTab() {
  const { data, isLoading } = useHotelRates({ inactive: true });
  const rows = useMemo(() => data?.items ?? [], [data]);

  const categories = useMemo(() => {
    const map = new Map<string, { name: string; hotels: Set<string>; minSelling: number; maxSelling: number; count: number }>();
    for (const rate of rows) {
      const name = rate.roomType?.trim() || "Standard";
      const entry = map.get(name) ?? { name, hotels: new Set<string>(), minSelling: rate.sellingPrice, maxSelling: rate.sellingPrice, count: 0 };
      entry.hotels.add(rate.hotelName);
      entry.minSelling = Math.min(entry.minSelling, rate.sellingPrice);
      entry.maxSelling = Math.max(entry.maxSelling, rate.sellingPrice);
      entry.count += 1;
      map.set(name, entry);
    }
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [rows]);

  const tableRows = categories.map((c, index) => ({
    id: index + 1,
    cells: [
      <span key="name" className="font-medium">{c.name}</span>,
      c.count,
      c.hotels.size,
      inr(c.minSelling),
      inr(c.maxSelling),
    ],
  }));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Room Categories"
        subtitle={`${categories.length} room types used across ${rows.length} hotel rates`}
      />
      <div className="rounded-xl border border-border/70 bg-muted/25 px-3.5 py-2.5 text-xs text-muted-foreground">
        Room types are now a field on each hotel rate. Edit them directly in{" "}
        <Link to="/inventory/$section" params={{ section: "hotels" }} className="font-semibold text-primary hover:underline">
          Room Rates
        </Link>
        .
      </div>
      <SimpleCrudTable
        title="Room Types in Use"
        description="Derived from the hotel rate master"
        columns={[
          { key: "name", label: "Room Type" },
          { key: "rates", label: "Rate Rows", align: "center" },
          { key: "hotels", label: "Hotels", align: "center" },
          { key: "min", label: "Lowest Selling", align: "right" },
          { key: "max", label: "Highest Selling", align: "right" },
        ]}
        rows={tableRows}
        items={categories.map((c, index) => ({ ...c, id: index + 1, hotels: c.hotels.size }))}
        onAdd={() => toast.info("Add a room type by creating a hotel rate with that room type.")}
        addLabel="How to add"
        empty={isLoading ? "Loading…" : "No room types yet. Add a hotel rate to create one."}
      />
    </div>
  );
}

/* ========================================================================= */
/* Availability tab (normalized HotelAllotment with atomic hold/release)      */
/* ========================================================================= */
type AllotmentDraft = {
  id: string;
  hotelName: string;
  city: string;
  roomType: string;
  mealPlan: string;
  supplierName: string;
  contractFrom: string;
  contractTo: string;
  totalRooms: number;
  costPrice: number;
  sellingPrice: number;
  currency: string;
  releaseDays: number;
  status: string;
  notes: string;
};

function emptyAllotment(): AllotmentDraft {
  return {
    id: "",
    hotelName: "",
    city: "",
    roomType: "Deluxe",
    mealPlan: "CP",
    supplierName: "",
    contractFrom: "",
    contractTo: "",
    totalRooms: 0,
    costPrice: 0,
    sellingPrice: 0,
    currency: "INR",
    releaseDays: 7,
    status: "Open",
    notes: "",
  };
}

export function HotelAvailabilityTab() {
  const { data, isLoading } = useHotelAllotments();
  const createAllotment = useCreateHotelAllotment();
  const updateAllotment = useUpdateHotelAllotment();
  const deleteAllotment = useDeleteHotelAllotment();
  const holdAllotment = useHoldHotelAllotment();
  const releaseAllotment = useReleaseHotelAllotment();
  const rows = useMemo(() => data?.items ?? [], [data]);
  const { items: masterItems } = useMasterListingsCatalog();

  const hotelMaster = useMemo(() => {
    const seen = new Set<string>();
    const out: Array<{ id: string; name: string; city: string }> = [];
    for (const item of masterItems) {
      if (item.type !== "hotels") continue;
      const key = item.name.trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      out.push({ id: item.id, name: item.name, city: item.city });
    }
    return out;
  }, [masterItems]);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<HotelAllotmentDto | null>(null);
  const [draft, setDraft] = useState<AllotmentDraft>(emptyAllotment());
  const [busyId, setBusyId] = useState<string | null>(null);
  const savingRef = useRef(false);

  const filtered = useMemo(
    () =>
      rows.filter((r) => {
        if (statusFilter !== "All statuses" && r.status !== statusFilter) return false;
        if (
          search &&
          !`${r.hotelName} ${r.city} ${r.roomType} ${r.supplierName}`
            .toLowerCase()
            .includes(search.toLowerCase())
        ) {
          return false;
        }
        return true;
      }),
    [rows, search, statusFilter],
  );

  function openCreate() {
    savingRef.current = false;
    setEditing(null);
    setDraft(emptyAllotment());
    setCreating(true);
  }
  function openEdit(row: HotelAllotmentDto) {
    savingRef.current = false;
    setEditing(row);
    setDraft({
      id: row.id,
      hotelName: row.hotelName,
      city: row.city,
      roomType: row.roomType,
      mealPlan: row.mealPlan,
      supplierName: row.supplierName,
      contractFrom: row.contractFrom,
      contractTo: row.contractTo,
      totalRooms: row.totalRooms,
      costPrice: row.costPrice,
      sellingPrice: row.sellingPrice,
      currency: row.currency,
      releaseDays: row.releaseDays,
      status: row.status,
      notes: row.notes,
    });
    setCreating(true);
  }

  async function save() {
    if (savingRef.current) return;
    if (!draft.hotelName.trim()) { toast.error("Hotel name is required"); return; }
    if (draft.totalRooms < 0) { toast.error("Total rooms cannot be negative"); return; }
    const payload = {
      hotelName: draft.hotelName.trim(),
      city: draft.city.trim(),
      roomType: draft.roomType.trim() || "Deluxe",
      mealPlan: (MEAL_CODES as readonly string[]).includes(draft.mealPlan) ? draft.mealPlan : "CP",
      supplierName: draft.supplierName.trim(),
      contractFrom: draft.contractFrom,
      contractTo: draft.contractTo,
      totalRooms: draft.totalRooms,
      costPrice: draft.costPrice,
      sellingPrice: draft.sellingPrice,
      currency: draft.currency.trim() || "INR",
      releaseDays: draft.releaseDays,
      status: draft.status,
      notes: draft.notes.trim(),
    };
    savingRef.current = true;
    try {
      if (editing) {
        await updateAllotment.mutateAsync({ id: editing.id, input: payload });
        toast.success(`Allotment for ${draft.hotelName} updated`);
      } else {
        await createAllotment.mutateAsync(payload);
        toast.success(`Allotment for ${draft.hotelName} created`);
      }
      setCreating(false);
      setEditing(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save allotment");
    } finally {
      savingRef.current = false;
    }
  }

  async function remove(row: HotelAllotmentDto) {
    if (!window.confirm(`Delete the allotment for ${row.hotelName}?`)) return;
    setBusyId(row.id);
    try {
      await deleteAllotment.mutateAsync(row.id);
      toast.success("Allotment deleted");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete allotment");
    } finally {
      setBusyId(null);
    }
  }

  async function holdOne(row: HotelAllotmentDto) {
    setBusyId(row.id);
    try {
      await holdAllotment.mutateAsync({ id: row.id, rooms: 1 });
      toast.success(`Held 1 room at ${row.hotelName}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not hold room");
    } finally {
      setBusyId(null);
    }
  }

  async function releaseOne(row: HotelAllotmentDto) {
    setBusyId(row.id);
    try {
      await releaseAllotment.mutateAsync({ id: row.id, rooms: 1 });
      toast.success(`Released 1 room at ${row.hotelName}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not release room");
    } finally {
      setBusyId(null);
    }
  }

  const tableRows = filtered.map((e, index) => {
    const util = e.occupancy ?? 0;
    return {
      id: index + 1,
      cells: [
        <div key="h">
          <p className="font-medium">{e.hotelName}</p>
          <p className="text-xs text-muted-foreground">{e.city || "—"} · {e.supplierName || "No supplier"}</p>
        </div>,
        e.roomType || "—",
        MEAL_PLAN_LABEL[e.mealPlan as keyof typeof MEAL_PLAN_LABEL] ?? e.mealPlan,
        <span key="tot" className="text-center">{e.totalRooms}</span>,
        <span key="used" className="text-center">{e.usedRooms}</span>,
        <Pill key="av" tone={e.availableRooms > 0 ? "green" : "red"}>{e.availableRooms}</Pill>,
        <span key="sell" className="font-semibold">{inr(e.sellingPrice)}</span>,
        <div key="util" className="flex items-center gap-2">
          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted">
            <div
              className={`h-full rounded-full ${util > 80 ? "bg-destructive" : util > 50 ? "bg-warning" : "bg-success"}`}
              style={{ width: `${Math.min(100, util)}%` }}
            />
          </div>
          <span className="text-xs text-muted-foreground">{Math.round(util)}%</span>
        </div>,
        <StatusPill key="st" v={e.status} />,
        <div key="acts" className="flex items-center justify-end gap-1">
          <button
            type="button"
            className="rounded-md border px-2 py-1 text-[11px] font-medium hover:bg-muted disabled:opacity-40"
            disabled={busyId === e.id || e.availableRooms <= 0}
            onClick={() => void holdOne(e)}
          >
            Hold
          </button>
          <button
            type="button"
            className="rounded-md border px-2 py-1 text-[11px] font-medium hover:bg-muted disabled:opacity-40"
            disabled={busyId === e.id || e.usedRooms <= 0}
            onClick={() => void releaseOne(e)}
          >
            Release
          </button>
        </div>,
      ],
    };
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Hotel Allotments"
        subtitle={`${rows.length} contract${rows.length === 1 ? "" : "s"} · ${data?.totals.rooms ?? 0} rooms · ${data?.totals.held ?? 0} held · ${data?.totals.free ?? 0} free`}
        actions={
          <button
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors hover:bg-primary/90"
            onClick={openCreate}
          >
            <Plus className="h-4 w-4" />New Allotment
          </button>
        }
      />
      <div className="rounded-xl border border-border/70 bg-muted/25 px-3.5 py-2.5 text-xs text-muted-foreground">
        Hotels are managed in{" "}
        <Link to="/master-listings" className="font-semibold text-primary hover:underline">
          Master Listings
        </Link>
        . Room availability is derived from total rooms minus held rooms. Holds are
        atomic, so two bookings can never take the same last room.
      </div>
      <FilterBar
        right={
          <NativeSelect
            value={statusFilter}
            onChange={setStatusFilter}
            options={["All statuses", "Open", "Released", "Closed"]}
            placeholder="Status"
          />
        }
      >
        <SearchBox placeholder="Search hotel, city, room, supplier…" value={search} onChange={setSearch} />
      </FilterBar>
      <SimpleCrudTable
        title="Room Allotments"
        description="Total rooms, held rooms, free rooms and contract validity"
        columns={[
          { key: "h", label: "Hotel / Supplier" },
          { key: "room", label: "Room" },
          { key: "meal", label: "Meal" },
          { key: "tot", label: "Total", align: "center" },
          { key: "used", label: "Held", align: "center" },
          { key: "av", label: "Avail." },
          { key: "sell", label: "Selling", align: "right" },
          { key: "util", label: "Utilisation" },
          { key: "st", label: "Status" },
          { key: "acts", label: "Hold / Release" },
        ]}
        rows={tableRows}
        items={filtered.map((e, index) => ({ ...e, id: index + 1 }))}
        onAdd={openCreate}
        onEdit={(item) => {
          const real = filtered[item.id - 1];
          if (real) openEdit(real);
        }}
        onDelete={(item) => {
          const real = filtered[item.id - 1];
          if (real && busyId !== real.id) void remove(real);
        }}
        addLabel="New Allotment"
        empty={isLoading ? "Loading allotments…" : "No allotments yet. Add a room contract to start."}
      />

      <FormSheet
        open={creating}
        onOpenChange={setCreating}
        title={editing ? `Edit Allotment — ${editing.hotelName}` : "New Allotment"}
        onSave={() => void save()}
      >
        <FCard title="Hotel & Contract">
          <div className="grid gap-3">
            <FieldRow>
              <Field label="Hotel Name *">
                <input
                  className={inputCls}
                  list="allotment-hotel-list"
                  value={draft.hotelName}
                  onChange={(e) => {
                    const value = e.target.value;
                    const match = hotelMaster.find((h) => h.name.toLowerCase() === value.trim().toLowerCase());
                    setDraft({
                      ...draft,
                      hotelName: value,
                      ...(match ? { city: draft.city || match.city } : {}),
                    });
                  }}
                  placeholder="Pick a saved hotel or type a new one"
                />
                <datalist id="allotment-hotel-list">{hotelMaster.map((h) => <option key={h.id} value={h.name} />)}</datalist>
              </Field>
              <Field label="City">
                <input className={inputCls} value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} placeholder="Manali" />
              </Field>
            </FieldRow>
            <FieldRow3>
              <Field label="Room Type">
                <input className={inputCls} value={draft.roomType} onChange={(e) => setDraft({ ...draft, roomType: e.target.value })} placeholder="Deluxe" />
              </Field>
              <Field label="Meal Plan">
                <NativeSelect value={draft.mealPlan} onChange={(v) => setDraft({ ...draft, mealPlan: v })} options={[...MEAL_CODES]} />
              </Field>
              <Field label="Supplier Name">
                <input className={inputCls} value={draft.supplierName} onChange={(e) => setDraft({ ...draft, supplierName: e.target.value })} placeholder="Hotel / DMC" />
              </Field>
            </FieldRow3>
            <FieldRow>
              <Field label="Contract From">
                <input type="date" className={inputCls} value={draft.contractFrom} onChange={(e) => setDraft({ ...draft, contractFrom: e.target.value })} />
              </Field>
              <Field label="Contract To">
                <input type="date" className={inputCls} value={draft.contractTo} onChange={(e) => setDraft({ ...draft, contractTo: e.target.value })} />
              </Field>
            </FieldRow>
          </div>
        </FCard>
        <FCard title="Rooms & Commercials">
          <div className="grid gap-3">
            <FieldRow3>
              <Field label="Total Rooms"><NumInput value={draft.totalRooms} onChange={(v) => setDraft({ ...draft, totalRooms: v })} /></Field>
              <Field label="Release Days"><NumInput value={draft.releaseDays} onChange={(v) => setDraft({ ...draft, releaseDays: v })} /></Field>
              <Field label="Status">
                <NativeSelect value={draft.status} onChange={(v) => setDraft({ ...draft, status: v })} options={["Open", "Released", "Closed"]} />
              </Field>
            </FieldRow3>
            <FieldRow3>
              <Field label="Cost Price"><NumInput value={draft.costPrice} onChange={(v) => setDraft({ ...draft, costPrice: v })} /></Field>
              <Field label="Selling Price"><NumInput value={draft.sellingPrice} onChange={(v) => setDraft({ ...draft, sellingPrice: v })} /></Field>
              <Field label="Currency">
                <input className={inputCls} value={draft.currency} onChange={(e) => setDraft({ ...draft, currency: e.target.value.toUpperCase() })} placeholder="INR" />
              </Field>
            </FieldRow3>
            <Field label="Notes">
              <input className={inputCls} value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} placeholder="Internal note" />
            </Field>
          </div>
        </FCard>
      </FormSheet>
    </div>
  );
}
