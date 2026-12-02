/**
 * Packages & Inventory — seed data.
 * Realistic Indian travel-agency inventory used to exercise every tab.
 */
import { DESTS, STAFF, demoOnly } from "@/lib/crm-data";

// Re-export all domain types so consumers can import types + data from one place.
export type {
  TourPackage, PackageHotelRate, RoomCategory, Hotel, HotelAvailability,
  Sightseeing, SightseeingRate, CityTransport, VehicleType,
  FlightInventory, FlightDate, AdditionalService, WebPackage,
  OneDayPackage, GroupDeparture, ItineraryDay,
  PackageStatus, PackageType, Season, MealPlan, Cabin, RateStatus, InvStatus, ActiveFlag, GroupStatus,
  CostComponent,
} from "./types";
export { PKG_STATUSES, PKG_TYPES, SEASONS, MEAL_PLANS, MEAL_PLAN_LABEL, CABINS } from "./types";
export { DESTS, STAFF };

import type {
  TourPackage, PackageHotelRate, RoomCategory, Hotel, HotelAvailability,
  Sightseeing, CityTransport, VehicleType,
  FlightInventory, FlightDate, AdditionalService, WebPackage,
  OneDayPackage, GroupDeparture, ItineraryDay,
} from "./types";

/* ----------------------------- Room categories -------------------------- */
export const ROOM_CATEGORIES: RoomCategory[] = [
  { id: 1, name: "Standard", code: "STD", maxPax: 3, baseOccupancy: 2, description: "Basic room, no frills", status: "Active" },
  { id: 2, name: "Deluxe", code: "DLX", maxPax: 3, baseOccupancy: 2, description: "Upgraded amenities, larger space", status: "Active" },
  { id: 3, name: "Premium Deluxe", code: "PDL", maxPax: 3, baseOccupancy: 2, description: "Premium bedding, balcony", status: "Active" },
  { id: 4, name: "Suite", code: "STE", maxPax: 4, baseOccupancy: 2, description: "Separate living area", status: "Active" },
  { id: 5, name: "Family Room", code: "FAM", maxPax: 4, baseOccupancy: 3, description: "Two double beds", status: "Active" },
  { id: 6, name: "Honeymoon Suite", code: "HNY", maxPax: 2, baseOccupancy: 2, description: "Decor, candlelight dinner", status: "Active" },
  { id: 7, name: "Dormitory", code: "DOR", maxPax: 8, baseOccupancy: 6, description: "Shared, group budget", status: "Inactive" },
];

/* -------------------------------- Hotels -------------------------------- */
const SEED_HOTELS: Hotel[] = [
  { id: 1, name: "Snow Valley Resort", city: "Manali", category: "4 Star", status: "Active" },
  { id: 2, name: "Apple Country Resort", city: "Manali", category: "5 Star", status: "Active" },
  { id: 3, name: "Goa Grand Resort", city: "Goa", category: "5 Star", status: "Active" },
  { id: 4, name: "Taj Cidade de Goa", city: "Goa", category: "5 Star", status: "Active" },
  { id: 5, name: "Kashmir Palace", city: "Srinagar", category: "4 Star", status: "Active" },
  { id: 6, name: "The Lalit Grand Palace", city: "Srinagar", category: "5 Star", status: "Active" },
  { id: 7, name: "Dubai Grand", city: "Dubai", category: "5 Star", status: "Active" },
  { id: 8, name: "Atlantis The Palm", city: "Dubai", category: "5 Star", status: "Active" },
  { id: 9, name: "Kerala Houseboat", city: "Alleppey", category: "Boutique", status: "Active" },
  { id: 10, name: "Tea County Munnar", city: "Munnar", category: "4 Star", status: "Active" },
];

/* Demo fixture only: empty in a real workspace. */
export const HOTELS: Hotel[] = demoOnly(SEED_HOTELS);

/* --------------------------- Itinerary helpers -------------------------- */
function itin(pkgName: string, destination: string, nights: number): ItineraryDay[] {
  const days: ItineraryDay[] = [];
  for (let d = 1; d <= nights + 1; d++) {
    days.push({
      id: d,
      day: d,
      title: d === 1 ? `Arrival in ${destination}` : d === nights + 1 ? `Departure from ${destination}` : `${destination} — Day ${d - 1}`,
      city: destination,
      description: d === 1
        ? `Arrive at ${destination}, check-in to hotel, evening at leisure. Welcome drink on arrival.`
        : d === nights + 1
          ? `Check-out after breakfast, transfer to airport/railway station for onward journey.`
          : `Breakfast, ${destination} sightseeing tour, return to hotel. Dinner at hotel.`,
      meals: d === nights + 1 ? ["Breakfast"] : ["Breakfast", "Dinner"],
      activities: d === 1 ? ["Check-in", "Welcome drink", "Evening leisure"] : d === nights + 1 ? ["Check-out", "Transfer"] : [`${destination} local sightseeing`],
      hotel: d <= nights ? "Snow Valley Resort" : "",
      transport: "Innova Crysta",
      sightseeing: d > 1 && d <= nights ? "Local attractions" : "",
    });
  }
  return days;
}

