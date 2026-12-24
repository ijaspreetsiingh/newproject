/**
 * Canonical Master Listings domain model, defaults, formatting, legacy migration
 * and shared React Query persistence hook.
 *
 * Single source of truth stored in the backend `crmMasterListings` dataset:
 *   - `master-listings/items` → MasterListing[]
 *   - `master-listings/types` → ListingTypeDef[]
 *
 * Used by `/master-listings` as well as Packages & Inventory and Itineraries.
 */
import { useCallback, useEffect, useMemo, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { usePersistentValue } from "@/lib/api/hooks";
import { demoOnly } from "@/lib/crm-data";

export type ListingUnit = "night" | "day" | "person" | "unit";

export type MasterListingRoom = {
  id: string;
  name: string;
  code?: string | undefined;
  /** Nightly rate per room / per person as configured by the agency. */
  rate: number;
  maxPax?: number | undefined;
  baseOccupancy?: number | undefined;
  description?: string | undefined;
};

export type MasterListing = {
  id: string;
  type: string;
  name: string;
  price: number;
  unit: ListingUnit;
  city: string;
  tags: string[];
  description: string;
  image: string;
  /** Room types and nightly rates for hotel listings. */
  rooms?: MasterListingRoom[];
  createdAt: string;
  updatedAt: string;
};

/** Returns cleaned room rows attached to a master listing. */
export function listingRooms(item: Pick<MasterListing, "rooms"> | null | undefined): MasterListingRoom[] {
  const raw = Array.isArray(item?.rooms) ? item!.rooms : [];
  const out: MasterListingRoom[] = [];
  const seen = new Set<string>();
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const name = String(entry.name ?? "").trim();
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const rate = Number(entry.rate);
    const maxPax = Number(entry.maxPax);
    const baseOccupancy = Number(entry.baseOccupancy);
    out.push({
      id: String(entry.id ?? "").trim() || `room-${key.replace(/[^a-z0-9]+/g, "-")}`,
      name,
      code: String(entry.code ?? "").trim(),
      rate: Number.isFinite(rate) && rate >= 0 ? rate : 0,
      maxPax: Number.isFinite(maxPax) && maxPax > 0 ? Math.round(maxPax) : undefined,
      baseOccupancy:
        Number.isFinite(baseOccupancy) && baseOccupancy > 0 ? Math.round(baseOccupancy) : undefined,
      description: String(entry.description ?? "").trim(),
    });
  }
  return out;
}

export type ListingTypeDef = {
  slug: string;
  name: string;
  singular: string;
  unit: ListingUnit;
  nameLabel: string;
  priceLabel: string;
};

export const UNIT_LABEL: Record<ListingUnit, string> = {
  night: "per night",
  day: "per day",
  person: "per person",
  unit: "per unit",
};

export const DEFAULT_LISTING_TYPES: ListingTypeDef[] = [
  {
    slug: "hotels",
    name: "Hotels",
    singular: "Hotel",
    unit: "night",
    nameLabel: "Property / Hotel Name",
    priceLabel: "Base Price per Night (₹)",
  },
  {
    slug: "transports",
    name: "Transports",
    singular: "Transport",
    unit: "day",
    nameLabel: "Vehicle / Transport Name",
    priceLabel: "Base Price per Day (₹)",
  },
  {
    slug: "activities",
    name: "Sightseeing & Activities",
    singular: "Sightseeing",
    unit: "person",
    nameLabel: "Sightseeing / Activity Name",
    priceLabel: "Base Price per Person (₹)",
  },
  {
    slug: "flights",
    name: "Flights",
    singular: "Flight",
    unit: "person",
    nameLabel: "Airline / Flight No",
    priceLabel: "Base Fare per Person (₹)",
  },
  {
    slug: "services",
    name: "Services",
    singular: "Service",
    unit: "person",
    nameLabel: "Service Name",
    priceLabel: "Base Price per Person (₹)",
  },
];

const DEMO_TIMESTAMP = "2026-12-01T10:00:00.000Z";

