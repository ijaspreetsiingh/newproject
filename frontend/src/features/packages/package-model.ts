/**
 * Package form model.
 *
 * `TourPackage` stays backward-compatible with older stored rows (many of the
 * newer fields are optional). `normalizePackage` fills every gap so the form,
 * detail view and PDF payload can rely on a complete, deeply-cloned draft.
 */
import type {
  CancellationPolicy,
  CostComponent,
  ItineraryDay,
  OccupancyPricing,
  PackageAddOn,
  PackageVersion,
  ServiceCostLine,
  SightseeingCostLine,
  TourPackage,
  TransportCostLine,
  HotelCostLine,
} from "./types";

export type PackageDraftDay = ItineraryDay & { dateOffset: number };

export type PackageDraft = Omit<TourPackage, "itinerary"> & {
  country: string;
  city: string;
  tagline: string;
  blackoutDates: string[];
  adults: number;
  children: number;
  infants: number;
  occupancy: OccupancyPricing;
  hotelCosts: HotelCostLine[];
  transportCosts: TransportCostLine[];
  sightseeingCosts: SightseeingCostLine[];
  flightCost: number;
  flightMasterId: string;
  flightLabel: string;
  serviceCosts: ServiceCostLine[];
  miscCost: number;
  seasonalSurchargePct: number;
  addOns: PackageAddOn[];
  gstRate: number;
  gstInclusive: boolean;
  tcsApplicable: boolean;
  highlights: string[];
  heroImage: string;
  galleryImages: string[];
  hotelPhotos: string[];
  cancellationPolicy: CancellationPolicy;
  advancePct: number;
  balanceDueDays: number;
  supplierNotes: string;
  permitReminders: string;
  seasonalCaveats: string;
  updatedBy: string;
  versions: PackageVersion[];
  itinerary: PackageDraftDay[];
};

export type CostingResult = {
  breakdown: CostComponent;
  total: number;
  /** Categories still using legacy `costBreakdown` because no line items exist yet. */
  legacyCategories: Array<keyof CostComponent>;
};

