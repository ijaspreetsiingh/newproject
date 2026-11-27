/**
 * Packages & Inventory — domain types.
 *
 * This module models the full inventory a travel agency sells:
 * tour packages, per-package hotel rates, room categories, sightseeing,
 * city transport, vehicle types, flight inventory, additional services,
 * web (B2C) packages, one-day tours and group departures.
 */

export type PackageStatus = "Draft" | "Active" | "On Sale" | "Sold Out" | "Archived";
export type PackageType = "Fixed Departure" | "Group Tour" | "Custom" | "Honeymoon" | "Family" | "Luxury";
export type Season = "Peak" | "Shoulder" | "Off";
export type MealPlan = "CP" | "MAP" | "AP" | "EP";
export type Cabin = "Economy" | "Premium Economy" | "Business" | "First";
export type RateStatus = "Confirmed" | "Pending" | "Cancelled";
export type InvStatus = "Available" | "Blocked" | "Sold Out";
export type ActiveFlag = "Active" | "Inactive";
export type GroupStatus = "Open" | "Closed" | "Departed" | "Cancelled";

export const PKG_STATUSES: PackageStatus[] = ["Draft", "Active", "On Sale", "Sold Out", "Archived"];
export const PKG_TYPES: PackageType[] = ["Fixed Departure", "Group Tour", "Custom", "Honeymoon", "Family", "Luxury"];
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
  meals: string[]; // "Breakfast" | "Lunch" | "Dinner"
  activities: string[];
  hotel: string;
  transport: string;
  sightseeing: string;
};

export type CostComponent = {
  hotels: number;
  transport: number;
  sightseeing: number;
  flights: number;
  services: number;
  misc: number;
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
