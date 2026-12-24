/**
 * Packages & Inventory — domain types.
 *
 * This module models the full inventory a travel agency sells:
 * tour packages, per-package hotel rates, room categories, sightseeing,
 * city transport, vehicle types, flight inventory, additional services,
 * web (B2C) packages, one-day tours and group departures.
 */

export type PackageStatus =
  | "Draft"
  | "Review"
  | "Approved"
  | "Published"
  | "Active"
  | "On Sale"
  | "Sold Out"
  | "Archived";
export type PackageType =
  | "Fixed Departure"
  | "Group Tour"
  | "Group"
  | "Custom"
  | "FIT"
  | "Honeymoon"
  | "Family"
  | "Adventure"
  | "Luxury";
export type Season = "Peak" | "Shoulder" | "Off";
export type MealPlan = "CP" | "MAP" | "AP" | "EP";
export type Cabin = "Economy" | "Premium Economy" | "Business" | "First";
export type RateStatus = "Confirmed" | "Pending" | "Cancelled";
export type InvStatus = "Available" | "Blocked" | "Sold Out";
export type ActiveFlag = "Active" | "Inactive";
export type GroupStatus = "Open" | "Closed" | "Departed" | "Cancelled";

export const PKG_STATUSES: PackageStatus[] = [
  "Draft",
  "Review",
  "Approved",
  "Published",
  "Active",
  "On Sale",
  "Sold Out",
  "Archived",
];
export const PKG_TYPES: PackageType[] = [
  "Fixed Departure",
  "Group Tour",
  "Group",
  "Custom",
  "FIT",
  "Honeymoon",
  "Family",
  "Adventure",
  "Luxury",
];
export const SEASONS: Season[] = ["Peak", "Shoulder", "Off"];
export const MEAL_PLANS: MealPlan[] = ["CP", "MAP", "AP", "EP"];
export const MEAL_PLAN_LABEL: Record<MealPlan, string> = {
  CP: "Breakfast (CP)",
  MAP: "Breakfast + Dinner (MAP)",
  AP: "All Meals (AP)",
  EP: "Room Only (EP)",
};
export const CABINS: Cabin[] = ["Economy", "Premium Economy", "Business", "First"];

/* ----------------------------- Tour package ----------------------------- */

export type ItineraryDay = {
  id: number;
  day: number;
  title: string;
  city: string;
  description: string;
  meals: string[]; // "Breakfast" | "Lunch" | "Dinner" | "Hi-Tea"
  activities: string[];
  hotel: string;
  transport: string;
  sightseeing: string;
  /** Linked Master Listings IDs (snapshot names remain above). */
  hotelMasterId?: string | undefined;
  transportMasterId?: string | undefined;
  sightseeingMasterId?: string | undefined;
  /** Days from the fixed departure start date; defaults to day - 1. */
  dateOffset?: number;
};

export type CostComponent = {
  hotels: number;
  transport: number;
  sightseeing: number;
  flights: number;
  services: number;
  misc: number;
};

/* ----------------------- Package form sub-records ----------------------- */

export type OccupancyPricing = {
  /** Total package price for 2 adults sharing a room. */
  double: number;
  /** Total package price for 3 adults sharing a room. */
  triple: number;
  /** Total package price for 1 adult. */
  single: number;
  childWithBed: number;
  childWithBedAge: string;
  childWithoutBed: number;
  childWithoutBedAge: string;
  infant: number;
  infantAge: string;
};

export type HotelCostLine = {
  id: number;
  name: string;
  city: string;
  category: string;
  room: string;
  mealPlan: string;
  nights: number;
  /** Cost per traveller per night. */
  rate: number;
  vendor: string;
  /** Linked Master Listings hotel + room snapshot references. */
  masterId?: string | undefined;
  masterType?: string | undefined;
  roomId?: string | undefined;
};

export type TransportCostLine = {
  id: number;
  service: string;
  vehicle: string;
  route: string;
  days: number;
  /** Cost per traveller per day. */
  rate: number;
  vendor: string;
  masterId?: string | undefined;
  masterType?: string | undefined;
};

export type SightseeingCostLine = {
  id: number;
  site: string;
  /** Guide charges per traveller. */
  guide: number;
  /** Monument / activity entry fee per traveller. */
  entryFee: number;
  vendor: string;
  masterId?: string | undefined;
  masterType?: string | undefined;
};

export type ServiceCostLine = {
  id: number;
  name: string;
  vendor: string;
  /** Cost per traveller. */
  amount: number;
  masterId?: string | undefined;
  masterType?: string | undefined;
};

export type PackageAddOn = {
  id: number;
  name: string;
  price: number;
  unit: string;
  note: string;
};

export type CancellationPolicy = {
  moreThan30: string;
  between15And29: string;
  lessThan14: string;
};

export type PackageVersion = {
  version: number;
  at: string;
  by: string;
  note: string;
};

