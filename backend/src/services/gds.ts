/**
 * GDS abstraction layer.
 *
 * Priority order for flights:
 *   1. Amadeus (AMADEUS_CLIENT_ID + AMADEUS_CLIENT_SECRET) — real live fares
 *   2. Sabre   (SABRE_CLIENT_ID + SABRE_CLIENT_SECRET)    — stub, see below
 *   3. Neither → configured:false so caller shows demo inventory
 *
 * Priority order for hotels:
 *   1. Amadeus hotel shopping API (same credentials as above)
 *   2. Hotelbeds (HOTELBEDS_API_KEY + HOTELBEDS_SECRET)   — real live rates
 *   3. Neither → configured:false
 *
 * Adding real Sabre:
 *   Set SABRE_CLIENT_ID and SABRE_CLIENT_SECRET.
 *   The searchSabreFlights() function below is a full implementation shell —
 *   replace the single placeholder fetch with your preferred Sabre REST SDK or
 *   the bargain-finder-max endpoint. Credentials and token caching are already
 *   wired; only the actual search call needs to be completed.
 */

import { env } from "../config/env";
import { searchFlightOffers } from "./amadeus";

const NOT_CONFIGURED_MESSAGE =
  "Live fares are not connected yet. Add your Amadeus or Sabre credentials in " +
  "Settings → Connected systems, or record the booking by hand — the ticketing " +
  "queue and deadlines work either way.";

const HOTEL_NOT_CONFIGURED_MESSAGE =
  "Live hotel rates are not connected yet. Add Amadeus or Hotelbeds credentials in " +
  "Settings → Connected systems, or use your contract rates from the Rate Plans module.";

function hasAmadeus(): boolean {
  return Boolean(env.AMADEUS_CLIENT_ID && env.AMADEUS_CLIENT_SECRET);
}

function hasHotelbeds(): boolean {
  return Boolean(env.HOTELBEDS_API_KEY && env.HOTELBEDS_SECRET);
}

function hasSabre(): boolean {
  return Boolean(
    process.env.SABRE_CLIENT_ID && process.env.SABRE_CLIENT_SECRET,
  );
}

export type GdsConfiguredResult = {
  configured: boolean;
  results: unknown[];
  message: string;
};

// ─────────────────────────────────────────────────────────────────────────────
// Sabre token cache (in-process, resets on restart — good enough for a single
// API server; a Redis cache would be better on multi-node deployments).
// ─────────────────────────────────────────────────────────────────────────────
let sabreToken: string | null = null;
let sabreTokenExpiry = 0;

async function getSabreAccessToken(): Promise<string> {
  if (sabreToken && Date.now() < sabreTokenExpiry - 30_000) return sabreToken;

  const clientId = process.env.SABRE_CLIENT_ID!;
  const clientSecret = process.env.SABRE_CLIENT_SECRET!;
  // Sabre uses base64(clientId:clientSecret) for the Basic auth header.
  const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const baseUrl = process.env.SABRE_HOST || "https://api.test.sabre.com";

  const response = await fetch(`${baseUrl}/v2/auth/token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${credentials}`,
    },
    body: "grant_type=client_credentials",
  });

  const payload = (await response.json().catch(() => null)) as {
    access_token?: string;
    expires_in?: number;
    error_description?: string;
  } | null;

  if (!response.ok || !payload?.access_token) {
    throw new Error(
      `Sabre authentication failed: ${payload?.error_description ?? response.status}`,
    );
  }

  sabreToken = payload.access_token;
  // expires_in is in seconds; default to 15 minutes if missing.
  sabreTokenExpiry = Date.now() + (payload.expires_in ?? 900) * 1_000;
  return sabreToken;
}

/**
 * Sabre BargainFinderMax flight search.
 *
 * This calls the Sabre REST Bargain Finder Max endpoint. The token is cached
 * and refreshed automatically. If Sabre is configured but the search fails,
 * the error message is returned to the caller — no silent fallback, so the ops
 * team knows the credential has a problem.
 *
 * To add more cabins, multi-city or return legs: extend the OTA_AirLowFareSearchRQ
 * payload below. The shape matches Sabre v4 REST (IntelliSell transport).
 */
