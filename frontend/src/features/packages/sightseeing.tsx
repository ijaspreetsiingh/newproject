/**
 * Activity / sightseeing rate master backed by the normalized /activity-rates
 * API (the legacy `sightseeing` collection is retired).
 */
import { useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Camera, MapPin, Plus } from "lucide-react";
import { toast } from "sonner";
import {
  FilterBar, NativeSelect, PageHeader, Pill, SearchBox, Stat, Stats, StatusPill,
} from "@/components/crm/kit";
import { inr } from "@/lib/crm-data";
import { useMasterListingsCatalog } from "@/lib/master-listings";
import {
  useActivityRates,
  useCreateActivityRate,
  useDeleteActivityRate,
  useUpdateActivityRate,
} from "@/lib/api/hooks";
import type { ActivityRateDto } from "@/lib/api/types";
import {
  inputCls, Field, FieldRow, FieldRow3, FormSheet, SimpleCrudTable, NumInput, Card as FCard,
} from "./shared";

const BASIS_OPTIONS = ["Per person", "Per vehicle", "Per group", "Per day"];

type ActivityDraft = {
  id: string;
  name: string;
  city: string;
  country: string;
  category: string;
  description: string;
  durationHours: number;
  basis: string;
  costPrice: number;
  sellingPrice: number;
  currency: string;
  minPax: number;
  guideIncluded: boolean;
  season: string;
  validFrom: string;
  validTo: string;
  cancellation: string;
  notes: string;
  active: boolean;
};

function emptyDraft(): ActivityDraft {
  return {
    id: "",
    name: "",
    city: "",
    country: "",
    category: "Sightseeing",
    description: "",
    durationHours: 0,
    basis: "Per person",
    costPrice: 0,
    sellingPrice: 0,
    currency: "INR",
    minPax: 1,
    guideIncluded: false,
    season: "All year",
    validFrom: "",
    validTo: "",
    cancellation: "",
    notes: "",
    active: true,
  };
}

function toDraft(rate: ActivityRateDto): ActivityDraft {
  return {
    id: rate.id,
    name: rate.name,
    city: rate.city,
    country: rate.country,
    category: rate.category,
    description: rate.description,
    durationHours: rate.durationHours ?? 0,
    basis: rate.basis,
    costPrice: rate.costPrice,
    sellingPrice: rate.sellingPrice,
    currency: rate.currency,
    minPax: rate.minPax,
    guideIncluded: rate.guideIncluded,
    season: rate.season,
    validFrom: rate.validFrom ?? "",
    validTo: rate.validTo ?? "",
    cancellation: rate.cancellation,
    notes: rate.notes,
    active: rate.active,
  };
}

function toPayload(draft: ActivityDraft): Record<string, unknown> {
  return {
    name: draft.name.trim(),
    city: draft.city.trim(),
    country: draft.country.trim(),
    category: draft.category.trim() || "Sightseeing",
    description: draft.description.trim(),
    durationHours: draft.durationHours > 0 ? Math.round(draft.durationHours) : null,
    basis: draft.basis,
    costPrice: draft.costPrice,
    sellingPrice: draft.sellingPrice,
    currency: draft.currency.trim() || "INR",
    minPax: Math.max(1, Math.round(draft.minPax)),
    guideIncluded: draft.guideIncluded,
    season: draft.season.trim() || "All year",
    validFrom: draft.validFrom,
    validTo: draft.validTo,
    cancellation: draft.cancellation.trim(),
    notes: draft.notes.trim(),
    active: draft.active,
  };
}

