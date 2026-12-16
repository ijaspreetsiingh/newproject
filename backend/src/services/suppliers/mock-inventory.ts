/**
 * Deterministic mock travel inventory.
 *
 * Used when a workspace has no supplier credentials (and by tests). Nothing
 * here calls a network or a database: the same search always returns the same
 * rows, so the UI, pagination and booking flow can be exercised offline.
 *
 * The inventory is intentionally larger than the 500-row list cap (620 flights,
 * 640 hotel room offers) to prove pagination actually truncates server-side.
 */
import type {
  CabinClass,
  CancellationPolicy,
  FlightSegment,
  Offer,
  PriceBreakup,
} from "./types";
import { calculateSellingPrice } from "../pricing";

const AIRLINES = [
  { code: "6E", name: "IndiGo", baggage: "15KG" },
  { code: "AI", name: "Air India", baggage: "25KG" },
  { code: "UK", name: "Vistara", baggage: "20KG" },
  { code: "SG", name: "SpiceJet", baggage: "15KG" },
  { code: "QP", name: "Akasa Air", baggage: "15KG" },
] as const;

const HOTEL_BRANDS = [
  "Taj",
  "Marriott",
  "Novotel",
  "Radisson",
  "Lemon Tree",
  "Ibis",
  "Hyatt",
  "The Lalit",
] as const;

const HOTEL_AREAS = ["Central", "Airport", "Beach Resort", "Downtown"] as const;

const FLIGHT_ROWS = 620;
const HOTEL_ROWS = 320;

function hash(value: string): number {
  let out = 0;
  for (let index = 0; index < value.length; index += 1) {
    out = (out * 31 + value.charCodeAt(index)) >>> 0;
  }
  return out;
}

function addMinutes(base: Date, minutes: number): string {
  return new Date(base.getTime() + minutes * 60_000).toISOString();
}

function expiresAt(): string {
  return new Date(Date.now() + 15 * 60_000).toISOString();
}

function mockSegments(
  origin: string,
  destination: string,
  airline: { code: string; name: string },
  startMinutes: number,
  durationMinutes: number,
  baseDate: Date,
  cabin: CabinClass,
  stops: number,
): FlightSegment[] {
  const via = "HYD";
  if (stops > 0) {
    const firstLeg = Math.round(durationMinutes * 0.45);
    return [
      {
        airline: airline.name,
        flightNumber: `${airline.code} ${200 + (startMinutes % 700)}`,
        origin,
        destination: via,
        departureAt: addMinutes(baseDate, startMinutes),
        arrivalAt: addMinutes(baseDate, startMinutes + firstLeg),
        durationMinutes: firstLeg,
        cabin,
      },
      {
        airline: airline.name,
        flightNumber: `${airline.code} ${300 + (startMinutes % 600)}`,
        origin: via,
        destination,
        departureAt: addMinutes(baseDate, startMinutes + firstLeg + 55),
        arrivalAt: addMinutes(baseDate, startMinutes + durationMinutes + 55),
        durationMinutes: durationMinutes - firstLeg,
        cabin,
      },
    ];
  }

  return [
    {
      airline: airline.name,
      flightNumber: `${airline.code} ${200 + (startMinutes % 700)}`,
      origin,
      destination,
      departureAt: addMinutes(baseDate, startMinutes),
      arrivalAt: addMinutes(baseDate, startMinutes + durationMinutes),
      durationMinutes,
      cabin,
    },
  ];
}

/** Deterministic mock one-way flight inventory. */
export function buildMockFlightOffers(input: {
  origin: string;
  destination: string;
  date: string;
  adults: number;
  cabin?: CabinClass;
}): Offer[] {
  const origin = input.origin.toUpperCase();
  const destination = input.destination.toUpperCase();
  const cabin = input.cabin ?? "ECONOMY";
  const baseDate = new Date(`${input.date}T00:00:00.000Z`);
  const routeHash = hash(`${origin}:${destination}:${input.date}`);
  const adults = Math.max(1, input.adults);

  return Array.from({ length: FLIGHT_ROWS }, (_, index) => {
    const airline = AIRLINES[index % AIRLINES.length]!;
    const stops = index % 4 === 0 ? 1 : 0;
    const startMinutes = 5 * 60 + (index % 18) * 55;
    const duration = 95 + (index % 6) * 20 + stops * 60;
    const segments = mockSegments(
      origin,
      destination,
      airline,
      startMinutes,
      duration,
      baseDate,
      cabin,
      stops,
    );

    const supplierNet =
      3200 + (routeHash % 900) + (index % 11) * 240 + stops * 150 + (input.adults - 1) * 2900;
    const { breakup } = calculateSellingPrice({
      supplierNet,
      currency: "INR",
      product: "FLIGHT",
      scope: "DOMESTIC",
      cabin,
      passengers: { adults },
      segmentCount: segments.length,
    });

    return {
      supplier: "tbo-flight",
      supplierOfferId: `MOCK-F-${index + 1}`,
      product: "FLIGHT",
      itineraryKey: `mock-flight:${origin}:${destination}:${input.date}:${index + 1}`,
      segments,
      price: breakup,
      refundable: index % 5 === 0,
      baggageSummary: airline.baggage,
      seatsLeft: 1 + (index % 9),
      expiresAt: expiresAt(),
      raw: { mock: true },
    } satisfies Offer;
  });
}