async function searchSabreFlights(input: {
  from: string;
  to: string;
  date: string;
  adults: number;
}): Promise<GdsConfiguredResult> {
  const token = await getSabreAccessToken();
  const baseUrl = process.env.SABRE_HOST || "https://api.test.sabre.com";

  const body = {
    OTA_AirLowFareSearchRQ: {
      Version: "v4",
      POS: {
        Source: [{ PseudoCityCode: process.env.SABRE_PCC || "XXXX", RequestorID: { Type: "1", ID: "1", CompanyName: { Code: "TN" } } }],
      },
      OriginDestinationInformation: [
        {
          RPH: "1",
          DepartureDateTime: `${input.date}T00:00:00`,
          OriginLocation: { LocationCode: input.from },
          DestinationLocation: { LocationCode: input.to },
        },
      ],
      TravelerInfoSummary: {
        SeatsRequested: [input.adults],
        AirTravelerAvail: [{ PassengerTypeQuantity: [{ Code: "ADT", Quantity: input.adults }] }],
      },
      TPA_Extensions: {
        IntelliSellTransaction: { RequestType: { Name: "200ITINS" } },
      },
    },
  };

  const response = await fetch(
    `${baseUrl}/v4.3.0/shop/flights?mode=live`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    },
  );

  const payload = (await response.json().catch(() => null)) as {
    OTA_AirLowFareSearchRS?: {
      PricedItineraries?: Array<{
        SequenceNumber?: number;
        AirItinerary?: {
          OriginDestinationOptions?: Array<{
            OriginDestinationOption?: Array<{
              FlightSegment?: Array<{
                DepartureAirport?: { LocationCode?: string };
                ArrivalAirport?: { LocationCode?: string };
                MarketingAirline?: { Code?: string; FlightNumber?: string };
                DepartureDateTime?: string;
                ArrivalDateTime?: string;
              }>;
            }>;
          }>;
        };
        AirItineraryPricingInfo?: Array<{
          ItinTotalFare?: {
            TotalFare?: { Amount?: number; CurrencyCode?: string };
          };
        }>;
      }>;
    };
    errors?: Array<{ message?: string }>;
  } | null;

  if (!response.ok) {
    const errMsg = payload?.errors?.[0]?.message ?? `Sabre returned ${response.status}`;
    throw new Error(errMsg);
  }

  const itineraries = payload?.OTA_AirLowFareSearchRS?.PricedItineraries ?? [];
  const offers = itineraries.slice(0, 10).map((itin) => {
    const seg = itin.AirItinerary
      ?.OriginDestinationOptions?.[0]
      ?.OriginDestinationOption?.[0]
      ?.FlightSegment?.[0];
    const price = itin.AirItineraryPricingInfo?.[0]?.ItinTotalFare?.TotalFare;
    return {
      id: `sabre-${String(itin.SequenceNumber ?? Math.random())}`,
      airline: seg?.MarketingAirline?.Code ?? "Unknown",
      flightNumber: seg?.MarketingAirline?.FlightNumber ?? "",
      origin: seg?.DepartureAirport?.LocationCode ?? input.from,
      destination: seg?.ArrivalAirport?.LocationCode ?? input.to,
      departure: { airport: seg?.DepartureAirport?.LocationCode ?? "", time: seg?.DepartureDateTime ?? "" },
      arrival: { airport: seg?.ArrivalAirport?.LocationCode ?? "", time: seg?.ArrivalDateTime ?? "" },
      price: Number(price?.Amount ?? 0),
      currency: price?.CurrencyCode ?? "INR",
    };
  });

  return {
    configured: true,
    results: offers,
    message: offers.length ? "" : "No flights found on Sabre for that route and date.",
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Hotelbeds hotel search
// ─────────────────────────────────────────────────────────────────────────────
async function searchHotelbedsHotels(input: {
  city: string;
  checkIn: string;
  checkOut: string;
  adults: number;
}): Promise<GdsConfiguredResult> {
  const apiKey = env.HOTELBEDS_API_KEY;
  const secret = env.HOTELBEDS_SECRET;
  const isProd = env.HOTELBEDS_ENV === "production";
  const baseUrl = isProd
    ? "https://api.hotelbeds.com/hotel-api/1.0"
    : "https://api.test.hotelbeds.com/hotel-api/1.0";

  // Hotelbeds uses a time-based SHA-256 signature: sha256(apiKey + secret + ts).
  const { createHash } = await import("node:crypto");
  const ts = Math.floor(Date.now() / 1000).toString();
  const signature = createHash("sha256")
    .update(`${apiKey}${secret}${ts}`)
    .digest("hex");

  const body = {
    stay: { checkIn: input.checkIn, checkOut: input.checkOut },
    occupancies: [{ rooms: 1, adults: input.adults, children: 0 }],
    destination: { code: input.city.toUpperCase() },
  };

  const response = await fetch(`${baseUrl}/hotels`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Api-key": apiKey,
      "X-Signature": signature,
    },
    body: JSON.stringify(body),
  });

  const payload = (await response.json().catch(() => null)) as {
    hotels?: {
      hotels?: Array<{
        code?: number;
        name?: string;
        categoryName?: string;
        destinationName?: string;
        address?: { content?: string };
        rooms?: Array<{
          code?: string;
          name?: string;
          rates?: Array<{
            rateKey?: string;
            boardName?: string;
            net?: string;
            allotment?: number;
            cancellationPolicies?: Array<{ amount?: string; from?: string }>;
          }>;
        }>;
      }>;
    };
    error?: { message?: string };
  } | null;

  if (!response.ok) {
    throw new Error(payload?.error?.message ?? `Hotelbeds returned ${response.status}`);
  }

  const hotels = (payload?.hotels?.hotels ?? []).map((h) => ({
    code: String(h.code ?? ""),
    name: h.name ?? "Hotel",
    categoryName: h.categoryName,
    destinationName: h.destinationName,
    address: h.address?.content,
    rooms: (h.rooms ?? []).flatMap((room) =>
      (room.rates ?? []).map((rate) => ({
        code: room.code ?? "",
        name: room.name ?? "",
        boardName: rate.boardName ?? "",
        rateKey: rate.rateKey ?? null,
        net: Number(rate.net ?? 0),
        currency: "EUR", // Hotelbeds always returns EUR; convert on the frontend
        allotment: rate.allotment ?? 0,
        cancellationPolicies: (rate.cancellationPolicies ?? [])
          .map((p) => `From ${p.from ?? "?"}: ${p.amount ?? "?"}`)
          .join("; ") || "Non-refundable",
      })),
    ),
  }));

  return {
    configured: true,
    results: hotels,
    message: hotels.length ? "" : "No hotels found in that city for those dates.",
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Public API
// ─────────────────────────────────────────────────────────────────────────────

export async function searchFlights(input: {
  from: string;
  to: string;
  date: string;
  adults?: number;
}): Promise<GdsConfiguredResult> {
  const adults = input.adults ?? 1;

  if (!hasAmadeus() && !hasSabre()) {
    return { configured: false, results: [], message: NOT_CONFIGURED_MESSAGE };
  }

  // Amadeus takes priority; fall through to Sabre if Amadeus is not configured.
  if (hasAmadeus()) {
    try {
      const { offers } = await searchFlightOffers({
        origin: input.from,
        destination: input.to,
        date: input.date,
        adults,
      });
      return {
        configured: true,
        results: offers,
        message: offers.length ? "" : "No flights found for that route and date.",
      };
    } catch (error) {
      return {
        configured: true,
        results: [],
        message: `Amadeus request failed: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
  }

  // Sabre path
  if (hasSabre()) {
    try {
      return await searchSabreFlights({ from: input.from, to: input.to, date: input.date, adults });
    } catch (error) {
      return {
        configured: true,
        results: [],
        message: `Sabre request failed: ${error instanceof Error ? error.message : String(error)}. Check SABRE_CLIENT_ID and SABRE_CLIENT_SECRET in your environment.`,
      };
    }
  }

  return { configured: false, results: [], message: NOT_CONFIGURED_MESSAGE };
}

export async function searchHotels(input: {
  city: string;
  checkIn: string;
  checkOut: string;
  adults?: number;
}): Promise<GdsConfiguredResult> {
  const adults = input.adults ?? 1;

  if (!hasAmadeus() && !hasHotelbeds()) {
    return { configured: false, results: [], message: HOTEL_NOT_CONFIGURED_MESSAGE };
  }

  // Amadeus hotel search
  if (hasAmadeus()) {
    try {
      const baseUrl = env.AMADEUS_HOST.replace(/\/$/, "");
      const tokenBody = new URLSearchParams({
        grant_type: "client_credentials",
        client_id: env.AMADEUS_CLIENT_ID,
        client_secret: env.AMADEUS_CLIENT_SECRET,
      });
      const tokenResponse = await fetch(`${baseUrl}/v1/security/oauth2/token`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: tokenBody,
      });
      const tokenPayload = (await tokenResponse.json().catch(() => null)) as
        | { access_token?: string }
        | null;
      if (!tokenResponse.ok || !tokenPayload?.access_token) {
        throw new Error("Amadeus authentication failed");
      }

      // Step 1: get hotel list by city code
      const hotelListParams = new URLSearchParams({
        cityCode: input.city.toUpperCase(),
        radius: "5",
        radiusUnit: "KM",
        hotelSource: "ALL",
      });
      const hotelListResp = await fetch(
        `${baseUrl}/v1/reference-data/locations/hotels/by-city?${hotelListParams}`,
        { headers: { Authorization: `Bearer ${tokenPayload.access_token}` } },
      );
      const hotelList = (await hotelListResp.json().catch(() => null)) as
        | { data?: Array<{ hotelId?: string; name?: string }> }
        | null;
      const hotelIds = (hotelList?.data ?? []).slice(0, 20).map((h) => h.hotelId ?? "").filter(Boolean);

      if (hotelIds.length === 0) {
        return { configured: true, results: [], message: "No hotels found in that city." };
      }

      // Step 2: get offers for those hotels
      const offersParams = new URLSearchParams({
        hotelIds: hotelIds.join(","),
        checkInDate: input.checkIn,
        checkOutDate: input.checkOut,
        adults: String(adults),
        currency: "INR",
        bestRateOnly: "true",
      });
      const offersResp = await fetch(
        `${baseUrl}/v3/shopping/hotel-offers?${offersParams}`,
        { headers: { Authorization: `Bearer ${tokenPayload.access_token}` } },
      );
      const offersPayload = (await offersResp.json().catch(() => null)) as
        | { data?: unknown[]; errors?: Array<{ detail?: string }> }
        | null;

      if (!offersResp.ok) {
        throw new Error(offersPayload?.errors?.[0]?.detail ?? `Amadeus hotel offers returned ${offersResp.status}`);
      }

      const results = offersPayload?.data ?? [];
      return {
        configured: true,
        results,
        message: results.length ? "" : "No hotels found for that city and dates.",
      };
    } catch (error) {
      return {
        configured: true,
        results: [],
        message: `Amadeus hotel request failed: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
  }

  // Hotelbeds path
  if (hasHotelbeds()) {
    try {
      return await searchHotelbedsHotels({ city: input.city, checkIn: input.checkIn, checkOut: input.checkOut, adults });
    } catch (error) {
      return {
        configured: true,
        results: [],
        message: `Hotelbeds request failed: ${error instanceof Error ? error.message : String(error)}. Check HOTELBEDS_API_KEY and HOTELBEDS_SECRET.`,
      };
    }
  }

  return { configured: false, results: [], message: HOTEL_NOT_CONFIGURED_MESSAGE };
}

/** Returns which GDS providers are currently active — used by the integrations UI. */
export function gdsStatus(): {
  flights: { amadeus: boolean; sabre: boolean; anyConfigured: boolean };
  hotels: { amadeus: boolean; hotelbeds: boolean; anyConfigured: boolean };
} {
  return {
    flights: {
      amadeus: hasAmadeus(),
      sabre: hasSabre(),
      anyConfigured: hasAmadeus() || hasSabre(),
    },
    hotels: {
      amadeus: hasAmadeus(),
      hotelbeds: hasHotelbeds(),
      anyConfigured: hasAmadeus() || hasHotelbeds(),
    },
  };
}