/* ------------------------------ Tour packages --------------------------- */
const SEED_TOUR_PACKAGES: TourPackage[] = [
  {
    id: 1, code: "PKG-1001", name: "Manali Snow Escape 5N/6D", destination: "Manali", type: "Fixed Departure",
    duration: "5N/6D", nights: 5, days: 6, pax: 2, cost: 24000, price: 32000, margin: 25, markup: 33.3,
    status: "Active", season: "Peak", startDate: "2026-12-10", endDate: "2026-12-16", validFrom: "2026-12-01", validTo: "2027-02-28",
    inclusions: ["5 nights hotel stay", "Daily breakfast & dinner", "All transfers in Innova", "Sightseeing as per itinerary", "Welcome drink"],
    exclusions: ["Air/train fare", "Lunch", "Personal expenses", "Adventure activities", "Travel insurance"],
    terms: "50% advance at booking, balance 7 days before departure. Cancellation: 30% before 7 days, 100% within 7 days.",
    hotels: ["Snow Valley Resort"], transports: ["Innova Crysta"], sightseeing: ["Solang Valley", "Rohtang Pass", "Manali local"],
    costBreakdown: { hotels: 15000, transport: 5000, sightseeing: 2500, flights: 0, services: 1000, misc: 500 },
    itinerary: itin("Manali Snow Escape", "Manali", 5),
    createdBy: "BD Admin 3", featured: true, slug: "manali-snow-escape", notes: "Peak season package. Rohtang permit needed.",
    createdAt: "2026-09-01", updatedAt: "2026-11-15",
  },
  {
    id: 2, code: "PKG-1002", name: "Goa Beach Honeymoon 4N/5D", destination: "Goa", type: "Honeymoon",
    duration: "4N/5D", nights: 4, days: 5, pax: 2, cost: 33000, price: 45000, margin: 26.7, markup: 36.4,
    status: "On Sale", season: "Peak", startDate: "2026-12-20", endDate: "2026-12-25", validFrom: "2026-10-01", validTo: "2027-01-31",
    inclusions: ["4 nights beach resort", "Breakfast & dinner", "Airport transfers", "Candlelight dinner", "North & South Goa tour"],
    exclusions: ["Flights", "Water sports", "Beverages", "Personal expenses"],
    terms: "Honeymoon complimentary cake & decoration. 25% advance to confirm. Cancellation 7 days prior: 50% refund.",
    hotels: ["Goa Grand Resort"], transports: ["Sedan"], sightseeing: ["North Goa tour", "South Goa tour", "Mandovi cruise"],
    costBreakdown: { hotels: 22000, transport: 4000, sightseeing: 3500, flights: 0, services: 2500, misc: 1000 },
    itinerary: itin("Goa Honeymoon", "Goa", 4),
    createdBy: "Rahul Sharma", featured: true, slug: "goa-beach-honeymoon", notes: "Honeymoon special. Decor on request.",
    createdAt: "2026-09-10", updatedAt: "2026-11-18",
  },
  {
    id: 3, code: "PKG-1003", name: "Kashmir Winter Group 6N/7D", destination: "Kashmir", type: "Group Tour",
    duration: "6N/7D", nights: 6, days: 7, pax: 15, cost: 21000, price: 28000, margin: 25, markup: 33.3,
    status: "Active", season: "Peak", startDate: "2027-01-05", endDate: "2027-01-12", validFrom: "2026-12-15", validTo: "2027-02-15",
    inclusions: ["6 nights hotel", "All meals", "Transfers in Tempo Traveller", "Gulmarg, Pahalgam, Sonamarg", "Shikara ride"],
    exclusions: ["Flights", "Gondola ride", "Personal expenses", "Laundry"],
    terms: "Minimum 10 pax to operate. Group discount above 12 pax. 50% advance to block dates.",
    hotels: ["Kashmir Palace"], transports: ["Tempo Traveller"], sightseeing: ["Gulmarg", "Pahalgam", "Sonamarg"],
    costBreakdown: { hotels: 12000, transport: 6000, sightseeing: 2000, flights: 0, services: 500, misc: 500 },
    itinerary: itin("Kashmir Group", "Srinagar", 6),
    createdBy: "Priya Verma", featured: false, slug: "kashmir-winter-group", notes: "Group of 15 minimum. Houseboat 1 night.",
    createdAt: "2026-10-01", updatedAt: "2026-11-12",
  },
  {
    id: 4, code: "PKG-1004", name: "Dubai Luxury 5N/6D", destination: "Dubai", type: "Luxury",
    duration: "5N/6D", nights: 5, days: 6, pax: 4, cost: 72000, price: 95000, margin: 24.2, markup: 31.9,
    status: "Draft", season: "Shoulder", startDate: "2027-02-01", endDate: "2027-02-07", validFrom: "2027-01-10", validTo: "2027-03-31",
    inclusions: ["5 nights 5-star hotel", "Daily breakfast", "Luxury SUV transfers", "Desert safari with BBQ", "Burj Khalifa tickets", "City tour"],
    exclusions: ["Visa fees", "Flights", "Travel insurance", "Lunch & dinner", "Optional tours"],
    terms: "Visa assistance extra (₹2,500). USD rates subject to fluctuation. 40% advance to confirm foreign package.",
    hotels: ["Dubai Grand"], transports: ["Luxury SUV"], sightseeing: ["Burj Khalifa", "Desert Safari", "Dubai City Tour"],
    costBreakdown: { hotels: 45000, transport: 12000, sightseeing: 8000, flights: 0, services: 4000, misc: 3000 },
    itinerary: itin("Dubai Luxury", "Dubai", 5),
    createdBy: "Amit Kumar", featured: false, slug: "dubai-luxury", notes: "Visa extra. USD pricing on request.",
    createdAt: "2026-10-20", updatedAt: "2026-11-05",
  },
  {
    id: 5, code: "PKG-1005", name: "Kerala Backwaters 4N/5D", destination: "Kerala", type: "Family",
    duration: "4N/5D", nights: 4, days: 5, pax: 4, cost: 29000, price: 38000, margin: 23.7, markup: 31,
    status: "Active", season: "Shoulder", startDate: "2026-12-15", endDate: "2026-12-20", validFrom: "2026-09-01", validTo: "2027-03-31",
    inclusions: ["1 night houseboat", "3 nights hotel", "Breakfast & dinner", "Munnar + Alleppey tour", "All transfers"],
    exclusions: ["Flights", "Lunch", "Ayurveda spa", "Personal expenses"],
    terms: "Houseboat check-in 12 PM, check-out 9 AM. 30% advance to confirm.",
    hotels: ["Kerala Houseboat", "Tea County Munnar"], transports: ["Sedan"], sightseeing: ["Alleppey", "Munnar Tea Gardens"],
    costBreakdown: { hotels: 18000, transport: 5000, sightseeing: 4000, flights: 0, services: 1000, misc: 1000 },
    itinerary: itin("Kerala Backwaters", "Kochi", 4),
    createdBy: "Neha Singh", featured: true, slug: "kerala-backwaters", notes: "Houseboat 1 night in Alleppey.",
    createdAt: "2026-09-25", updatedAt: "2026-11-19",
  },
  {
    id: 6, code: "PKG-1006", name: "Andaman Islands 5N/6D", destination: "Andaman", type: "Family",
    duration: "5N/6D", nights: 5, days: 6, pax: 2, cost: 36000, price: 49999, margin: 28, markup: 38.9,
    status: "On Sale", season: "Peak", startDate: "2026-12-22", endDate: "2026-12-28", validFrom: "2026-11-01", validTo: "2027-04-30",
    inclusions: ["5 nights stay (Port Blair + Havelock)", "Breakfast", "Ferry transfers", "Island hopping", "All sightseeing"],
    exclusions: ["Flights to Port Blair", "Scuba diving", "Lunch & dinner", "Water sports"],
    terms: "Ferry subject to weather. Havelock permits arranged. 40% advance to confirm.",
    hotels: ["Sea Shell Port Blair"], transports: ["Ferry", "Sedan"], sightseeing: ["Havelock", "Neil Island", "Cellular Jail"],
    costBreakdown: { hotels: 22000, transport: 6000, sightseeing: 5000, flights: 0, services: 2000, misc: 1000 },
    itinerary: itin("Andaman", "Port Blair", 5),
    createdBy: "BD Admin 3", featured: false, slug: "andaman-islands", notes: "Havelock ferry booking early.",
    createdAt: "2026-10-15", updatedAt: "2026-11-20",
  },
];