export function SightseeingTab() {
  const { data, isLoading } = useActivityRates({ inactive: true });
  const createRate = useCreateActivityRate();
  const updateRate = useUpdateActivityRate();
  const deleteRate = useDeleteActivityRate();
  const { items: masterItems } = useMasterListingsCatalog();
  const rows = useMemo(() => data?.items ?? [], [data]);
  const masterActivities = useMemo(
    () => masterItems.filter((item) => item.type === "activities"),
    [masterItems],
  );

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<ActivityRateDto | null>(null);
  const [draft, setDraft] = useState<ActivityDraft>(emptyDraft());
  const [busyId, setBusyId] = useState<string | null>(null);
  const savingRef = useRef(false);

  const filtered = useMemo(
    () =>
      rows.filter((r) => {
        if (statusFilter === "Active" && !r.active) return false;
        if (statusFilter === "Inactive" && r.active) return false;
        if (
          search &&
          !`${r.name} ${r.city} ${r.category} ${r.basis}`.toLowerCase().includes(search.toLowerCase())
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
    setDraft(emptyDraft());
    setCreating(true);
  }
  function openEdit(rate: ActivityRateDto) {
    savingRef.current = false;
    setEditing(rate);
    setDraft(toDraft(rate));
    setCreating(true);
  }

  async function save() {
    if (savingRef.current) return;
    if (!draft.name.trim()) { toast.error("Activity name is required"); return; }
    if (draft.sellingPrice <= 0) { toast.error("Selling price must be greater than 0"); return; }
    if (draft.validFrom && draft.validTo && draft.validTo < draft.validFrom) {
      toast.error("Valid-to date cannot be before valid-from date");
      return;
    }
    savingRef.current = true;
    try {
      if (editing) {
        await updateRate.mutateAsync({ id: editing.id, input: toPayload(draft) });
        toast.success(`Activity "${draft.name}" updated`);
      } else {
        await createRate.mutateAsync(toPayload(draft));
        toast.success(`Activity "${draft.name}" created`);
      }
      setCreating(false);
      setEditing(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save activity rate");
    } finally {
      savingRef.current = false;
    }
  }

  async function remove(rate: ActivityRateDto) {
    if (!window.confirm(`Delete the rate "${rate.name}"?`)) return;
    setBusyId(rate.id);
    try {
      await deleteRate.mutateAsync(rate.id);
      toast.success(`"${rate.name}" deleted`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete activity rate");
    } finally {
      setBusyId(null);
    }
  }

  const tableRows = filtered.map((r, index) => ({
    id: index + 1,
    cells: [
      <div key="n">
        <p className="font-medium">{r.name}</p>
        <p className="text-xs text-muted-foreground">{r.category} · {r.city || "—"}</p>
      </div>,
      r.basis,
      <span key="sell" className="font-mono font-medium">{inr(r.sellingPrice)}</span>,
      <span key="cost" className="font-mono">{inr(r.costPrice)}</span>,
      r.marginPercent !== null ? `${r.marginPercent}%` : "—",
      r.guideIncluded ? <Pill key="g" tone="blue">Guide</Pill> : <span key="g" className="text-muted-foreground">—</span>,
      `${r.validFrom || "—"} → ${r.validTo || "—"}`,
      <StatusPill key="st" v={r.active ? "Active" : "Inactive"} />,
    ],
  }));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Sightseeing Management"
        subtitle={`${stats.total} rate cards · ${stats.active} active · ${stats.cities} cities · avg margin ${stats.avgMargin}%`}
        actions={
          <button
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors hover:bg-primary/90"
            onClick={openCreate}
          >
            <Plus className="h-4 w-4" />New Rate Card
          </button>
        }
      />
      <Stats>
        <Stat label="Rate Cards" value={stats.total} sub="Normalized activity rates" icon={<Camera className="h-5 w-5" />} tone="blue" />
        <Stat label="Active" value={stats.active} sub="Available to book" icon={<MapPin className="h-5 w-5" />} tone="green" />
        <Stat label="Cities" value={stats.cities} sub="Destinations" icon={<Camera className="h-5 w-5" />} tone="violet" />
        <Stat label="Avg Margin" value={`${stats.avgMargin}%`} sub="Selling vs cost" icon={<MapPin className="h-5 w-5" />} tone="orange" />
      </Stats>

      <div className="rounded-xl border border-border/70 bg-muted/25 px-3.5 py-2.5 text-xs text-muted-foreground">
        Attractions are managed in{" "}
        <Link to="/master-listings" className="font-semibold text-primary hover:underline">
          Master Listings
        </Link>
        . Rate cards now use the shared activity rate API, so quotations price from
        the same source — {masterActivities.length} activit{masterActivities.length === 1 ? "y" : "ies"} available to pick.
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
        <SearchBox placeholder="Search activity, city, category…" value={search} onChange={setSearch} />
      </FilterBar>

      <SimpleCrudTable
        title="Activity Rate Cards"
        description="Per-person, per-vehicle, per-group and per-day pricing"
        columns={[
          { key: "n", label: "Activity" },
          { key: "basis", label: "Basis" },
          { key: "sell", label: "Selling", align: "right" },
          { key: "cost", label: "Cost", align: "right" },
          { key: "margin", label: "Margin", align: "right" },
          { key: "guide", label: "Guide" },
          { key: "valid", label: "Validity" },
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
        addLabel="New Rate Card"
        empty={isLoading ? "Loading activity rates…" : "No activity rates yet. Click New Rate Card to add one."}
      />

      <FormSheet
        open={creating}
        onOpenChange={setCreating}
        title={editing ? `Edit — ${editing.name}` : "New Activity Rate Card"}
        onSave={() => void save()}
        wide
      >
        <FCard title="Activity">
          <div className="grid gap-3">
            <FieldRow>
              <Field label="Activity Name *">
                <input
                  className={inputCls}
                  list="activity-master-list"
                  value={draft.name}
                  onChange={(e) => {
                    const value = e.target.value;
                    const match = masterActivities.find(
                      (a) => a.name.trim().toLowerCase() === value.trim().toLowerCase(),
                    );
                    setDraft({
                      ...draft,
                      name: value,
                      ...(match ? { city: draft.city || match.city } : {}),
                    });
                  }}
                  placeholder="Pick a saved activity or type a new one"
                />
                <datalist id="activity-master-list">
                  {masterActivities.map((a) => <option key={a.id} value={a.name} />)}
                </datalist>
              </Field>
              <Field label="City">
                <input className={inputCls} value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} placeholder="Manali" />
              </Field>
            </FieldRow>
            <FieldRow3>
              <Field label="Category">
                <input className={inputCls} value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })} placeholder="Sightseeing" />
              </Field>
              <Field label="Basis">
                <NativeSelect value={draft.basis} onChange={(v) => setDraft({ ...draft, basis: v })} options={BASIS_OPTIONS} />
              </Field>
              <Field label="Min Pax">
                <NumInput value={draft.minPax} onChange={(v) => setDraft({ ...draft, minPax: v })} />
              </Field>
            </FieldRow3>
            <Field label="Description">
              <textarea
                className={inputCls + " min-h-[60px]"}
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                placeholder="What the activity includes…"
              />
            </Field>
          </div>
        </FCard>

        <FCard title="Pricing & Validity">
          <div className="grid gap-3">
            <FieldRow3>
              <Field label="Supplier Cost *"><NumInput value={draft.costPrice} onChange={(v) => setDraft({ ...draft, costPrice: v })} /></Field>
              <Field label="Selling Price *"><NumInput value={draft.sellingPrice} onChange={(v) => setDraft({ ...draft, sellingPrice: v })} /></Field>
              <Field label="Currency">
                <input className={inputCls} value={draft.currency} onChange={(e) => setDraft({ ...draft, currency: e.target.value.toUpperCase() })} placeholder="INR" />
              </Field>
            </FieldRow3>
            <FieldRow3>
              <Field label="Valid From">
                <input type="date" className={inputCls} value={draft.validFrom} onChange={(e) => setDraft({ ...draft, validFrom: e.target.value })} />
              </Field>
              <Field label="Valid To">
                <input type="date" className={inputCls} value={draft.validTo} onChange={(e) => setDraft({ ...draft, validTo: e.target.value })} />
              </Field>
              <Field label="Season">
                <input className={inputCls} value={draft.season} onChange={(e) => setDraft({ ...draft, season: e.target.value })} placeholder="All year" />
              </Field>
            </FieldRow3>
            <FieldRow>
              <Field label="Cancellation Policy">
                <input className={inputCls} value={draft.cancellation} onChange={(e) => setDraft({ ...draft, cancellation: e.target.value })} placeholder="Free cancellation up to 24h" />
              </Field>
              <Field label="Status">
                <NativeSelect value={draft.active ? "Active" : "Inactive"} onChange={(v) => setDraft({ ...draft, active: v === "Active" })} options={["Active", "Inactive"]} />
              </Field>
            </FieldRow>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={draft.guideIncluded}
                onChange={(e) => setDraft({ ...draft, guideIncluded: e.target.checked })}
                className="h-4 w-4 accent-primary"
              />
              Guide included in this rate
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
