/**
 * Tour Packages — the reusable travel products an agency sells.
 *
 * A package holds the commercial details (pricing, validity, inclusions),
 * the day-wise itinerary and the terms that flow into quotations, bookings
 * and invoices. Keeping it in one focused screen mirrors how agents work:
 * build the package once, then reuse it for every customer.
 */
import { useMemo, useState } from "react";
import {
  ArrowRight,
  Bus,
  Calendar,
  Camera,
  ChevronRight,
  Copy,
  Download,
  FileText,
  Hotel,
  MapPin,
  Pencil,
  Plane,
  Plus,
  Receipt,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import {
  ConfirmDialog,
  DataTablePro,
  DescriptionList,
  NativeSelect,
  PageHeader,
  Pill,
  SearchBox,
  StatusPill,
  type ProCol,
} from "@/components/crm/kit";
import { inr } from "@/lib/crm-data";
import { useAuth } from "@/lib/api/auth";
import { usePersistentValue } from "@/lib/api/hooks";
import { api } from "@/lib/api/client";
import { downloadCsv } from "@/lib/api/export";
import {
  TOUR_PACKAGES,
  DESTS,
  type TourPackage,
  type CostComponent,
  type PackageStatus,
  type PackageType,
  type Season,
} from "./data";
import { PKG_STATUSES, PKG_TYPES, SEASONS } from "./types";
import { FormSheet, nextId, Card as FCard } from "./shared";
import {
  emptyPackage as emptyPackageDraft,
  normalizePackage,
  finalizePackageDraft,
  type PackageDraft,
} from "./package-model";
import { PackageFormFields } from "./package-form";

const COST_KEYS: (keyof CostComponent)[] = [
  "hotels",
  "transport",
  "sightseeing",
  "flights",
  "services",
  "misc",
];
const COST_LABELS: Record<keyof CostComponent, string> = {
  hotels: "Hotels",
  transport: "Transport",
  sightseeing: "Sightseeing",
  flights: "Flights",
  services: "Services",
  misc: "Misc",
};
const INCLUSION_SUGGESTIONS = [
  "Hotel stay",
  "Breakfast",
  "Dinner",
  "All meals",
  "Airport transfers",
  "Sightseeing",
  "Travel insurance",
  "Visa assistance",
];
const EXCLUSION_SUGGESTIONS = [
  "Airfare",
  "Lunch",
  "Personal expenses",
  "Adventure activities",
  "Travel insurance",
  "Visa fees",
  "Beverages",
  "Laundry",
  "Optional tours",
];
const PACKAGE_DRAFT_KEY = "crm.packageDraft";

const todayISO = () => new Date().toISOString().slice(0, 10);

function durationLabel(nights: number, days: number): string {
  if (nights <= 0 && days <= 0) return "";
  return `${Math.max(0, nights)}N/${Math.max(0, days)}D`;
}

/** Next unused PKG-1xxx code, even after rows have been removed or duplicated. */
function nextPackageCode(rows: TourPackage[]): string {
  const highest = rows.reduce((max, row) => {
    const match = /(\d+)$/.exec(row.code || "");
    return match ? Math.max(max, Number(match[1])) : max;
  }, 1000);
  return `PKG-${Math.max(highest + 1, 1000 + nextId(rows))}`;
}

function uniqueList(...lists: string[][]): string[] {
  return Array.from(new Set(lists.flat().map((item) => item.trim()).filter(Boolean)));
}

function packageHotels(pkg: TourPackage): string[] {
  return uniqueList(pkg.hotels, ...pkg.itinerary.map((day) => [day.hotel]));
}
function packageTransports(pkg: TourPackage): string[] {
  return uniqueList(pkg.transports, ...pkg.itinerary.map((day) => [day.transport]));
}
function packageSightseeing(pkg: TourPackage): string[] {
  return uniqueList(pkg.sightseeing, ...pkg.itinerary.map((day) => [day.sightseeing]));
}

/** Shape the flexible sessionStorage handoff used by quotations, bookings and invoices. */
function packageDraftPayload(pkg: TourPackage, extra: Record<string, unknown> = {}): string {
  return JSON.stringify({
    id: pkg.id,
    code: pkg.code,
    name: pkg.name,
    destination: pkg.destination,
    type: pkg.type,
    duration: pkg.duration,
    nights: pkg.nights,
    days: pkg.days,
    price: pkg.price,
    pax: pkg.pax,
    itinerary: pkg.itinerary,
    inclusions: pkg.inclusions,
    exclusions: pkg.exclusions,
    terms: pkg.terms,
    ...extra,
  });
}

function carryPackage(pkg: TourPackage, extra: Record<string, unknown> = {}) {
  // A package handoff always wins over any older lead selection left in the tab.
  window.sessionStorage.removeItem("crm.leadDraft");
  window.sessionStorage.removeItem("crm.activeLead");
  window.sessionStorage.setItem(PACKAGE_DRAFT_KEY, packageDraftPayload(pkg, extra));
}

export function TourPackagesTab() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [rows, setRows] = usePersistentValue<TourPackage[]>(
    "inventory",
    "tourPackages",
    TOUR_PACKAGES,
  );
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [typeFilter, setTypeFilter] = useState("All types");
  const [destinationFilter, setDestinationFilter] = useState("All destinations");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [editing, setEditing] = useState<TourPackage | null>(null);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<PackageDraft>(() => emptyPackageDraft(user?.name ?? ""));

  const destinationOptions = useMemo(
    () => uniqueList(DESTS as string[], rows.map((row) => row.destination)).sort(),
    [rows],
  );

  const filtered = useMemo(
    () =>
      rows.filter((p) => {
        if (statusFilter !== "All statuses" && p.status !== statusFilter) return false;
        if (typeFilter !== "All types" && p.type !== typeFilter) return false;
        if (destinationFilter !== "All destinations" && p.destination !== destinationFilter)
          return false;
        if (search) {
          const haystack = `${p.name} ${p.code} ${p.destination} ${p.type} ${p.duration}`;
          if (!haystack.toLowerCase().includes(search.trim().toLowerCase())) return false;
        }
        return true;
      }),
    [rows, search, statusFilter, typeFilter, destinationFilter],
  );

  const selected = selectedId === null ? null : rows.find((p) => p.id === selectedId) ?? null;

  const filtersActive =
    Boolean(search) ||
    statusFilter !== "All statuses" ||
    typeFilter !== "All types" ||
    destinationFilter !== "All destinations";

  function clearFilters() {
    setSearch("");
    setStatusFilter("All statuses");
    setTypeFilter("All types");
    setDestinationFilter("All destinations");
  }

  function openCreate() {
    setEditing(null);
    setDraft(emptyPackageDraft(user?.name ?? ""));
    setCreating(true);
  }

  function openEdit(p: TourPackage) {
    setEditing(p);
    setDraft(normalizePackage(p));
    setCreating(true);
  }

  function save() {
    const name = draft.name.trim();
    const destination = draft.destination.trim();
    if (!name || !destination) {
      toast.error("Package name and destination are required");
      return;
    }
    const price = Math.max(0, Number(draft.price) || 0);
    if ((draft.status === "Active" || draft.status === "On Sale") && price <= 0) {
      toast.error("Add a selling price per traveller before making this package active");
      return;
    }
    if (draft.startDate && draft.endDate && draft.endDate < draft.startDate) {
      toast.error("Travel end date cannot be before the travel start date");
      return;
    }
    if (draft.validFrom && draft.validTo && draft.validTo < draft.validFrom) {
      toast.error("Rate validity end date cannot be before the start date");
      return;
    }

    const today = todayISO();
    const finalized = finalizePackageDraft(draft);
    const actor = user?.name || finalized.updatedBy || "";
    const prevVersions = finalized.versions ?? [];
    const nextVersionNo = prevVersions.reduce((max, v) => Math.max(max, v.version), 0) + 1;
    const base: PackageDraft = {
      ...finalized,
      name,
      destination,
      code: finalized.code || (editing ? editing.code : nextPackageCode(rows)),
      slug:
        finalized.slug ||
        name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, ""),
      createdBy: finalized.createdBy || editing?.createdBy || actor,
      updatedBy: actor,
      createdAt: editing?.createdAt || finalized.createdAt || today,
      updatedAt: today,
      versions: editing
        ? [
            ...prevVersions,
            {
              version: nextVersionNo,
              at: new Date().toISOString(),
              by: actor,
              note: "Package updated",
            },
          ]
        : prevVersions.length
          ? prevVersions
          : [{ version: 1, at: new Date().toISOString(), by: actor, note: "Package created" }],
    };

    if (editing) {
      const updated: TourPackage = {
        ...base,
        id: editing.id,
      };
      setRows((prev) => prev.map((p) => (p.id === editing.id ? updated : p)));
      toast.success(`Package "${name}" updated`);
    } else {
      const created: TourPackage = {
        ...base,
        id: nextId(rows),
      };
      setRows((prev) => [created, ...prev]);
      toast.success(`Package "${name}" created`);
    }
    setCreating(false);
    setEditing(null);
    setDraft(emptyPackageDraft());
  }

  function remove(p: TourPackage) {
    setRows((prev) => prev.filter((r) => r.id !== p.id));
    if (selectedId === p.id) setSelectedId(null);
    toast.success(`Package "${p.name}" deleted`);
  }

  function exportPackages() {
    downloadCsv(
      "tour-packages.csv",
      [
        { key: "code", label: "Package code" },
        { key: "name", label: "Package" },
        { key: "destination", label: "Destination" },
        { key: "type", label: "Type" },
        { key: "duration", label: "Duration" },
        { key: "pax", label: "Default travellers" },
        { key: "price", label: "Selling price per traveller (INR)" },
        { key: "cost", label: "Cost per traveller (INR)" },
        { key: "margin", label: "Margin (%)" },
        { key: "status", label: "Status" },
        { key: "startDate", label: "Travel starts" },
        { key: "endDate", label: "Travel ends" },
        { key: "validFrom", label: "Rates valid from" },
        { key: "validTo", label: "Rates valid to" },
      ],
      filtered,
    );
    toast.success(`${filtered.length} package${filtered.length === 1 ? "" : "s"} exported`);
  }

  function downloadPackage(p: TourPackage, mode: "proposal" | "internal" = "proposal") {
    void api
      .download(
        `/inventory/tourPackages/${encodeURIComponent(String(p.id))}/pdf?mode=${mode}`,
        `${p.code || p.id}-${mode}.pdf`,
      )
      .then(() =>
        toast.success(
          mode === "internal"
            ? "Internal package PDF downloaded"
            : "Client proposal PDF downloaded",
        ),
      )
      .catch((error: unknown) =>
        toast.error(
          error instanceof Error ? error.message : "Could not download package PDF",
        ),
      );
  }

  function duplicatePackage(p: TourPackage) {
    const now = todayISO();
    const copy: TourPackage = {
      ...p,
      id: nextId(rows),
      code: nextPackageCode(rows),
      name: `${p.name} (Copy)`,
      status: "Draft",
      inclusions: [...p.inclusions],
      exclusions: [...p.exclusions],
      hotels: [...p.hotels],
      transports: [...p.transports],
      sightseeing: [...p.sightseeing],
      itinerary: p.itinerary.map((day) => ({
        ...day,
        meals: [...day.meals],
        activities: [...day.activities],
      })),
      costBreakdown: { ...p.costBreakdown },
      createdAt: now,
      updatedAt: now,
    };
    setRows((prev) => [copy, ...prev]);
    toast.success(`Draft copy created from "${p.name}"`);
  }

  function createQuotation(pkg: TourPackage) {
    carryPackage(pkg, { advancePct: 30, gstRate: 5, validityDays: 15 });
    void navigate({ to: "/quotations" });
    toast.info("Package ready for quotation — select the customer and confirm pricing.");
  }

  function createBooking(pkg: TourPackage) {
    carryPackage(pkg);
    void navigate({ to: "/bookings" });
    toast.info("Package ready for booking — select the customer and confirm dates and suppliers.");
  }

  function createInvoice(pkg: TourPackage) {
    carryPackage(pkg);
    void navigate({ to: "/invoices" });
    toast.info("Package ready for invoice — select the customer and review pricing and GST.");
  }

  /* ------------------------------- Columns -------------------------------- */
  const cols: ProCol<TourPackage>[] = [
    {
      key: "name",
      label: "Package",
      render: (p) => (
        <div className="min-w-[220px]">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedId(p.id);
            }}
            className="max-w-[300px] truncate text-left font-semibold text-primary hover:underline"
          >
            {p.name}
          </button>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {p.code}
            {p.destination ? ` · ${p.destination}` : ""}
          </p>
        </div>
      ),
      sortValue: (p) => p.name,
    },
    {
      key: "duration",
      label: "Duration",
      render: (p) => (
        <div>
          <p className="text-sm font-medium">{p.duration || durationLabel(p.nights, p.days) || "—"}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{p.type}</p>
        </div>
      ),
      sortValue: (p) => p.duration || "",
    },
    {
      key: "pax",
      label: "Travellers",
      align: "center",
      render: (p) => <span className="text-sm">{p.pax || "—"}</span>,
      sortValue: (p) => p.pax,
    },
    {
      key: "price",
      label: "Selling / Traveller",
      align: "right",
      render: (p) => (
        <span className="text-sm font-semibold">
          {p.price > 0 ? inr(p.price) : <span className="font-normal text-muted-foreground">Not priced</span>}
        </span>
      ),
      sortValue: (p) => p.price,
    },
    {
      key: "margin",
      label: "Cost / Margin",
      align: "right",
      render: (p) => (
        <div>
          <p className="text-sm text-muted-foreground">{p.cost > 0 ? inr(p.cost) : "—"}</p>
          {p.price > 0 && p.cost > 0 ? (
            <p
              className={
                "mt-0.5 text-xs font-medium " +
                (p.margin < 0 ? "text-destructive" : "text-success")
              }
            >
              {p.margin}% margin
            </p>
          ) : (
            <p className="mt-0.5 text-xs text-muted-foreground">Margin —</p>
          )}
        </div>
      ),
      sortValue: (p) => p.margin,
    },
    {
      key: "status",
      label: "Status",
      render: (p) => <StatusPill v={p.status} />,
      sortValue: (p) => p.status,
    },
    {
      key: "actions",
      label: "Actions",
      render: (p) => (
        <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => openEdit(p)}
            title="Edit package"
            aria-label={`Edit ${p.name}`}
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => duplicatePackage(p)}
            title="Duplicate package"
            aria-label={`Duplicate ${p.name}`}
          >
            <Copy className="h-3.5 w-3.5" />
          </Button>
          <ConfirmDialog
            trigger={
              <Button size="sm" variant="ghost" title="Delete package" aria-label={`Delete ${p.name}`}>
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            }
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
    <div>
      <PageHeader
        title="Tour Packages"
        subtitle="Create reusable tour packages with pricing, itinerary and inclusions, then use them in quotations, bookings and invoices."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={exportPackages}
              disabled={filtered.length === 0}
            >
              <Download className="h-4 w-4" />
              Export
            </Button>
            <Button size="sm" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              New Package
            </Button>
          </>
        }
      />

      <DataTablePro<TourPackage>
        cols={cols}
        rows={filtered}
        getRowId={(p) => p.id}
        selectable={false}
        onRowClick={(p) => setSelectedId(p.id)}
        label="packages"
        total={filtered.length}
        empty={
          rows.length === 0
            ? "No tour packages yet. Click New Package to create your first one."
            : "No packages match your filters."
        }
        toolbar={
          <div className="flex flex-wrap items-center gap-2 border-b border-border/60 p-3">
            <div className="min-w-[220px] flex-1 sm:max-w-md">
              <SearchBox
                placeholder="Search package, code, destination..."
                value={search}
                onChange={setSearch}
              />
            </div>
            <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
              <NativeSelect
                value={destinationFilter}
                onChange={setDestinationFilter}
                options={["All destinations", ...destinationOptions]}
              />
              <NativeSelect
                value={typeFilter}
                onChange={setTypeFilter}
                options={["All types", ...PKG_TYPES]}
              />
              <NativeSelect
                value={statusFilter}
                onChange={setStatusFilter}
                options={["All statuses", ...PKG_STATUSES]}
              />
              {filtersActive && (
                <Button variant="outline" size="sm" onClick={clearFilters}>
                  Clear
                </Button>
              )}
            </div>
          </div>
        }
      />

      {/* ----------------------------- Create / Edit ----------------------------- */}
      <FormSheet
        open={creating}
        onOpenChange={(open) => {
          setCreating(open);
          if (!open) setEditing(null);
        }}
        title={editing ? `Edit Package — ${editing.name}` : "New Tour Package"}
        onSave={save}
        saveLabel={editing ? "Save Changes" : "Create Package"}
        panelClassName="sm:max-w-4xl"
      >
        <PackageFormFields
          draft={draft}
          setDraft={setDraft}
          destinationOptions={destinationOptions}
        />
      </FormSheet>

      {/* ------------------------------- Detail --------------------------------- */}
      {selected && (
        <PackageDetail
          pkg={selected}
          onClose={() => setSelectedId(null)}
          onEdit={() => {
            openEdit(selected);
            setSelectedId(null);
          }}
          onDelete={() => remove(selected)}
          onDuplicate={() => duplicatePackage(selected)}
          onCreateQuotation={() => createQuotation(selected)}
          onCreateBooking={() => createBooking(selected)}
          onCreateInvoice={() => createInvoice(selected)}
          onDownloadPdf={(mode) => downloadPackage(selected, mode)}
        />
      )}
    </div>
  );
}

