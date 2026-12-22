/**
 * Sightseeing master with per-attraction rate lists (per pax / per vehicle /
 * fixed), season-based validity, guide charges and min pax.
 */
import { useMemo, useState } from "react";
import { Camera, MapPin, Plus, Search, Trash2, ChevronDown, ChevronRight, Pencil } from "lucide-react";
import { toast } from "sonner";
import {
  Card, FilterBar, NativeSelect, PageHeader, Pill, SearchBox, Stat, Stats, StatusPill,
} from "@/components/crm/kit";
import { inr } from "@/lib/crm-data";
import { usePersistentValue } from "@/lib/api/hooks";
import {
  SIGHTSEEING, VEHICLE_TYPES,
  type Sightseeing as SightseeingType, type SightseeingRate, type VehicleType, type ActiveFlag, type Season,
} from "./data";
import { SEASONS } from "./types";
import {
  inputCls, Field, FieldRow, FieldRow3, FormSheet, NumInput, nextId, Card as FCard,
} from "./shared";

function emptySight(): SightseeingType {
  return { id: 0, name: "", city: "", duration: "", category: "", description: "", status: "Active", rates: [] };
}
function emptyRate(sid: number): SightseeingRate {
  return { id: 0, sightseeingId: sid, basis: "Per Pax", perPax: 0, vehicleType: "—", perVehicle: 0, guide: 0, season: "Peak", validFrom: "", validTo: "", minPax: 1, status: "Active" };
}

