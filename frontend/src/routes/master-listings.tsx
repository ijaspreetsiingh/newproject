import { Link, createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  Breadcrumbs,
  Card,
  ConfirmDialog,
  DescriptionList,
  PageHeader,
  meta,
} from "@/components/crm/kit";
import { cn } from "@/lib/utils";
import {
  UNIT_LABEL,
  createListingId,
  deriveTypeDef,
  formatInrPrice,
  hasDuplicateName,
  listingRooms,
  parseTagsInput,
  slugifyTypeName,
  useMasterListingsCatalog,
  type ListingTypeDef,
  type MasterListing,
  type MasterListingRoom,
} from "@/lib/master-listings";
import {
  BULK_CSV_SAMPLE,
  buildBulkImportBatch,
  parseBulkListingsCsv,
  type ParsedBulkCsv,
} from "@/lib/master-listing-import";

export const Route = createFileRoute("/master-listings")({
  head: () =>
    meta(
      "Master Listings",
      "Hotels, transports, sightseeing, flights and services — one master catalog picked directly into packages, itineraries, quotations and invoices.",
    ),
  component: MasterListingsPage,
});

const FIELD_CLS =
  "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-[13.5px] text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";

const TEXTAREA_CLS =
  "w-full rounded-[10px] border border-input bg-card px-3 py-2 text-[13.5px] text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";

const PLACEHOLDER_TONES = [
  "bg-info-soft text-primary",
  "bg-success-soft text-success",
  "bg-warning-soft text-warning",
  "bg-violet-soft text-violet",
  "bg-danger-soft text-destructive",
  "bg-muted text-foreground",
];

function placeholderTone(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) % PLACEHOLDER_TONES.length;
  }
  return PLACEHOLDER_TONES[Math.abs(hash) % PLACEHOLDER_TONES.length]!;
}

/* ========================================================================= */
/* Main Page                                                                  */
/* ========================================================================= */