export const ZERO_COST: CostComponent = {
  hotels: 0,
  transport: 0,
  sightseeing: 0,
  flights: 0,
  services: 0,
  misc: 0,
};

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function safeNum(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function nonNeg(value: unknown, fallback = 0): number {
  return Math.max(0, safeNum(value, fallback));
}

function text(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : value === null || value === undefined ? fallback : String(value);
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function calcMarginPct(price: number, cost: number): number {
  if (price <= 0) return 0;
  return round1(((price - cost) / price) * 100);
}

export function calcMarkupPct(price: number, cost: number): number {
  if (cost <= 0) return 0;
  return round1(((price - cost) / cost) * 100);
}

export function durationLabel(nights: number, days: number): string {
  if (nights <= 0 && days <= 0) return "";
  return `${Math.max(0, nights)}N/${Math.max(0, days)}D`;
}

/** Next unused PKG-1xxx code, even after rows have been removed or duplicated. */
export function nextPackageCode(rows: Array<{ id: number; code?: string }>): string {
  const highest = rows.reduce((max, row) => {
    const match = /(\d+)$/.exec(row.code || "");
    return match ? Math.max(max, Number(match[1])) : max;
  }, 1000);
  const highestId = rows.reduce((max, row) => Math.max(max, Number(row.id) || 0), 0);
  return `PKG-${Math.max(highest + 1, 1000 + highestId + 1)}`;
}

export function uniqueList(...lists: string[][]): string[] {
  return Array.from(new Set(lists.flat().map((item) => item.trim()).filter(Boolean)));
}

/* ------------------------------ Line totals ----------------------------- */

export function hotelLineTotal(line: HotelCostLine): number {
  return Math.max(0, Math.round(line.nights) || 0) * Math.max(0, Number(line.rate) || 0);
}

export function transportLineTotal(line: TransportCostLine): number {
  return Math.max(0, Math.round(line.days) || 0) * Math.max(0, Number(line.rate) || 0);
}

export function sightseeingLineTotal(line: SightseeingCostLine): number {
  return Math.max(0, Number(line.guide) || 0) + Math.max(0, Number(line.entryFee) || 0);
}

export function serviceLineTotal(line: ServiceCostLine): number {
  return Math.max(0, Number(line.amount) || 0);
}

function sumList<T>(items: T[], pick: (item: T) => number): number {
  return items.reduce((sum, item) => sum + Math.max(0, pick(item) || 0), 0);
}

/**
 * Supplier-wise costing. When a category has no line items yet, the legacy
 * `costBreakdown` value for that category is kept so old packages do not
 * suddenly look cost-free.
 */
export function computeCosting(draft: {
  hotelCosts: HotelCostLine[];
  transportCosts: TransportCostLine[];
  sightseeingCosts: SightseeingCostLine[];
  flightCost: number;
  serviceCosts: ServiceCostLine[];
  miscCost: number;
  costBreakdown: CostComponent;
}): CostingResult {
  const legacy = draft.costBreakdown ?? ZERO_COST;
  const legacyCategories: Array<keyof CostComponent> = [];

  const hotels = draft.hotelCosts.length
    ? sumList(draft.hotelCosts, hotelLineTotal)
    : nonNeg(legacy.hotels);
  if (!draft.hotelCosts.length && nonNeg(legacy.hotels) > 0) legacyCategories.push("hotels");

  const transport = draft.transportCosts.length
    ? sumList(draft.transportCosts, transportLineTotal)
    : nonNeg(legacy.transport);
  if (!draft.transportCosts.length && nonNeg(legacy.transport) > 0) legacyCategories.push("transport");

  const sightseeing = draft.sightseeingCosts.length
    ? sumList(draft.sightseeingCosts, sightseeingLineTotal)
    : nonNeg(legacy.sightseeing);
  if (!draft.sightseeingCosts.length && nonNeg(legacy.sightseeing) > 0) legacyCategories.push("sightseeing");

  const services = draft.serviceCosts.length
    ? sumList(draft.serviceCosts, serviceLineTotal)
    : nonNeg(legacy.services);
  if (!draft.serviceCosts.length && nonNeg(legacy.services) > 0) legacyCategories.push("services");

  const flights = nonNeg(draft.flightCost);
  const misc = nonNeg(draft.miscCost);

  const breakdown: CostComponent = { hotels, transport, sightseeing, flights, services, misc };
  const total = hotels + transport + sightseeing + flights + services + misc;
  return { breakdown, total, legacyCategories };
}

/* ------------------------------- Factories ------------------------------ */

function emptyOccupancy(): OccupancyPricing {
  return {
    double: 0,
    triple: 0,
    single: 0,
    childWithBed: 0,
    childWithBedAge: "",
    childWithoutBed: 0,
    childWithoutBedAge: "",
    infant: 0,
    infantAge: "",
  };
}

function emptyCancellation(): CancellationPolicy {
  return {
    moreThan30: "30% of package cost",
    between15And29: "50% of package cost",
    lessThan14: "100% of package cost (non-refundable)",
  };
}

/** Common inclusions every package starts with; edit or remove as needed. */
const DEFAULT_INCLUSIONS = [
  "Hotel stay",
  "Daily breakfast",
  "Airport transfers",
  "Private AC vehicle",
  "Sightseeing",
];

/** Common exclusions shown on almost every quote. */
const DEFAULT_EXCLUSIONS = [
  "Airfare / train fare",
  "Lunch",
  "Personal expenses",
  "Optional tours",
];

/** Standard terms printed on the customer proposal. */
const DEFAULT_TERMS =
  "Rates are valid for the travel dates mentioned and subject to availability at the time of confirmation. Standard hotel check-in is 2:00 PM and check-out is 11:00 AM. Valid government photo ID is required for all travellers. Any increase in government taxes or supplier rates will be charged additionally.";

export function emptyPackage(createdBy = ""): PackageDraft {
  const now = new Date().toISOString();
  const today = todayISO();
  return {
    id: 0,
    code: "",
    name: "",
    destination: "",
    country: "",
    city: "",
    tagline: "",
    type: "Custom",
    duration: "2N/3D",
    nights: 2,
    days: 3,
    pax: 2,
    adults: 2,
    children: 0,
    infants: 0,
    cost: 0,
    price: 0,
    margin: 0,
    markup: 0,
    status: "Draft",
    season: "Peak",
    startDate: "",
    endDate: "",
    validFrom: "",
    validTo: "",
    blackoutDates: [],
    inclusions: [...DEFAULT_INCLUSIONS],
    exclusions: [...DEFAULT_EXCLUSIONS],
    terms: DEFAULT_TERMS,
    hotels: [],
    transports: [],
    sightseeing: [],
    costBreakdown: { ...ZERO_COST },
    occupancy: emptyOccupancy(),
    hotelCosts: [],
    transportCosts: [],
    sightseeingCosts: [],
    flightCost: 0,
    flightMasterId: "",
    flightLabel: "",
    serviceCosts: [],
    miscCost: 0,
    seasonalSurchargePct: 0,
    addOns: [],
    gstRate: 5,
    gstInclusive: false,
    tcsApplicable: false,
    highlights: [],
    heroImage: "",
    galleryImages: [],
    hotelPhotos: [],
    cancellationPolicy: emptyCancellation(),
    advancePct: 30,
    balanceDueDays: 7,
    supplierNotes: "",
    permitReminders: "",
    seasonalCaveats: "",
    itinerary: [],
    createdBy,
    updatedBy: createdBy,
    featured: false,
    slug: "",
    notes: "",
    createdAt: today,
    updatedAt: today,
    versions: [{ version: 1, at: now, by: createdBy, note: "Package created" }],
  };
}

/* ------------------------------ Normalizing ----------------------------- */

export function normalizePackage(pkg: TourPackage): PackageDraft {
  const cb = pkg.costBreakdown ?? { ...ZERO_COST };
  const normalizedCb: CostComponent = {
    hotels: nonNeg(cb.hotels),
    transport: nonNeg(cb.transport),
    sightseeing: nonNeg(cb.sightseeing),
    flights: nonNeg(cb.flights),
    services: nonNeg(cb.services),
    misc: nonNeg(cb.misc),
  };

  const createdAt = text(pkg.createdAt) || todayISO();
  const updatedAt = text(pkg.updatedAt) || createdAt;
  const createdBy = text(pkg.createdBy);
  const updatedBy = text(pkg.updatedBy) || createdBy;

  const rawVersions = Array.isArray(pkg.versions) ? pkg.versions : [];
  const versions: PackageVersion[] = rawVersions
    .map((entry, index) => ({
      version: Math.max(0, Math.round(safeNum(entry?.version, index + 1))),
      at: text(entry?.at) || createdAt,
      by: text(entry?.by),
      note: text(entry?.note),
    }))
    .filter((entry) => entry.version > 0);
  if (!versions.length) {
    versions.push({ version: 1, at: createdAt, by: createdBy, note: "Package created" });
  }

  const rawItinerary = Array.isArray(pkg.itinerary) ? pkg.itinerary : [];
  const itinerary: PackageDraftDay[] = rawItinerary.map((day, index) => ({
    id: Math.round(safeNum(day?.id, index + 1)) || index + 1,
    day: Math.round(safeNum(day?.day, index + 1)) || index + 1,
    title: text(day?.title),
    city: text(day?.city),
    description: text(day?.description),
    meals: Array.isArray(day?.meals) ? day.meals.map((m) => text(m)).filter(Boolean) : [],
    activities: Array.isArray(day?.activities) ? day.activities.map((a) => text(a)).filter(Boolean) : [],
    hotel: text(day?.hotel),
    transport: text(day?.transport),
    sightseeing: text(day?.sightseeing),
    hotelMasterId: text(day?.hotelMasterId) || undefined,
    transportMasterId: text(day?.transportMasterId) || undefined,
    sightseeingMasterId: text(day?.sightseeingMasterId) || undefined,
    dateOffset:
      day?.dateOffset === undefined || !Number.isFinite(Number(day.dateOffset))
        ? index
        : Math.max(0, Math.round(Number(day.dateOffset))),
  }));

  const legacyAdults =
    pkg.adults !== undefined && pkg.adults !== null
      ? Math.max(0, Math.round(nonNeg(pkg.adults)))
      : Math.max(1, Math.round(nonNeg(pkg.pax, 2)) || 2);
  const adults = Math.max(1, legacyAdults);
  const children = Math.max(0, Math.round(nonNeg(pkg.children)));
  const infants = Math.max(0, Math.round(nonNeg(pkg.infants)));
  const pax = Math.max(1, adults + children + infants);

  const occ = pkg.occupancy;
  const occupancy: OccupancyPricing = {
    double: nonNeg(occ?.double),
    triple: nonNeg(occ?.triple),
    single: nonNeg(occ?.single),
    childWithBed: nonNeg(occ?.childWithBed),
    childWithBedAge: text(occ?.childWithBedAge),
    childWithoutBed: nonNeg(occ?.childWithoutBed),
    childWithoutBedAge: text(occ?.childWithoutBedAge),
    infant: nonNeg(occ?.infant),
    infantAge: text(occ?.infantAge),
  };

  const hotelCosts: HotelCostLine[] = (Array.isArray(pkg.hotelCosts) ? pkg.hotelCosts : []).map(
    (line, index) => ({
      id: Math.round(safeNum(line?.id, index + 1)) || index + 1,
      name: text(line?.name),
      city: text(line?.city),
      category: text(line?.category),
      room: text(line?.room),
      mealPlan: text(line?.mealPlan),
      nights: Math.max(0, Math.round(nonNeg(line?.nights))),
      rate: nonNeg(line?.rate),
      vendor: text(line?.vendor),
      masterId: text(line?.masterId) || undefined,
      masterType: text(line?.masterType) || undefined,
      roomId: text(line?.roomId) || undefined,
    }),
  );

  const transportCosts: TransportCostLine[] = (
    Array.isArray(pkg.transportCosts) ? pkg.transportCosts : []
  ).map((line, index) => ({
    id: Math.round(safeNum(line?.id, index + 1)) || index + 1,
    service: text(line?.service),
    vehicle: text(line?.vehicle),
    route: text(line?.route),
    days: Math.max(0, Math.round(nonNeg(line?.days))),
    rate: nonNeg(line?.rate),
    vendor: text(line?.vendor),
    masterId: text(line?.masterId) || undefined,
    masterType: text(line?.masterType) || undefined,
  }));

  const sightseeingCosts: SightseeingCostLine[] = (
    Array.isArray(pkg.sightseeingCosts) ? pkg.sightseeingCosts : []
  ).map((line, index) => ({
    id: Math.round(safeNum(line?.id, index + 1)) || index + 1,
    site: text(line?.site),
    guide: nonNeg(line?.guide),
    entryFee: nonNeg(line?.entryFee),
    vendor: text(line?.vendor),
    masterId: text(line?.masterId) || undefined,
    masterType: text(line?.masterType) || undefined,
  }));

  const serviceCosts: ServiceCostLine[] = (Array.isArray(pkg.serviceCosts) ? pkg.serviceCosts : []).map(
    (line, index) => ({
      id: Math.round(safeNum(line?.id, index + 1)) || index + 1,
      name: text(line?.name),
      vendor: text(line?.vendor),
      amount: nonNeg(line?.amount),
      masterId: text(line?.masterId) || undefined,
      masterType: text(line?.masterType) || undefined,
    }),
  );

  const addOns: PackageAddOn[] = (Array.isArray(pkg.addOns) ? pkg.addOns : []).map((line, index) => ({
    id: Math.round(safeNum(line?.id, index + 1)) || index + 1,
    name: text(line?.name),
    price: nonNeg(line?.price),
    unit: text(line?.unit),
    note: text(line?.note),
  }));

  const cancel = pkg.cancellationPolicy;
  const cancellationPolicy: CancellationPolicy = {
    moreThan30: text(cancel?.moreThan30),
    between15And29: text(cancel?.between15And29),
    lessThan14: text(cancel?.lessThan14),
  };

  return {
    ...pkg,
    id: Number(pkg.id) || 0,
    code: text(pkg.code),
    name: text(pkg.name),
    destination: text(pkg.destination),
    country: text(pkg.country),
    city: text(pkg.city),
    tagline: text(pkg.tagline),
    type: pkg.type || "Custom",
    duration: text(pkg.duration) || durationLabel(nonNeg(pkg.nights), Math.max(1, nonNeg(pkg.days, 1))),
    nights: Math.max(0, Math.round(nonNeg(pkg.nights))),
    days: Math.max(1, Math.round(nonNeg(pkg.days, 1)) || 1),
    pax,
    adults,
    children,
    infants,
    cost: nonNeg(pkg.cost),
    price: nonNeg(pkg.price),
    margin: safeNum(pkg.margin),
    markup: safeNum(pkg.markup),
    status: pkg.status || "Draft",
    season: pkg.season || "Peak",
    startDate: text(pkg.startDate),
    endDate: text(pkg.endDate),
    validFrom: text(pkg.validFrom),
    validTo: text(pkg.validTo),
    blackoutDates: Array.isArray(pkg.blackoutDates)
      ? pkg.blackoutDates.map((item) => text(item)).filter(Boolean)
      : [],
    inclusions: Array.isArray(pkg.inclusions) ? pkg.inclusions.map((item) => text(item)) : [],
    exclusions: Array.isArray(pkg.exclusions) ? pkg.exclusions.map((item) => text(item)) : [],
    terms: text(pkg.terms),
    hotels: Array.isArray(pkg.hotels) ? pkg.hotels.map((item) => text(item)) : [],
    transports: Array.isArray(pkg.transports) ? pkg.transports.map((item) => text(item)) : [],
    sightseeing: Array.isArray(pkg.sightseeing) ? pkg.sightseeing.map((item) => text(item)) : [],
    costBreakdown: normalizedCb,
    occupancy,
    hotelCosts,
    transportCosts,
    sightseeingCosts,
    flightCost:
      pkg.flightCost !== undefined && pkg.flightCost !== null
        ? nonNeg(pkg.flightCost)
        : normalizedCb.flights,
    flightMasterId: text(pkg.flightMasterId),
    flightLabel: text(pkg.flightLabel),
    serviceCosts,
    miscCost:
      pkg.miscCost !== undefined && pkg.miscCost !== null ? nonNeg(pkg.miscCost) : normalizedCb.misc,
    seasonalSurchargePct: nonNeg(pkg.seasonalSurchargePct),
    addOns,
    gstRate: pkg.gstRate !== undefined && pkg.gstRate !== null ? nonNeg(pkg.gstRate) : 5,
    gstInclusive: Boolean(pkg.gstInclusive),
    tcsApplicable: Boolean(pkg.tcsApplicable),
    highlights: Array.isArray(pkg.highlights) ? pkg.highlights.map((item) => text(item)) : [],
    heroImage: text(pkg.heroImage),
    galleryImages: Array.isArray(pkg.galleryImages)
      ? pkg.galleryImages.map((item) => text(item)).filter(Boolean)
      : [],
    hotelPhotos: Array.isArray(pkg.hotelPhotos)
      ? pkg.hotelPhotos.map((item) => text(item)).filter(Boolean)
      : [],
    cancellationPolicy,
    advancePct: pkg.advancePct !== undefined && pkg.advancePct !== null ? nonNeg(pkg.advancePct) : 30,
    balanceDueDays:
      pkg.balanceDueDays !== undefined && pkg.balanceDueDays !== null
        ? Math.round(nonNeg(pkg.balanceDueDays))
        : 7,
    supplierNotes: pkg.supplierNotes !== undefined ? text(pkg.supplierNotes) : text(pkg.notes),
    permitReminders: text(pkg.permitReminders),
    seasonalCaveats: text(pkg.seasonalCaveats),
    itinerary,
    createdBy,
    updatedBy,
    featured: Boolean(pkg.featured),
    slug: text(pkg.slug),
    notes: text(pkg.notes),
    createdAt,
    updatedAt,
    versions,
  };
}

/* ------------------------------- Finalizing ----------------------------- */

/**
 * Cleans blank line items, trims strings, recomputes totals/margin/markup and
 * keeps the legacy flat fields (`costBreakdown`, `hotels`, `notes`, `pax`) in
 * sync so quotations, bookings and invoices keep working unchanged.
 */
export function finalizePackageDraft(draft: PackageDraft): PackageDraft {
  const nights = Math.max(0, Math.round(nonNeg(draft.nights)));
  const days = Math.max(1, Math.round(nonNeg(draft.days, 1)) || 1);
  const adults = Math.max(1, Math.round(nonNeg(draft.adults, 2)) || 1);
  const children = Math.max(0, Math.round(nonNeg(draft.children)));
  const infants = Math.max(0, Math.round(nonNeg(draft.infants)));
  const pax = Math.max(1, adults + children + infants);

  const hotelCosts = draft.hotelCosts
    .filter((line) => line.name.trim() || line.vendor.trim() || line.room.trim() || nonNeg(line.rate) > 0)
    .map((line, index) => ({
      id: index + 1,
      name: line.name.trim() || "Hotel",
      city: line.city.trim(),
      category: line.category.trim(),
      room: line.room.trim(),
      mealPlan: line.mealPlan.trim(),
      nights: Math.max(0, Math.round(nonNeg(line.nights))),
      rate: nonNeg(line.rate),
      vendor: line.vendor.trim(),
      ...(line.masterId ? { masterId: line.masterId } : {}),
      ...(line.masterType ? { masterType: line.masterType } : {}),
      ...(line.roomId ? { roomId: line.roomId } : {}),
    }));

  const transportCosts = draft.transportCosts
    .filter(
      (line) =>
        line.vehicle.trim() ||
        line.route.trim() ||
        line.service.trim() ||
        line.vendor.trim() ||
        nonNeg(line.rate) > 0,
    )
    .map((line, index) => ({
      id: index + 1,
      service: line.service.trim(),
      vehicle: line.vehicle.trim() || "Vehicle",
      route: line.route.trim(),
      days: Math.max(0, Math.round(nonNeg(line.days))),
      rate: nonNeg(line.rate),
      vendor: line.vendor.trim(),
      ...(line.masterId ? { masterId: line.masterId } : {}),
      ...(line.masterType ? { masterType: line.masterType } : {}),
    }));

  const sightseeingCosts = draft.sightseeingCosts
    .filter(
      (line) =>
        line.site.trim() || line.vendor.trim() || nonNeg(line.guide) > 0 || nonNeg(line.entryFee) > 0,
    )
    .map((line, index) => ({
      id: index + 1,
      site: line.site.trim() || "Sightseeing",
      guide: nonNeg(line.guide),
      entryFee: nonNeg(line.entryFee),
      vendor: line.vendor.trim(),
      ...(line.masterId ? { masterId: line.masterId } : {}),
      ...(line.masterType ? { masterType: line.masterType } : {}),
    }));

  const serviceCosts = draft.serviceCosts
    .filter((line) => line.name.trim() || line.vendor.trim() || nonNeg(line.amount) > 0)
    .map((line, index) => ({
      id: index + 1,
      name: line.name.trim() || "Service",
      vendor: line.vendor.trim(),
      amount: nonNeg(line.amount),
      ...(line.masterId ? { masterId: line.masterId } : {}),
      ...(line.masterType ? { masterType: line.masterType } : {}),
    }));

  const addOns = draft.addOns
    .filter((addOn) => addOn.name.trim() || nonNeg(addOn.price) > 0 || addOn.note.trim())
    .map((addOn, index) => ({
      id: index + 1,
      name: addOn.name.trim() || "Add-on",
      price: nonNeg(addOn.price),
      unit: addOn.unit.trim(),
      note: addOn.note.trim(),
    }));

  const itinerary: PackageDraftDay[] = draft.itinerary.map((day, index) => ({
    id: index + 1,
    day: index + 1,
    title: day.title.trim(),
    city: day.city.trim(),
    description: day.description.trim(),
    meals: day.meals.map((meal) => meal.trim()).filter(Boolean),
    activities: day.activities.map((activity) => activity.trim()).filter(Boolean),
    hotel: day.hotel.trim(),
    transport: day.transport.trim(),
    sightseeing: day.sightseeing.trim(),
    ...(day.hotelMasterId ? { hotelMasterId: day.hotelMasterId } : {}),
    ...(day.transportMasterId ? { transportMasterId: day.transportMasterId } : {}),
    ...(day.sightseeingMasterId ? { sightseeingMasterId: day.sightseeingMasterId } : {}),
    dateOffset: Math.max(0, Math.round(nonNeg(day.dateOffset, index))),
  }));

  const occupancy: OccupancyPricing = {
    double: nonNeg(draft.occupancy.double),
    triple: nonNeg(draft.occupancy.triple),
    single: nonNeg(draft.occupancy.single),
    childWithBed: nonNeg(draft.occupancy.childWithBed),
    childWithBedAge: draft.occupancy.childWithBedAge.trim(),
    childWithoutBed: nonNeg(draft.occupancy.childWithoutBed),
    childWithoutBedAge: draft.occupancy.childWithoutBedAge.trim(),
    infant: nonNeg(draft.occupancy.infant),
    infantAge: draft.occupancy.infantAge.trim(),
  };

  const flightCost = nonNeg(draft.flightCost);
  const miscCost = nonNeg(draft.miscCost);
  const costing = computeCosting({
    hotelCosts,
    transportCosts,
    sightseeingCosts,
    flightCost,
    serviceCosts,
    miscCost,
    costBreakdown: draft.costBreakdown ?? ZERO_COST,
  });

  const price = nonNeg(draft.price);
  const cost = costing.total;

  const hotels = uniqueList(hotelCosts.map((line) => line.name), itinerary.map((day) => day.hotel));
  const transports = uniqueList(
    transportCosts.map((line) => line.vehicle || line.service),
    itinerary.map((day) => day.transport),
  );
  const sightseeing = uniqueList(
    sightseeingCosts.map((line) => line.site),
    itinerary.map((day) => day.sightseeing),
  );

  const supplierNotes = draft.supplierNotes.trim();
  const permitReminders = draft.permitReminders.trim();
  const seasonalCaveats = draft.seasonalCaveats.trim();
  const combinedNotes = [
    supplierNotes ? `Supplier notes: ${supplierNotes}` : "",
    permitReminders ? `Permit reminders: ${permitReminders}` : "",
    seasonalCaveats ? `Seasonal caveats: ${seasonalCaveats}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  return {
    ...draft,
    name: draft.name.trim(),
    code: draft.code.trim(),
    destination: draft.destination.trim(),
    country: draft.country.trim(),
    city: draft.city.trim(),
    tagline: draft.tagline.trim(),
    nights,
    days,
    duration: durationLabel(nights, days) || draft.duration.trim(),
    adults,
    children,
    infants,
    pax,
    price,
    cost,
    margin: calcMarginPct(price, cost),
    markup: calcMarkupPct(price, cost),
    startDate: draft.startDate,
    endDate: draft.endDate,
    validFrom: draft.validFrom,
    validTo: draft.validTo,
    blackoutDates: draft.blackoutDates.map((item) => item.trim()).filter(Boolean),
    inclusions: uniqueList(draft.inclusions),
    exclusions: uniqueList(draft.exclusions),
    highlights: uniqueList(draft.highlights),
    terms: draft.terms.trim(),
    costBreakdown: costing.breakdown,
    occupancy,
    hotelCosts,
    transportCosts,
    sightseeingCosts,
    flightCost,
    flightMasterId: draft.flightMasterId.trim(),
    flightLabel: draft.flightLabel.trim(),
    serviceCosts,
    miscCost,
    addOns,
    seasonalSurchargePct: nonNeg(draft.seasonalSurchargePct),
    gstRate: Math.min(100, nonNeg(draft.gstRate)),
    gstInclusive: Boolean(draft.gstInclusive),
    tcsApplicable: Boolean(draft.tcsApplicable),
    hotels: hotels.length ? hotels : draft.hotels,
    transports: transports.length ? transports : draft.transports,
    sightseeing: sightseeing.length ? sightseeing : draft.sightseeing,
    heroImage: draft.heroImage.trim(),
    galleryImages: uniqueList(draft.galleryImages),
    hotelPhotos: uniqueList(draft.hotelPhotos),
    cancellationPolicy: {
      moreThan30: draft.cancellationPolicy.moreThan30.trim(),
      between15And29: draft.cancellationPolicy.between15And29.trim(),
      lessThan14: draft.cancellationPolicy.lessThan14.trim(),
    },
    advancePct: Math.min(100, Math.max(0, nonNeg(draft.advancePct))),
    balanceDueDays: Math.max(0, Math.round(nonNeg(draft.balanceDueDays))),
    supplierNotes,
    permitReminders,
    seasonalCaveats,
    notes: combinedNotes || draft.notes.trim(),
    itinerary,
  };
}

/** True when a package has any structured costing line (new form data). */
export function hasStructuredCosting(draft: PackageDraft): boolean {
  return (
    draft.hotelCosts.length > 0 ||
    draft.transportCosts.length > 0 ||
    draft.sightseeingCosts.length > 0 ||
    draft.serviceCosts.length > 0 ||
    draft.flightCost > 0 ||
    draft.miscCost > 0
  );
}