/* Sample inventory is demo furniture only: a real workspace must open on its
 * own packages and an empty state, never on invented Manali/Goa listings. */
export const TOUR_PACKAGES: TourPackage[] = demoOnly(SEED_TOUR_PACKAGES);

/* --------------------------- Package hotel rates ------------------------- */
const SEED_PACKAGE_HOTEL_RATES: PackageHotelRate[] = [
  { id: 1, packageId: 1, packageName: "Manali Snow Escape 5N/6D", hotel: "Snow Valley Resort", city: "Manali", roomCategoryId: 2, roomCategory: "Deluxe", mealPlan: "MAP", season: "Peak", validFrom: "2026-12-01", validTo: "2027-02-28", single: 5500, double: 4500, triple: 3800, extraBed: 1200, childWithBed: 2500, childNoBed: 1200, nights: 5, allocation: 20, sold: 8, available: 12, markup: 25, status: "Confirmed" },
  { id: 2, packageId: 2, packageName: "Goa Beach Honeymoon 4N/5D", hotel: "Goa Grand Resort", city: "Goa", roomCategoryId: 4, roomCategory: "Suite", mealPlan: "MAP", season: "Peak", validFrom: "2026-10-01", validTo: "2027-01-31", single: 8500, double: 6500, triple: 5200, extraBed: 1800, childWithBed: 3200, childNoBed: 1500, nights: 4, allocation: 10, sold: 4, available: 6, markup: 30, status: "Confirmed" },
  { id: 3, packageId: 3, packageName: "Kashmir Winter Group 6N/7D", hotel: "Kashmir Palace", city: "Srinagar", roomCategoryId: 1, roomCategory: "Standard", mealPlan: "AP", season: "Peak", validFrom: "2026-12-15", validTo: "2027-02-15", single: 4500, double: 3800, triple: 3200, extraBed: 1000, childWithBed: 2000, childNoBed: 1000, nights: 6, allocation: 30, sold: 15, available: 15, markup: 20, status: "Pending" },
  { id: 4, packageId: 4, packageName: "Dubai Luxury 5N/6D", hotel: "Dubai Grand", city: "Dubai", roomCategoryId: 3, roomCategory: "Premium Deluxe", mealPlan: "CP", season: "Shoulder", validFrom: "2027-01-10", validTo: "2027-03-31", single: 16000, double: 12000, triple: 9800, extraBed: 3500, childWithBed: 6000, childNoBed: 3000, nights: 5, allocation: 8, sold: 0, available: 8, markup: 28, status: "Pending" },
  { id: 5, packageId: 5, packageName: "Kerala Backwaters 4N/5D", hotel: "Kerala Houseboat", city: "Alleppey", roomCategoryId: 5, roomCategory: "Family Room", mealPlan: "AP", season: "Shoulder", validFrom: "2026-09-01", validTo: "2027-03-31", single: 11000, double: 9000, triple: 7500, extraBed: 2500, childWithBed: 4500, childNoBed: 2000, nights: 1, allocation: 6, sold: 2, available: 4, markup: 25, status: "Confirmed" },
  { id: 6, packageId: 5, packageName: "Kerala Backwaters 4N/5D", hotel: "Tea County Munnar", city: "Munnar", roomCategoryId: 2, roomCategory: "Deluxe", mealPlan: "MAP", season: "Shoulder", validFrom: "2026-09-01", validTo: "2027-03-31", single: 7000, double: 5500, triple: 4500, extraBed: 1500, childWithBed: 3000, childNoBed: 1500, nights: 3, allocation: 12, sold: 5, available: 7, markup: 25, status: "Confirmed" },
];