const DEMO_SEED_ITEMS: MasterListing[] = [
  {
    id: "ml-hotel-1",
    type: "hotels",
    name: "Manali Grand Resort",
    price: 4500,
    unit: "night",
    city: "Manali",
    tags: ["5 Star", "Mountain View", "Honeymoon"],
    description:
      "Riverside mountain resort with heated rooms, valley balconies and curated dining.",
    image: "",
    createdAt: DEMO_TIMESTAMP,
    updatedAt: DEMO_TIMESTAMP,
  },
  {
    id: "ml-hotel-2",
    type: "hotels",
    name: "River View Cottages",
    price: 3200,
    unit: "night",
    city: "Manali",
    tags: ["Resort", "Family", "Beas River"],
    description: "Cosy wooden cottages beside the Beas River with bonfire evenings and parking.",
    image: "",
    createdAt: DEMO_TIMESTAMP,
    updatedAt: DEMO_TIMESTAMP,
  },
  {
    id: "ml-hotel-3",
    type: "hotels",
    name: "Himalayan Inn",
    price: 2600,
    unit: "night",
    city: "Shimla",
    tags: ["3 Star", "Budget", "Mall Road"],
    description: "Comfortable boutique stay within walking distance of Shimla Mall Road.",
    image: "",
    createdAt: DEMO_TIMESTAMP,
    updatedAt: DEMO_TIMESTAMP,
  },
  {
    id: "ml-hotel-4",
    type: "hotels",
    name: "Backwater Retreat",
    price: 6800,
    unit: "night",
    city: "Kerala",
    tags: ["4 Star", "Houseboat", "Backwaters"],
    description:
      "Scenic backwater houseboat and villa stay with traditional Kerala meals included.",
    image: "",
    createdAt: DEMO_TIMESTAMP,
    updatedAt: DEMO_TIMESTAMP,
  },
  {
    id: "ml-trn-1",
    type: "transports",
    name: "Innova Crysta",
    price: 4200,
    unit: "day",
    city: "Manali",
    tags: ["SUV", "AC", "7 Seater"],
    description:
      "Spacious AC 7-seater SUV ideal for hill-station transfers and family sightseeing.",
    image: "",
    createdAt: DEMO_TIMESTAMP,
    updatedAt: DEMO_TIMESTAMP,
  },
  {
    id: "ml-trn-2",
    type: "transports",
    name: "Tempo Traveller",
    price: 7500,
    unit: "day",
    city: "Delhi",
    tags: ["Group", "AC", "17 Seater"],
    description:
      "Push-back AC 17-seater coach with luggage bay for group tours and corporate trips.",
    image: "",
    createdAt: DEMO_TIMESTAMP,
    updatedAt: DEMO_TIMESTAMP,
  },
  {
    id: "ml-trn-3",
    type: "transports",
    name: "Swift Dzire",
    price: 2800,
    unit: "day",
    city: "Goa",
    tags: ["Sedan", "AC", "4 Seater"],
    description: "Fuel-efficient AC sedan suited for airport transfers and couple city tours.",
    image: "",
    createdAt: DEMO_TIMESTAMP,
    updatedAt: DEMO_TIMESTAMP,
  },
  {
    id: "ml-act-1",
    type: "activities",
    name: "Solang Valley Paragliding",
    price: 2500,
    unit: "person",
    city: "Manali",
    tags: ["Adventure", "Thrill", "2 Hours"],
    description:
      "Tandem paragliding flight over Solang Valley with certified pilots and safety gear.",
    image: "",
    createdAt: DEMO_TIMESTAMP,
    updatedAt: DEMO_TIMESTAMP,
  },
  {
    id: "ml-act-2",
    type: "activities",
    name: "Kullu River Rafting",
    price: 1200,
    unit: "person",
    city: "Kullu",
    tags: ["Adventure", "Water Sports", "3 Hours"],
    description: "Guided 14 km white-water rafting stretch on the Beas River with rescue support.",
    image: "",
    createdAt: DEMO_TIMESTAMP,
    updatedAt: DEMO_TIMESTAMP,
  },
  {
    id: "ml-act-3",
    type: "activities",
    name: "Scuba Diving Experience",
    price: 4500,
    unit: "person",
    city: "Andaman",
    tags: ["Water Sports", "Havelock", "Guided"],
    description:
      "Beginner-friendly reef dive with PADI instructor, underwater photos and boat transfer.",
    image: "",
    createdAt: DEMO_TIMESTAMP,
    updatedAt: DEMO_TIMESTAMP,
  },
  {
    id: "ml-act-4",
    type: "activities",
    name: "Houseboat Sunset Cruise",
    price: 1800,
    unit: "person",
    city: "Kerala",
    tags: ["Leisure", "Sunset", "90 Mins"],
    description: "Evening cruise across Alleppey backwaters with tea, snacks and live local music.",
    image: "",
    createdAt: DEMO_TIMESTAMP,
    updatedAt: DEMO_TIMESTAMP,
  },
];

