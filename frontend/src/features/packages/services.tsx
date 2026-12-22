/**
 * Additional services, web (B2C) packages, one-day packages and group
 * departures — four smaller inventory sub-modules with full CRUD.
 */
import { useState } from "react";
import {
  Plus, Search, Trash2, Globe, Star, MapPin, Users, Calendar, Plane, ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import {
  Card, FilterBar, NativeSelect, PageHeader, Pill, SearchBox, Stat, Stats, StatusPill, Progress,
} from "@/components/crm/kit";
import { inr } from "@/lib/crm-data";
import { useStaffOptions } from "@/lib/staff";
import { usePersistentValue } from "@/lib/api/hooks";
import {
  ADDITIONAL_SERVICES, WEB_PACKAGES, ONE_DAY_PACKAGES, GROUP_DEPARTURES, DESTS, STAFF, TOUR_PACKAGES,
  type AdditionalService, type WebPackage as WebPkg, type OneDayPackage, type GroupDeparture, type TourPackage,
  type ActiveFlag, type GroupStatus,
} from "./data";
import {
  inputCls, Field, FieldRow, FieldRow3, FormSheet, SimpleCrudTable, NumInput, ChipPicker, nextId,
  Card as FCard,
} from "./shared";

const SERVICE_CATEGORIES = ["Insurance", "Visa", "Airport", "Connectivity", "Experience"];
const GROUP_STATUSES: GroupStatus[] = ["Open", "Closed", "Departed", "Cancelled"];

/* ========================================================================= */
/* Additional services                                                        */
/* ========================================================================= */
function emptyService(): AdditionalService {
  return { id: 0, name: "", category: SERVICE_CATEGORIES[0]!, price: 0, unit: "per person", description: "", status: "Active" };
}
export function AdditionalServicesTab() {
  const [rows, setRows] = usePersistentValue<AdditionalService[]>(
    "inventory",
    "additionalServices",
    ADDITIONAL_SERVICES,
  );
  const [editing, setEditing] = useState<AdditionalService | null>(null);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<AdditionalService>(emptyService());

  function openCreate() { setEditing(null); setDraft(emptyService()); setCreating(true); }
  function openEdit(s: AdditionalService) { setEditing(s); setDraft({ ...s }); setCreating(true); }
  function save() {
    if (!draft.name.trim()) { toast.error("Name is required"); return; }
    if (editing) {
      setRows((prev) => prev.map((s) => (s.id === editing.id ? { ...draft, id: editing.id } : s)));
      toast.success(`Service "${draft.name}" updated`);
    } else {
      setRows((prev) => [{ ...draft, id: nextId(rows) }, ...prev]);
      toast.success(`Service "${draft.name}" created`);
    }
    setCreating(false); setEditing(null);
  }
  function remove(id: number) {
    const s = rows.find((x) => x.id === id);
    setRows((prev) => prev.filter((x) => x.id !== id));
    toast.success(`"${s?.name}" deleted`);
  }

  const tableRows = rows.map((s) => ({
    id: s.id,
    cells: [
      <div key="n" className="flex items-center gap-2"><div className="grid h-8 w-8 place-items-center rounded-lg bg-blue-soft text-primary"><ShieldCheck className="h-4 w-4" /></div><span className="font-medium">{s.name}</span></div>,
      <Pill key="cat" tone="violet">{s.category}</Pill>,
      inr(s.price),
      s.unit,
      s.description,
      <StatusPill key="st" v={s.status} />,
    ],
  }));

  return (
    <div className="space-y-5">
      <PageHeader title="Additional Services" subtitle={`${rows.length} add-on services · ${rows.filter((s) => s.status === "Active").length} active`} actions={<button className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors hover:bg-primary/90" onClick={openCreate}><Plus className="h-4 w-4" />New Service</button>} />
      <SimpleCrudTable title="Services Master" columns={[{ key: "n", label: "Service" }, { key: "cat", label: "Category" }, { key: "price", label: "Price", align: "right" }, { key: "unit", label: "Unit" }, { key: "desc", label: "Description" }, { key: "st", label: "Status" }]} rows={tableRows} items={rows} onAdd={openCreate} onEdit={openEdit} onDelete={(item) => remove(item.id)} />
      <FormSheet open={creating} onOpenChange={setCreating} title={editing ? `Edit — ${editing.name}` : "New Service"} onSave={save}>
        <FCard title="Details">
          <div className="grid gap-3">
            <FieldRow>
              <Field label="Name *"><input className={inputCls} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Travel Insurance" /></Field>
              <Field label="Category"><NativeSelect value={draft.category} onChange={(v) => setDraft({ ...draft, category: v })} options={SERVICE_CATEGORIES} /></Field>
            </FieldRow>
            <FieldRow3>
              <Field label="Price (₹)"><NumInput value={draft.price} onChange={(v) => setDraft({ ...draft, price: v })} /></Field>
              <Field label="Unit"><input className={inputCls} value={draft.unit} onChange={(e) => setDraft({ ...draft, unit: e.target.value })} placeholder="per person" /></Field>
              <Field label="Status"><NativeSelect value={draft.status} onChange={(v) => setDraft({ ...draft, status: v as ActiveFlag })} options={["Active", "Inactive"]} /></Field>
            </FieldRow3>
            <Field label="Description"><textarea className={inputCls + " min-h-[60px]"} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} /></Field>
          </div>
        </FCard>
      </FormSheet>
    </div>
  );
}

/* ========================================================================= */
/* Web packages (B2C)                                                         */
/* ========================================================================= */
function emptyWeb(): WebPkg {
  return { id: 0, name: "", destination: DESTS[0]!, duration: "", price: 0, slug: "", summary: "", rating: 0, featured: false, published: false, highlights: [], tourPackageId: null };
}
export function WebPackagesTab() {
  const [rows, setRows] = usePersistentValue<WebPkg[]>(
    "inventory",
    "webPackages",
    WEB_PACKAGES,
  );
  const [packages] = usePersistentValue<TourPackage[]>("inventory", "tourPackages", TOUR_PACKAGES);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<WebPkg | null>(null);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<WebPkg>(emptyWeb());

  const filtered = rows.filter((w) => !search || `${w.name} ${w.destination}`.toLowerCase().includes(search.toLowerCase()));
  const stats = { total: rows.length, published: rows.filter((w) => w.published).length, featured: rows.filter((w) => w.featured).length, avgPrice: rows.length ? Math.round(rows.reduce((s, w) => s + w.price, 0) / rows.length) : 0 };

  function openCreate() { setEditing(null); setDraft(emptyWeb()); setCreating(true); }
  function openEdit(w: WebPkg) { setEditing(w); setDraft({ ...w }); setCreating(true); }
  function save() {
    if (!draft.name.trim()) { toast.error("Name is required"); return; }
    const final = { ...draft, slug: draft.slug || draft.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") };
    if (editing) {
      setRows((prev) => prev.map((w) => (w.id === editing.id ? { ...final, id: editing.id } : w)));
      toast.success(`Web package "${final.name}" updated`);
    } else {
      setRows((prev) => [{ ...final, id: nextId(rows) }, ...prev]);
      toast.success(`Web package "${final.name}" created`);
    }
    setCreating(false); setEditing(null);
  }
  function remove(id: number) {
    const w = rows.find((x) => x.id === id);
    setRows((prev) => prev.filter((x) => x.id !== id));
    toast.success(`"${w?.name}" deleted`);
  }
  function togglePublish(w: WebPkg) {
    setRows((prev) => prev.map((x) => (x.id === w.id ? { ...x, published: !x.published } : x)));
    toast.success(`"${w.name}" ${w.published ? "unpublished" : "published"}`);
  }

  const tableRows = filtered.map((w) => ({
    id: w.id,
    cells: [
      <div key="n"><p className="font-medium">{w.name}</p><p className="text-xs text-muted-foreground">{w.slug}</p></div>,
      w.destination,
      w.duration,
      <span key="p" className="font-semibold">{inr(w.price)}</span>,
      <span key="r" className="flex items-center gap-1 text-xs"><Star className="h-3.5 w-3.5 text-warning fill-warning" />{w.rating}</span>,
      w.featured ? <Pill key="f" tone="orange">Featured</Pill> : <span key="f" className="text-muted-foreground">—</span>,
      w.published ? <Pill key="pub" tone="green">Live</Pill> : <Pill key="pub" tone="gray">Draft</Pill>,
      <button key="t" onClick={() => togglePublish(w)} className="text-xs font-medium text-primary hover:underline">{w.published ? "Unpublish" : "Publish"}</button>,
    ],
  }));

  return (
    <div className="space-y-5">
      <PageHeader title="Web Packages (B2C)" subtitle={`${rows.length} packages · ${stats.published} published · ${stats.featured} featured · ${inr(stats.avgPrice)} avg — published packages appear in the Website builder`} actions={<button className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors hover:bg-primary/90" onClick={openCreate}><Plus className="h-4 w-4" />New Web Package</button>} />
      <Stats>
        <Stat label="Web Packages" value={stats.total} sub="B2C catalog" icon={<Globe className="h-5 w-5" />} tone="blue" />
        <Stat label="Published" value={stats.published} sub="Live on site" icon={<Globe className="h-5 w-5" />} tone="green" />
        <Stat label="Featured" value={stats.featured} sub="Homepage" icon={<Star className="h-5 w-5" />} tone="orange" />
        <Stat label="Avg Price" value={inr(stats.avgPrice)} sub="Across packages" icon={<Globe className="h-5 w-5" />} tone="violet" />
      </Stats>
      <FilterBar><SearchBox placeholder="Search name, destination…" value={search} onChange={setSearch} /></FilterBar>
      <SimpleCrudTable title="B2C Web Packages" columns={[{ key: "n", label: "Package / Slug" }, { key: "dest", label: "Destination" }, { key: "dur", label: "Duration" }, { key: "p", label: "Price", align: "right" }, { key: "r", label: "Rating", align: "center" }, { key: "f", label: "Featured" }, { key: "pub", label: "Status" }, { key: "t", label: "Toggle" }]} rows={tableRows} items={rows} onAdd={openCreate} onEdit={openEdit} onDelete={(item) => remove(item.id)} addLabel="New Web Package" />
      <FormSheet open={creating} onOpenChange={setCreating} title={editing ? `Edit — ${editing.name}` : "New Web Package"} onSave={save}>
        <FCard title="Details">
          <div className="grid gap-3">
            <FieldRow>
              <Field label="Name *"><input className={inputCls} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Manali Weekend Special" /></Field>
              <Field label="Destination"><NativeSelect value={draft.destination} onChange={(v) => setDraft({ ...draft, destination: v })} options={DESTS} /></Field>
            </FieldRow>
            <FieldRow3>
              <Field label="Duration"><input className={inputCls} value={draft.duration} onChange={(e) => setDraft({ ...draft, duration: e.target.value })} placeholder="3N/4D" /></Field>
              <Field label="Price (₹)"><NumInput value={draft.price} onChange={(v) => setDraft({ ...draft, price: v })} /></Field>
              <Field label="Rating"><NumInput value={draft.rating} onChange={(v) => setDraft({ ...draft, rating: v })} /></Field>
            </FieldRow3>
            <Field label="Slug"><input className={inputCls} value={draft.slug} onChange={(e) => setDraft({ ...draft, slug: e.target.value })} placeholder="auto from name" /></Field>
            <Field label="Summary"><textarea className={inputCls + " min-h-[60px]"} value={draft.summary} onChange={(e) => setDraft({ ...draft, summary: e.target.value })} placeholder="Short marketing summary" /></Field>
            <Field label="Highlights (comma separated)"><input className={inputCls} value={(draft.highlights ?? []).join(", ")} onChange={(e) => setDraft({ ...draft, highlights: e.target.value.split(",").map((x) => x.trim()).filter(Boolean) })} placeholder="Houseboat stay, Airport transfers, Daily breakfast" /></Field>
            <Field label="Detailed itinerary + inclusions (optional)">
              <select
                className={inputCls}
                value={String(draft.tourPackageId ?? "")}
                onChange={(e) => setDraft({ ...draft, tourPackageId: e.target.value ? Number(e.target.value) : null })}
              >
                <option value="">Not linked — popup shows the summary only</option>
                {packages.map((tour) => (
                  <option key={tour.id} value={tour.id}>{tour.name} ({tour.duration})</option>
                ))}
              </select>
            </Field>
            <FieldRow>
              <label className="flex h-9 items-center gap-2 text-sm"><input type="checkbox" checked={draft.featured} onChange={(e) => setDraft({ ...draft, featured: e.target.checked })} className="h-4 w-4 accent-primary" />Featured on homepage</label>
              <label className="flex h-9 items-center gap-2 text-sm"><input type="checkbox" checked={draft.published} onChange={(e) => setDraft({ ...draft, published: e.target.checked })} className="h-4 w-4 accent-primary" />Published (live)</label>
            </FieldRow>
          </div>
        </FCard>
      </FormSheet>
    </div>
  );
}

/* ========================================================================= */
/* One-day packages                                                           */
/* ========================================================================= */
function emptyOneDay(): OneDayPackage {
  return { id: 0, name: "", city: "", duration: "8 hrs", price: 0, pickupCity: "", inclusions: [], status: "Active" };
}
export function OneDayPackagesTab() {
  const [rows, setRows] = usePersistentValue<OneDayPackage[]>(
    "inventory",
    "oneDayPackages",
    ONE_DAY_PACKAGES,
  );
  const [editing, setEditing] = useState<OneDayPackage | null>(null);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<OneDayPackage>(emptyOneDay());

  function openCreate() { setEditing(null); setDraft(emptyOneDay()); setCreating(true); }
  function openEdit(o: OneDayPackage) { setEditing(o); setDraft({ ...o, inclusions: [...o.inclusions] }); setCreating(true); }
  function save() {
    if (!draft.name.trim()) { toast.error("Name is required"); return; }
    if (editing) {
      setRows((prev) => prev.map((o) => (o.id === editing.id ? { ...draft, id: editing.id } : o)));
      toast.success(`"${draft.name}" updated`);
    } else {
      setRows((prev) => [{ ...draft, id: nextId(rows) }, ...prev]);
      toast.success(`"${draft.name}" created`);
    }
    setCreating(false); setEditing(null);
  }
  function remove(id: number) {
    const o = rows.find((x) => x.id === id);
    setRows((prev) => prev.filter((x) => x.id !== id));
    toast.success(`"${o?.name}" deleted`);
  }

  const tableRows = rows.map((o) => ({
    id: o.id,
    cells: [
      <span key="n" className="font-medium">{o.name}</span>,
      o.city,
      o.duration,
      <span key="pc" className="text-xs text-muted-foreground">{o.pickupCity}</span>,
      <span key="p" className="font-semibold">{inr(o.price)}</span>,
      <span key="inc" className="text-xs text-muted-foreground">{o.inclusions.join(", ") || "—"}</span>,
      <StatusPill key="st" v={o.status} />,
    ],
  }));

  return (
    <div className="space-y-5">
      <PageHeader title="One-Day Packages" subtitle={`${rows.length} day tours · ${rows.filter((o) => o.status === "Active").length} active`} actions={<button className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors hover:bg-primary/90" onClick={openCreate}><Plus className="h-4 w-4" />New Day Tour</button>} />
      <SimpleCrudTable title="Day Tours & Excursions" columns={[{ key: "n", label: "Tour" }, { key: "city", label: "City" }, { key: "dur", label: "Duration" }, { key: "pc", label: "Pickup City" }, { key: "p", label: "Price", align: "right" }, { key: "inc", label: "Inclusions" }, { key: "st", label: "Status" }]} rows={tableRows} items={rows} onAdd={openCreate} onEdit={openEdit} onDelete={(item) => remove(item.id)} addLabel="New Day Tour" />
      <FormSheet open={creating} onOpenChange={setCreating} title={editing ? `Edit — ${editing.name}` : "New One-Day Package"} onSave={save}>
        <FCard title="Details">
          <div className="grid gap-3">
            <FieldRow>
              <Field label="Name *"><input className={inputCls} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Delhi City Tour" /></Field>
              <Field label="City"><input className={inputCls} value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} placeholder="Delhi" /></Field>
            </FieldRow>
            <FieldRow3>
              <Field label="Duration"><input className={inputCls} value={draft.duration} onChange={(e) => setDraft({ ...draft, duration: e.target.value })} placeholder="8 hrs" /></Field>
              <Field label="Price (₹)"><NumInput value={draft.price} onChange={(v) => setDraft({ ...draft, price: v })} /></Field>
              <Field label="Pickup City"><input className={inputCls} value={draft.pickupCity} onChange={(e) => setDraft({ ...draft, pickupCity: e.target.value })} placeholder="Delhi NCR" /></Field>
            </FieldRow3>
            <Field label="Inclusions">
              <ChipPicker options={["AC cab", "Guide", "Monument tickets", "Lunch", "Water bottle", "Parking"]} selected={draft.inclusions} onToggle={(v) => setDraft({ ...draft, inclusions: draft.inclusions.includes(v) ? draft.inclusions.filter((x) => x !== v) : [...draft.inclusions, v] })} />
            </Field>
            <Field label="Status"><NativeSelect value={draft.status} onChange={(v) => setDraft({ ...draft, status: v as ActiveFlag })} options={["Active", "Inactive"]} /></Field>
          </div>
        </FCard>
      </FormSheet>
    </div>
  );
}

/* ========================================================================= */
/* Group departures                                                            */
/* ========================================================================= */
function emptyGroup(): GroupDeparture {
  return { id: 0, code: "", name: "", destination: DESTS[0]!, departDate: "", returnDate: "", duration: "", minPax: 6, maxPax: 15, bookedPax: 0, pricePerPax: 0, costPerPax: 0, margin: 0, status: "Open", leader: "" };
}
export function GroupDeparturesTab() {
  const staffOptions = useStaffOptions();
  const [rows, setRows] = usePersistentValue<GroupDeparture[]>(
    "inventory",
    "groupDepartures",
    GROUP_DEPARTURES,
  );
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [editing, setEditing] = useState<GroupDeparture | null>(null);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<GroupDeparture>(emptyGroup());

  const filtered = rows.filter((g) => {
    if (statusFilter !== "All statuses" && g.status !== statusFilter) return false;
    if (search && !`${g.name} ${g.code} ${g.destination}`.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });
  const stats = {
    total: rows.length, open: rows.filter((g) => g.status === "Open").length,
    totalPax: rows.reduce((s, g) => s + g.bookedPax, 0),
    revenue: rows.reduce((s, g) => s + g.bookedPax * g.pricePerPax, 0),
  };

  function openCreate() { setEditing(null); setDraft(emptyGroup()); setCreating(true); }
  function openEdit(g: GroupDeparture) { setEditing(g); setDraft({ ...g }); setCreating(true); }
  function save() {
    if (!draft.name.trim()) { toast.error("Name is required"); return; }
    const final = { ...draft, margin: draft.pricePerPax > 0 ? Math.round(((draft.pricePerPax - draft.costPerPax) / draft.pricePerPax) * 1000) / 10 : 0 };
    if (editing) {
      setRows((prev) => prev.map((g) => (g.id === editing.id ? { ...final, id: editing.id, code: editing.code } : g)));
      toast.success(`"${final.name}" updated`);
    } else {
      const next = { ...final, id: nextId(rows), code: `GRP-${new Date().getFullYear()}-${String(rows.length + 1).padStart(2, "0")}` };
      setRows((prev) => [next, ...prev]);
      toast.success(`"${final.name}" created`);
    }
    setCreating(false); setEditing(null);
  }
  function remove(id: number) {
    const g = rows.find((x) => x.id === id);
    setRows((prev) => prev.filter((x) => x.id !== id));
    toast.success(`"${g?.name}" deleted`);
  }

  const tableRows = filtered.map((g) => ({
    id: g.id,
    cells: [
      <div key="c"><p className="font-mono text-xs">{g.code}</p><p className="font-medium">{g.name}</p></div>,
      g.destination,
      `${g.departDate} → ${g.returnDate}`,
      g.duration,
      <div key="pax"><span className="font-medium">{g.bookedPax}</span>/<span className="text-muted-foreground">{g.maxPax}</span></div>,
      <span key="fill" className="text-xs"><Progress value={g.bookedPax} max={g.maxPax} tone={g.bookedPax >= g.maxPax ? "red" : g.bookedPax >= g.minPax ? "green" : "orange"} showLabel className="w-20" /></span>,
      <span key="pp" className="font-semibold">{inr(g.pricePerPax)}</span>,
      <Pill key="m" tone="green">{g.margin}%</Pill>,
      g.leader,
      <StatusPill key="st" v={g.status} />,
    ],
  }));

  return (
    <div className="space-y-5">
      <PageHeader title="Group Departures" subtitle={`${rows.length} departures · ${stats.open} open · ${stats.totalPax} pax · ${inr(stats.revenue)} revenue`} actions={<button className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors hover:bg-primary/90" onClick={openCreate}><Plus className="h-4 w-4" />New Departure</button>} />
      <Stats>
        <Stat label="Departures" value={stats.total} sub="All groups" icon={<Users className="h-5 w-5" />} tone="blue" />
        <Stat label="Open" value={stats.open} sub="Accepting bookings" icon={<Calendar className="h-5 w-5" />} tone="green" />
        <Stat label="Total Pax" value={stats.totalPax} sub="Booked" icon={<Users className="h-5 w-5" />} tone="violet" />
        <Stat label="Revenue" value={inr(stats.revenue)} sub="From groups" icon={<Plane className="h-5 w-5" />} tone="orange" />
      </Stats>
      <FilterBar right={<NativeSelect value={statusFilter} onChange={setStatusFilter} options={["All statuses", ...GROUP_STATUSES]} placeholder="Status" />}><SearchBox placeholder="Search name, code, destination…" value={search} onChange={setSearch} /></FilterBar>
      <SimpleCrudTable title="Group Departure Packages" description="Group tours with departure dates, min/max pax & fill tracking" columns={[{ key: "c", label: "Code / Name" }, { key: "dest", label: "Destination" }, { key: "dt", label: "Dates" }, { key: "dur", label: "Duration" }, { key: "pax", label: "Booked/Max" }, { key: "fill", label: "Fill" }, { key: "pp", label: "Price/Pax", align: "right" }, { key: "m", label: "Margin" }, { key: "lead", label: "Leader" }, { key: "st", label: "Status" }]} rows={tableRows} items={rows} onAdd={openCreate} onEdit={openEdit} onDelete={(item) => remove(item.id)} addLabel="New Departure" />
      <FormSheet open={creating} onOpenChange={setCreating} title={editing ? `Edit — ${editing.name}` : "New Group Departure"} onSave={save}>
        <FCard title="Details">
          <div className="grid gap-3">
            <FieldRow>
              <Field label="Name *"><input className={inputCls} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Kashmir Winter Group" /></Field>
              <Field label="Destination"><NativeSelect value={draft.destination} onChange={(v) => setDraft({ ...draft, destination: v })} options={DESTS} /></Field>
            </FieldRow>
            <FieldRow3>
              <Field label="Depart Date"><input type="date" className={inputCls} value={draft.departDate} onChange={(e) => setDraft({ ...draft, departDate: e.target.value })} /></Field>
              <Field label="Return Date"><input type="date" className={inputCls} value={draft.returnDate} onChange={(e) => setDraft({ ...draft, returnDate: e.target.value })} /></Field>
              <Field label="Duration"><input className={inputCls} value={draft.duration} onChange={(e) => setDraft({ ...draft, duration: e.target.value })} placeholder="6N/7D" /></Field>
            </FieldRow3>
            <FieldRow3>
              <Field label="Min Pax"><NumInput value={draft.minPax} onChange={(v) => setDraft({ ...draft, minPax: v })} /></Field>
              <Field label="Max Pax"><NumInput value={draft.maxPax} onChange={(v) => setDraft({ ...draft, maxPax: v })} /></Field>
              <Field label="Booked Pax"><NumInput value={draft.bookedPax} onChange={(v) => setDraft({ ...draft, bookedPax: v })} /></Field>
            </FieldRow3>
            <FieldRow3>
              <Field label="Price / Pax (₹)"><NumInput value={draft.pricePerPax} onChange={(v) => setDraft({ ...draft, pricePerPax: v })} /></Field>
              <Field label="Cost / Pax (₹)"><NumInput value={draft.costPerPax} onChange={(v) => setDraft({ ...draft, costPerPax: v })} /></Field>
              <Field label="Margin (auto)"><div className="flex h-9 items-center rounded-lg border bg-muted/40 px-3 text-sm font-bold text-success">{draft.pricePerPax > 0 ? Math.round(((draft.pricePerPax - draft.costPerPax) / draft.pricePerPax) * 1000) / 10 : 0}%</div></Field>
            </FieldRow3>
            <FieldRow>
              <Field label="Group Leader"><NativeSelect value={draft.leader} onChange={(v) => setDraft({ ...draft, leader: v })} options={staffOptions} /></Field>
              <Field label="Status"><NativeSelect value={draft.status} onChange={(v) => setDraft({ ...draft, status: v as GroupStatus })} options={GROUP_STATUSES} /></Field>
            </FieldRow>
          </div>
        </FCard>
      </FormSheet>
    </div>
  );
}