/* Demo fixture only: empty in a real workspace. */
export const PACKAGE_HOTEL_RATES: PackageHotelRate[] = demoOnly(SEED_PACKAGE_HOTEL_RATES);

/* --------------------------- Hotel availability -------------------------- */
const SEED_HOTEL_AVAILABILITY: HotelAvailability[] = [
  { id: 1, hotel: "Snow Valley Resort", city: "Manali", date: "2026-12-10", roomCategory: "Deluxe", total: 20, sold: 8, available: 12, rate: 4500 },
  { id: 2, hotel: "Snow Valley Resort", city: "Manali", date: "2026-12-11", roomCategory: "Deluxe", total: 20, sold: 8, available: 12, rate: 4500 },
  { id: 3, hotel: "Snow Valley Resort", city: "Manali", date: "2026-12-12", roomCategory: "Deluxe", total: 20, sold: 10, available: 10, rate: 4800 },
  { id: 4, hotel: "Goa Grand Resort", city: "Goa", date: "2026-12-20", roomCategory: "Suite", total: 10, sold: 4, available: 6, rate: 6500 },
  { id: 5, hotel: "Goa Grand Resort", city: "Goa", date: "2026-12-21", roomCategory: "Suite", total: 10, sold: 6, available: 4, rate: 6800 },
  { id: 6, hotel: "Kashmir Palace", city: "Srinagar", date: "2027-01-05", roomCategory: "Standard", total: 30, sold: 15, available: 15, rate: 3800 },
  { id: 7, hotel: "Kashmir Palace", city: "Srinagar", date: "2027-01-06", roomCategory: "Standard", total: 30, sold: 18, available: 12, rate: 3800 },
  { id: 8, hotel: "Dubai Grand", city: "Dubai", date: "2027-02-01", roomCategory: "Premium Deluxe", total: 8, sold: 0, available: 8, rate: 12000 },
];

