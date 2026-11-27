/**
 * Hotel-side inventory: per-package hotel rates (with season, occupancy &
 * allocation), room-category master, and a hotel availability view.
 */
import { useMemo, useState } from "react";
import { BedDouble, Calendar, Hotel as HotelIcon, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  Card, FilterBar, NativeSelect, PageHeader, Pill, SearchBox, Stat, Stats, StatusPill,
} from "@/components/crm/kit";
import { inr } from "@/lib/crm-data";
import { usePersistentValue } from "@/lib/api/hooks";
import {
  PACKAGE_HOTEL_RATES, ROOM_CATEGORIES, HOTELS, HOTEL_AVAILABILITY, TOUR_PACKAGES,
  type PackageHotelRate, type RoomCategory, type HotelAvailability, type Hotel,
  type MealPlan, type Season, type RateStatus, type ActiveFlag,
} from "./data";
import { MEAL_PLANS, MEAL_PLAN_LABEL, SEASONS } from "./types";
import {
  inputCls, Field, FieldRow, FieldRow3, FormSheet, SimpleCrudTable, NumInput, nextId,
  Card as FCard,
} from "./shared";

const RATE_STATUSES: RateStatus[] = ["Confirmed", "Pending", "Cancelled"];

function emptyRate(pkgs: { id: number; name: string }[]): PackageHotelRate {
  return {
    id: 0, packageId: pkgs[0]?.id ?? 1, packageName: pkgs[0]?.name ?? "",
    hotel: "", city: "", roomCategoryId: 1, roomCategory: "Standard",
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
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [seasonFilter, setSeasonFilter] = useState("All seasons");
  const [editing, setEditing] = useState<PackageHotelRate | null>(null);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<PackageHotelRate>(emptyRate(TOUR_PACKAGES));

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

  function openCreate() { setEditing(null); setDraft(emptyRate(TOUR_PACKAGES)); setCreating(true); }
  function openEdit(r: PackageHotelRate) { setEditing(r); setDraft({ ...r }); setCreating(true); }
  function save() {
    if (!draft.hotel.trim()) { toast.error("Hotel name is required"); return; }
    const final = {
      ...draft,
      roomCategory: ROOM_CATEGORIES.find((c) => c.id === draft.roomCategoryId)?.name ?? draft.roomCategory,
      available: Math.max(0, draft.allocation - draft.sold),
    };
    if (editing) {
      setRows((prev) => prev.map((r) => (r.id === editing.id ? { ...final, id: editing.id } : r)));
      toast.success(`Rate for ${final.hotel} updated`);
    } else {
      setRows((prev) => [{ ...final, id: nextId(rows) }, ...prev]);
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
      <div key="p"><p className="font-medium">{r.packageName}</p><p className="text-xs text-muted-foreground">{r.hotel} · {r.city}</p></div>,
      r.roomCategory,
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
        title="Package Hotel Rates"
        subtitle={`${rows.length} rate entries · ${stats.confirmed} confirmed · ${stats.blocked} rooms blocked · ${stats.sold} sold`}
        actions={<button className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors hover:bg-primary/90" onClick={openCreate}><Plus className="h-4 w-4" />New Rate</button>}
      />
      <Stats>
        <Stat label="Rate Entries" value={stats.total} sub="Across packages" icon={<HotelIcon className="h-5 w-5" />} tone="blue" />
        <Stat label="Confirmed" value={stats.confirmed} sub="Locked rates" icon={<BedDouble className="h-5 w-5" />} tone="green" />
        <Stat label="Rooms Blocked" value={stats.blocked} sub="Allocated" icon={<BedDouble className="h-5 w-5" />} tone="violet" />
        <Stat label="Rooms Sold" value={stats.sold} sub="Booked" icon={<BedDouble className="h-5 w-5" />} tone="orange" />
      </Stats>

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
      />

      {/* Create / edit form */}
      <FormSheet open={creating} onOpenChange={setCreating} title={editing ? `Edit Rate — ${editing.hotel}` : "New Hotel Rate"} onSave={save} wide>
        <FCard title="Package & Hotel">
          <div className="grid gap-3">
            <Field label="Package">
              <NativeSelect
                value={String(draft.packageId)}
                onChange={(v) => {
                  const p = TOUR_PACKAGES.find((x) => x.id === Number(v));
                  setDraft({ ...draft, packageId: Number(v), packageName: p?.name ?? "" });
                }}
                options={TOUR_PACKAGES.map((p) => p.name)}
              />
            </Field>
            <FieldRow>
              <Field label="Hotel Name *">
                <input className={inputCls} list="hotel-list" value={draft.hotel} onChange={(e) => setDraft({ ...draft, hotel: e.target.value })} placeholder="Snow Valley Resort" />
                <datalist id="hotel-list">{HOTELS.map((h) => <option key={h.id} value={h.name} />)}</datalist>
              </Field>
              <Field label="City">
                <input className={inputCls} value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} placeholder="Manali" />
              </Field>
            </FieldRow>
            <FieldRow3>
              <Field label="Room Category">
                <NativeSelect
                  value={String(draft.roomCategoryId)}
                  onChange={(v) => {
                    const rc = ROOM_CATEGORIES.find((c) => c.id === Number(v));
                    setDraft({ ...draft, roomCategoryId: Number(v), roomCategory: rc?.name ?? "" });
                  }}
                  options={ROOM_CATEGORIES.map((c) => c.name)}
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
              <Field label="Valid From">
                <input type="date" className={inputCls} value={draft.validFrom} onChange={(e) => setDraft({ ...draft, validFrom: e.target.value })} />
              </Field>
              <Field label="Valid To">
                <input type="date" className={inputCls} value={draft.validTo} onChange={(e) => setDraft({ ...draft, validTo: e.target.value })} />
              </Field>
            </FieldRow>
          </div>
        </FCard>

        <FCard title="Occupancy Rates (per night)">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Field label="Single (₹)"><NumInput value={draft.single} onChange={(v) => setDraft({ ...draft, single: v })} /></Field>
            <Field label="Double (₹)"><NumInput value={draft.double} onChange={(v) => setDraft({ ...draft, double: v })} /></Field>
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

  function openCreate() { setEditing(null); setDraft(emptyRoom()); setCreating(true); }
  function openEdit(r: RoomCategory) { setEditing(r); setDraft({ ...r }); setCreating(true); }
  function save() {
    if (!draft.name.trim()) { toast.error("Name is required"); return; }
    if (editing) {
      setRows((prev) => prev.map((r) => (r.id === editing.id ? { ...draft, id: editing.id } : r)));
      toast.success(`Room category "${draft.name}" updated`);
    } else {
      setRows((prev) => [{ ...draft, id: nextId(rows) }, ...prev]);
      toast.success(`Room category "${draft.name}" created`);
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
export function HotelAvailabilityTab() {
  const [rows] = usePersistentValue<HotelAvailability[]>(
    "inventory",
    "hotelAvailability",
    HOTEL_AVAILABILITY,
  );
  const [search, setSearch] = useState("");

  const filtered = rows.filter((r) =>
    !search || `${r.hotel} ${r.city} ${r.roomCategory} ${r.date}`.toLowerCase().includes(search.toLowerCase()),
  );

  // Group by hotel for a calendar-like view
  const byHotel = useMemo(() => {
    const map = new Map<string, HotelAvailability[]>();
    filtered.forEach((r) => {
      const key = `${r.hotel} · ${r.city}`;
      map.set(key, [...(map.get(key) ?? []), r]);
    });
    return Array.from(map.entries());
  }, [filtered]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Hotel Availability"
        subtitle={`${rows.length} date entries across ${new Set(rows.map((r) => r.hotel)).size} hotels`}
        actions={<button className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors hover:bg-primary/90" onClick={() => toast.success("Availability synced from supplier")}><Calendar className="h-4 w-4" />Sync</button>}
      />
      <FilterBar>
        <SearchBox placeholder="Search hotel, city, room, date…" value={search} onChange={setSearch} />
      </FilterBar>
      <div className="space-y-4">
        {byHotel.map(([hotel, entries]) => (
          <Card key={hotel} title={hotel}>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2.5 font-semibold">Date</th>
                    <th className="px-3 py-2.5 font-semibold">Room</th>
                    <th className="px-3 py-2.5 text-center font-semibold">Total</th>
                    <th className="px-3 py-2.5 text-center font-semibold">Sold</th>
                    <th className="px-3 py-2.5 text-center font-semibold">Avail.</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Rate</th>
                    <th className="px-3 py-2.5 font-semibold">Utilisation</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((e) => {
                    const util = e.total > 0 ? Math.round((e.sold / e.total) * 100) : 0;
                    return (
                      <tr key={e.id} className="border-t hover:bg-muted/40">
                        <td className="px-3 py-2.5 font-medium">{e.date}</td>
                        <td className="px-3 py-2.5">{e.roomCategory}</td>
                        <td className="px-3 py-2.5 text-center">{e.total}</td>
                        <td className="px-3 py-2.5 text-center">{e.sold}</td>
                        <td className="px-3 py-2.5 text-center"><Pill tone={e.available > 0 ? "green" : "red"}>{e.available}</Pill></td>
                        <td className="px-3 py-2.5 text-right font-semibold">{inr(e.rate)}</td>
                        <td className="px-3 py-2.5">
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted">
                              <div className={`h-full rounded-full ${util > 80 ? "bg-destructive" : util > 50 ? "bg-warning" : "bg-success"}`} style={{ width: `${util}%` }} />
                            </div>
                            <span className="text-xs text-muted-foreground">{util}%</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