export type MockHotelRoom = {
  code: string;
  name: string;
  boardName: string;
  rateKey: string;
  net: number;
  currency: string;
  allotment: number;
  cancellationPolicies: string;
  total: number;
  supplierNet: number;
  priceBreakup: PriceBreakup;
};

export type MockHotelCard = {
  code: string;
  name: string;
  categoryName: string;
  destinationName: string;
  address: string;
  starRating: number;
  latitude: number | null;
  longitude: number | null;
  rooms: MockHotelRoom[];
};

const ROOM_TYPES = [
  { code: "DLX", name: "Deluxe Room", board: "CP" },
  { code: "EXE", name: "Executive Room", board: "MAP" },
] as const;

function nightsBetween(checkIn: string, checkOut: string): number {
  const start = new Date(`${checkIn}T00:00:00.000Z`).getTime();
  const end = new Date(`${checkOut}T00:00:00.000Z`).getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return 1;
  return Math.max(1, Math.round((end - start) / 86_400_000));
}

/**
 * Deterministic mock hotel inventory: 320 properties × 2 room types.
 * Returned as canonical per-room offers, which the route groups by property.
 */
export function buildMockHotelOffers(input: {
  city: string;
  checkIn: string;
  checkOut: string;
  guests: number;
}): Offer[] {
  const city = input.city.trim() || "Goa";
  const nights = nightsBetween(input.checkIn, input.checkOut);
  const guests = Math.max(1, input.guests);
  const offers: Offer[] = [];

  for (let index = 0; index < HOTEL_ROWS; index += 1) {
    const brand = HOTEL_BRANDS[index % HOTEL_BRANDS.length]!;
    const area = HOTEL_AREAS[index % HOTEL_AREAS.length]!;
    const starRating = 3 + (index % 3);
    const hotelCode = `MOCK-H-${index + 1}`;
    const hotelName = `${brand} ${city} ${area}`;
    const nightlyNet = 2800 + (hash(`${city}:${index}`) % 4200) + starRating * 400;

    for (const roomType of ROOM_TYPES) {
      const supplierNet = nightlyNet * nights + (roomType.code === "EXE" ? 900 : 0);
      const { breakup } = calculateSellingPrice({
        supplierNet,
        currency: "INR",
        product: "HOTEL",
        scope: "DOMESTIC",
        passengers: { adults: guests },
      });

      const cancellationPolicy: CancellationPolicy = {
        refundable: index % 3 !== 0,
        rules:
          index % 3 === 0
            ? [{ fromHoursBefore: 0, penalty: { amount: supplierNet, currency: "INR" }, note: "Non-refundable" }]
            : [
                {
                  fromHoursBefore: 72,
                  penalty: { amount: 0, currency: "INR" },
                  note: "Free cancellation up to 72 hours before check-in",
                },
                {
                  fromHoursBefore: 24,
                  penalty: { amount: Math.round(supplierNet * 0.5), currency: "INR" },
                  note: "50% penalty within 24 hours",
                },
              ],
      };

      offers.push({
        supplier: "tbo-hotel",
        supplierOfferId: `MOCK-HT-${index + 1}-${roomType.code}`,
        product: "HOTEL",
        itineraryKey: `mock-hotel:${city}:${input.checkIn}:${index + 1}:${roomType.code}`,
        hotel: {
          hotelCode,
          hotelName,
          cityCode: city,
          address: `${area}, ${city}`,
          starRating,
          roomCode: roomType.code,
          roomName: roomType.name,
          boardType: roomType.board,
          cancellationPolicy,
        },
        price: breakup,
        refundable: cancellationPolicy.refundable,
        cancellationPolicy,
        expiresAt: expiresAt(),
        raw: { mock: true },
      });
    }
  }

  return offers;
}

/** Groups per-room hotel offers into property cards for the search screen. */
export function groupHotelOffers(offers: Offer[]): MockHotelCard[] {
  const cards = new Map<string, MockHotelCard>();

  for (const offer of offers) {
    const hotel = offer.hotel;
    if (!hotel) continue;
    const existing = cards.get(hotel.hotelCode) ?? {
      code: hotel.hotelCode,
      name: hotel.hotelName,
      categoryName: hotel.starRating ? `${hotel.starRating}-star hotel` : "",
      destinationName: hotel.cityCode ?? "",
      address: hotel.address ?? "",
      starRating: hotel.starRating ?? 0,
      latitude: null,
      longitude: null,
      rooms: [],
    };

    existing.rooms.push({
      code: hotel.roomCode ?? "",
      name: hotel.roomName ?? "Room",
      boardName: hotel.boardType ?? "EP",
      rateKey: offer.supplierOfferId,
      net: offer.price.supplierNet.amount,
      currency: offer.price.supplierNet.currency,
      allotment: 5,
      cancellationPolicies: offer.refundable
        ? "Free cancellation up to 72 hours before check-in"
        : "Non-refundable",
      total: offer.price.total.amount,
      supplierNet: offer.price.supplierNet.amount,
      priceBreakup: offer.price,
    });
    cards.set(hotel.hotelCode, existing);
  }

  return [...cards.values()];
}