/* Demo fixture only: empty in a real workspace. */
export const HOTEL_AVAILABILITY: HotelAvailability[] = demoOnly(SEED_HOTEL_AVAILABILITY);

/* ------------------------------ Sightseeing ----------------------------- */
const SEED_SIGHTSEEING: Sightseeing[] = [
  {
    id: 1, name: "Solang Valley", city: "Manali", duration: "Full day", category: "Adventure",
    description: "Adventure activities, ropeway, paragliding & zorbing", status: "Active",
    rates: [
      { id: 1, sightseeingId: 1, basis: "Per Pax", perPax: 1200, vehicleType: "—", perVehicle: 0, guide: 800, season: "Peak", validFrom: "2026-12-01", validTo: "2027-02-28", minPax: 1, status: "Active" },
      { id: 2, sightseeingId: 1, basis: "Per Vehicle", perPax: 0, vehicleType: "Innova Crysta", perVehicle: 3500, guide: 800, season: "Peak", validFrom: "2026-12-01", validTo: "2027-02-28", minPax: 4, status: "Active" },
      { id: 3, sightseeingId: 1, basis: "Per Pax", perPax: 900, vehicleType: "—", perVehicle: 0, guide: 600, season: "Off", validFrom: "2026-03-01", validTo: "2026-11-30", minPax: 1, status: "Active" },
    ],
  },
  {
    id: 2, name: "Rohtang Pass", city: "Manali", duration: "Full day", category: "Snow Point",
    description: "Snow point (permit required), en route Gulaba & Marhi", status: "Active",
    rates: [
      { id: 4, sightseeingId: 2, basis: "Per Pax", perPax: 2500, vehicleType: "—", perVehicle: 0, guide: 1000, season: "Peak", validFrom: "2026-12-01", validTo: "2027-02-28", minPax: 1, status: "Active" },
      { id: 5, sightseeingId: 2, basis: "Per Vehicle", perPax: 0, vehicleType: "Innova Crysta", perVehicle: 5500, guide: 1000, season: "Peak", validFrom: "2026-12-01", validTo: "2027-02-28", minPax: 4, status: "Active" },
    ],
  },
  {
    id: 3, name: "North Goa Tour", city: "Goa", duration: "Half day", category: "Sightseeing",
    description: "Fort Aguada, Sinquerim, Calangute, Baga, Anjuna beaches", status: "Active",
    rates: [
      { id: 6, sightseeingId: 3, basis: "Per Vehicle", perPax: 0, vehicleType: "Sedan", perVehicle: 2500, guide: 500, season: "Peak", validFrom: "2026-10-01", validTo: "2027-01-31", minPax: 2, status: "Active" },
    ],
  },
  {
    id: 4, name: "Mandovi River Cruise", city: "Goa", duration: "Evening", category: "Cruise",
    description: "Sunset river cruise with live music & dinner", status: "Active",
    rates: [
      { id: 7, sightseeingId: 4, basis: "Per Pax", perPax: 2200, vehicleType: "—", perVehicle: 0, guide: 0, season: "Peak", validFrom: "2026-10-01", validTo: "2027-01-31", minPax: 1, status: "Active" },
    ],
  },
  {
    id: 5, name: "Gulmarg Gondola", city: "Kashmir", duration: "Full day", category: "Adventure",
    description: "Gondola ride to Apharwat, snow activities", status: "Active",
    rates: [
      { id: 8, sightseeingId: 5, basis: "Per Pax", perPax: 3000, vehicleType: "—", perVehicle: 0, guide: 1200, season: "Peak", validFrom: "2026-12-15", validTo: "2027-02-15", minPax: 1, status: "Active" },
    ],
  },
  {
    id: 6, name: "Dubai Desert Safari", city: "Dubai", duration: "Evening", category: "Adventure",
    description: "Dune bashing, camel ride, BBQ dinner, belly dance", status: "Active",
    rates: [
      { id: 9, sightseeingId: 6, basis: "Per Pax", perPax: 4500, vehicleType: "—", perVehicle: 0, guide: 0, season: "Peak", validFrom: "2027-01-10", validTo: "2027-03-31", minPax: 1, status: "Active" },
    ],
  },
  {
    id: 7, name: "Burj Khalifa — At The Top", city: "Dubai", duration: "2 hrs", category: "Landmark",
    description: "Observation deck, 124th & 125th floor", status: "Active",
    rates: [
      { id: 10, sightseeingId: 7, basis: "Per Pax", perPax: 3500, vehicleType: "—", perVehicle: 0, guide: 0, season: "Peak", validFrom: "2027-01-10", validTo: "2027-03-31", minPax: 1, status: "Active" },
    ],
  },
  {
    id: 8, name: "Munnar Tea Gardens", city: "Kerala", duration: "Full day", category: "Nature",
    description: "Tea museum, Mattupetty dam, Echo point, top station", status: "Inactive",
    rates: [
      { id: 11, sightseeingId: 8, basis: "Per Vehicle", perPax: 0, vehicleType: "Sedan", perVehicle: 3000, guide: 700, season: "Shoulder", validFrom: "2026-09-01", validTo: "2027-03-31", minPax: 2, status: "Inactive" },
    ],
  },
];

