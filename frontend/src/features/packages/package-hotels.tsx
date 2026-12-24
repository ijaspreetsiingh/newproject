/**
 * Hotel-side inventory: room-category master, per-package hotel rates (with
 * season, occupancy & allocation) and hotel room availability. Hotel
 * properties themselves live in Master Listings and are picked here.
 */
import { useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { BedDouble, Hotel as HotelIcon, Plus } from "lucide-react";
import { toast } from "sonner";
import {
  FilterBar, NativeSelect, PageHeader, Pill, SearchBox, Stat, Stats, StatusPill,
} from "@/components/crm/kit";
import { inr } from "@/lib/crm-data";
import { usePersistentValue } from "@/lib/api/hooks";
import { useMasterListingsCatalog } from "@/lib/master-listings";
import {
  PACKAGE_HOTEL_RATES, ROOM_CATEGORIES, HOTEL_AVAILABILITY, TOUR_PACKAGES,
  type PackageHotelRate, type RoomCategory, type HotelAvailability,
  type TourPackage, type MealPlan, type Season, type RateStatus, type ActiveFlag,
} from "./data";
import { MEAL_PLANS, MEAL_PLAN_LABEL, SEASONS } from "./types";
import {
  inputCls, Field, FieldRow, FieldRow3, FormSheet, SimpleCrudTable, NumInput, nextId,
  Card as FCard,
} from "./shared";

const RATE_STATUSES: RateStatus[] = ["Confirmed", "Pending", "Cancelled"];

function emptyRate(pkgs: { id: number; name: string }[]): PackageHotelRate {
  return {
    id: 0, packageId: pkgs[0]?.id ?? 0, packageName: pkgs[0]?.name ?? "",
    hotel: "", city: "", roomCategoryId: 0, roomCategory: "",
    mealPlan: "CP", season: "Peak", validFrom: "", validTo: "",
    single: 0, double: 0, triple: 0, extraBed: 0, childWithBed: 0, childNoBed: 0,
    nights: 1, allocation: 0, sold: 0, available: 0, markup: 25, status: "Pending",
  };
}

/* ========================================================================= */
/* Package hotel rates tab                                                    */
/* ========================================================================= */
export function PackageHotelsTab() {
  const [rows, setRows] = usePersistentValue<PackageHotelRate[]>(
    "inventory",
    "packageHotelRates",
    PACKAGE_HOTEL_RATES,
  );
  const [packages] = usePersistentValue<TourPackage[]>("inventory", "tourPackages", TOUR_PACKAGES);
  const { items: masterItems } = useMasterListingsCatalog();
  const hotelMaster = useMemo(() => {
    const seen = new Set<string>();
    const out: Array<{ id: string; name: string; city: string; price: number }> = [];
    for (const item of masterItems) {
      if (item.type !== "hotels") continue;
      const key = item.name.trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      out.push({ id: item.id, name: item.name, city: item.city, price: item.price });
    }
    return out;
  }, [masterItems]);
  const [roomCategories] = usePersistentValue<RoomCategory[]>(
    "inventory",
    "roomCategories",
    ROOM_CATEGORIES,
  );
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [seasonFilter, setSeasonFilter] = useState("All seasons");
  const [editing, setEditing] = useState<PackageHotelRate | null>(null);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<PackageHotelRate>(emptyRate([]));
  const savingRef = useRef(false);

  const filtered = useMemo(
    () =>
      rows.filter((r) => {
        if (statusFilter !== "All statuses" && r.status !== statusFilter) return false;
        if (seasonFilter !== "All seasons" && r.season !== seasonFilter) return false;
        if (search && !`${r.packageName} ${r.hotel} ${r.city} ${r.roomCategory}`.toLowerCase().includes(search.toLowerCase())) return false;
        return true;
      }),
    [rows, search, statusFilter, seasonFilter],
  );

  const stats = useMemo(() => ({
    total: rows.length,
    confirmed: rows.filter((r) => r.status === "Confirmed").length,
    blocked: rows.reduce((s, r) => s + r.allocation, 0),
    sold: rows.reduce((s, r) => s + r.sold, 0),
  }), [rows]);

  function openCreate() { savingRef.current = false; setEditing(null); setDraft(emptyRate(packages)); setCreating(true); }
  function openEdit(r: PackageHotelRate) {
    savingRef.current = false;
    const normalized: PackageHotelRate = {
      ...r,
      packageId: r.packageId || packages.find((p) => p.name === r.packageName)?.id || 0,
      roomCategoryId:
        r.roomCategoryId || roomCategories.find((c) => c.name === r.roomCategory)?.id || 0,
    };
    setEditing(normalized);
    setDraft(normalized);
    setCreating(true);
  }
  function save() {
    if (savingRef.current) return;
    const pkg = packages.find((p) => p.id === draft.packageId);
    if (!pkg) {
      toast.error("Pick a tour package. Create one in Tour Packages if the list is empty.");
      return;
    }
    if (!draft.hotel.trim()) { toast.error("Hotel name is required"); return; }
    const rc = roomCategories.find((c) => c.id === draft.roomCategoryId);
    if (!rc) {
      toast.error("Pick a room category. Add one in Room Categories if the list is empty.");
      return;
    }
    if (!draft.validFrom) { toast.error("Pick a valid-from date"); return; }
    if (!draft.validTo) { toast.error("Pick a valid-to date"); return; }
    if (draft.validTo < draft.validFrom) {
      toast.error("Valid-to date cannot be before valid-from date");
      return;
    }
    if (draft.single <= 0) { toast.error("Single rate must be greater than 0"); return; }
    if (draft.double <= 0) { toast.error("Double rate must be greater than 0"); return; }
    if (draft.nights < 1) { toast.error("Nights must be at least 1"); return; }
    if (draft.allocation < 0 || draft.sold < 0) {
      toast.error("Allocation and sold rooms cannot be negative");
      return;
    }
    if (draft.sold > draft.allocation) {
      toast.error("Sold rooms cannot be more than allocation");
      return;
    }
    savingRef.current = true;
    const final = {
      ...draft,
      hotel: draft.hotel.trim(),
      city: draft.city.trim(),
      packageId: pkg.id,
      packageName: pkg.name,
      roomCategoryId: rc.id,
      roomCategory: rc.name,
      available: Math.max(0, draft.allocation - draft.sold),
    };
    if (editing) {
      setRows((prev) => prev.map((r) => (r.id === editing.id ? { ...final, id: editing.id } : r)));
      toast.success(`Rate for ${final.hotel} updated`);
    } else {
      setRows((prev) => [{ ...final, id: nextId(prev) }, ...prev]);
      toast.success(`Rate for ${final.hotel} created`);
    }
    setCreating(false); setEditing(null);
  }
  function remove(id: number) {
    const r = rows.find((x) => x.id === id);
    setRows((prev) => prev.filter((x) => x.id !== id));
    toast.success(`Rate for ${r?.hotel ?? "record"} deleted`);
  }

  const tableRows = filtered.map((r) => ({
    id: r.id,
    cells: [
      <div key="p"><p className="font-medium">{r.packageName || "Any package"}</p><p className="text-xs text-muted-foreground">{r.hotel} · {r.city}</p></div>,
      r.roomCategory || "—",
      MEAL_PLAN_LABEL[r.mealPlan],
      <Pill key="s" tone={r.season === "Peak" ? "orange" : r.season === "Shoulder" ? "blue" : "gray"}>{r.season}</Pill>,
      `${r.validFrom || "—"} → ${r.validTo || "—"}`,
      <span key="sgl" className="font-mono">{inr(r.single)}</span>,
      <span key="dbl" className="font-mono">{inr(r.double)}</span>,
      <span key="trp" className="font-mono">{inr(r.triple)}</span>,
      <span key="n" className="text-center">{r.nights}</span>,
      <div key="alloc"><span className="font-medium">{r.sold}</span>/<span className="text-muted-foreground">{r.allocation}</span></div>,
      <Pill key="avail" tone={r.available > 0 ? "green" : "red"}>{r.available} left</Pill>,
      <StatusPill key="st" v={r.status} />,
    ],
  }));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Room Rates"
        subtitle={`${rows.length} rate entries · ${stats.confirmed} confirmed · ${stats.blocked} rooms blocked · ${stats.sold} sold`}
        actions={<button className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors hover:bg-primary/90" onClick={openCreate}><Plus className="h-4 w-4" />New Rate</button>}
      />
      <Stats>
        <Stat label="Rate Entries" value={stats.total} sub="Across packages" icon={<HotelIcon className="h-5 w-5" />} tone="blue" />
        <Stat label="Confirmed" value={stats.confirmed} sub="Locked rates" icon={<BedDouble className="h-5 w-5" />} tone="green" />
        <Stat label="Rooms Blocked" value={stats.blocked} sub="Allocated" icon={<BedDouble className="h-5 w-5" />} tone="violet" />
        <Stat label="Rooms Sold" value={stats.sold} sub="Booked" icon={<BedDouble className="h-5 w-5" />} tone="orange" />
      </Stats>

      <div className="rounded-xl border border-border/70 bg-muted/25 px-3.5 py-2.5 text-xs text-muted-foreground">
        Hotel properties come from{" "}
        <Link to="/master-listings" className="font-semibold text-primary hover:underline">
          Master Listings
        </Link>
        . Configure seasonal SGL/DBL/TRPL room rates here — {hotelMaster.length} propert
        {hotelMaster.length === 1 ? "y" : "ies"} available to pick.
      </div>

      <FilterBar
        right={
          <div className="flex flex-wrap items-center gap-2">
            <NativeSelect value={seasonFilter} onChange={setSeasonFilter} options={["All seasons", ...SEASONS]} placeholder="Season" />
            <NativeSelect value={statusFilter} onChange={setStatusFilter} options={["All statuses", ...RATE_STATUSES]} placeholder="Status" />
          </div>
        }
      >
        <SearchBox placeholder="Search package, hotel, city, room…" value={search} onChange={setSearch} />
      </FilterBar>

      <SimpleCrudTable
        title="Per-Package Hotel Rates"
        description="SGL / DBL / TRPL per night · season-based · with room allocation"
        columns={[
          { key: "pkg", label: "Package / Hotel" },
          { key: "room", label: "Room" },
          { key: "meal", label: "Meal Plan" },
          { key: "season", label: "Season" },
          { key: "valid", label: "Validity" },
          { key: "sgl", label: "SGL", align: "right" },
          { key: "dbl", label: "DBL", align: "right" },
          { key: "trp", label: "TRPL", align: "right" },
          { key: "n", label: "Nights", align: "center" },
          { key: "alloc", label: "Sold/Block" },
          { key: "avail", label: "Availability" },
          { key: "status", label: "Status" },
        ]}
        rows={tableRows}
        items={rows}
        onAdd={openCreate}
        onEdit={openEdit}
        onDelete={(item) => remove(item.id)}
        addLabel="New Rate"
        empty="No room rates yet. Click New Rate to add one."
      />

      {/* Create / edit form */}
      <FormSheet open={creating} onOpenChange={setCreating} title={editing ? `Edit Rate — ${editing.hotel}` : "New Hotel Rate"} onSave={save} wide>
        <FCard title="Package & Hotel">
          <div className="grid gap-3">
            <Field label="Package *">
              <NativeSelect
                value={draft.packageId ? String(draft.packageId) : ""}
                onChange={(v) => {
                  const p = packages.find((x) => String(x.id) === v);
                  setDraft({ ...draft, packageId: p?.id ?? 0, packageName: p?.name ?? "" });
                }}
                options={packages.map((p) => ({ value: String(p.id), label: p.name }))}
                placeholder={packages.length === 0 ? "No tour packages yet — create one first" : undefined}
              />
            </Field>
            <FieldRow>
              <Field label="Hotel Name *">
                <input
                  className={inputCls}
                  list="hotel-list"
                  value={draft.hotel}
                  onChange={(e) => {
                    const value = e.target.value;
                    const match = hotelMaster.find((h) => h.name.toLowerCase() === value.trim().toLowerCase());
                    setDraft({ ...draft, hotel: value, ...(match ? { city: match.city } : {}) });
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
              <Field label="Room Category *">
                <NativeSelect
                  value={draft.roomCategoryId ? String(draft.roomCategoryId) : ""}
                  onChange={(v) => {
                    const rc = roomCategories.find((c) => String(c.id) === v);
                    setDraft({ ...draft, roomCategoryId: rc?.id ?? 0, roomCategory: rc?.name ?? "" });
                  }}
                  options={roomCategories.map((c) => ({ value: String(c.id), label: c.name }))}
                  placeholder={roomCategories.length === 0 ? "No room categories yet" : undefined}
                />
              </Field>
              <Field label="Meal Plan">
                <NativeSelect value={draft.mealPlan} onChange={(v) => setDraft({ ...draft, mealPlan: v as MealPlan })} options={MEAL_PLANS} />
              </Field>
              <Field label="Season">
                <NativeSelect value={draft.season} onChange={(v) => setDraft({ ...draft, season: v as Season })} options={SEASONS} />
              </Field>
            </FieldRow3>
            <FieldRow>
              <Field label="Valid From *">
                <input type="date" className={inputCls} value={draft.validFrom} onChange={(e) => setDraft({ ...draft, validFrom: e.target.value })} />
              </Field>
              <Field label="Valid To *">
                <input type="date" className={inputCls} value={draft.validTo} onChange={(e) => setDraft({ ...draft, validTo: e.target.value })} />
              </Field>
            </FieldRow>
          </div>
        </FCard>

        <FCard title="Occupancy Rates (per night)">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Field label="Single (₹) *"><NumInput value={draft.single} onChange={(v) => setDraft({ ...draft, single: v })} /></Field>
            <Field label="Double (₹) *"><NumInput value={draft.double} onChange={(v) => setDraft({ ...draft, double: v })} /></Field>
            <Field label="Triple (₹)"><NumInput value={draft.triple} onChange={(v) => setDraft({ ...draft, triple: v })} /></Field>
            <Field label="Extra Bed (₹)"><NumInput value={draft.extraBed} onChange={(v) => setDraft({ ...draft, extraBed: v })} /></Field>
            <Field label="Child w/ Bed (₹)"><NumInput value={draft.childWithBed} onChange={(v) => setDraft({ ...draft, childWithBed: v })} /></Field>
            <Field label="Child w/o Bed (₹)"><NumInput value={draft.childNoBed} onChange={(v) => setDraft({ ...draft, childNoBed: v })} /></Field>
          </div>
        </FCard>

        <FCard title="Allocation & Status">
          <div className="grid gap-3">
            <FieldRow3>
              <Field label="Nights"><NumInput value={draft.nights} onChange={(v) => setDraft({ ...draft, nights: v })} /></Field>
              <Field label="Allocation (rooms)"><NumInput value={draft.allocation} onChange={(v) => setDraft({ ...draft, allocation: v, available: Math.max(0, v - draft.sold) })} /></Field>
              <Field label="Sold (rooms)"><NumInput value={draft.sold} onChange={(v) => setDraft({ ...draft, sold: v, available: Math.max(0, draft.allocation - v) })} /></Field>
            </FieldRow3>
            <FieldRow>
              <Field label="Markup %"><NumInput value={draft.markup} onChange={(v) => setDraft({ ...draft, markup: v })} /></Field>
              <Field label="Status">
                <NativeSelect value={draft.status} onChange={(v) => setDraft({ ...draft, status: v as RateStatus })} options={RATE_STATUSES} />
              </Field>
            </FieldRow>
            <div className="flex items-center justify-between rounded-lg border bg-muted/30 px-3 py-2 text-sm">
              <span className="text-muted-foreground">Available rooms</span>
              <span className="font-bold text-primary">{Math.max(0, draft.allocation - draft.sold)}</span>
            </div>
          </div>
        </FCard>
      </FormSheet>
    </div>
  );
}

/* ========================================================================= */
/* Room categories tab                                                        */
/* ========================================================================= */
function emptyRoom(): RoomCategory {
  return { id: 0, name: "", code: "", maxPax: 2, baseOccupancy: 2, description: "", status: "Active" };
}

export function RoomCategoriesTab() {
  const [rows, setRows] = usePersistentValue<RoomCategory[]>(
    "inventory",
    "roomCategories",
    ROOM_CATEGORIES,
  );
  const [editing, setEditing] = useState<RoomCategory | null>(null);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<RoomCategory>(emptyRoom());
  const savingRef = useRef(false);

  function openCreate() { savingRef.current = false; setEditing(null); setDraft(emptyRoom()); setCreating(true); }
  function openEdit(r: RoomCategory) { savingRef.current = false; setEditing(r); setDraft({ ...r }); setCreating(true); }
  function save() {
    if (savingRef.current) return;
    if (!draft.name.trim()) { toast.error("Name is required"); return; }
    savingRef.current = true;
    const final = { ...draft, name: draft.name.trim(), code: draft.code.trim() };
    if (editing) {
      setRows((prev) => prev.map((r) => (r.id === editing.id ? { ...final, id: editing.id } : r)));
      toast.success(`Room category "${final.name}" updated`);
    } else {
      setRows((prev) => [{ ...final, id: nextId(prev) }, ...prev]);
      toast.success(`Room category "${final.name}" created`);
    }
    setCreating(false); setEditing(null);
  }
  function remove(id: number) {
    const r = rows.find((x) => x.id === id);
    setRows((prev) => prev.filter((x) => x.id !== id));
    toast.success(`"${r?.name}" deleted`);
  }

  const tableRows = rows.map((r) => ({
    id: r.id,
    cells: [
      <span key="code" className="font-mono text-xs">{r.code}</span>,
      <span key="name" className="font-medium">{r.name}</span>,
      r.baseOccupancy,
      r.maxPax,
      r.description,
      <StatusPill key="st" v={r.status} />,
    ],
  }));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Room Categories"
        subtitle={`${rows.length} room types used in hotel rate cards`}
        actions={<button className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors hover:bg-primary/90" onClick={openCreate}><Plus className="h-4 w-4" />New Category</button>}
      />
      <SimpleCrudTable
        title="Room Category Master"
        columns={[
          { key: "code", label: "Code" },
          { key: "name", label: "Category" },
          { key: "base", label: "Base Occ.", align: "center" },
          { key: "max", label: "Max Pax", align: "center" },
          { key: "desc", label: "Description" },
          { key: "status", label: "Status" },
        ]}
        rows={tableRows}
        items={rows}
        onAdd={openCreate}
        onEdit={openEdit}
        onDelete={(item) => remove(item.id)}
        empty="No room categories yet. Add Standard, Deluxe and so on."
      />
      <FormSheet open={creating} onOpenChange={setCreating} title={editing ? `Edit — ${editing.name}` : "New Room Category"} onSave={save}>
        <FCard title="Details">
          <div className="grid gap-3">
            <FieldRow>
              <Field label="Name *"><input className={inputCls} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Deluxe" /></Field>
              <Field label="Code"><input className={inputCls} value={draft.code} onChange={(e) => setDraft({ ...draft, code: e.target.value })} placeholder="DLX" /></Field>
            </FieldRow>
            <FieldRow>
              <Field label="Base Occupancy"><NumInput value={draft.baseOccupancy} onChange={(v) => setDraft({ ...draft, baseOccupancy: v })} /></Field>
              <Field label="Max Pax"><NumInput value={draft.maxPax} onChange={(v) => setDraft({ ...draft, maxPax: v })} /></Field>
            </FieldRow>
            <Field label="Description">
              <textarea className={inputCls + " min-h-[60px]"} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} placeholder="Room amenities, size…" />
            </Field>
            <Field label="Status">
              <NativeSelect value={draft.status} onChange={(v) => setDraft({ ...draft, status: v as ActiveFlag })} options={["Active", "Inactive"]} />
            </Field>
          </div>
        </FCard>
      </FormSheet>
    </div>
  );
}

/* ========================================================================= */
/* Hotel availability tab                                                     */
/* ========================================================================= */
function emptyAvailability(
  hotels: Array<{ name: string; city: string }>,
  categories: RoomCategory[],
): HotelAvailability {
  return {
    id: 0,
    hotel: hotels[0]?.name ?? "",
    city: hotels[0]?.city ?? "",
    date: "",
    roomCategoryId: categories[0]?.id ?? 0,
    roomCategory: categories[0]?.name ?? "",
    total: 0,
    sold: 0,
    available: 0,
    rate: 0,
  };
}

export function HotelAvailabilityTab() {
  const [rows, setRows] = usePersistentValue<HotelAvailability[]>(
    "inventory",
    "hotelAvailability",
    HOTEL_AVAILABILITY,
  );
  const { items: masterItemsAvail } = useMasterListingsCatalog();
  const hotelMaster = useMemo(() => {
    const merged: Array<{ id: string; name: string; city: string }> = [];
    const seen = new Set<string>();
    for (const item of masterItemsAvail) {
      if (item.type !== "hotels") continue;
      const key = item.name.trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      merged.push({ id: item.id, name: item.name, city: item.city });
    }
    return merged;
  }, [masterItemsAvail]);
  const [roomCategories] = usePersistentValue<RoomCategory[]>(
    "inventory",
    "roomCategories",
    ROOM_CATEGORIES,
  );
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<HotelAvailability | null>(null);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<HotelAvailability>(() => emptyAvailability([], []));
  const savingRef = useRef(false);

  const filtered = rows.filter(
    (r) => !search || `${r.hotel} ${r.city} ${r.roomCategory} ${r.date}`.toLowerCase().includes(search.toLowerCase()),
  );

  function openCreate() { savingRef.current = false; setEditing(null); setDraft(emptyAvailability(hotelMaster, roomCategories)); setCreating(true); }
  function openEdit(r: HotelAvailability) {
    savingRef.current = false;
    const normalized: HotelAvailability = {
      ...r,
      roomCategoryId:
        r.roomCategoryId || roomCategories.find((c) => c.name === r.roomCategory)?.id || 0,
    };
    setEditing(normalized);
    setDraft(normalized);
    setCreating(true);
  }
  function save() {
    if (savingRef.current) return;
    if (!draft.hotel.trim()) { toast.error("Hotel name is required"); return; }
    if (!draft.date) { toast.error("Pick the date this availability applies to"); return; }
    const rc = roomCategories.find((c) => c.id === draft.roomCategoryId);
    if (!rc) {
      toast.error("Pick a room category. Add one in Room Categories if the list is empty.");
      return;
    }
    if (draft.total < 0 || draft.sold < 0) {
      toast.error("Total and sold rooms cannot be negative");
      return;
    }
    if (draft.sold > draft.total) {
      toast.error("Sold rooms cannot be more than total rooms");
      return;
    }
    savingRef.current = true;
    const final = {
      ...draft,
      hotel: draft.hotel.trim(),
      city: draft.city.trim(),
      roomCategoryId: rc.id,
      roomCategory: rc.name,
      available: Math.max(0, draft.total - draft.sold),
    };
    if (editing) {
      setRows((prev) => prev.map((r) => (r.id === editing.id ? { ...final, id: editing.id } : r)));
      toast.success(`Availability for ${final.hotel} updated`);
    } else {
      setRows((prev) => [{ ...final, id: nextId(prev) }, ...prev]);
      toast.success(`Availability for ${final.hotel} added`);
    }
    setCreating(false); setEditing(null);
  }
  function remove(id: number) {
    const r = rows.find((x) => x.id === id);
    setRows((prev) => prev.filter((x) => x.id !== id));
    toast.success(`Availability for ${r?.hotel ?? "record"} deleted`);
  }

  const tableRows = filtered.map((e) => {
    const util = e.total > 0 ? Math.round((e.sold / e.total) * 100) : 0;
    return {
      id: e.id,
      cells: [
        <span key="dt" className="font-medium">{e.date || "—"}</span>,
        <div key="h"><p className="font-medium">{e.hotel}</p><p className="text-xs text-muted-foreground">{e.city || "—"}</p></div>,
        e.roomCategory || "—",
        <span key="tot" className="text-center">{e.total}</span>,
        <span key="sold" className="text-center">{e.sold}</span>,
        <Pill key="av" tone={e.available > 0 ? "green" : "red"}>{e.available}</Pill>,
        <span key="rate" className="font-semibold">{inr(e.rate)}</span>,
        <div key="util" className="flex items-center gap-2">
          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted">
            <div className={`h-full rounded-full ${util > 80 ? "bg-destructive" : util > 50 ? "bg-warning" : "bg-success"}`} style={{ width: `${util}%` }} />
          </div>
          <span className="text-xs text-muted-foreground">{util}%</span>
        </div>,
      ],
    };
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Hotel Availability"
        subtitle={`${rows.length} date ${rows.length === 1 ? "entry" : "entries"} · total rooms, sold rooms and nightly rate per date`}
        actions={<button className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors hover:bg-primary/90" onClick={openCreate}><Plus className="h-4 w-4" />New Availability</button>}
      />
      <div className="rounded-xl border border-border/70 bg-muted/25 px-3.5 py-2.5 text-xs text-muted-foreground">
        Hotels are managed in{" "}
        <Link to="/master-listings" className="font-semibold text-primary hover:underline">
          Master Listings
        </Link>
        . Pick a property there and track date-wise rooms, sold counts and nightly rates here.
      </div>
      <FilterBar>
        <SearchBox placeholder="Search hotel, city, room, date…" value={search} onChange={setSearch} />
      </FilterBar>
      <SimpleCrudTable
        title="Room Availability by Date"
        description="Rooms open, rooms sold, availability and rate for each date"
        columns={[
          { key: "dt", label: "Date" },
          { key: "h", label: "Hotel" },
          { key: "room", label: "Room" },
          { key: "tot", label: "Total", align: "center" },
          { key: "sold", label: "Sold", align: "center" },
          { key: "av", label: "Avail." },
          { key: "rate", label: "Rate", align: "right" },
          { key: "util", label: "Utilisation" },
        ]}
        rows={tableRows}
        items={rows}
        onAdd={openCreate}
        onEdit={openEdit}
        onDelete={(item) => remove(item.id)}
        addLabel="New Availability"
        empty="No availability entries yet. Add room availability for a date to start."
      />
      <FormSheet open={creating} onOpenChange={setCreating} title={editing ? `Edit Availability — ${editing.hotel}` : "New Availability"} onSave={save}>
        <FCard title="Hotel & Date">
          <div className="grid gap-3">
            <FieldRow>
              <Field label="Hotel Name *">
                <input
                  className={inputCls}
                  list="availability-hotel-list"
                  value={draft.hotel}
                  onChange={(e) => {
                    const value = e.target.value;
                    const match = hotelMaster.find((h) => h.name.toLowerCase() === value.trim().toLowerCase());
                    setDraft({ ...draft, hotel: value, ...(match ? { city: match.city } : {}) });
                  }}
                  placeholder="Pick a saved hotel or type a new one"
                />
                <datalist id="availability-hotel-list">{hotelMaster.map((h) => <option key={h.id} value={h.name} />)}</datalist>
              </Field>
              <Field label="City">
                <input className={inputCls} value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} placeholder="Manali" />
              </Field>
            </FieldRow>
            <FieldRow>
              <Field label="Date *">
                <input type="date" className={inputCls} value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} />
              </Field>
              <Field label="Room Category *">
                <NativeSelect
                  value={draft.roomCategoryId ? String(draft.roomCategoryId) : ""}
                  onChange={(v) => {
                    const rc = roomCategories.find((c) => String(c.id) === v);
                    setDraft({ ...draft, roomCategoryId: rc?.id ?? 0, roomCategory: rc?.name ?? "" });
                  }}
                  options={roomCategories.map((c) => ({ value: String(c.id), label: c.name }))}
                  placeholder={roomCategories.length === 0 ? "No room categories yet" : undefined}
                />
              </Field>
            </FieldRow>
          </div>
        </FCard>
        <FCard title="Rooms & Rate">
          <div className="grid gap-3">
            <FieldRow3>
              <Field label="Total Rooms"><NumInput value={draft.total} onChange={(v) => setDraft({ ...draft, total: v, available: Math.max(0, v - draft.sold) })} /></Field>
              <Field label="Sold Rooms"><NumInput value={draft.sold} onChange={(v) => setDraft({ ...draft, sold: v, available: Math.max(0, draft.total - v) })} /></Field>
              <Field label="Available (auto)">
                <div className="flex h-9 items-center rounded-lg border bg-muted/40 px-3 text-sm font-bold text-primary">{Math.max(0, draft.total - draft.sold)}</div>
              </Field>
            </FieldRow3>
            <Field label="Rate per Night (₹)">
              <NumInput value={draft.rate} onChange={(v) => setDraft({ ...draft, rate: v })} />
            </Field>
          </div>
        </FCard>
      </FormSheet>
    </div>
  );
}