/* ========================================================================= */
/* Package detail drawer                                                     */
/* ========================================================================= */
function PackageDetail({
  pkg,
  onClose,
  onEdit,
  onDelete,
  onDuplicate,
  onCreateQuotation,
  onCreateBooking,
  onCreateInvoice,
  onDownloadPdf,
}: {
  pkg: TourPackage;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onCreateQuotation: () => void;
  onCreateBooking: () => void;
  onCreateInvoice: () => void;
  onDownloadPdf: (mode: "proposal" | "internal") => void;
}) {
  const costItems = COST_KEYS.filter((key) => (pkg.costBreakdown[key] || 0) > 0);
  const hotels = packageHotels(pkg);
  const transports = packageTransports(pkg);
  const sightseeing = packageSightseeing(pkg);
  const profit = pkg.price - pkg.cost;
  const occ = pkg.occupancy;
  const occupancyRows = occ
    ? [
        { label: "Double (2 adults)", value: occ.double },
        { label: "Triple (3 adults)", value: occ.triple },
        { label: "Single (1 adult)", value: occ.single },
        {
          label: `Child with bed${occ.childWithBedAge ? ` (${occ.childWithBedAge})` : ""}`,
          value: occ.childWithBed,
        },
        {
          label: `Child without bed${occ.childWithoutBedAge ? ` (${occ.childWithoutBedAge})` : ""}`,
          value: occ.childWithoutBed,
        },
        { label: `Infant${occ.infantAge ? ` (${occ.infantAge})` : ""}`, value: occ.infant },
      ].filter((row) => row.value > 0)
    : [];
  const supplierLines =
    (pkg.hotelCosts?.length ?? 0) +
    (pkg.transportCosts?.length ?? 0) +
    (pkg.sightseeingCosts?.length ?? 0) +
    (pkg.serviceCosts?.length ?? 0) >
    0;
  const cancel = pkg.cancellationPolicy;
  const hasCancel = Boolean(
    cancel && (cancel.moreThan30 || cancel.between15And29 || cancel.lessThan14),
  );
  const travelDates =
    pkg.startDate || pkg.endDate ? `${pkg.startDate || "—"} → ${pkg.endDate || "—"}` : "Flexible dates";
  const validity =
    pkg.validFrom || pkg.validTo ? `${pkg.validFrom || "—"} → ${pkg.validTo || "—"}` : "Not specified";

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-foreground/20" onClick={onClose} />
      <div className="relative flex h-full w-full max-w-[680px] flex-col border-l bg-card shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b px-4 py-4">
          <div className="flex min-w-0 items-start gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-info-soft text-primary">
              <MapPin className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-base font-semibold tracking-[-0.01em]">{pkg.name}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {[pkg.code, pkg.destination].filter(Boolean).join(" · ")}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close package details"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {/* Pills */}
          <div className="flex flex-wrap gap-1.5">
            <StatusPill v={pkg.status} />
            <Pill tone="violet">{pkg.type}</Pill>
            <Pill tone="blue">{pkg.duration || durationLabel(pkg.nights, pkg.days)}</Pill>
            <Pill tone={pkg.season === "Peak" ? "orange" : pkg.season === "Shoulder" ? "blue" : "gray"}>
              {pkg.season} season
            </Pill>
          </div>

          {/* Key numbers */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { label: "Selling / Traveller", value: pkg.price > 0 ? inr(pkg.price) : "—", cls: "text-foreground" },
              { label: "Cost / Traveller", value: pkg.cost > 0 ? inr(pkg.cost) : "—", cls: "text-muted-foreground" },
              {
                label: "Profit / Traveller",
                value: pkg.price > 0 ? inr(profit) : "—",
                cls: profit < 0 ? "text-destructive" : "text-success",
              },
              { label: "Default Travellers", value: pkg.pax || "—", cls: "text-foreground" },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-border/70 p-2.5 text-center">
                <p className="text-[10.5px] uppercase tracking-wide text-muted-foreground">{item.label}</p>
                <p className={`mt-1 text-sm font-bold ${item.cls}`}>{item.value}</p>
              </div>
            ))}
          </div>

          {/* Actions */}
          <FCard title="Use this package">
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" size="sm" onClick={onCreateQuotation}>
                <FileText className="h-4 w-4" />
                Create Quotation
              </Button>
              <Button size="sm" onClick={onCreateInvoice}>
                <Receipt className="h-4 w-4" />
                Create Invoice
              </Button>
              <Button variant="outline" size="sm" onClick={onCreateBooking}>
                <Calendar className="h-4 w-4" />
                Create Booking
              </Button>
              <Button variant="outline" size="sm" onClick={() => onDownloadPdf("proposal")}>
                <Download className="h-4 w-4" />
                Client Proposal PDF
              </Button>
              <Button variant="outline" size="sm" onClick={() => onDownloadPdf("internal")}>
                <Download className="h-4 w-4" />
                Internal PDF
              </Button>
            </div>
            <p className="mt-2 text-[11.5px] text-muted-foreground">
              Client Proposal PDF shows highlights, itinerary, hotels, inclusions and selling price
              only. Internal PDF adds supplier costing, margin and internal notes — do not send it to
              the client.
            </p>
          </FCard>

          {/* Overview */}
          <DescriptionList
            items={[
              { label: "Destination", value: pkg.destination || "—" },
              {
                label: "Duration",
                value: `${pkg.duration || durationLabel(pkg.nights, pkg.days)} (${pkg.nights} nights / ${pkg.days} days)`,
              },
              { label: "Package Type", value: pkg.type },
              { label: "Travel Dates", value: travelDates },
              { label: "Rate Validity", value: validity },
              { label: "Created By", value: pkg.createdBy || "—" },
              { label: "Last Updated", value: pkg.updatedAt || "—" },
            ]}
          />

          {/* Cost breakdown */}
          <FCard title="Cost & Margin (per traveller)">
            {costItems.length === 0 && pkg.price <= 0 ? (
              <p className="text-sm text-muted-foreground">No pricing added yet.</p>
            ) : (
              <div className="space-y-2">
                {costItems.map((key) => (
                  <div key={key} className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 text-muted-foreground">
                      {key === "hotels" ? (
                        <Hotel className="h-3.5 w-3.5" />
                      ) : key === "transport" ? (
                        <Bus className="h-3.5 w-3.5" />
                      ) : key === "sightseeing" ? (
                        <Camera className="h-3.5 w-3.5" />
                      ) : key === "flights" ? (
                        <Plane className="h-3.5 w-3.5" />
                      ) : (
                        <ArrowRight className="h-3.5 w-3.5" />
                      )}
                      {COST_LABELS[key]}
                    </span>
                    <span className="font-medium">{inr(pkg.costBreakdown[key] || 0)}</span>
                  </div>
                ))}
                <div className="flex items-center justify-between border-t pt-2 text-sm font-bold">
                  <span>Total Cost</span>
                  <span>{inr(pkg.cost)}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Selling Price</span>
                  <span className="font-semibold text-primary">{inr(pkg.price)}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Profit / Traveller</span>
                  <span className={"font-semibold " + (profit < 0 ? "text-destructive" : "text-success")}>
                    {inr(profit)} ({pkg.margin}%)
                  </span>
                </div>
              </div>
            )}
          </FCard>

          {/* Inclusions / exclusions */}
          <div className="grid gap-3 sm:grid-cols-2">
            <FCard title="Inclusions">
              <ul className="space-y-1 text-sm">
                {pkg.inclusions.length === 0 && <li className="text-muted-foreground">—</li>}
                {pkg.inclusions.map((item) => (
                  <li key={item} className="flex items-start gap-1.5">
                    <ChevronRight className="mt-0.5 h-3 w-3 shrink-0 text-success" />
                    {item}
                  </li>
                ))}
              </ul>
            </FCard>
            <FCard title="Exclusions">
              <ul className="space-y-1 text-sm">
                {pkg.exclusions.length === 0 && <li className="text-muted-foreground">—</li>}
                {pkg.exclusions.map((item) => (
                  <li key={item} className="flex items-start gap-1.5">
                    <ChevronRight className="mt-0.5 h-3 w-3 shrink-0 text-destructive" />
                    {item}
                  </li>
                ))}
              </ul>
            </FCard>
          </div>

          {/* Hotels / transport / sightseeing summary */}
          {(hotels.length > 0 || transports.length > 0 || sightseeing.length > 0) && (
            <div className="grid gap-3 sm:grid-cols-3">
              <FCard title="Hotels">
                <PackageList items={hotels} icon="hotel" />
              </FCard>
              <FCard title="Transport">
                <PackageList items={transports} icon="bus" />
              </FCard>
              <FCard title="Sightseeing">
                <PackageList items={sightseeing} icon="camera" />
              </FCard>
            </div>
          )}

          {/* Itinerary */}
          <FCard title={`Itinerary (${pkg.itinerary.length} day${pkg.itinerary.length === 1 ? "" : "s"})`}>
            <div className="space-y-3">
              {pkg.itinerary.length === 0 && (
                <p className="text-sm text-muted-foreground">No day-wise itinerary added.</p>
              )}
              {pkg.itinerary.map((day) => (
                <div key={`${day.id}-${day.day}`} className="rounded-xl border border-border/70 p-3">
                  <div className="flex items-center gap-2">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                      {day.day}
                    </span>
                    <span className="text-sm font-semibold">{day.title || `Day ${day.day}`}</span>
                    {day.city && <span className="text-xs text-muted-foreground">· {day.city}</span>}
                  </div>
                  {day.description && (
                    <p className="mt-1.5 text-sm text-muted-foreground">{day.description}</p>
                  )}
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {day.meals.map((meal) => (
                      <Pill key={meal} tone="green">
                        {meal}
                      </Pill>
                    ))}
                    {day.hotel && <Pill tone="blue">Stay: {day.hotel}</Pill>}
                    {day.transport && <Pill tone="violet">Transport: {day.transport}</Pill>}
                    {day.sightseeing && <Pill tone="orange">Sightseeing: {day.sightseeing}</Pill>}
                    {day.activities.map((activity) => (
                      <Pill key={activity} tone="gray">
                        {activity}
                      </Pill>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </FCard>

          {/* Highlights */}
          {(pkg.highlights?.length ?? 0) > 0 && (
            <FCard title="Highlights">
              <ul className="grid gap-1 text-sm sm:grid-cols-2">
                {pkg.highlights?.map((h) => (
                  <li key={h} className="flex items-start gap-1.5">
                    <ChevronRight className="mt-0.5 h-3 w-3 shrink-0 text-primary" />
                    {h}
                  </li>
                ))}
              </ul>
            </FCard>
          )}

          {/* Occupancy pricing */}
          {occupancyRows.length > 0 && (
            <FCard title="Occupancy Pricing">
              <div className="grid gap-2 text-sm sm:grid-cols-3">
                {occupancyRows.map((row) => (
                  <div key={row.label} className="rounded-xl border border-border/70 p-2.5">
                    <p className="text-[11px] text-muted-foreground">{row.label}</p>
                    <p className="mt-0.5 font-semibold">{inr(row.value)}</p>
                  </div>
                ))}
              </div>
            </FCard>
          )}

          {/* Add-ons */}
          {(pkg.addOns?.length ?? 0) > 0 && (
            <FCard title="Optional Add-ons">
              <div className="space-y-1.5 text-sm">
                {pkg.addOns?.map((addOn) => (
                  <div key={addOn.id} className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-medium">{addOn.name || "Add-on"}</p>
                      {addOn.note && <p className="text-xs text-muted-foreground">{addOn.note}</p>}
                    </div>
                    <span className="shrink-0 font-semibold">
                      {inr(addOn.price)}
                      {addOn.unit ? ` / ${addOn.unit}` : ""}
                    </span>
                  </div>
                ))}
              </div>
            </FCard>
          )}

          {/* Supplier costing lines (internal) */}
          {supplierLines && (
            <FCard title="Supplier Costing Lines (internal)">
              <div className="space-y-2 text-sm">
                {(pkg.hotelCosts ?? []).map((line) => (
                  <div key={`h-${line.id}`} className="flex items-start justify-between gap-2">
                    <span className="text-muted-foreground">
                      Hotel · {line.name || "Hotel"}
                      {line.city ? `, ${line.city}` : ""}
                      {line.vendor ? ` · ${line.vendor}` : ""}
                    </span>
                    <span className="shrink-0 font-medium">
                      {inr((line.nights || 0) * (line.rate || 0))}
                    </span>
                  </div>
                ))}
                {(pkg.transportCosts ?? []).map((line) => (
                  <div key={`t-${line.id}`} className="flex items-start justify-between gap-2">
                    <span className="text-muted-foreground">
                      Transport · {line.vehicle || line.service || "Vehicle"}
                      {line.vendor ? ` · ${line.vendor}` : ""}
                    </span>
                    <span className="shrink-0 font-medium">
                      {inr((line.days || 0) * (line.rate || 0))}
                    </span>
                  </div>
                ))}
                {(pkg.sightseeingCosts ?? []).map((line) => (
                  <div key={`s-${line.id}`} className="flex items-start justify-between gap-2">
                    <span className="text-muted-foreground">
                      Sightseeing · {line.site || "Sightseeing"}
                      {line.vendor ? ` · ${line.vendor}` : ""}
                    </span>
                    <span className="shrink-0 font-medium">
                      {inr((line.guide || 0) + (line.entryFee || 0))}
                    </span>
                  </div>
                ))}
                {(pkg.serviceCosts ?? []).map((line) => (
                  <div key={`sv-${line.id}`} className="flex items-start justify-between gap-2">
                    <span className="text-muted-foreground">
                      Service · {line.name || "Service"}
                      {line.vendor ? ` · ${line.vendor}` : ""}
                    </span>
                    <span className="shrink-0 font-medium">{inr(line.amount || 0)}</span>
                  </div>
                ))}
              </div>
            </FCard>
          )}

          {/* Cancellation policy & payment terms */}
          {(hasCancel || (pkg.advancePct ?? 0) > 0 || (pkg.balanceDueDays ?? 0) > 0) && (
            <FCard title="Cancellation & Payment Terms">
              <div className="space-y-1.5 text-sm">
                {hasCancel && cancel && (
                  <>
                    {cancel.moreThan30 && (
                      <p><span className="text-muted-foreground">30+ days:</span> {cancel.moreThan30}</p>
                    )}
                    {cancel.between15And29 && (
                      <p><span className="text-muted-foreground">15–29 days:</span> {cancel.between15And29}</p>
                    )}
                    {cancel.lessThan14 && (
                      <p><span className="text-muted-foreground">Under 14 days:</span> {cancel.lessThan14}</p>
                    )}
                  </>
                )}
                {(pkg.advancePct ?? 0) > 0 && (
                  <p><span className="text-muted-foreground">Advance:</span> {pkg.advancePct}%</p>
                )}
                {(pkg.balanceDueDays ?? 0) > 0 && (
                  <p>
                    <span className="text-muted-foreground">Balance due:</span> {pkg.balanceDueDays}{" "}
                    days before travel
                  </p>
                )}
              </div>
            </FCard>
          )}

          {/* Version history */}
          {(pkg.versions?.length ?? 0) > 0 && (
            <FCard title="Version History">
              <div className="space-y-1.5 text-xs">
                {[...(pkg.versions ?? [])].reverse().map((v) => (
                  <div
                    key={`${v.version}-${v.at}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/70 bg-muted/25 px-3 py-2"
                  >
                    <span className="font-semibold text-foreground">v{v.version}</span>
                    <span className="text-muted-foreground">{v.note || "Package updated"}</span>
                    <span className="text-muted-foreground">
                      {v.by || "—"} · {v.at ? v.at.slice(0, 10) : "—"}
                    </span>
                  </div>
                ))}
              </div>
            </FCard>
          )}

          {/* Terms & notes */}
          <div className="grid gap-3 sm:grid-cols-2">
            <FCard title="Terms & Conditions">
              <p className="whitespace-pre-line text-sm text-muted-foreground">
                {pkg.terms || "No terms specified."}
              </p>
            </FCard>
            <FCard title="Internal Notes">
              <p className="whitespace-pre-line text-sm text-muted-foreground">
                {pkg.notes || "No internal notes."}
              </p>
            </FCard>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t p-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={onDuplicate}>
              <Copy className="h-4 w-4" />
              Duplicate
            </Button>
            <ConfirmDialog
              trigger={
                <Button variant="outline" size="sm" className="text-destructive">
                  Delete
                </Button>
              }
              title={`Delete "${pkg.name}"?`}
              description={`Package ${pkg.code} and its day-wise itinerary will be permanently removed.`}
              confirmLabel="Delete"
              onConfirm={onDelete}
            />
          </div>
          <Button size="sm" onClick={onEdit}>
            <Pencil className="h-4 w-4" />
            Edit Package
          </Button>
        </div>
      </div>
    </div>
  );
}

function PackageList({ items, icon }: { items: string[]; icon: "hotel" | "bus" | "camera" }) {
  return (
    <div className="space-y-1">
      {items.length === 0 && <p className="text-sm text-muted-foreground">—</p>}
      {items.map((item) => (
        <p key={item} className="flex items-start gap-2 text-sm">
          {icon === "hotel" ? (
            <Hotel className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          ) : icon === "bus" ? (
            <Bus className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          ) : (
            <Camera className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          )}
          {item}
        </p>
      ))}
    </div>
  );
}