function MasterListingsPage() {
  const { items, setItems, types, setTypes, typeMap, isLoading } = useMasterListingsCatalog();
  const [activeTab, setActiveTab] = useState<string>("all");
  const [query, setQuery] = useState<string>("");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<MasterListing | null>(null);
  const [viewOpen, setViewOpen] = useState(false);
  const [viewItem, setViewItem] = useState<MasterListing | null>(null);
  const [typesOpen, setTypesOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);

  // If the currently selected type tab is deleted, fall back to "all".
  useEffect(() => {
    if (activeTab !== "all" && !types.some((t) => t.slug === activeTab)) {
      setActiveTab("all");
    }
  }, [activeTab, types]);

  const countsByType = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of types) map.set(t.slug, 0);
    for (const item of items) {
      map.set(item.type, (map.get(item.type) ?? 0) + 1);
    }
    return map;
  }, [items, types]);

  const tabTotal = useMemo(() => {
    if (activeTab === "all") return items.length;
    return countsByType.get(activeTab) ?? 0;
  }, [activeTab, items.length, countsByType]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return items.filter((item) => {
      if (activeTab !== "all" && item.type !== activeTab) return false;
      if (!term) return true;
      const haystack = [item.name, item.city, item.description, item.tags.join(" ")]
        .join(" ")
        .toLowerCase();
      return haystack.includes(term);
    });
  }, [items, activeTab, query]);

  const hotelCount = countsByType.get("hotels") ?? 0;
  const transportCount = countsByType.get("transports") ?? 0;
  const activityCount = countsByType.get("activities") ?? 0;

  const openAdd = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (item: MasterListing) => {
    setEditing(item);
    setFormOpen(true);
  };

  const openView = (item: MasterListing) => {
    setViewItem(item);
    setViewOpen(true);
  };

  const handleSaveListing = (saved: MasterListing, isEdit: boolean) => {
    setItems((prev) => {
      if (isEdit) {
        return prev.map((item) => (item.id === saved.id ? saved : item));
      }
      return [saved, ...prev];
    });
    toast.success(isEdit ? `"${saved.name}" updated` : `"${saved.name}" added`);
    setFormOpen(false);
    setEditing(null);
  };

  const handleDeleteListing = (item: MasterListing) => {
    setItems((prev) => prev.filter((row) => row.id !== item.id));
    toast.success(`"${item.name}" deleted`);
  };

  const defaultFormType =
    activeTab !== "all" && typeMap.has(activeTab) ? activeTab : (types[0]?.slug ?? "hotels");

  return (
    <div className="space-y-5">
      <Breadcrumbs items={[{ label: "Trips" }, { label: "Master Listings" }]} />

      {/* 1. PAGE HEADER */}
      <PageHeader
        title="Master Listings"
        subtitle="Hotels, transports, sightseeing, flights and services — one master catalog picked directly into packages, itineraries, quotations and invoices."
        tutorials={[
          {
            title: "Add a listing",
            body: "Click 'Add Listing', pick a type (Hotel, Transport, Sightseeing, Flight, Service or any custom type), enter the name and base price. Hotel listings can also store room types with nightly rates. Everything becomes selectable in Packages, Itineraries, Quotations and Invoices.",
          },
          {
            title: "Manage custom types",
            body: "Use 'Manage Types' to add categories like Cabs, Visa or Insurance. Types with active listings are protected from deletion.",
          },
          {
            title: "Bulk upload CSV",
            body: "Paste or upload a CSV with columns: name, price, city, tags, description, image. Preview the first 5 rows before importing.",
          },
        ]}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setTypesOpen(true)}>
              Manage Types
            </Button>
            <Button variant="outline" size="sm" onClick={() => setBulkOpen(true)}>
              Bulk Upload
            </Button>
            <Button size="sm" onClick={openAdd}>
              <Plus className="h-4 w-4" strokeWidth={2.2} />
              Add Listing
            </Button>
          </>
        }
      />

      {/* 2. SUMMARY STRIP */}
      <section
        aria-label="Inventory summary"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4"
      >
        <SummaryCard label="Hotels Inventory" value={hotelCount} caption="properties in master" />
        <SummaryCard label="Transport Options" value={transportCount} caption="vehicles/services" />
        <SummaryCard
          label="Sightseeing & Activities"
          value={activityCount}
          caption="tours, tickets & passes"
        />
        <SummaryCard
          label="Total Master Items"
          value={items.length}
          caption={`${types.length} ${types.length === 1 ? "category" : "categories"}`}
        />
      </section>

      {/* 3. TABS + 4. TOOLBAR */}
      <section className="overflow-hidden rounded-[14px] border border-border/70 bg-card shadow-card">
        <div
          role="tablist"
          aria-label="Listing categories"
          className="flex items-center gap-1 overflow-x-auto border-b border-border/60 px-3 pt-1.5"
        >
          <TypeTab
            label="All"
            count={items.length}
            active={activeTab === "all"}
            onClick={() => setActiveTab("all")}
          />
          {types.map((t) => (
            <TypeTab
              key={t.slug}
              label={t.name}
              count={countsByType.get(t.slug) ?? 0}
              active={activeTab === t.slug}
              onClick={() => setActiveTab(t.slug)}
            />
          ))}
        </div>

        <div className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-[380px]">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, city or tag…"
              aria-label="Search listings"
              className="h-9 w-full rounded-[10px] border border-input bg-muted/40 pl-9 pr-3 text-[13.5px] text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:bg-card focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
            />
          </div>
          <p className="shrink-0 text-[13px] font-medium text-muted-foreground">
            {filtered.length} of {tabTotal} listings
          </p>
        </div>
      </section>

      {/* 5. LISTING GRID */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 min-[480px]:[grid-template-columns:repeat(auto-fill,minmax(250px,1fr))]">
          {Array.from({ length: 4 }, (_, i) => (
            <div
              key={i}
              className="h-[310px] animate-pulse rounded-[14px] border border-border/70 bg-card"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-[14px] border border-dashed border-border bg-card px-6 py-16 text-center shadow-card">
          <h2 className="text-[17px] font-semibold text-foreground">No listings yet</h2>
          <p className="mt-1.5 text-[14px] text-muted-foreground">
            Add your first hotel, or bulk upload a sheet
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <Button variant="outline" size="sm" onClick={() => setBulkOpen(true)}>
              Bulk Upload
            </Button>
            <Button size="sm" onClick={openAdd}>
              <Plus className="h-4 w-4" strokeWidth={2.2} />
              Add Listing
            </Button>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-[14px] border border-dashed border-border bg-card px-6 py-14 text-center shadow-card">
          <h2 className="text-[17px] font-semibold text-foreground">Nothing matched</h2>
          <p className="mt-1.5 text-[14px] text-muted-foreground">Try another search or tab</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 min-[480px]:[grid-template-columns:repeat(auto-fill,minmax(250px,1fr))]">
          {filtered.map((item) => {
            const typeDef = typeMap.get(item.type);
            return (
              <ListingCard
                key={item.id}
                item={item}
                typeLabel={typeDef?.singular ?? item.type}
                onEdit={() => openEdit(item)}
                onView={() => openView(item)}
                onDelete={() => handleDeleteListing(item)}
              />
            );
          })}
        </div>
      )}

      {/* Supplier partners, POs, contracts and ledger now live in one Suppliers workspace. */}
      <section className="pt-2">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-border/70 bg-card px-5 py-4 shadow-card">
          <div>
            <h2 className="text-[15px] font-semibold text-foreground">
              Supplier Partners, Purchase Orders &amp; Ledger
            </h2>
            <p className="mt-0.5 text-[13px] text-muted-foreground">
              Moved to the Suppliers workspace — directory, POs, contracts, settlements and API connections in one place.
            </p>
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link to="/suppliers">Open Suppliers</Link>
          </Button>
        </div>
      </section>

      {/* 6. ADD / EDIT MODAL */}
      <ListingFormModal
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditing(null);
        }}
        editing={editing}
        defaultType={defaultFormType}
        types={types}
        existingItems={items}
        onSave={handleSaveListing}
      />

      {/* 6b. VIEW SHEET (right side) */}
      <ListingViewSheet
        open={viewOpen}
        onOpenChange={setViewOpen}
        item={viewItem}
        onEdit={openEdit}
      />

      {/* 7. MANAGE TYPES MODAL */}
      <ManageTypesModal
        open={typesOpen}
        onOpenChange={setTypesOpen}
        types={types}
        countsByType={countsByType}
        onChangeTypes={setTypes}
      />

      {/* 8. BULK UPLOAD MODAL */}
      <BulkUploadModal
        open={bulkOpen}
        onOpenChange={setBulkOpen}
        types={types}
        defaultType={defaultFormType}
        existingItems={items}
        onImport={(created) => {
          setItems((prev) => [...created, ...prev]);
        }}
      />
    </div>
  );
}