/* Demo fixture only: empty in a real workspace. */
export const SIGHTSEEING: Sightseeing[] = demoOnly(SEED_SIGHTSEEING);

/* ----------------------------- City transport --------------------------- */
const SEED_CITY_TRANSPORT: CityTransport[] = [
  { id: 1, city: "Manali", vehicleTypeId: 3, vehicleType: "Innova Crysta", ratePerKm: 18, minKmPerDay: 200, driverAllowance: 500, nightHalt: 800, tollParking: 300, garageToGarage: true, status: "Active" },
  { id: 2, city: "Goa", vehicleTypeId: 1, vehicleType: "Sedan", ratePerKm: 14, minKmPerDay: 100, driverAllowance: 300, nightHalt: 500, tollParking: 150, garageToGarage: false, status: "Active" },
  { id: 3, city: "Srinagar", vehicleTypeId: 4, vehicleType: "Tempo Traveller", ratePerKm: 22, minKmPerDay: 150, driverAllowance: 600, nightHalt: 900, tollParking: 200, garageToGarage: true, status: "Active" },
  { id: 4, city: "Dubai", vehicleTypeId: 2, vehicleType: "Luxury SUV", ratePerKm: 45, minKmPerDay: 100, driverAllowance: 0, nightHalt: 0, tollParking: 0, garageToGarage: false, status: "Active" },
  { id: 5, city: "Kochi", vehicleTypeId: 1, vehicleType: "Sedan", ratePerKm: 15, minKmPerDay: 120, driverAllowance: 350, nightHalt: 500, tollParking: 150, garageToGarage: false, status: "Inactive" },
];

/* Demo fixture only: empty in a real workspace. */
export const CITY_TRANSPORT: CityTransport[] = demoOnly(SEED_CITY_TRANSPORT);

/* ------------------------------ Vehicle types --------------------------- */
export const VEHICLE_TYPES: VehicleType[] = [
  { id: 1, name: "Sedan", code: "SDN", capacity: 4, ac: "AC", fuelType: "Petrol", bags: 2, category: "Cab", status: "Active" },
  { id: 2, name: "Luxury SUV", code: "SUV", capacity: 6, ac: "AC", fuelType: "Diesel", bags: 4, category: "Premium", status: "Active" },
  { id: 3, name: "Innova Crysta", code: "INV", capacity: 7, ac: "AC", fuelType: "Diesel", bags: 5, category: "MPV", status: "Active" },
  { id: 4, name: "Tempo Traveller", code: "TT", capacity: 12, ac: "AC", fuelType: "Diesel", bags: 8, category: "Mini Bus", status: "Active" },
  { id: 5, name: "Volvo Bus", code: "VOL", capacity: 40, ac: "AC", fuelType: "Diesel", bags: 20, category: "Bus", status: "Active" },
  { id: 6, name: "Non-AC Cab", code: "NAC", capacity: 4, ac: "Non-AC", fuelType: "CNG", bags: 2, category: "Cab", status: "Inactive" },
];