export function SightseeingTab() {
  const [rows, setRows] = usePersistentValue<SightseeingType[]>(
    "inventory",
    "sightseeing",
    SIGHTSEEING,
  );
  const [vehicleTypes] = usePersistentValue<VehicleType[]>("inventory", "vehicleTypes", VEHICLE_TYPES);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [expanded, setExpanded] = useState<number | null>(SIGHTSEEING[0]?.id ?? null);
  const [editing, setEditing] = useState<SightseeingType | null>(null);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<SightseeingType>(emptySight());
  const [rateEditing, setRateEditing] = useState<{ sid: number; rate: SightseeingRate | null } | null>(null);
  const [rateDraft, setRateDraft] = useState<SightseeingRate>(emptyRate(0));

  const filtered = useMemo(
    () =>
      rows.filter((s) => {
        if (statusFilter !== "All statuses" && s.status !== statusFilter) return false;
        if (search && !`${s.name} ${s.city} ${s.category}`.toLowerCase().includes(search.toLowerCase())) return false;
        return true;
      }),
    [rows, search, statusFilter],
  );

  const stats = useMemo(() => ({
    total: rows.length,
    active: rows.filter((s) => s.status === "Active").length,
    rateEntries: rows.reduce((s, x) => s + x.rates.length, 0),
    cities: new Set(rows.map((s) => s.city)).size,
  }), [rows]);

  function openCreate() { setEditing(null); setDraft(emptySight()); setCreating(true); }
  function openEdit(s: SightseeingType) { setEditing(s); setDraft({ ...s, rates: s.rates.map((r) => ({ ...r })) }); setCreating(true); }
  function save() {
    if (!draft.name.trim()) { toast.error("Name is required"); return; }
    if (editing) {
      setRows((prev) => prev.map((s) => (s.id === editing.id ? { ...draft, id: editing.id } : s)));
      toast.success(`Sightseeing "${draft.name}" updated`);
    } else {
      setRows((prev) => [{ ...draft, id: nextId(rows) }, ...prev]);
      toast.success(`Sightseeing "${draft.name}" created`);
    }
    setCreating(false); setEditing(null);
  }
  function remove(id: number) {
    const s = rows.find((x) => x.id === id);
    setRows((prev) => prev.filter((x) => x.id !== id));
    toast.success(`"${s?.name}" deleted`);
  }

  /* Rate CRUD within an expanded sightseeing row */
  function openRateCreate(sid: number) { setRateEditing({ sid, rate: null }); setRateDraft(emptyRate(sid)); }
  function openRateEdit(sid: number, rate: SightseeingRate) { setRateEditing({ sid, rate }); setRateDraft({ ...rate }); }
  function saveRate() {
    if (!rateEditing) return;
    const { sid, rate } = rateEditing;
    setRows((prev) =>
      prev.map((s) => {
        if (s.id !== sid) return s;
        if (rate) {
          return { ...s, rates: s.rates.map((r) => (r.id === rate.id ? { ...rateDraft, id: rate.id } : r)) };
        }
        return { ...s, rates: [...s.rates, { ...rateDraft, id: nextId(s.rates) }] };
      }),
    );
    toast.success(rate ? "Rate updated" : "Rate added");
    setRateEditing(null);
  }
  function removeRate(sid: number, rid: number) {
    setRows((prev) => prev.map((s) => (s.id === sid ? { ...s, rates: s.rates.filter((r) => r.id !== rid) } : s)));
    toast.success("Rate deleted");
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Sightseeing Management"
        subtitle={`${rows.length} attractions · ${stats.active} active · ${stats.rateEntries} rate entries · ${stats.cities} cities`}
        actions={<button className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors hover:bg-primary/90" onClick={openCreate}><Plus className="h-4 w-4" />New Sightseeing</button>}
      />
      <Stats>
        <Stat label="Attractions" value={stats.total} sub="Master list" icon={<Camera className="h-5 w-5" />} tone="blue" />
        <Stat label="Active" value={stats.active} sub="Available to book" icon={<MapPin className="h-5 w-5" />} tone="green" />
        <Stat label="Rate Entries" value={stats.rateEntries} sub="Per pax / vehicle" icon={<Camera className="h-5 w-5" />} tone="violet" />
        <Stat label="Cities Covered" value={stats.cities} sub="Destinations" icon={<MapPin className="h-5 w-5" />} tone="orange" />
      </Stats>

      <FilterBar right={<NativeSelect value={statusFilter} onChange={setStatusFilter} options={["All statuses", "Active", "Inactive"]} placeholder="Status" />}>
        <SearchBox placeholder="Search attraction, city, category…" value={search} onChange={setSearch} />
      </FilterBar>

      {/* Master list with expandable rate lists */}
      <div className="space-y-3">
        {filtered.length === 0 && <div className="grid place-items-center rounded-xl border border-dashed bg-card py-14 text-sm text-muted-foreground">No sightseeing found</div>}
        {filtered.map((s) => {
          const open = expanded === s.id;
          return (
            <Card key={s.id}>
              <div className="flex items-center gap-3">
                <button onClick={() => setExpanded(open ? null : s.id)} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border hover:bg-accent">
                  {open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                </button>
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-orange-soft text-warning">
                  <Camera className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{s.name}</p>
                  <p className="text-xs text-muted-foreground">{s.city} · {s.duration} · {s.category}</p>
                </div>
                <div className="hidden items-center gap-2 sm:flex">
                  <Pill tone="blue">{s.rates.length} rates</Pill>
                  <StatusPill v={s.status} />
                </div>
                <div className="flex items-center gap-1">
                  <button className="grid h-8 w-8 place-items-center rounded-lg border hover:bg-accent" onClick={() => openEdit(s)} title="Edit"><Pencil className="h-3.5 w-3.5" /></button>
                  <button className="grid h-8 w-8 place-items-center rounded-lg border hover:bg-accent" onClick={() => remove(s.id)} title="Delete"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </div>

              {open && (
                <div className="mt-4 border-t pt-3">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-sm font-semibold">Rate List</p>
                    <button className="inline-flex h-8 items-center gap-1 rounded-lg bg-primary px-2.5 text-xs font-medium text-primary-foreground hover:bg-primary/90" onClick={() => openRateCreate(s.id)}><Plus className="h-3.5 w-3.5" />Add Rate</button>
                  </div>
                  {s.rates.length === 0 ? (
                    <p className="py-4 text-center text-sm text-muted-foreground">No rates yet. Click "Add Rate".</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="bg-muted/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
                          <tr>
                            <th className="px-3 py-2 font-semibold">Basis</th>
                            <th className="px-3 py-2 font-semibold">Vehicle</th>
                            <th className="px-3 py-2 text-right font-semibold">Per Pax</th>
                            <th className="px-3 py-2 text-right font-semibold">Per Vehicle</th>
                            <th className="px-3 py-2 text-right font-semibold">Guide</th>
                            <th className="px-3 py-2 text-center font-semibold">Min Pax</th>
                            <th className="px-3 py-2 font-semibold">Season</th>
                            <th className="px-3 py-2 font-semibold">Validity</th>
                            <th className="px-3 py-2 font-semibold">Status</th>
                            <th className="px-3 py-2 text-right font-semibold">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {s.rates.map((r) => (
                            <tr key={r.id} className="border-t hover:bg-muted/40">
                              <td className="px-3 py-2"><Pill tone="violet">{r.basis}</Pill></td>
                              <td className="px-3 py-2">{r.vehicleType}</td>
                              <td className="px-3 py-2 text-right">{r.perPax ? inr(r.perPax) : "—"}</td>
                              <td className="px-3 py-2 text-right">{r.perVehicle ? inr(r.perVehicle) : "—"}</td>
                              <td className="px-3 py-2 text-right">{r.guide ? inr(r.guide) : "—"}</td>
                              <td className="px-3 py-2 text-center">{r.minPax}</td>
                              <td className="px-3 py-2"><Pill tone={r.season === "Peak" ? "orange" : r.season === "Shoulder" ? "blue" : "gray"}>{r.season}</Pill></td>
                              <td className="px-3 py-2 text-xs text-muted-foreground">{r.validFrom || "—"} → {r.validTo || "—"}</td>
                              <td className="px-3 py-2"><StatusPill v={r.status} /></td>
                              <td className="px-3 py-2">
                                <div className="flex items-center justify-end gap-1">
                                  <button className="grid h-7 w-7 place-items-center rounded-md border hover:bg-accent" onClick={() => openRateEdit(s.id, r)} title="Edit"><Pencil className="h-3.5 w-3.5" /></button>
                                  <button className="grid h-7 w-7 place-items-center rounded-md border hover:bg-accent" onClick={() => removeRate(s.id, r.id)} title="Delete"><Trash2 className="h-3.5 w-3.5" /></button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {/* Sightseeing create/edit */}
      <FormSheet open={creating} onOpenChange={setCreating} title={editing ? `Edit — ${editing.name}` : "New Sightseeing"} onSave={save}>
        <FCard title="Details">
          <div className="grid gap-3">
            <FieldRow>
              <Field label="Name *"><input className={inputCls} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Solang Valley" /></Field>
              <Field label="City"><input className={inputCls} value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} placeholder="Manali" /></Field>
            </FieldRow>
            <FieldRow3>
              <Field label="Duration"><input className={inputCls} value={draft.duration} onChange={(e) => setDraft({ ...draft, duration: e.target.value })} placeholder="Full day" /></Field>
              <Field label="Category"><input className={inputCls} value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })} placeholder="Adventure" /></Field>
              <Field label="Status"><NativeSelect value={draft.status} onChange={(v) => setDraft({ ...draft, status: v as ActiveFlag })} options={["Active", "Inactive"]} /></Field>
            </FieldRow3>
            <Field label="Description"><textarea className={inputCls + " min-h-[70px]"} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} /></Field>
          </div>
        </FCard>
      </FormSheet>

      {/* Rate create/edit */}
      <FormSheet open={!!rateEditing} onOpenChange={(o) => !o && setRateEditing(null)} title={rateEditing?.rate ? "Edit Rate" : "New Rate"} onSave={saveRate}>
        <FCard title="Rate Details">
          <div className="grid gap-3">
            <FieldRow3>
              <Field label="Basis">
                <NativeSelect value={rateDraft.basis} onChange={(v) => setRateDraft({ ...rateDraft, basis: v as SightseeingRate["basis"] })} options={["Per Pax", "Per Vehicle", "Fixed"]} />
              </Field>
              <Field label="Vehicle Type">
                <NativeSelect value={rateDraft.vehicleType} onChange={(v) => setRateDraft({ ...rateDraft, vehicleType: v })} options={["—", ...vehicleTypes.map((x) => x.name)]} />
              </Field>
              <Field label="Season">
                <NativeSelect value={rateDraft.season} onChange={(v) => setRateDraft({ ...rateDraft, season: v as Season })} options={SEASONS} />
              </Field>
            </FieldRow3>
            <FieldRow3>
              <Field label="Per Pax (₹)"><NumInput value={rateDraft.perPax} onChange={(v) => setRateDraft({ ...rateDraft, perPax: v })} /></Field>
              <Field label="Per Vehicle (₹)"><NumInput value={rateDraft.perVehicle} onChange={(v) => setRateDraft({ ...rateDraft, perVehicle: v })} /></Field>
              <Field label="Guide (₹)"><NumInput value={rateDraft.guide} onChange={(v) => setRateDraft({ ...rateDraft, guide: v })} /></Field>
            </FieldRow3>
            <FieldRow3>
              <Field label="Min Pax"><NumInput value={rateDraft.minPax} onChange={(v) => setRateDraft({ ...rateDraft, minPax: v })} /></Field>
              <Field label="Valid From"><input type="date" className={inputCls} value={rateDraft.validFrom} onChange={(e) => setRateDraft({ ...rateDraft, validFrom: e.target.value })} /></Field>
              <Field label="Valid To"><input type="date" className={inputCls} value={rateDraft.validTo} onChange={(e) => setRateDraft({ ...rateDraft, validTo: e.target.value })} /></Field>
            </FieldRow3>
            <Field label="Status"><NativeSelect value={rateDraft.status} onChange={(v) => setRateDraft({ ...rateDraft, status: v as ActiveFlag })} options={["Active", "Inactive"]} /></Field>
          </div>
        </FCard>
      </FormSheet>
    </div>
  );
}