export const DEFAULT_MASTER_LISTINGS: MasterListing[] = demoOnly(DEMO_SEED_ITEMS);

/** Formats an amount in INR using Indian digit grouping (e.g. ₹4,500 or ₹1,25,000). */
export function formatInrPrice(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(safe)}`;
}

/** Generates a URL/collection-safe slug from a type name. */
export function slugifyTypeName(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Best-effort singular label for custom types (e.g. Flights → Flight, Cabs → Cab, Visa → Visa). */
export function singularizeTypeName(raw: string): string {
  const name = raw.trim();
  if (!name) return "Item";
  const lower = name.toLowerCase();
  const known: Record<string, string> = {
    hotels: "Hotel",
    transports: "Transport",
    activities: "Sightseeing",
    services: "Service",
    activity: "Sightseeing",
    bus: "Bus",
    properties: "Property",
    passes: "Pass",
    transfers: "Transfer",
    visas: "Visa",
    visa: "Visa",
    flights: "Flight",
    cabs: "Cab",
    ferries: "Ferry",
    cruises: "Cruise",
    guides: "Guide",
    trains: "Train",
    insurance: "Insurance",
  };
  if (known[lower]) return known[lower];
  if (name.length > 4 && /ies$/i.test(name)) {
    return `${name.slice(0, -3)}y`;
  }
  if (name.length > 3 && /(sses|shes|ches|xes|zes)$/i.test(name)) {
    return name.slice(0, -2);
  }
  if (name.length > 3 && /s$/i.test(name) && !/ss$/i.test(name)) {
    return name.slice(0, -1);
  }
  return name;
}

/** Creates a complete ListingTypeDef for a user-added custom type. */
export function deriveTypeDef(rawName: string): ListingTypeDef {
  const name = rawName.trim().replace(/\s+/g, " ");
  const slug = slugifyTypeName(name) || "custom";
  const builtIn = DEFAULT_LISTING_TYPES.find((type) => type.slug === slug);
  if (builtIn) {
    return { ...builtIn, name: builtIn.name };
  }
  const singular = singularizeTypeName(name);
  return {
    slug,
    name,
    singular,
    unit: "unit",
    nameLabel: `${singular} Name`,
    priceLabel: "Base Price (₹)",
  };
}

/** Generates a unique listing ID safe across rapid adds and bulk imports. */
export function createListingId(prefix = "ml"): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/** Parses a comma-separated tag string into a deduplicated trimmed array. */
export function parseTagsInput(raw: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of raw.split(",")) {
    const tag = part.trim();
    if (!tag) continue;
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(tag);
  }
  return out;
}

/** Checks if a listing name already exists inside a given type (case-insensitive). */
export function hasDuplicateName(
  items: MasterListing[],
  typeSlug: string,
  name: string,
  excludeId?: string,
): boolean {
  const target = name.trim().toLowerCase();
  if (!target) return false;
  return items.some(
    (item) =>
      item.id !== excludeId && item.type === typeSlug && item.name.trim().toLowerCase() === target,
  );
}

/** Normalizes any legacy `master-listings/{hotels,transports,activities}` rows into MasterListing[]. */
type LegacyHotel = {
  id?: number | string;
  name?: string;
  city?: string;
  category?: string;
  roomType?: string;
  price?: number;
};
type LegacyTransport = {
  id?: number | string;
  vehicle?: string;
  name?: string;
  city?: string;
  seats?: number;
  ac?: string;
  perKm?: number;
  price?: number;
};
type LegacyActivity = {
  id?: number | string;
  name?: string;
  city?: string;
  duration?: string;
  price?: number;
};

export function migrateLegacyListings(
  legacyHotels: LegacyHotel[] | null | undefined,
  legacyTransports: LegacyTransport[] | null | undefined,
  legacyActivities: LegacyActivity[] | null | undefined,
): MasterListing[] {
  const now = new Date().toISOString();
  const out: MasterListing[] = [];
  const seen = new Set<string>();

  const pushUnique = (item: MasterListing) => {
    const key = `${item.type}::${item.name.trim().toLowerCase()}`;
    if (!item.name.trim() || seen.has(key)) return;
    seen.add(key);
    out.push(item);
  };

  for (const h of Array.isArray(legacyHotels) ? legacyHotels : []) {
    const name = String(h?.name ?? "").trim();
    if (!name) continue;
    const tags = [h?.category, h?.roomType]
      .map((x) => (typeof x === "string" ? x.trim() : ""))
      .filter(Boolean);
    const price = Number(h?.price);
    const roomType = typeof h?.roomType === "string" ? h.roomType.trim() : "";
    pushUnique({
      id: `ml-hotels-${String(h?.id ?? createListingId("h"))}`,
      type: "hotels",
      name,
      price: Number.isFinite(price) && price >= 0 ? price : 0,
      unit: "night",
      city: String(h?.city ?? "").trim(),
      tags,
      description: [h?.category, roomType].filter(Boolean).join(" · "),
      image: "",
      rooms: roomType
        ? [
            {
              id: `room-${slugifyTypeName(roomType) || "room"}`,
              name: roomType,
              rate: Number.isFinite(price) && price >= 0 ? price : 0,
            },
          ]
        : [],
      createdAt: now,
      updatedAt: now,
    });
  }

  for (const t of Array.isArray(legacyTransports) ? legacyTransports : []) {
    const name = String(t?.vehicle ?? t?.name ?? "").trim();
    if (!name) continue;
    const tags = [t?.ac ? String(t.ac).trim() : "", t?.seats ? `${t.seats} Seater` : ""].filter(
      Boolean,
    );
    const rawPrice = Number(t?.price ?? t?.perKm);
    const descParts = [
      t?.seats ? `${t.seats} seats` : "",
      t?.ac ? String(t.ac) : "",
      t?.perKm ? `₹${t.perKm}/km` : "",
    ].filter(Boolean);
    pushUnique({
      id: `ml-transports-${String(t?.id ?? createListingId("t"))}`,
      type: "transports",
      name,
      price: Number.isFinite(rawPrice) && rawPrice >= 0 ? rawPrice : 0,
      unit: "day",
      city: String(t?.city ?? "").trim(),
      tags,
      description: descParts.join(" · "),
      image: "",
      createdAt: now,
      updatedAt: now,
    });
  }

  for (const a of Array.isArray(legacyActivities) ? legacyActivities : []) {
    const name = String(a?.name ?? "").trim();
    if (!name) continue;
    const tags = a?.duration ? [String(a.duration).trim()] : [];
    const price = Number(a?.price);
    pushUnique({
      id: `ml-activities-${String(a?.id ?? createListingId("a"))}`,
      type: "activities",
      name,
      price: Number.isFinite(price) && price >= 0 ? price : 0,
      unit: "person",
      city: String(a?.city ?? "").trim(),
      tags,
      description: a?.duration ? `Duration: ${String(a.duration).trim()}` : "",
      image: "",
      createdAt: now,
      updatedAt: now,
    });
  }

  return out;
}

/**
 * Ensures any type list always contains valid `ListingTypeDef` entries and never
 * drops required fields on load.
 */
export function normalizeListingTypes(raw: unknown): ListingTypeDef[] {
  if (!Array.isArray(raw) || raw.length === 0) return DEFAULT_LISTING_TYPES;
  const out: ListingTypeDef[] = [];
  const seen = new Set<string>();
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const row = entry as Partial<ListingTypeDef>;
    const slug = slugifyTypeName(String(row.slug ?? row.name ?? ""));
    const name = String(row.name ?? "").trim();
    if (!slug || !name || seen.has(slug)) continue;
    seen.add(slug);
    const unit: ListingUnit =
      row.unit === "night" || row.unit === "day" || row.unit === "person" || row.unit === "unit"
        ? row.unit
        : "unit";
    const singular = String(row.singular ?? "").trim() || singularizeTypeName(name);
    const fallbackLabels = DEFAULT_LISTING_TYPES.find((d) => d.slug === slug);
    const isLegacyActivityLabel = slug === "activities" && /^(activities|activity)$/i.test(name);
    out.push({
      slug,
      name: isLegacyActivityLabel ? "Sightseeing & Activities" : name,
      singular: isLegacyActivityLabel ? "Sightseeing" : singular,
      unit,
      nameLabel:
        String(row.nameLabel ?? "").trim() ||
        fallbackLabels?.nameLabel ||
        `${isLegacyActivityLabel ? "Sightseeing" : singular} Name`,
      priceLabel:
        String(row.priceLabel ?? "").trim() || fallbackLabels?.priceLabel || "Base Price (₹)",
    });
  }
  // Types introduced after the first release (Flights, Services) must appear
  // even in workspaces that already persisted an older type list.
  for (const def of DEFAULT_LISTING_TYPES) {
    if ((def.slug === "flights" || def.slug === "services") && !seen.has(def.slug)) {
      out.push({ ...def });
      seen.add(def.slug);
    }
  }
  return out.length > 0 ? out : DEFAULT_LISTING_TYPES;
}

/**
 * Canonical hook for reading and mutating Master Listings and Types across the CRM.
 * Automatically migrates legacy `master-listings/{hotels,transports,activities}`
 * records ONCE if `master-listings/items` has never been written yet.
 */
export function useMasterListingsCatalog() {
  const queryClient = useQueryClient();
  const [items, setItems, itemsMeta] = usePersistentValue<MasterListing[]>(
    "master-listings",
    "items",
    DEFAULT_MASTER_LISTINGS,
  );
  const [rawTypes, setTypes, typesMeta] = usePersistentValue<ListingTypeDef[]>(
    "master-listings",
    "types",
    DEFAULT_LISTING_TYPES,
  );

  // One-time check of the canonical `items` dataset: if the server explicitly
  // returned `null` (never written before), inspect legacy collections and migrate.
  const migratedRef = useRef(false);
  const serverItemsQuery = useQuery({
    queryKey: ["master-listings", "legacy-check"],
    enabled: !itemsMeta.isLoading && !migratedRef.current && items.length === 0,
    staleTime: Infinity,
    retry: false,
    queryFn: async () => {
      const canonical = await api
        .get<MasterListing[] | null>("/master-listings/items")
        .catch(() => null);
      if (Array.isArray(canonical)) return { shouldMigrate: false, rows: [] as MasterListing[] };
      const [h, t, a] = await Promise.all([
        api.get<LegacyHotel[] | null>("/master-listings/hotels").catch(() => null),
        api.get<LegacyTransport[] | null>("/master-listings/transports").catch(() => null),
        api.get<LegacyActivity[] | null>("/master-listings/activities").catch(() => null),
      ]);
      const migrated = migrateLegacyListings(h, t, a);
      return { shouldMigrate: migrated.length > 0, rows: migrated };
    },
  });

  useEffect(() => {
    if (migratedRef.current) return;
    if (!serverItemsQuery.data?.shouldMigrate) return;
    if (serverItemsQuery.data.rows.length === 0) return;
    migratedRef.current = true;
    setItems(serverItemsQuery.data.rows);
    void queryClient.invalidateQueries({ queryKey: ["dataset", "master-listings", "items"] });
  }, [serverItemsQuery.data, setItems, queryClient]);

  const types = useMemo(() => normalizeListingTypes(rawTypes), [rawTypes]);

  const typeMap = useMemo(() => {
    const map = new Map<string, ListingTypeDef>();
    for (const t of types) map.set(t.slug, t);
    return map;
  }, [types]);

  const getByType = useCallback(
    (slug: string) => items.filter((item) => item.type === slug),
    [items],
  );

  const upsertFromInventory = useCallback(
    (
      typeSlug: string,
      payload: {
        previousName?: string;
        name: string;
        city?: string;
        tags?: string[];
        description?: string;
        price?: number;
      },
      options?: { overwritePrice?: boolean },
    ) => {
      const name = payload.name.trim();
      if (!name) return;
      const prevKey = (payload.previousName ?? name).trim().toLowerCase();
      const nextKey = name.toLowerCase();
      const typeDef = typeMap.get(typeSlug);
      const unit: ListingUnit =
        typeDef?.unit ??
        (typeSlug === "hotels"
          ? "night"
          : typeSlug === "transports"
            ? "day"
            : typeSlug === "activities" || typeSlug === "flights" || typeSlug === "services"
              ? "person"
              : "unit");
      const now = new Date().toISOString();

      setItems((prev) => {
        const existingIndex = prev.findIndex(
          (item) =>
            item.type === typeSlug &&
            (item.name.trim().toLowerCase() === prevKey ||
              item.name.trim().toLowerCase() === nextKey),
        );
        if (existingIndex >= 0) {
          return prev.map((item, idx) => {
            if (idx !== existingIndex) return item;
            const mergedTags =
              payload.tags && payload.tags.length > 0
                ? Array.from(new Set([...item.tags, ...payload.tags]))
                : item.tags;
            const incomingPrice =
              typeof payload.price === "number" && payload.price >= 0
                ? payload.price
                : null;
            return {
              ...item,
              name,
              city: payload.city !== undefined ? payload.city.trim() || item.city : item.city,
              price:
                options?.overwritePrice && incomingPrice !== null
                  ? incomingPrice
                  : item.price > 0
                    ? item.price
                    : (incomingPrice ?? item.price),
              tags: mergedTags,
              description: item.description || (payload.description ?? "").trim(),
              updatedAt: now,
            };
          });
        }
        return [
          {
            id: createListingId(`ml-${typeSlug}`),
            type: typeSlug,
            name,
            price: typeof payload.price === "number" && payload.price >= 0 ? payload.price : 0,
            unit,
            city: (payload.city ?? "").trim(),
            tags: (payload.tags ?? []).filter(Boolean),
            description: (payload.description ?? "").trim(),
            image: "",
            createdAt: now,
            updatedAt: now,
          },
          ...prev,
        ];
      });
    },
    [setItems, typeMap],
  );

  const removeFromInventory = useCallback(
    (typeSlug: string, name: string) => {
      const target = name.trim().toLowerCase();
      if (!target) return;
      setItems((prev) =>
        prev.filter(
          (item) => !(item.type === typeSlug && item.name.trim().toLowerCase() === target),
        ),
      );
    },
    [setItems],
  );

  return {
    items,
    setItems,
    types,
    setTypes,
    typeMap,
    getByType,
    upsertFromInventory,
    removeFromInventory,
    isLoading: itemsMeta.isLoading || typesMeta.isLoading,
    isError: itemsMeta.isError || typesMeta.isError,
  };
}

/* ========================================================================= */
/* Snapshot helpers for Quotations, Invoices & Itinerary → Quote handoff      */
/* ========================================================================= */

/** Maps a Master Listing unit to the commercial unit label used on quotes/invoices. */
export function quoteUnitForListingUnit(unit: ListingUnit): string {
  if (unit === "night") return "Night";
  if (unit === "day") return "Day";
  if (unit === "person") return "Pax";
  return "Unit";
}

/** Default Indian GST HSN/SAC code by listing type slug. */
export function defaultHsnForType(typeSlug: string): string {
  const s = typeSlug.trim().toLowerCase();
  if (s === "hotels" || /hotel|stay|resort|villa/.test(s)) return "996311";
  if (/flight|air/.test(s)) return "996425";
  if (s === "transports" || /cab|transfer|bus|car|vehicle|train/.test(s)) return "996412";
  if (/insurance/.test(s)) return "997133";
  return "998551";
}

/** Default GST % estimate by listing type slug (user can always override on the line). */
export function defaultTaxForType(typeSlug: string): number {
  const s = typeSlug.trim().toLowerCase();
  if (s === "hotels" || /hotel|stay|resort|villa/.test(s)) return 12;
  return 5;
}

/** Maps a Master Listing type slug to the Invoice `SERVICE_OPTIONS` label. */
export function defaultServiceForType(typeSlug: string): string {
  const s = typeSlug.trim().toLowerCase();
  if (s === "hotels" || /hotel|stay|resort|villa/.test(s)) return "Hotel / Stay";
  if (/flight|air/.test(s)) return "Flight";
  if (s === "transports" || /cab|transfer|bus|car|vehicle/.test(s)) return "Transfer / Cab";
  if (s === "activities" || /tour|sight|cruise|adventure/.test(s)) return "Activity / Sightseeing";
  if (s === "services" || /service/.test(s)) return "Tour Service";
  if (/visa/.test(s)) return "Visa & Documentation";
  if (/insurance/.test(s)) return "Travel Insurance";
  return "Tour Package";
}

/** Groups Master Listings by configured type definition for `<optgroup>` dropdowns. */
export function groupMasterListingsByType(
  items: MasterListing[],
  types: ListingTypeDef[],
): Array<{ type: ListingTypeDef; items: MasterListing[] }> {
  const groups: Array<{ type: ListingTypeDef; items: MasterListing[] }> = [];
  const known = new Set<string>();
  for (const type of types) {
    known.add(type.slug);
    const matching = items.filter((item) => item.type === type.slug);
    if (matching.length > 0) groups.push({ type, items: matching });
  }
  const orphans = items.filter((item) => !known.has(item.type));
  if (orphans.length > 0) {
    groups.push({
      type: {
        slug: "other",
        name: "Other",
        singular: "Item",
        unit: "unit",
        nameLabel: "Item Name",
        priceLabel: "Base Price (₹)",
      },
      items: orphans,
    });
  }
  return groups;
}

export type SnapshotQuoteItem = {
  id: number;
  desc: string;
  hsn: string;
  qty: number;
  unit: string;
  rate: number;
  discount: number;
  tax: number;
};

type ItineraryDayLike = {
  hotel?: string;
  transport?: string;
  activities?: string;
  hotelMasterId?: string | undefined;
  transportMasterId?: string | undefined;
  activityMasterId?: string | undefined;
  sightseeingMasterId?: string | undefined;
};

/**
 * Converts an itinerary's day-wise plan into grouped, snapshotted quotation line items
 * using Master Listings base rates. Future price edits in Master Listings will NOT
 * change the returned snapshot.
 *
 * Falls back to a single package line when no priced Master Listing matches exist,
 * preventing accidental ₹0 quotations for custom free-text itineraries.
 */
export function buildQuoteItemsFromItinerary(
  itn: {
    subject: string;
    duration: string;
    pax: number;
    price: number;
    days: ItineraryDayLike[];
  },
  masterItems: MasterListing[],
): SnapshotQuoteItem[] {
  const hotelMap = new Map<string, MasterListing>();
  const hotelById = new Map<string, MasterListing>();
  const transportMap = new Map<string, MasterListing>();
  const transportById = new Map<string, MasterListing>();
  const activityList: MasterListing[] = [];
  const activityById = new Map<string, MasterListing>();

  for (const item of masterItems) {
    const key = item.name.trim().toLowerCase();
    if (item.type === "hotels") {
      if (key) hotelMap.set(key, item);
      hotelById.set(item.id, item);
    } else if (item.type === "transports") {
      if (key) transportMap.set(key, item);
      transportById.set(item.id, item);
    } else if (item.type === "activities") {
      activityList.push(item);
      activityById.set(item.id, item);
    }
  }

  const hotelCounts = new Map<string, { label: string; count: number; master?: MasterListing }>();
  const transportCounts = new Map<
    string,
    { label: string; count: number; master?: MasterListing }
  >();
  const activityCounts = new Map<string, { label: string; count: number; master: MasterListing }>();

  for (const day of itn.days) {
    const hotelName = (day.hotel ?? "").trim();
    if (hotelName || day.hotelMasterId) {
      const linked = day.hotelMasterId ? hotelById.get(day.hotelMasterId) : undefined;
      const master = linked ?? hotelMap.get(hotelName.toLowerCase());
      const label = master?.name ?? hotelName;
      const key = (master?.id ?? label).toLowerCase();
      if (key) {
        const existing = hotelCounts.get(key);
        if (existing) existing.count += 1;
        else hotelCounts.set(key, { label, count: 1, ...(master ? { master } : {}) });
      }
    }

    const transportName = (day.transport ?? "").trim();
    if (transportName || day.transportMasterId) {
      const linked = day.transportMasterId ? transportById.get(day.transportMasterId) : undefined;
      const master = linked ?? transportMap.get(transportName.toLowerCase());
      const label = master?.name ?? transportName;
      const key = (master?.id ?? label).toLowerCase();
      if (key) {
        const existing = transportCounts.get(key);
        if (existing) existing.count += 1;
        else {
          transportCounts.set(key, {
            label,
            count: 1,
            ...(master ? { master } : {}),
          });
        }
      }
    }

    const actText = (day.activities ?? "").trim().toLowerCase();
    const linkedAct =
      (day.sightseeingMasterId ? activityById.get(day.sightseeingMasterId) : undefined) ??
      (day.activityMasterId ? activityById.get(day.activityMasterId) : undefined);
    let foundLinked = false;
    if (linkedAct) {
      const key = (linkedAct.id || linkedAct.name).trim().toLowerCase();
      const existing = activityCounts.get(key);
      if (existing) existing.count += 1;
      else activityCounts.set(key, { label: linkedAct.name, count: 1, master: linkedAct });
      foundLinked = true;
    }
    if (actText) {
      for (const act of activityList) {
        if (foundLinked && act.id === linkedAct?.id) continue;
        const key = act.name.trim().toLowerCase();
        if (!key || !actText.includes(key)) continue;
        const mapKey = (act.id || act.name).trim().toLowerCase();
        const existing = activityCounts.get(mapKey);
        if (existing) existing.count += 1;
        else activityCounts.set(mapKey, { label: act.name, count: 1, master: act });
      }
    }
  }

  const items: SnapshotQuoteItem[] = [];
  let nextId = 1;
  const pax = Math.max(1, Math.round(itn.pax) || 1);

  for (const entry of hotelCounts.values()) {
    if (!entry.master) continue;
    items.push({
      id: nextId++,
      desc: entry.master.city ? `Hotel — ${entry.label} (${entry.master.city})` : `Hotel — ${entry.label}`,
      hsn: defaultHsnForType("hotels"),
      qty: entry.count,
      unit: "Night",
      rate: entry.master.price,
      discount: 0,
      tax: defaultTaxForType("hotels"),
    });
  }

  for (const entry of transportCounts.values()) {
    if (!entry.master) continue;
    items.push({
      id: nextId++,
      desc: entry.master.city
        ? `Transport — ${entry.label} (${entry.master.city})`
        : `Transport — ${entry.label}`,
      hsn: defaultHsnForType("transports"),
      qty: entry.count,
      unit: "Day",
      rate: entry.master.price,
      discount: 0,
      tax: defaultTaxForType("transports"),
    });
  }

  for (const entry of activityCounts.values()) {
    items.push({
      id: nextId++,
      desc: entry.master.city
        ? `Activity — ${entry.label} (${entry.master.city})`
        : `Activity — ${entry.label}`,
      hsn: defaultHsnForType("activities"),
      qty: pax * entry.count,
      unit: "Pax",
      rate: entry.master.price,
      discount: 0,
      tax: defaultTaxForType("activities"),
    });
  }

  const snapshotSubtotal = items.reduce((sum, item) => sum + item.qty * item.rate, 0);
  if (items.length === 0 || (snapshotSubtotal === 0 && itn.price > 0)) {
    return [
      {
        id: 1,
        desc: `${itn.subject} · ${itn.duration}`,
        hsn: defaultHsnForType("package"),
        qty: 1,
        unit: "Package",
        rate: itn.price,
        discount: 0,
        tax: 5,
      },
    ];
  }

  return items;
}