/* ----------------------------- Flight inventory ------------------------- */
const SEED_FLIGHT_INVENTORY: FlightInventory[] = [
  { id: 1, airline: "IndiGo", flightNo: "6E-2041", from: "DEL", to: "GOI", departDate: "2026-12-20", departTime: "06:15", arriveTime: "08:40", cabin: "Economy", blocked: 40, sold: 22, available: 18, fare: 6500, markup: 20, selling: 7800, supplier: "Travelport", pnr: "G6E2041", blockingValidTill: "2026-12-15", status: "Available" },
  { id: 2, airline: "Air India", flightNo: "AI-829", from: "DEL", to: "BOM", departDate: "2026-12-18", departTime: "09:30", arriveTime: "11:45", cabin: "Economy", blocked: 25, sold: 12, available: 13, fare: 7200, markup: 18, selling: 8500, supplier: "Amadeus", pnr: "A8291X", blockingValidTill: "2026-12-13", status: "Available" },
  { id: 3, airline: "SpiceJet", flightNo: "SG-112", from: "BOM", to: "SXR", departDate: "2027-01-05", departTime: "12:10", arriveTime: "14:30", cabin: "Economy", blocked: 18, sold: 15, available: 3, fare: 8900, markup: 15, selling: 10200, supplier: "Travelport", pnr: "S112K", blockingValidTill: "2026-12-30", status: "Blocked" },
  { id: 4, airline: "Emirates", flightNo: "EK-511", from: "DEL", to: "DXB", departDate: "2027-02-01", departTime: "04:00", arriveTime: "06:30", cabin: "Business", blocked: 12, sold: 0, available: 12, fare: 58000, markup: 12, selling: 65000, supplier: "Direct", pnr: "E511D", blockingValidTill: "2027-01-20", status: "Available" },
  { id: 5, airline: "Vistara", flightNo: "UK-941", from: "BLR", to: "COK", departDate: "2026-12-15", departTime: "10:20", arriveTime: "11:40", cabin: "Economy", blocked: 30, sold: 30, available: 0, fare: 5400, markup: 16, selling: 6300, supplier: "Amadeus", pnr: "V941P", blockingValidTill: "2026-12-10", status: "Sold Out" },
];

/* Demo fixture only: empty in a real workspace. */
export const FLIGHT_INVENTORY: FlightInventory[] = demoOnly(SEED_FLIGHT_INVENTORY);

const SEED_FLIGHT_DATES: FlightDate[] = [
  { id: 1, packageId: 2, packageName: "Goa Beach Honeymoon 4N/5D", airline: "IndiGo", flightNo: "6E-2041", sector: "DEL → GOI", departDate: "2026-12-20", seats: 18, booked: 4, status: "Active" },
  { id: 2, packageId: 3, packageName: "Kashmir Winter Group 6N/7D", airline: "SpiceJet", flightNo: "SG-112", sector: "BOM → SXR", departDate: "2027-01-05", seats: 18, booked: 15, status: "Active" },
  { id: 3, packageId: 4, packageName: "Dubai Luxury 5N/6D", airline: "Emirates", flightNo: "EK-511", sector: "DEL → DXB", departDate: "2027-02-01", seats: 12, booked: 0, status: "Active" },
  { id: 4, packageId: 6, packageName: "Andaman Islands 5N/6D", airline: "IndiGo", flightNo: "6E-771", sector: "DEL → IXZ", departDate: "2026-12-22", seats: 20, booked: 2, status: "Active" },
];

/* Demo fixture only: empty in a real workspace. */
export const FLIGHT_DATES: FlightDate[] = demoOnly(SEED_FLIGHT_DATES);

/* --------------------------- Additional services ------------------------ */
const SEED_ADDITIONAL_SERVICES: AdditionalService[] = [
  { id: 1, name: "Travel Insurance", category: "Insurance", price: 999, unit: "per person", description: "Comprehensive travel cover up to ₹5 lakh", status: "Active" },
  { id: 2, name: "Visa Assistance", category: "Visa", price: 2500, unit: "per application", description: "Document checklist, submission support", status: "Active" },
  { id: 3, name: "Airport Lounge Access", category: "Airport", price: 1500, unit: "per person", description: "Premium lounge, 2 hours", status: "Active" },
  { id: 4, name: "International SIM Card", category: "Connectivity", price: 799, unit: "per SIM", description: "7-day data + calls", status: "Inactive" },
  { id: 5, name: "Photography Session", category: "Experience", price: 5000, unit: "per day", description: "Professional photographer", status: "Active" },
  { id: 6, name: "VIP Fast Track", category: "Airport", price: 2000, unit: "per person", description: "Skip immigration queue", status: "Active" },
];

/* Demo fixture only: empty in a real workspace. */
export const ADDITIONAL_SERVICES: AdditionalService[] = demoOnly(SEED_ADDITIONAL_SERVICES);

