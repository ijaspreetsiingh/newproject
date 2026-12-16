/**
 * Tour Packages tab — the core of the Packages & Inventory module.
 * Full CRUD, day-wise itinerary builder, cost-breakdown / margin calc,
 * inclusions & exclusions, terms, seasonality and a rich detail drawer.
 */
import { useMemo, useState } from "react";
import {
  MapPin, Plus, Search, Trash2, Pencil, FileText, Globe, Download,
  Calendar, Wallet, TrendingUp, Copy, ChevronRight, Plane, Hotel,
  Camera, Bus, ArrowRight,
} from "lucide-react";
import { toast } from "sonner";
import { useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import {
  Card, ConfirmDialog, DataTablePro, DescriptionList, FilterBar, NativeSelect,
  PageHeader, Pill, Progress, SearchBox, Stat, Stats, StatusPill,
  type ProCol,
} from "@/components/crm/kit";
import { inr } from "@/lib/crm-data";
import { useStaffOptions } from "@/lib/staff";
import { useAuth } from "@/lib/api/auth";
import { usePersistentValue } from "@/lib/api/hooks";
import { api } from "@/lib/api/client";
import { downloadCsv } from "@/lib/api/export";
import {
  TOUR_PACKAGES, DESTS, STAFF,
  type TourPackage, type ItineraryDay, type CostComponent,
  type PackageStatus, type PackageType, type Season,
} from "./data";
import {
  PKG_STATUSES, PKG_TYPES, SEASONS, MEAL_PLAN_LABEL,
} from "./types";
import {
  inputCls, Field, FieldRow, FieldRow3, FormSheet, ChipPicker, NumInput,
  calcMargin, calcMarkup, nextId, confirmDelete, Card as FCard,
} from "./shared";

const MEALS = ["Breakfast", "Lunch", "Dinner", "Hi-Tea"];
const COST_KEYS: (keyof CostComponent)[] = ["hotels", "transport", "sightseeing", "flights", "services", "misc"];
const COST_LABELS: Record<keyof CostComponent, string> = {
  hotels: "Hotels", transport: "Transport", sightseeing: "Sightseeing",
  flights: "Flights", services: "Services", misc: "Misc",
};

function emptyPackage(createdBy = ""): TourPackage {
  return {
    id: 0, code: "", name: "", destination: DESTS[0] as string, type: "Custom",
    duration: "", nights: 5, days: 6, pax: 2, cost: 0, price: 0, margin: 0, markup: 0,
    status: "Draft", season: "Peak", startDate: "", endDate: "", validFrom: "", validTo: "",
    inclusions: [], exclusions: [], terms: "", hotels: [], transports: [], sightseeing: [],
    costBreakdown: { hotels: 0, transport: 0, sightseeing: 0, flights: 0, services: 0, misc: 0 },
    itinerary: [], createdBy, featured: false, slug: "", notes: "",
    createdAt: new Date().toISOString().slice(0, 10), updatedAt: new Date().toISOString().slice(0, 10),
  };
}

export function TourPackagesTab() {
  const staffOptions = useStaffOptions();
  const navigate = useNavigate();
  const [rows, setRows] = usePersistentValue<TourPackage[]>(
    "inventory",
    "tourPackages",
    TOUR_PACKAGES,
  );
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [typeFilter, setTypeFilter] = useState("All types");
  const [selected, setSelected] = useState<TourPackage | null>(null);
  const [editing, setEditing] = useState<TourPackage | null>(null);
  const [creating, setCreating] = useState(false);
  const { user } = useAuth();
  const [draft, setDraft] = useState<TourPackage>(() => emptyPackage(user?.name ?? ""));

  const filtered = useMemo(
    () =>
      rows.filter((p) => {
        if (statusFilter !== "All statuses" && p.status !== statusFilter) return false;
        if (typeFilter !== "All types" && p.type !== typeFilter) return false;
        if (search && !`${p.name} ${p.code} ${p.destination} ${p.type}`.toLowerCase().includes(search.toLowerCase())) return false;
        return true;
      }),
    [rows, search, statusFilter, typeFilter],
  );

  const stats = useMemo(() => ({
    total: rows.length,
    active: rows.filter((p) => p.status === "Active" || p.status === "On Sale").length,
    revenue: rows.reduce((s, p) => s + p.price * p.pax, 0),
    margin: rows.length ? Math.round((rows.reduce((s, p) => s + p.margin, 0) / rows.length) * 10) / 10 : 0,
  }), [rows]);

  function openCreate() {
    setEditing(null);
    // A new package is authored by whoever is signed in, never a demo name.
    setDraft(emptyPackage(user?.name ?? ""));
    setCreating(true);
  }
  function openEdit(p: TourPackage) {
    setEditing(p);
    setDraft({ ...p, itinerary: p.itinerary.map((d) => ({ ...d })), costBreakdown: { ...p.costBreakdown } });
    setCreating(true);
  }
  function save() {
    if (!draft.name.trim() || !draft.duration.trim()) {
      toast.error("Name and duration are required");
      return;
    }
    const cost = COST_KEYS.reduce((s, k) => s + (draft.costBreakdown[k] || 0), 0);
    const finalDraft: TourPackage = {
      ...draft,
      cost,
      margin: calcMargin(draft.price, cost),
      markup: calcMarkup(draft.price, cost),
      slug: draft.slug || draft.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    if (editing) {
      setRows((prev) => prev.map((p) => (p.id === editing.id ? { ...finalDraft, id: editing.id, code: editing.code } : p)));
      toast.success(`Package "${finalDraft.name}" updated`);
    } else {
      const next = { ...finalDraft, id: nextId(rows), code: `PKG-${1000 + rows.length + 1}` };
      setRows((prev) => [next, ...prev]);
      toast.success(`Package "${finalDraft.name}" created`);
    }
    setCreating(false);
    setEditing(null);
    setDraft(emptyPackage());
  }
  function remove(p: TourPackage) {
    setRows((prev) => prev.filter((r) => r.id !== p.id));
    if (selected?.id === p.id) setSelected(null);
    toast.success(`Package "${p.name}" deleted`);
  }

  function exportPackages() {
    downloadCsv("tour-packages.csv", [
      { key: "code", label: "Package code" }, { key: "name", label: "Package" },
      { key: "destination", label: "Destination" }, { key: "type", label: "Type" },
      { key: "duration", label: "Duration" }, { key: "pax", label: "Travellers" },
      { key: "price", label: "Price per traveller (INR)" }, { key: "cost", label: "Cost (INR)" },
      { key: "status", label: "Status" }, { key: "startDate", label: "Travel starts" },
      { key: "endDate", label: "Travel ends" },
    ], filtered);
    toast.success(`${filtered.length} package${filtered.length === 1 ? "" : "s"} exported`);
  }

  function downloadPackage(p: TourPackage | null) {
    if (!p) { toast.error("Select a saved package first"); return; }
    void api.download(`/inventory/tourPackages/${encodeURIComponent(String(p.id))}/pdf`, `${p.code || p.id}-package.pdf`)
      .then(() => toast.success("Package brochure downloaded"))
      .catch((error: unknown) => toast.error(error instanceof Error ? error.message : "Could not download package brochure"));
  }

  function duplicatePackage(p: TourPackage | null) {
    if (!p) { toast.error("Select a saved package first"); return; }
    const duplicate = { ...p, id: nextId(rows), code: `PKG-${1000 + rows.length + 1}`, name: `${p.name} (Copy)`, status: "Draft" as const, createdAt: new Date().toISOString().slice(0, 10), updatedAt: new Date().toISOString().slice(0, 10) };
    setRows((prev) => [duplicate, ...prev]);
    toast.success(`Draft copy of ${p.name} created`);
  }

  /* --------------------------- Itinerary builder --------------------------- */
  function addDay() {
    const dayNo = draft.itinerary.length + 1;
    const newDay: ItineraryDay = {
      id: dayNo, day: dayNo, title: `Day ${dayNo}`, city: draft.destination,
      description: "", meals: ["Breakfast"], activities: [], hotel: "", transport: "", sightseeing: "",
    };
    setDraft({ ...draft, itinerary: [...draft.itinerary, newDay] });
  }
  function updateDay(id: number, patch: Partial<ItineraryDay>) {
    setDraft({ ...draft, itinerary: draft.itinerary.map((d) => (d.id === id ? { ...d, ...patch } : d)) });
  }
  function removeDay(id: number) {
    const kept = draft.itinerary.filter((d) => d.id !== id).map((d, i) => ({ ...d, day: i + 1, id: i + 1 }));
    setDraft({ ...draft, itinerary: kept, nights: Math.max(0, kept.length - 1), days: kept.length });
  }

  /* ------------------------------- Columns -------------------------------- */
  const cols: ProCol<TourPackage>[] = [
    {
      key: "code", label: "Code",
      render: (p) => <span className="font-mono text-xs">{p.code}</span>,
      sortValue: (p) => p.code,
    },
    {
      key: "name", label: "Package",
      render: (p) => (
        <div>
          <button onClick={(e) => { e.stopPropagation(); setSelected(p); }} className="truncate font-semibold text-primary hover:underline">
            {p.name}
          </button>
          <p className="truncate text-xs text-muted-foreground">
            {p.destination} · {p.duration} · {p.type}
          </p>
        </div>
      ),
      sortValue: (p) => p.name,
    },
    {
      key: "season", label: "Season",
      render: (p) => <Pill tone={p.season === "Peak" ? "orange" : p.season === "Shoulder" ? "blue" : "gray"}>{p.season}</Pill>,
      sortValue: (p) => p.season,
    },
    {
      key: "pax", label: "Pax",
      render: (p) => <span className="text-sm">{p.pax}</span>,
      sortValue: (p) => p.pax, align: "center",
    },
    {
      key: "price", label: "Price / Pax",
      render: (p) => <span className="text-sm font-semibold">{inr(p.price)}</span>,
      sortValue: (p) => p.price, align: "right",
    },
    {
      key: "cost", label: "Cost",
      render: (p) => <span className="text-sm text-muted-foreground">{inr(p.cost)}</span>,
      sortValue: (p) => p.cost, align: "right",
    },
    {
      key: "margin", label: "Margin",
      render: (p) => (
        <div className="flex items-center justify-end gap-2">
          <span className="text-sm font-medium text-success">{p.margin}%</span>
          <Progress value={p.margin} max={50} tone="green" className="w-16" />
        </div>
      ),
      sortValue: (p) => p.margin, align: "right",
    },
    {
      key: "dates", label: "Travel Window",
      render: (p) => <span className="text-xs text-muted-foreground">{p.startDate || "—"} → {p.endDate || "—"}</span>,
      sortValue: (p) => p.startDate,
    },
    {
      key: "status", label: "Status",
      render: (p) => <StatusPill v={p.status} />,
      sortValue: (p) => p.status,
    },
    {
      key: "actions", label: "Actions",
      render: (p) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <Button size="sm" variant="ghost" onClick={() => openEdit(p)} title="Edit"><Pencil className="h-3.5 w-3.5" /></Button>
          <ConfirmDialog
            trigger={<Button size="sm" variant="ghost" title="Delete"><Trash2 className="h-3.5 w-3.5" /></Button>}
            title={`Delete "${p.name}"?`}
            description={`Package ${p.code} and its itinerary will be permanently removed. This cannot be undone.`}
            confirmLabel="Delete"
            onConfirm={() => remove(p)}
          />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Tour Packages"
        subtitle={`${rows.length} packages · ${stats.active} active/on sale · ${inr(stats.revenue)} portfolio · ${stats.margin}% avg margin`}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={exportPackages}><Download className="h-4 w-4" />Export</Button>
            <Button size="sm" onClick={openCreate}><Plus className="h-4 w-4" />New Package</Button>
          </>
        }
      />
      <Stats>
        <Stat label="Tour Packages" value={stats.total} sub="All packages" icon={<MapPin className="h-5 w-5" />} tone="blue" />
        <Stat label="Active / On Sale" value={stats.active} sub="Bookable now" icon={<Calendar className="h-5 w-5" />} tone="green" />
        <Stat label="Portfolio Value" value={inr(stats.revenue)} sub="Price × pax" icon={<Wallet className="h-5 w-5" />} tone="violet" />
        <Stat label="Avg Margin" value={`${stats.margin}%`} sub="Across packages" icon={<TrendingUp className="h-5 w-5" />} tone="orange" />
      </Stats>

      <FilterBar
        right={
          <div className="flex flex-wrap items-center gap-2">
            <NativeSelect value={typeFilter} onChange={setTypeFilter} options={["All types", ...PKG_TYPES]} placeholder="Type" />
            <NativeSelect value={statusFilter} onChange={setStatusFilter} options={["All statuses", ...PKG_STATUSES]} placeholder="Status" />
          </div>
        }
      >
        <SearchBox placeholder="Search package, code, destination…" value={search} onChange={setSearch} />
      </FilterBar>

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <DataTablePro<TourPackage>
          cols={cols}
          rows={filtered}
          getRowId={(p) => p.id}
          selectable={false}
          onRowClick={(p) => setSelected(p)}
          label="packages"
          total={filtered.length}
          empty="No packages match your filters."
        />
        <div className="space-y-4">
          <FCard title="Top Packages by Margin">
            <div className="space-y-2">
              {[...rows].sort((a, b) => b.margin - a.margin).slice(0, 5).map((p) => (
                <button key={p.id} onClick={() => setSelected(p)} className="flex w-full items-center justify-between rounded-lg border p-2 text-left hover:bg-muted/40">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{p.name}</p>
                    <p className="text-xs text-muted-foreground">{p.destination} · {p.duration}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold">{inr(p.price)}</span>
                    <Pill tone="green">{p.margin}%</Pill>
                  </div>
                </button>
              ))}
            </div>
          </FCard>
          <FCard title="Cost Breakdown Mix">
            <div className="space-y-2.5">
              {COST_KEYS.map((k) => {
                const total = rows.reduce((s, p) => s + (p.costBreakdown[k] || 0), 0);
                const grand = rows.reduce((s, p) => s + COST_KEYS.reduce((x, key) => x + p.costBreakdown[key], 0), 0);
                return (
                  <div key={k}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="text-muted-foreground">{COST_LABELS[k]}</span>
                      <span className="font-medium">{inr(total)}</span>
                    </div>
                    <Progress value={total} max={grand || 1} tone={k === "hotels" ? "blue" : k === "transport" ? "violet" : k === "sightseeing" ? "green" : k === "flights" ? "orange" : "gray"} />
                  </div>
                );
              })}
            </div>
          </FCard>
          <FCard title="Quick Actions">
            <div className="space-y-2">
              <Button variant="outline" className="w-full justify-start" size="sm" onClick={() => duplicatePackage(selected ?? rows[0] ?? null)}><Copy className="h-4 w-4" />Duplicate Package</Button>
              <Button variant="outline" className="w-full justify-start" size="sm" onClick={() => downloadPackage(selected ?? rows[0] ?? null)}><FileText className="h-4 w-4" />Generate PDF</Button>
              <Button variant="outline" className="w-full justify-start" size="sm" disabled title="Connect a website channel in Integrations to publish packages online"><Globe className="h-4 w-4" />Publish to Web</Button>
            </div>
          </FCard>
        </div>
      </div>

      {/* ----------------------------- Create / Edit ----------------------------- */}
      <FormSheet open={creating} onOpenChange={setCreating} title={editing ? `Edit Package — ${editing.name}` : "New Tour Package"} onSave={save} saveLabel={editing ? "Save Changes" : "Create Package"} wide>
        {/* Basic info */}
        <FCard title="Basic Information">
          <div className="grid gap-3">
            <FieldRow>
              <Field label="Package Name *">
                <input className={inputCls} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Manali Snow Escape 5N/6D" />
              </Field>
              <Field label="Destination">
                <NativeSelect value={draft.destination} onChange={(v) => setDraft({ ...draft, destination: v })} options={DESTS} />
              </Field>
            </FieldRow>
            <FieldRow3>
              <Field label="Type">
                <NativeSelect value={draft.type} onChange={(v) => setDraft({ ...draft, type: v as PackageType })} options={PKG_TYPES} />
              </Field>
              <Field label="Duration">
                <input className={inputCls} value={draft.duration} onChange={(e) => setDraft({ ...draft, duration: e.target.value })} placeholder="5N/6D" />
              </Field>
              <Field label="Pax">
                <NumInput value={draft.pax} onChange={(v) => setDraft({ ...draft, pax: v })} />
              </Field>
            </FieldRow3>
            <FieldRow3>
              <Field label="Nights">
                <NumInput value={draft.nights} onChange={(v) => setDraft({ ...draft, nights: v })} />
              </Field>
              <Field label="Days">
                <NumInput value={draft.days} onChange={(v) => setDraft({ ...draft, days: v })} />
              </Field>
              <Field label="Season">
                <NativeSelect value={draft.season} onChange={(v) => setDraft({ ...draft, season: v as Season })} options={SEASONS} />
              </Field>
            </FieldRow3>
            <FieldRow>
              <Field label="Created By">
                <NativeSelect value={draft.createdBy} onChange={(v) => setDraft({ ...draft, createdBy: v })} options={staffOptions} />
              </Field>
              <Field label="Status">
                <NativeSelect value={draft.status} onChange={(v) => setDraft({ ...draft, status: v as PackageStatus })} options={PKG_STATUSES} />
              </Field>
            </FieldRow>
            <FieldRow>
              <Field label="Travel Start Date">
                <input type="date" className={inputCls} value={draft.startDate} onChange={(e) => setDraft({ ...draft, startDate: e.target.value })} />
              </Field>
              <Field label="Travel End Date">
                <input type="date" className={inputCls} value={draft.endDate} onChange={(e) => setDraft({ ...draft, endDate: e.target.value })} />
              </Field>
            </FieldRow>
            <FieldRow>
              <Field label="Rates Valid From">
                <input type="date" className={inputCls} value={draft.validFrom} onChange={(e) => setDraft({ ...draft, validFrom: e.target.value })} />
              </Field>
              <Field label="Rates Valid To">
                <input type="date" className={inputCls} value={draft.validTo} onChange={(e) => setDraft({ ...draft, validTo: e.target.value })} />
              </Field>
            </FieldRow>
          </div>
        </FCard>

        {/* Pricing */}
        <FCard title="Pricing & Cost Breakdown">
          <div className="grid gap-3">
            <FieldRow3>
              <Field label="Selling Price / Pax (₹)">
                <NumInput value={draft.price} onChange={(v) => setDraft({ ...draft, price: v })} />
              </Field>
              <Field label="Margin % (auto)">
                <div className="flex h-9 items-center rounded-lg border bg-muted/40 px-3 text-sm font-semibold text-success">
                  {calcMargin(draft.price, COST_KEYS.reduce((s, k) => s + (draft.costBreakdown[k] || 0), 0))}%
                </div>
              </Field>
              <Field label="Markup % (auto)">
                <div className="flex h-9 items-center rounded-lg border bg-muted/40 px-3 text-sm font-semibold">
                  {calcMarkup(draft.price, COST_KEYS.reduce((s, k) => s + (draft.costBreakdown[k] || 0), 0))}%
                </div>
              </Field>
            </FieldRow3>
            <p className="text-xs text-muted-foreground">
              Total cost: <span className="font-semibold text-foreground">{inr(COST_KEYS.reduce((s, k) => s + (draft.costBreakdown[k] || 0), 0))}</span> ·
              Per-pax cost components below.
            </p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {COST_KEYS.map((k) => (
                <Field key={k} label={`${COST_LABELS[k]} Cost (₹)`}>
                  <NumInput value={draft.costBreakdown[k]} onChange={(v) => setDraft({ ...draft, costBreakdown: { ...draft.costBreakdown, [k]: v } })} />
                </Field>
              ))}
            </div>
          </div>
        </FCard>

        {/* Inclusions / Exclusions */}
        <FCard title="Inclusions & Exclusions">
          <div className="grid gap-3">
            <Field label="Inclusions">
              <ChipPicker options={["Hotel stay", "Breakfast", "Dinner", "All meals", "Transfers", "Sightseeing", "Welcome drink", "Candlelight dinner", "Flights", "Visa", "Travel insurance"]} selected={draft.inclusions} onToggle={(v) => setDraft({ ...draft, inclusions: draft.inclusions.includes(v) ? draft.inclusions.filter((x) => x !== v) : [...draft.inclusions, v] })} />
            </Field>
            <Field label="Exclusions">
              <ChipPicker options={["Flights", "Lunch", "Personal expenses", "Adventure activities", "Travel insurance", "Visa fees", "Beverages", "Laundry", "Optional tours"]} selected={draft.exclusions} onToggle={(v) => setDraft({ ...draft, exclusions: draft.exclusions.includes(v) ? draft.exclusions.filter((x) => x !== v) : [...draft.exclusions, v] })} />
            </Field>
          </div>
        </FCard>

        {/* Linked inventory */}
        <FCard title="Linked Inventory">
          <div className="grid gap-3">
            <Field label="Hotels (comma separated)">
              <input className={inputCls} value={draft.hotels.join(", ")} onChange={(e) => setDraft({ ...draft, hotels: e.target.value.split(",").map((t) => t.trim()).filter(Boolean) })} placeholder="Snow Valley Resort, Apple Country" />
            </Field>
            <Field label="Transports (comma separated)">
              <input className={inputCls} value={draft.transports.join(", ")} onChange={(e) => setDraft({ ...draft, transports: e.target.value.split(",").map((t) => t.trim()).filter(Boolean) })} placeholder="Innova Crysta" />
            </Field>
            <Field label="Sightseeing (comma separated)">
              <input className={inputCls} value={draft.sightseeing.join(", ")} onChange={(e) => setDraft({ ...draft, sightseeing: e.target.value.split(",").map((t) => t.trim()).filter(Boolean) })} placeholder="Solang Valley, Rohtang Pass" />
            </Field>
          </div>
        </FCard>

        {/* Itinerary builder */}
        <FCard title="Day-wise Itinerary" actions={<Button size="sm" variant="outline" onClick={addDay}><Plus className="h-4 w-4" />Add Day</Button>}>
          {draft.itinerary.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">No days yet. Click "Add Day" to build the itinerary.</p>}
          <div className="space-y-3">
            {draft.itinerary.map((d) => (
              <div key={d.id} className="rounded-lg border p-3">
                <div className="mb-2 flex items-center gap-2">
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">{d.day}</span>
                  <input className="flex-1 rounded-md border bg-card px-2 py-1 text-sm font-medium" value={d.title} onChange={(e) => updateDay(d.id, { title: e.target.value })} placeholder={`Day ${d.day} title`} />
                  <Button size="sm" variant="ghost" onClick={() => removeDay(d.id)} title="Remove day"><Trash2 className="h-3.5 w-3.5" /></Button>
                </div>
                <div className="grid gap-2">
                  <textarea className="w-full rounded-md border bg-card px-2 py-1.5 text-sm" rows={2} value={d.description} onChange={(e) => updateDay(d.id, { description: e.target.value })} placeholder="Describe the day's plan…" />
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <input className="rounded-md border bg-card px-2 py-1 text-xs" value={d.city} onChange={(e) => updateDay(d.id, { city: e.target.value })} placeholder="City" />
                    <input className="rounded-md border bg-card px-2 py-1 text-xs" value={d.hotel} onChange={(e) => updateDay(d.id, { hotel: e.target.value })} placeholder="Hotel" />
                    <input className="rounded-md border bg-card px-2 py-1 text-xs" value={d.transport} onChange={(e) => updateDay(d.id, { transport: e.target.value })} placeholder="Transport" />
                    <input className="rounded-md border bg-card px-2 py-1 text-xs" value={d.sightseeing} onChange={(e) => updateDay(d.id, { sightseeing: e.target.value })} placeholder="Sightseeing" />
                  </div>
                  <div>
                    <span className="mb-1 block text-[11px] font-medium text-muted-foreground">Meals</span>
                    <ChipPicker options={MEALS} selected={d.meals} onToggle={(v) => updateDay(d.id, { meals: d.meals.includes(v) ? d.meals.filter((x) => x !== v) : [...d.meals, v] })} />
                  </div>
                  <input className="rounded-md border bg-card px-2 py-1 text-xs" value={d.activities.join(", ")} onChange={(e) => updateDay(d.id, { activities: e.target.value.split(",").map((t) => t.trim()).filter(Boolean) })} placeholder="Activities (comma separated)" />
                </div>
              </div>
            ))}
          </div>
        </FCard>

        {/* Terms & notes */}
        <FCard title="Terms, Notes & Web">
          <div className="grid gap-3">
            <Field label="Terms & Conditions">
              <textarea className={inputCls + " min-h-[70px]"} value={draft.terms} onChange={(e) => setDraft({ ...draft, terms: e.target.value })} placeholder="Cancellation, advance, refund policy…" />
            </Field>
            <Field label="Notes (internal)">
              <textarea className={inputCls + " min-h-[60px]"} value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} placeholder="Internal notes not shown to client" />
            </Field>
            <FieldRow>
              <Field label="Web Slug">
                <input className={inputCls} value={draft.slug} onChange={(e) => setDraft({ ...draft, slug: e.target.value })} placeholder="auto from name" />
              </Field>
              <Field label="Featured">
                <label className="flex h-9 items-center gap-2 text-sm">
                  <input type="checkbox" checked={draft.featured} onChange={(e) => setDraft({ ...draft, featured: e.target.checked })} className="h-4 w-4 accent-primary" />
                  Show as featured package
                </label>
              </Field>
            </FieldRow>
          </div>
        </FCard>
      </FormSheet>

      {/* ------------------------------- Detail --------------------------------- */}
      {selected && (
        <PackageDetail
          pkg={rows.find((p) => p.id === selected.id) ?? selected}
          onClose={() => setSelected(null)}
          onEdit={() => { openEdit(selected); setSelected(null); }}
          onDelete={() => remove(selected)}
        />
      )}
    </div>
  );
}

/* ========================================================================= */
/* Package detail drawer                                                     */
/* ========================================================================= */
function PackageDetail({
  pkg, onClose, onEdit, onDelete,
}: {
  pkg: TourPackage; onClose: () => void; onEdit: () => void; onDelete: () => void;
}) {
  const navigate = useNavigate();
  const downloadPackagePdf = () => {
    void api.download(`/inventory/tourPackages/${encodeURIComponent(String(pkg.id))}/pdf`, `${pkg.code || pkg.id}-package.pdf`)
      .then(() => toast.success("Package brochure downloaded"))
      .catch((error: unknown) => toast.error(error instanceof Error ? error.message : "Could not download package brochure"));
  };
  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-foreground/20" onClick={onClose} />
      <div className="relative flex h-full w-full max-w-[640px] flex-col border-l bg-card shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="grid h-9 w-9 place-items-center rounded-lg bg-blue-soft text-primary"><MapPin className="h-4 w-4" /></div>
            <div>
              <p className="text-sm font-semibold">{pkg.name}</p>
              <p className="text-xs text-muted-foreground">{pkg.code} · {pkg.destination}</p>
            </div>
          </div>
          <button onClick={onClose} className="grid h-7 w-7 place-items-center rounded-lg hover:bg-accent">✕</button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {/* Pills */}
          <div className="flex flex-wrap gap-1.5">
            <Pill tone="blue">{pkg.code}</Pill>
            <StatusPill v={pkg.status} />
            <Pill tone="violet">{pkg.type}</Pill>
            <Pill tone={pkg.season === "Peak" ? "orange" : pkg.season === "Shoulder" ? "blue" : "gray"}>{pkg.season} Season</Pill>
            {pkg.featured && <Pill tone="green">Featured</Pill>}
          </div>

          {/* Stats strip */}
          <div className="grid grid-cols-4 gap-2">
            {[
              { l: "Price / Pax", v: inr(pkg.price), c: "text-foreground" },
              { l: "Cost", v: inr(pkg.cost), c: "text-muted-foreground" },
              { l: "Margin", v: `${pkg.margin}%`, c: "text-success" },
              { l: "Pax", v: pkg.pax, c: "text-foreground" },
            ].map((s) => (
              <div key={s.l} className="rounded-lg border p-2 text-center">
                <p className="text-[11px] text-muted-foreground">{s.l}</p>
                <p className={`text-sm font-bold ${s.c}`}>{s.v}</p>
              </div>
            ))}
          </div>

          {/* Overview */}
          <DescriptionList
            items={[
              { label: "Destination", value: pkg.destination },
              { label: "Duration", value: `${pkg.duration} (${pkg.nights}N / ${pkg.days}D)` },
              { label: "Travel Window", value: `${pkg.startDate || "—"} → ${pkg.endDate || "—"}` },
              { label: "Rates Valid", value: `${pkg.validFrom || "—"} → ${pkg.validTo || "—"}` },
              { label: "Created By", value: pkg.createdBy },
              { label: "Created On", value: pkg.createdAt },
            ]}
          />

          {/* Cost breakdown */}
          <FCard title="Cost Breakdown (per pax)">
            <div className="space-y-2">
              {COST_KEYS.map((k) => {
                const v = pkg.costBreakdown[k] || 0;
                return (
                  <div key={k} className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 text-muted-foreground">
                      {k === "hotels" ? <Hotel className="h-3.5 w-3.5" /> : k === "transport" ? <Bus className="h-3.5 w-3.5" /> : k === "sightseeing" ? <Camera className="h-3.5 w-3.5" /> : k === "flights" ? <Plane className="h-3.5 w-3.5" /> : <ArrowRight className="h-3.5 w-3.5" />}
                      {COST_LABELS[k]}
                    </span>
                    <span className="font-medium">{inr(v)}</span>
                  </div>
                );
              })}
              <div className="flex items-center justify-between border-t pt-2 text-sm font-bold">
                <span>Total Cost</span><span>{inr(pkg.cost)}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Selling Price</span><span className="font-semibold text-primary">{inr(pkg.price)}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Profit / Pax</span><span className="font-semibold text-success">{inr(pkg.price - pkg.cost)} ({pkg.margin}%)</span>
              </div>
            </div>
          </FCard>

          {/* Inclusions / exclusions */}
          <div className="grid gap-3 sm:grid-cols-2">
            <FCard title="Inclusions">
              <ul className="space-y-1 text-sm">
                {pkg.inclusions.length === 0 && <li className="text-muted-foreground">—</li>}
                {pkg.inclusions.map((i) => <li key={i} className="flex items-center gap-2"><ChevronRight className="h-3 w-3 text-success" />{i}</li>)}
              </ul>
            </FCard>
            <FCard title="Exclusions">
              <ul className="space-y-1 text-sm">
                {pkg.exclusions.length === 0 && <li className="text-muted-foreground">—</li>}
                {pkg.exclusions.map((i) => <li key={i} className="flex items-center gap-2"><ChevronRight className="h-3 w-3 text-destructive" />{i}</li>)}
              </ul>
            </FCard>
          </div>

          {/* Linked inventory */}
          <div className="grid gap-3 sm:grid-cols-3">
            <FCard title="Hotels"><PackageList items={pkg.hotels} icon="hotel" /></FCard>
            <FCard title="Transports"><PackageList items={pkg.transports} icon="bus" /></FCard>
            <FCard title="Sightseeing"><PackageList items={pkg.sightseeing} icon="camera" /></FCard>
          </div>

          {/* Itinerary */}
          <FCard title={`Itinerary (${pkg.itinerary.length} days)`}>
            <div className="space-y-3">
              {pkg.itinerary.length === 0 && <p className="text-sm text-muted-foreground">No itinerary defined.</p>}
              {pkg.itinerary.map((d) => (
                <div key={d.id} className="rounded-lg border p-3">
                  <div className="flex items-center gap-2">
                    <span className="grid h-6 w-6 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">{d.day}</span>
                    <span className="text-sm font-semibold">{d.title}</span>
                    {d.city && <span className="text-xs text-muted-foreground">· {d.city}</span>}
                  </div>
                  {d.description && <p className="mt-1.5 text-sm text-muted-foreground">{d.description}</p>}
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {d.meals.map((m) => <Pill key={m} tone="green">{m}</Pill>)}
                    {d.hotel && <Pill tone="blue">🏨 {d.hotel}</Pill>}
                    {d.transport && <Pill tone="violet">🚐 {d.transport}</Pill>}
                    {d.sightseeing && <Pill tone="orange">📷 {d.sightseeing}</Pill>}
                  </div>
                </div>
              ))}
            </div>
          </FCard>

          {/* Terms & notes */}
          <FCard title="Terms & Conditions">
            <p className="text-sm text-muted-foreground">{pkg.terms || "No terms defined."}</p>
          </FCard>
          <FCard title="Internal Notes">
            <p className="text-sm text-muted-foreground">{pkg.notes || "No notes."}</p>
          </FCard>

          {/* Quick actions */}
          <FCard title="Quick Actions">
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" size="sm" onClick={() => { sessionStorage.setItem("crm.packageDraft", JSON.stringify({ id: pkg.id, code: pkg.code, name: pkg.name, destination: pkg.destination, price: pkg.price, pax: pkg.pax, itinerary: pkg.itinerary, inclusions: pkg.inclusions, exclusions: pkg.exclusions, terms: pkg.terms, advancePct: 30, gstRate: 5, validityDays: 15 })); void navigate({ to: "/quotations" }); toast.info("Package carried over — select the customer and confirm pricing before saving."); }}><Plus className="h-4 w-4" />Create Quotation</Button>
              <Button variant="outline" size="sm" onClick={() => { sessionStorage.setItem("crm.packageDraft", JSON.stringify({ id: pkg.id, code: pkg.code, name: pkg.name, destination: pkg.destination, price: pkg.price, pax: pkg.pax, itinerary: pkg.itinerary })); void navigate({ to: "/bookings" }); toast.info("Package and indicative rate carried over. Select the customer and confirm dates and suppliers before saving."); }}><Plus className="h-4 w-4" />Create Booking</Button>
              <Button variant="outline" size="sm" onClick={downloadPackagePdf}><FileText className="h-4 w-4" />Generate PDF</Button>
              <Button variant="outline" size="sm" disabled title="Connect a website channel in Integrations to publish packages online"><Globe className="h-4 w-4" />Publish to Web</Button>
            </div>
          </FCard>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-2 border-t p-3">
          <Button variant="outline" size="sm" onClick={onEdit}>Edit</Button>
          <ConfirmDialog
            trigger={<Button variant="outline" size="sm">Delete</Button>}
            title={`Delete "${pkg.name}"?`}
            description={`Package ${pkg.code} and its day-wise itinerary will be permanently removed.`}
            confirmLabel="Delete"
            onConfirm={onDelete}
          />
        </div>
      </div>
    </div>
  );
}

function PackageList({ items, icon }: { items: string[]; icon: "hotel" | "bus" | "camera" }) {
  return (
    <div className="space-y-1">
      {items.length === 0 && <p className="text-sm text-muted-foreground">—</p>}
      {items.map((i) => (
        <p key={i} className="flex items-center gap-2 text-sm">
          {icon === "hotel" ? <Hotel className="h-3.5 w-3.5 text-muted-foreground" /> : icon === "bus" ? <Bus className="h-3.5 w-3.5 text-muted-foreground" /> : <Camera className="h-3.5 w-3.5 text-muted-foreground" />}
          {i}
        </p>
      ))}
    </div>
  );
}