/* ========================================================================= */
/* Summary Card & Tab                                                         */
/* ========================================================================= */

function SummaryCard({ label, value, caption }: { label: string; value: number; caption: string }) {
  return (
    <div className="rounded-[14px] border border-border/70 bg-card p-4 shadow-card">
      <p className="text-[12.5px] font-medium text-muted-foreground">{label}</p>
      <p className="mt-1.5 text-[28px] font-semibold leading-none tracking-[-0.03em] text-foreground">
        {value.toLocaleString("en-IN")}
      </p>
      <p className="mt-1.5 text-[12px] text-muted-foreground">{caption}</p>
    </div>
  );
}

function TypeTab({
  label,
  count,
  active,
  onClick,
}: {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        "inline-flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-3 py-2.5 text-[13.5px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
        active
          ? "border-primary text-primary"
          : "border-transparent text-muted-foreground hover:text-foreground",
      )}
    >
      <span>{label}</span>
      <span
        className={cn(
          "rounded-full px-2 py-0.5 text-[11px] font-semibold",
          active ? "bg-info-soft text-primary" : "bg-muted text-muted-foreground",
        )}
      >
        {count}
      </span>
    </button>
  );
}

/* ========================================================================= */
/* Listing Card                                                               */
/* ========================================================================= */