export type TourPackage = {
  id: number;
  code: string;
  name: string;
  destination: string;
  type: PackageType;
  duration: string; // e.g. "5N/6D"
  nights: number;
  days: number;
  pax: number;
  cost: number; // total cost
  price: number; // selling price per pax
  margin: number; // percentage
  markup: number; // percentage over cost
  status: PackageStatus;
  season: Season;
  startDate: string;
  endDate: string;
  validFrom: string;
  validTo: string;
  inclusions: string[];
  exclusions: string[];
  terms: string;
  hotels: string[];
  transports: string[];
  sightseeing: string[];
  costBreakdown: CostComponent;
  itinerary: ItineraryDay[];
  createdBy: string;
  featured: boolean;
  slug: string;
  notes: string;
  createdAt: string;
  updatedAt: string;

  /* ---- Extended package form (all optional for legacy rows) ---- */
  country?: string;
  city?: string;
  /** Short cover paragraph shown on the customer proposal. */
  tagline?: string;
  blackoutDates?: string[];
  adults?: number;
  children?: number;
  infants?: number;
  occupancy?: OccupancyPricing;
  hotelCosts?: HotelCostLine[];
  transportCosts?: TransportCostLine[];
  sightseeingCosts?: SightseeingCostLine[];
  flightCost?: number;
  flightMasterId?: string | undefined;
  flightLabel?: string | undefined;
  serviceCosts?: ServiceCostLine[];
  miscCost?: number;
  /** Percentage added for peak/seasonal departures; shown on proposals. */
  seasonalSurchargePct?: number;
  addOns?: PackageAddOn[];
  gstRate?: number;
  gstInclusive?: boolean;
  tcsApplicable?: boolean;
  highlights?: string[];
  heroImage?: string;
  galleryImages?: string[];
  hotelPhotos?: string[];
  cancellationPolicy?: CancellationPolicy;
  advancePct?: number;
  balanceDueDays?: number;
  supplierNotes?: string;
  permitReminders?: string;
  seasonalCaveats?: string;
  updatedBy?: string;
  versions?: PackageVersion[];
};

/* --------------------------- Package hotel rate ------------------------- */

export type RoomCategory = {
  id: number;
  name: string;
  code: string;
  maxPax: number;
  baseOccupancy: number;
  description: string;
  status: ActiveFlag;
};

export type Hotel = {
  id: number;
  name: string;
  city: string;
  category: string; // 3 Star / 4 Star / 5 Star
  status: ActiveFlag;
};

export type PackageHotelRate = {
  id: number;
  packageId: number;
  packageName: string;
  hotel: string;
  city: string;
  roomCategoryId: number;
  roomCategory: string;
  mealPlan: MealPlan;
  season: Season;
  validFrom: string;
  validTo: string;
  single: number; // SGL rate per night
  double: number; // DBL rate per night per person
  triple: number; // TRPL rate per night per person
  extraBed: number;
  childWithBed: number;
  childNoBed: number;
  nights: number;
  allocation: number; // rooms blocked
  sold: number;
  available: number;
  markup: number; // %
  status: RateStatus;
};

export type HotelAvailability = {
  id: number;
  hotel: string;
  city: string;
  date: string;
  roomCategoryId?: number;
  roomCategory: string;
  total: number;
  sold: number;
  available: number;
  rate: number;
};

/* ------------------------------ Sightseeing ---------------------------- */

export type SightseeingRate = {
  id: number;
  sightseeingId: number;
  basis: "Per Pax" | "Per Vehicle" | "Fixed";
  perPax: number;
  vehicleType: string;
  perVehicle: number;
  guide: number;
  season: Season;
  validFrom: string;
  validTo: string;
  minPax: number;
  status: ActiveFlag;
};

export type Sightseeing = {
  id: number;
  name: string;
  city: string;
  duration: string;
  category: string;
  description: string;
  status: ActiveFlag;
  rates: SightseeingRate[];
};

/* ----------------------------- City transport --------------------------- */

export type CityTransport = {
  id: number;
  city: string;
  vehicleTypeId: number;
  vehicleType: string;
  ratePerKm: number;
  minKmPerDay: number;
  driverAllowance: number;
  nightHalt: number;
  tollParking: number;
  garageToGarage: boolean;
  status: ActiveFlag;
};

export type VehicleType = {
  id: number;
  name: string;
  code: string;
  capacity: number;
  ac: "AC" | "Non-AC";
  fuelType: string;
  bags: number;
  category: string;
  status: ActiveFlag;
};

/* ----------------------------- Flight inventory ------------------------- */

export type FlightInventory = {
  id: number;
  airline: string;
  flightNo: string;
  from: string;
  to: string;
  departDate: string;
  departTime: string;
  arriveTime: string;
  cabin: Cabin;
  blocked: number;
  sold: number;
  available: number;
  fare: number;
  markup: number;
  selling: number;
  supplier: string;
  pnr: string;
  blockingValidTill: string;
  status: InvStatus;
};

export type FlightDate = {
  id: number;
  packageId: number;
  packageName: string;
  airline: string;
  flightNo: string;
  sector: string;
  departDate: string;
  seats: number;
  booked: number;
  status: ActiveFlag;
};

/* --------------------------- Additional services ------------------------ */

export type AdditionalService = {
  id: number;
  name: string;
  category: string;
  price: number;
  unit: string;
  description: string;
  status: ActiveFlag;
};

/* ------------------------------ Web packages --------------------------- */

export type WebPackage = {
  id: number;
  name: string;
  destination: string;
  duration: string;
  price: number;
  slug: string;
  summary: string;
  rating: number;
  featured: boolean;
  published: boolean;
  /** Short selling points shown in the website package popup. */
  highlights?: string[];
  /** Optional tour package whose itinerary/inclusions the popup reuses. */
  tourPackageId?: number | null;
};

/* ---------------------------- One-day packages -------------------------- */

export type OneDayPackage = {
  id: number;
  name: string;
  city: string;
  duration: string;
  price: number;
  pickupCity: string;
  inclusions: string[];
  status: ActiveFlag;
};

/* --------------------------- Group departures --------------------------- */

export type GroupDeparture = {
  id: number;
  code: string;
  name: string;
  destination: string;
  departDate: string;
  returnDate: string;
  duration: string;
  minPax: number;
  maxPax: number;
  bookedPax: number;
  pricePerPax: number;
  costPerPax: number;
  margin: number;
  status: GroupStatus;
  leader: string;
};