/* ------------------------------- Web packages --------------------------- */
const SEED_WEB_PACKAGES: WebPackage[] = [
  { id: 1, name: "Manali Weekend Special", destination: "Manali", duration: "3N/4D", price: 18999, slug: "manali-weekend-special", summary: "Quick mountain getaway with snow activities", rating: 4.6, featured: true, published: true },
  { id: 2, name: "Goa Beach Escape", destination: "Goa", duration: "4N/5D", price: 24999, slug: "goa-beach-escape", summary: "Beach resort stay with North & South Goa tours", rating: 4.7, featured: true, published: true },
  { id: 3, name: "Kashmir Paradise", destination: "Kashmir", duration: "6N/7D", price: 34999, slug: "kashmir-paradise", summary: "Gulmarg, Pahalgam, Sonamarg with houseboat stay", rating: 4.5, featured: false, published: false },
  { id: 4, name: "Kerala Serenity", destination: "Kerala", duration: "4N/5D", price: 27999, slug: "kerala-serenity", summary: "Houseboat + Munnar tea gardens", rating: 4.8, featured: true, published: true },
  { id: 5, name: "Dubai Extravaganza", destination: "Dubai", duration: "5N/6D", price: 89999, slug: "dubai-extravaganza", summary: "Luxury stay, desert safari, Burj Khalifa", rating: 4.9, featured: false, published: false },
];

/* Demo fixture only: empty in a real workspace. */
export const WEB_PACKAGES: WebPackage[] = demoOnly(SEED_WEB_PACKAGES);

/* ---------------------------- One-day packages -------------------------- */
const SEED_ONE_DAY_PACKAGES: OneDayPackage[] = [
  { id: 1, name: "Delhi City Tour", city: "Delhi", duration: "8 hrs", price: 2499, pickupCity: "Delhi NCR", inclusions: ["AC cab", "Guide", "Monument tickets"], status: "Active" },
  { id: 2, name: "Agra Taj Mahal Day Trip", city: "Agra", duration: "12 hrs", price: 3499, pickupCity: "Delhi NCR", inclusions: ["AC cab", "Guide", "Taj & Fort tickets", "Lunch"], status: "Active" },
  { id: 3, name: "Jaipur Pink City Tour", city: "Jaipur", duration: "10 hrs", price: 2999, pickupCity: "Jaipur", inclusions: ["AC cab", "Guide", "Amber Fort", "City Palace"], status: "Inactive" },
  { id: 4, name: "Mumbai Darshan", city: "Mumbai", duration: "8 hrs", price: 2299, pickupCity: "Mumbai", inclusions: ["AC cab", "Guide", "Marine Drive", "Gateway"], status: "Active" },
  { id: 5, name: "Shimla Day Excursion", city: "Shimla", duration: "6 hrs", price: 1999, pickupCity: "Shimla", inclusions: ["AC cab", "Kufri", "Mall Road"], status: "Active" },
];

/* Demo fixture only: empty in a real workspace. */
export const ONE_DAY_PACKAGES: OneDayPackage[] = demoOnly(SEED_ONE_DAY_PACKAGES);

/* ----------------------------- Group departures -------------------------- */
const SEED_GROUP_DEPARTURES: GroupDeparture[] = [
  { id: 1, code: "GRP-2027-01", name: "Kashmir Winter Group", destination: "Kashmir", departDate: "2027-01-05", returnDate: "2027-01-12", duration: "6N/7D", minPax: 10, maxPax: 20, bookedPax: 15, pricePerPax: 28000, costPerPax: 21000, margin: 25, status: "Open", leader: "Priya Verma" },
  { id: 2, code: "GRP-2027-02", name: "Andaman New Year Group", destination: "Andaman", departDate: "2026-12-30", returnDate: "2027-01-04", duration: "4N/5D", minPax: 8, maxPax: 16, bookedPax: 6, pricePerPax: 42000, costPerPax: 32000, margin: 23.8, status: "Open", leader: "BD Admin 3" },
  { id: 3, code: "GRP-2026-09", name: "Goa Diwali Special", destination: "Goa", departDate: "2026-10-28", returnDate: "2026-11-01", duration: "3N/4D", minPax: 6, maxPax: 12, bookedPax: 12, pricePerPax: 24999, costPerPax: 18500, margin: 26, status: "Departed", leader: "Rahul Sharma" },
  { id: 4, code: "GRP-2027-03", name: "Dubai Spring Group", destination: "Dubai", departDate: "2027-03-15", returnDate: "2027-03-20", duration: "4N/5D", minPax: 6, maxPax: 14, bookedPax: 0, pricePerPax: 89000, costPerPax: 68000, margin: 23.6, status: "Open", leader: "Amit Kumar" },
  { id: 5, code: "GRP-2026-08", name: "Ladakh Summer Expedition", destination: "Ladakh", departDate: "2026-07-10", returnDate: "2026-07-18", duration: "7N/8D", minPax: 8, maxPax: 15, bookedPax: 15, pricePerPax: 52000, costPerPax: 40000, margin: 23, status: "Departed", leader: "Neha Singh" },
];

/* Demo fixture only: empty in a real workspace. */
export const GROUP_DEPARTURES: GroupDeparture[] = demoOnly(SEED_GROUP_DEPARTURES);