function ListingCard({
  item,
  typeLabel,
  onEdit,
  onView,
  onDelete,
}: {
  item: MasterListing;
  typeLabel: string;
  onEdit: () => void;
  onView: () => void;
  onDelete: () => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [item.image]);

  const initial = (item.name.trim()[0] ?? "?").toUpperCase();
  const hasImage = Boolean(item.image.trim()) && !imgFailed;
  const visibleTags = item.tags.slice(0, 3);
  const rooms = item.type === "hotels" ? listingRooms(item) : [];
  const lowestRoomRate = rooms.reduce(
    (min, room) => (room.rate > 0 && room.rate < min ? room.rate : min),
    rooms[0]?.rate ?? 0,
  );

  return (
    <article className="group flex flex-col overflow-hidden rounded-[14px] border border-border/70 bg-card shadow-card transition-all duration-150 hover:-translate-y-0.5 hover:border-border hover:shadow-md">
      <div className="relative h-40 w-full overflow-hidden bg-muted">
        {hasImage ? (
          <img
            src={item.image}
            alt={item.name}
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div
            className={cn(
              "grid h-full w-full select-none place-items-center text-[46px] font-semibold tracking-tight",
              placeholderTone(item.name),
            )}
            aria-hidden="true"
          >
            {initial}
          </div>
        )}
        <span className="absolute left-3 top-3 rounded-full border border-border/60 bg-card/90 px-2.5 py-0.5 text-[11px] font-semibold text-foreground shadow-sm backdrop-blur-sm">
          {typeLabel}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-2 min-h-[42px] text-[15px] font-semibold leading-snug text-foreground">
          {item.name}
        </h3>

        <div className="mt-1.5 flex items-baseline gap-1.5">
          <span className="text-[16px] font-semibold text-success">
            {formatInrPrice(item.price)}
          </span>
          <span className="text-[12.5px] text-muted-foreground">{UNIT_LABEL[item.unit]}</span>
        </div>

        <p className="mt-2 line-clamp-2 min-h-[38px] text-[13.5px] leading-snug text-muted-foreground">
          {item.description || "No description added yet."}
        </p>

        {visibleTags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {visibleTags.map((tag) => (
              <span
                key={tag}
                className="rounded-md border border-border/70 bg-muted/60 px-2 py-0.5 text-[11.5px] font-medium text-muted-foreground"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {rooms.length > 0 && (
          <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg border border-border/60 bg-muted/30 px-2.5 py-1.5 text-[11.5px]">
            <span className="font-medium text-foreground">
              {rooms.length} room {rooms.length === 1 ? "type" : "types"}
            </span>
            {lowestRoomRate > 0 && (
              <span className="text-muted-foreground">from {formatInrPrice(lowestRoomRate)}</span>
            )}
          </div>
        )}

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-border/60 pt-3">
          <span className="truncate text-[13px] text-muted-foreground">{item.city || "—"}</span>
          <div className="flex shrink-0 items-center gap-3">
            <button
              type="button"
              onClick={onView}
              className="text-[13px] font-medium text-primary transition-colors hover:opacity-80 focus-visible:outline-none focus-visible:underline"
            >
              View
            </button>
            <button
              type="button"
              onClick={onEdit}
              className="text-[13px] font-medium text-primary transition-colors hover:opacity-80 focus-visible:outline-none focus-visible:underline"
            >
              Edit
            </button>
            <ConfirmDialog
              trigger={
                <button
                  type="button"
                  className="text-[13px] font-medium text-destructive transition-colors hover:opacity-80 focus-visible:outline-none focus-visible:underline"
                >
                  Delete
                </button>
              }
              title={`Delete "${item.name}"?`}
              description="This removes the listing from Master Listings. Existing packages or itineraries that already copied its name will stay intact."
              confirmLabel="Delete"
              onConfirm={onDelete}
            />
          </div>
        </div>
      </div>
    </article>
  );
}

/* ========================================================================= */
/* Add / Edit Modal                                                           */
/* ========================================================================= */

function ListingFormModal({
  open,
  onOpenChange,
  editing,
  defaultType,
  types,
  existingItems,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: MasterListing | null;
  defaultType: string;
  types: ListingTypeDef[];
  existingItems: MasterListing[];
  onSave: (item: MasterListing, isEdit: boolean) => void;
}) {
  const [typeSlug, setTypeSlug] = useState(defaultType);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [city, setCity] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState("");
  const [rooms, setRooms] = useState<MasterListingRoom[]>([]);
  const [previewFailed, setPreviewFailed] = useState(false);
  const [errors, setErrors] = useState<{
    name?: string;
    price?: string;
    type?: string;
    rooms?: string;
  }>({});

  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setTypeSlug(
        types.some((t) => t.slug === editing.type) ? editing.type : (types[0]?.slug ?? "hotels"),
      );
      setName(editing.name);
      setPrice(String(editing.price));
      setCity(editing.city);
      setTagsText(editing.tags.join(", "));
      setDescription(editing.description);
      setImage(editing.image);
      setRooms(editing.rooms ? editing.rooms.map((room) => ({ ...room })) : []);
    } else {
      setTypeSlug(
        types.some((t) => t.slug === defaultType) ? defaultType : (types[0]?.slug ?? "hotels"),
      );
      setName("");
      setPrice("");
      setCity("");
      setTagsText("");
      setDescription("");
      setImage("");
      setRooms([]);
    }
    setPreviewFailed(false);
    setErrors({});
    // Focus name field for fast (<10s) entry
    const timer = window.setTimeout(() => nameInputRef.current?.focus(), 60);
    return () => window.clearTimeout(timer);
  }, [open, editing, defaultType, types]);

  useEffect(() => {
    setPreviewFailed(false);
  }, [image]);

  const activeType = types.find((t) => t.slug === typeSlug) ?? types[0];
  const isHotelType = activeType?.slug === "hotels";

  const addRoom = () => {
    setRooms((prev) => [
      ...prev,
      {
        id: createListingId("room"),
        name: "",
        code: "",
        rate: 0,
        baseOccupancy: 2,
        maxPax: 3,
        description: "",
      },
    ]);
  };

  const updateRoom = (id: string, patch: Partial<MasterListingRoom>) => {
    setRooms((prev) => prev.map((room) => (room.id === id ? { ...room, ...patch } : room)));
  };

  const removeRoom = (id: string) => {
    setRooms((prev) => prev.filter((room) => room.id !== id));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const nextErrors: { name?: string; price?: string; type?: string; rooms?: string } = {};
    const trimmedName = name.trim();
    const trimmedPrice = price.trim();

    if (!activeType) {
      nextErrors.type = "Please select a listing type";
    }
    if (!trimmedName) {
      nextErrors.name = "Name is required";
    } else if (
      activeType &&
      hasDuplicateName(existingItems, activeType.slug, trimmedName, editing?.id)
    ) {
      nextErrors.name = `A ${activeType.singular.toLowerCase()} named "${trimmedName}" already exists`;
    }

    const parsedPrice = Number(trimmedPrice);
    if (trimmedPrice === "" || !Number.isFinite(parsedPrice) || parsedPrice < 0) {
      nextErrors.price = "Enter a valid price (0 or more)";
    }

    if (isHotelType && rooms.some((room) => !room.name.trim())) {
      nextErrors.rooms = "Enter a name for each room type, or remove the blank row.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const now = new Date().toISOString();
    const cleanedRooms = isHotelType
      ? listingRooms({ rooms }).map((room) => ({
          ...room,
          code: room.code?.trim() || undefined,
          description: room.description?.trim() || undefined,
        }))
      : undefined;
    const saved: MasterListing = {
      id: editing?.id ?? createListingId("ml"),
      type: activeType!.slug,
      name: trimmedName,
      price: parsedPrice,
      unit: activeType!.unit,
      city: city.trim(),
      tags: parseTagsInput(tagsText),
      description: description.trim(),
      image: image.trim(),
      ...(cleanedRooms && cleanedRooms.length > 0 ? { rooms: cleanedRooms } : {}),
      createdAt: editing?.createdAt ?? now,
      updatedAt: now,
    };

    onSave(saved, Boolean(editing));
  };

  const title = editing ? `Edit ${activeType?.singular ?? "Listing"}` : "Add Listing";

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="max-h-[90vh] overflow-y-auto sm:max-w-[540px]">
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
        </SheetHeader>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <p className="border-b border-border/60 pb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            General Information
          </p>

          {/* 1. Listing Type */}
          <label className="block space-y-1.5">
            <span className="text-[13px] font-medium text-foreground">
              Listing Type <span className="text-destructive">*</span>
            </span>
            <select
              value={typeSlug}
              onChange={(e) => {
                setTypeSlug(e.target.value);
                setErrors((prev) => (prev.price ? { price: prev.price } : {}));
              }}
              className={FIELD_CLS}
              required
            >
              {types.map((t) => (
                <option key={t.slug} value={t.slug}>
                  {t.name}
                </option>
              ))}
            </select>
            {errors.type && (
              <p role="alert" className="text-[12.5px] font-medium text-destructive">
                {errors.type}
              </p>
            )}
          </label>

          {/* 2. Dynamic Name */}
          <label className="block space-y-1.5">
            <span className="text-[13px] font-medium text-foreground">
              {activeType?.nameLabel ?? "Listing Name"} <span className="text-destructive">*</span>
            </span>
            <input
              ref={nameInputRef}
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errors.name) {
                  setErrors(({ name: _removed, ...rest }) => rest);
                }
              }}
              aria-invalid={Boolean(errors.name)}
              className={cn(
                FIELD_CLS,
                errors.name &&
                  "border-destructive focus:border-destructive focus:ring-destructive/15",
              )}
              required
            />
            {errors.name && (
              <p role="alert" className="text-[12.5px] font-medium text-destructive">
                {errors.name}
              </p>
            )}
          </label>

          {/* 3. Dynamic Price */}
          <label className="block space-y-1.5">
            <span className="text-[13px] font-medium text-foreground">
              {activeType?.priceLabel ?? "Base Price (₹)"}{" "}
              <span className="text-destructive">*</span>
            </span>
            <input
              type="number"
              min={0}
              step="any"
              value={price}
              onChange={(e) => {
                setPrice(e.target.value);
                if (errors.price) {
                  setErrors(({ price: _removed, ...rest }) => rest);
                }
              }}
              aria-invalid={Boolean(errors.price)}
              className={cn(
                FIELD_CLS,
                errors.price &&
                  "border-destructive focus:border-destructive focus:ring-destructive/15",
              )}
              required
            />
            {errors.price && (
              <p role="alert" className="text-[12.5px] font-medium text-destructive">
                {errors.price}
              </p>
            )}
          </label>

          {/* 4. Location / City */}
          <label className="block space-y-1.5">
            <span className="text-[13px] font-medium text-foreground">Location / City</span>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className={FIELD_CLS}
            />
          </label>

          {/* 4b. Hotel room types & nightly rates */}
          {isHotelType && (
            <div className="space-y-2.5 rounded-[12px] border border-border/70 bg-muted/20 p-3.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-[13px] font-semibold text-foreground">
                    Rooms &amp; Nightly Rates
                  </p>
                  <p className="mt-0.5 text-[12px] leading-snug text-muted-foreground">
                    These room types are picked automatically in Package Hotel Costing and Room
                    Rates for this hotel.
                  </p>
                </div>
                <Button type="button" size="sm" variant="outline" onClick={addRoom}>
                  <Plus className="h-3.5 w-3.5" />
                  Add Room
                </Button>
              </div>

              {rooms.length === 0 ? (
                <div className="rounded-[10px] border border-dashed border-border bg-card px-3 py-4 text-center text-[12.5px] text-muted-foreground">
                  No room types yet. Click &ldquo;Add Room&rdquo; to add Deluxe, Suite, Standard and
                  their nightly rates.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {rooms.map((room, index) => (
                    <div
                      key={room.id}
                      className="space-y-2 rounded-[10px] border border-border/70 bg-card p-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11.5px] font-semibold uppercase tracking-wide text-muted-foreground">
                          Room {index + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeRoom(room.id)}
                          aria-label={`Remove room ${room.name || index + 1}`}
                          className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-danger-soft hover:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_120px_86px_86px]">
                        <label className="block space-y-1">
                          <span className="text-[11.5px] font-medium text-muted-foreground">
                            Room type name *
                          </span>
                          <input
                            type="text"
                            value={room.name}
                            onChange={(e) => {
                              updateRoom(room.id, { name: e.target.value });
                              if (errors.rooms) {
                                setErrors(({ rooms: _removed, ...rest }) => rest);
                              }
                            }}
                            placeholder="Deluxe Room"
                            className={FIELD_CLS}
                          />
                        </label>
                        <label className="block space-y-1">
                          <span className="text-[11.5px] font-medium text-muted-foreground">
                            Rate / night (₹)
                          </span>
                          <input
                            type="number"
                            min={0}
                            step="any"
                            value={room.rate || ""}
                            onChange={(e) =>
                              updateRoom(room.id, { rate: Math.max(0, Number(e.target.value) || 0) })
                            }
                            placeholder="4500"
                            className={FIELD_CLS}
                          />
                        </label>
                        <label className="block space-y-1">
                          <span className="text-[11.5px] font-medium text-muted-foreground">
                            Base occ.
                          </span>
                          <input
                            type="number"
                            min={1}
                            step={1}
                            value={room.baseOccupancy ?? ""}
                            onChange={(e) =>
                              updateRoom(room.id, {
                                baseOccupancy: Math.max(1, Math.round(Number(e.target.value) || 1)),
                              })
                            }
                            placeholder="2"
                            className={FIELD_CLS}
                          />
                        </label>
                        <label className="block space-y-1">
                          <span className="text-[11.5px] font-medium text-muted-foreground">
                            Max pax
                          </span>
                          <input
                            type="number"
                            min={1}
                            step={1}
                            value={room.maxPax ?? ""}
                            onChange={(e) =>
                              updateRoom(room.id, {
                                maxPax: Math.max(1, Math.round(Number(e.target.value) || 1)),
                              })
                            }
                            placeholder="3"
                            className={FIELD_CLS}
                          />
                        </label>
                      </div>
                      <div className="grid gap-2 sm:grid-cols-[110px_minmax(0,1fr)]">
                        <label className="block space-y-1">
                          <span className="text-[11.5px] font-medium text-muted-foreground">
                            Code
                          </span>
                          <input
                            type="text"
                            value={room.code ?? ""}
                            onChange={(e) => updateRoom(room.id, { code: e.target.value })}
                            placeholder="DLX"
                            className={FIELD_CLS}
                          />
                        </label>
                        <label className="block space-y-1">
                          <span className="text-[11.5px] font-medium text-muted-foreground">
                            Description / amenities
                          </span>
                          <input
                            type="text"
                            value={room.description ?? ""}
                            onChange={(e) => updateRoom(room.id, { description: e.target.value })}
                            placeholder="Balcony, king bed, breakfast included"
                            className={FIELD_CLS}
                          />
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {errors.rooms && (
                <p role="alert" className="text-[12.5px] font-medium text-destructive">
                  {errors.rooms}
                </p>
              )}
            </div>
          )}

          {/* 5. Tags / Vibes */}
          <label className="block space-y-1.5">
            <span className="text-[13px] font-medium text-foreground">Tags / Vibes</span>
            <input
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="e.g. 5 Star, Honeymoon, Mountain View"
              className={FIELD_CLS}
            />
            <p className="text-[12px] text-muted-foreground">
              Separate with commas — search and filter use these
            </p>
          </label>

          {/* 6. Description */}
          <label className="block space-y-1.5">
            <span className="text-[13px] font-medium text-foreground">Description</span>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={TEXTAREA_CLS}
            />
          </label>

          {/* 7. Cover Photo + Live Preview */}
          <div className="space-y-2">
            <label className="block space-y-1.5">
              <span className="text-[13px] font-medium text-foreground">Cover Photo</span>
              <input
                type="url"
                value={image}
                onChange={(e) => setImage(e.target.value)}
                placeholder="https://..."
                className={FIELD_CLS}
              />
            </label>
            {image.trim() && (
              <div className="overflow-hidden rounded-[10px] border border-border/70 bg-muted/40">
                {previewFailed ? (
                  <p className="px-3 py-6 text-center text-[13px] font-medium text-destructive">
                    Image load failed - check the URL
                  </p>
                ) : (
                  <img
                    src={image.trim()}
                    alt="Cover preview"
                    onError={() => setPreviewFailed(true)}
                    className="h-36 w-full object-cover"
                  />
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex flex-col-reverse gap-2 border-t border-border/60 pt-4 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Changes</Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}

/* ========================================================================= */
/* Manage Types Modal                                                         */
/* ========================================================================= */

/* ========================================================================= */
/* View Sheet (right side)                                                   */
/* ========================================================================= */

function ListingViewSheet({
  open,
  onOpenChange,
  item,
  onEdit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: MasterListing | null;
  onEdit: (item: MasterListing) => void;
}) {
  if (!item) return null;
  const rooms = item.type === "hotels" ? listingRooms(item) : [];
  const lowestRoomRate = rooms.reduce(
    (min, room) => (room.rate > 0 && room.rate < min ? room.rate : min),
    rooms[0]?.rate ?? 0,
  );

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="max-h-[90vh] overflow-y-auto sm:max-w-[560px]">
        <SheetHeader>
          <SheetTitle>View Listing</SheetTitle>
        </SheetHeader>
        <div className="space-y-4">
          <div className="rounded-[12px] border border-border/70 bg-muted/40 p-4">
            {item.image.trim() ? (
              <img src={item.image} alt={item.name} className="h-32 w-full object-cover rounded-[8px]" />
            ) : (
              <div
                className={cn(
                  "grid h-32 w-full select-none place-items-center text-[36px] font-semibold tracking-tight",
                  placeholderTone(item.name),
                )}
                aria-hidden="true"
              >
                {(item.name.trim()[0] ?? "?").toUpperCase()}
              </div>
            )}
          </div>

          <DescriptionList
            items={[
              { label: "Type", value: item.type.charAt(0).toUpperCase() + item.type.slice(1) },
              { label: "Name", value: item.name },
              { label: "Base price", value: `${formatInrPrice(item.price)} ${UNIT_LABEL[item.unit]}` },
              { label: "City", value: item.city || "—" },
              { label: "Tags", value: item.tags.length ? item.tags.join(", ") : "—" },
              { label: "Description", value: item.description || "—" },
            ]}
          />

          {rooms.length > 0 && (
            <div>
              <h3 className="text-[13px] font-semibold text-foreground mb-2">
                Room types ({rooms.length})
              </h3>
              <div className="space-y-2">
                {rooms.map((room) => (
                  <div
                    key={room.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-[10px] border border-border/70 bg-card"
                  >
                    <div>
                      <p className="text-sm font-medium text-foreground">{room.name}</p>
                      {room.code && <p className="text-[11px] text-muted-foreground">{room.code}</p>}
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-foreground">
                        {formatInrPrice(room.rate)}/night
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {room.baseOccupancy ?? 0} base occ · {room.maxPax ?? 0} max pax
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              {lowestRoomRate > 0 && (
                <p className="mt-2 text-[12px] font-medium text-muted-foreground">
                  Rooms start from {formatInrPrice(lowestRoomRate)}
                </p>
              )}
            </div>
          )}

          <div className="flex justify-end border-t border-border/60 pt-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                onOpenChange(false);
                onEdit(item);
              }}
            >
              Edit listing
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function ManageTypesModal({
  open,
  onOpenChange,
  types,
  countsByType,
  onChangeTypes,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  types: ListingTypeDef[];
  countsByType: Map<string, number>;
  onChangeTypes: (next: ListingTypeDef[]) => void;
}) {
  const [newName, setNewName] = useState("");
  const [error, setError] = useState<string>("");

  useEffect(() => {
    if (!open) {
      setNewName("");
      setError("");
    }
  }, [open]);

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) {
      setError("Enter a type name");
      return;
    }
    const slug = slugifyTypeName(trimmed);
    if (!slug) {
      setError("Type name must contain letters or numbers");
      return;
    }
    if (
      types.some((t) => t.slug === slug || t.name.trim().toLowerCase() === trimmed.toLowerCase())
    ) {
      setError(`Type "${trimmed}" already exists`);
      return;
    }
    const created = deriveTypeDef(trimmed);
    onChangeTypes([...types, created]);
    setNewName("");
    setError("");
    toast.success(`"${created.name}" type added`);
  };

  const handleDelete = (typeDef: ListingTypeDef) => {
    const count = countsByType.get(typeDef.slug) ?? 0;
    if (types.length <= 1) {
      setError("At least one listing type must remain.");
      return;
    }
    if (count > 0) {
      setError(
        `Cannot delete "${typeDef.name}" because it still has ${count} ${count === 1 ? "listing" : "listings"}.`,
      );
      return;
    }
    setError("");
    onChangeTypes(types.filter((t) => t.slug !== typeDef.slug));
    toast.success(`"${typeDef.name}" type deleted`);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle>Manage Types</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="divide-y divide-border/60 rounded-[12px] border border-border/70">
            {types.map((t) => {
              const count = countsByType.get(t.slug) ?? 0;
              return (
                <div key={t.slug} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-medium text-foreground">{t.name}</p>
                    <p className="text-[12.5px] text-muted-foreground">
                      {count} {count === 1 ? "listing" : "listings"} · {UNIT_LABEL[t.unit]}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleDelete(t)}
                    className="h-8 shrink-0 text-destructive hover:bg-danger-soft hover:text-destructive"
                  >
                    Delete
                  </Button>
                </div>
              );
            })}
          </div>

          <form onSubmit={handleAdd} className="space-y-2">
            <label className="block text-[13px] font-medium text-foreground">Add new type</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={newName}
                onChange={(e) => {
                  setNewName(e.target.value);
                  if (error) setError("");
                }}
                placeholder="e.g. Cabs, Visa, Cruises"
                className={cn(FIELD_CLS, "flex-1")}
              />
              <Button type="submit" size="sm" className="h-9 px-4">
                Add
              </Button>
            </div>
            {error && (
              <p role="alert" className="text-[12.5px] font-medium text-destructive">
                {error}
              </p>
            )}
          </form>

          <div className="flex justify-end border-t border-border/60 pt-3">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ========================================================================= */
/* Bulk Upload Modal                                                          */
/* ========================================================================= */

function BulkUploadModal({
  open,
  onOpenChange,
  types,
  defaultType,
  existingItems,
  onImport,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  types: ListingTypeDef[];
  defaultType: string;
  existingItems: MasterListing[];
  onImport: (created: MasterListing[]) => void;
}) {
  const [targetType, setTargetType] = useState(defaultType);
  const [csvText, setCsvText] = useState("");
  const [fileName, setFileName] = useState("");
  const [preview, setPreview] = useState<ParsedBulkCsv | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setTargetType(
      types.some((t) => t.slug === defaultType) ? defaultType : (types[0]?.slug ?? "hotels"),
    );
    setCsvText("");
    setFileName("");
    setPreview(null);
    setError("");
  }, [open, defaultType, types]);

  const handleFile = async (file: File) => {
    try {
      const content = await file.text();
      setFileName(file.name);
      setCsvText(content);
      setPreview(null);
      setError("");
    } catch {
      setError("Could not read the selected file.");
    }
  };

  const handlePreview = () => {
    if (!csvText.trim()) {
      setError("Paste CSV rows or choose a .csv file first.");
      setPreview(null);
      return;
    }
    const parsed = parseBulkListingsCsv(csvText);
    setPreview(parsed);
    if (parsed.rows.length === 0) {
      setError("No valid rows found. Expected: name, price, city, tags, description, image");
    } else {
      setError("");
    }
  };

  const handleImport = () => {
    const selectedType = types.find((t) => t.slug === targetType) ?? types[0];
    if (!selectedType) {
      setError("Select a target listing type.");
      return;
    }
    if (!csvText.trim()) {
      setError("Paste CSV rows or choose a .csv file first.");
      return;
    }
    const parsed = parseBulkListingsCsv(csvText);
    if (parsed.rows.length === 0) {
      setError("No valid rows found to import.");
      return;
    }
    const { toCreate, duplicates } = buildBulkImportBatch(
      parsed.rows,
      existingItems,
      selectedType.slug,
      selectedType.unit,
    );
    if (toCreate.length > 0) {
      onImport(toCreate);
    }
    const invalidNote = parsed.invalid > 0 ? ` (${parsed.invalid} invalid skipped)` : "";
    toast.success(
      `${toCreate.length} listings imported, ${duplicates} duplicates skipped${invalidNote}`,
    );
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[640px]">
        <DialogHeader>
          <DialogTitle>Bulk Upload</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <p className="text-[13px] text-muted-foreground">
            Columns:{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 text-[12px] text-foreground">
              name, price, city, tags, description, image
            </code>
            . Header row is optional; tags can use commas or pipes; prices may include ₹ and commas.
          </p>

          <label className="block space-y-1.5">
            <span className="text-[13px] font-medium text-foreground">Target Type</span>
            <select
              value={targetType}
              onChange={(e) => setTargetType(e.target.value)}
              className={FIELD_CLS}
            >
              {types.map((t) => (
                <option key={t.slug} value={t.slug}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-foreground">Paste CSV</span>
              <button
                type="button"
                onClick={() => {
                  setCsvText(BULK_CSV_SAMPLE);
                  setPreview(null);
                  setError("");
                }}
                className="text-[12.5px] font-medium text-primary hover:underline"
              >
                Load sample
              </button>
            </div>
            <textarea
              rows={5}
              value={csvText}
              onChange={(e) => {
                setCsvText(e.target.value);
                setPreview(null);
                if (error) setError("");
              }}
              placeholder={'Manali Grand,"₹4,500",Manali,"5 Star|Honeymoon",Mountain resort,'}
              className={cn(TEXTAREA_CLS, "font-mono text-[12.5px]")}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-[13px] font-medium text-foreground">
              Or choose a .csv file
            </label>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFile(file);
                e.target.value = "";
              }}
              className="block w-full text-[13px] text-muted-foreground file:mr-3 file:rounded-[8px] file:border file:border-input file:bg-card file:px-3 file:py-1.5 file:text-[13px] file:font-medium file:text-foreground hover:file:bg-accent"
            />
            {fileName && <p className="text-[12px] text-muted-foreground">Selected: {fileName}</p>}
          </div>

          {error && (
            <p role="alert" className="text-[13px] font-medium text-destructive">
              {error}
            </p>
          )}

          {preview && preview.rows.length > 0 && (
            <div className="space-y-2">
              <p className="text-[13px] font-medium text-foreground">
                Previewing first {Math.min(5, preview.rows.length)} of {preview.rows.length} valid{" "}
                {preview.rows.length === 1 ? "row" : "rows"}
                {preview.invalid > 0 ? ` (${preview.invalid} invalid)` : ""}
              </p>
              <div className="overflow-x-auto rounded-[10px] border border-border/70">
                <table className="w-full min-w-[460px] text-left text-[12.5px]">
                  <thead className="bg-muted/60 text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Name</th>
                      <th className="px-3 py-2 font-semibold">Price</th>
                      <th className="px-3 py-2 font-semibold">City</th>
                      <th className="px-3 py-2 font-semibold">Tags</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {preview.rows.slice(0, 5).map((row, idx) => (
                      <tr key={`${row.name}-${idx}`}>
                        <td className="px-3 py-2 font-medium text-foreground">{row.name}</td>
                        <td className="px-3 py-2 font-medium text-success">
                          {formatInrPrice(row.price)}
                        </td>
                        <td className="px-3 py-2 text-muted-foreground">{row.city || "—"}</td>
                        <td className="px-3 py-2 text-muted-foreground">
                          {row.tags.join(", ") || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 border-t border-border/60 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <Button type="button" variant="outline" onClick={handlePreview}>
              Preview
            </Button>
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="button" onClick={handleImport}>
                Import
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
