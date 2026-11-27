import { env } from "../config/env";
import { searchFlightOffers } from "./amadeus";

const NOT_CONFIGURED_MESSAGE =
  "Live fares are not connected yet. Add your Amadeus or Sabre credentials in " +
  "Settings → Connected systems, or record the booking by hand — the ticketing " +
  "queue and deadlines work either way.";

function hasAmadeus(): boolean {
  return Boolean(env.AMADEUS_CLIENT_ID && env.AMADEUS_CLIENT_SECRET) ||
    Boolean(process.env.AMADEUS_API_KEY);
}

function hasSabre(): boolean {
  return Boolean(process.env.SABRE_CLIENT_ID);
}

export type GdsConfiguredResult = {
  configured: boolean;
  results: unknown[];
  message: string;
};

export async function searchFlights(input: {
  from: string;
  to: string;
  date: string;
  adults?: number;
}): Promise<GdsConfiguredResult> {
  if (!hasAmadeus() && !hasSabre()) {
    return { configured: false, results: [], message: NOT_CONFIGURED_MESSAGE };
  }

  if (env.AMADEUS_CLIENT_ID && env.AMADEUS_CLIENT_SECRET) {
    try {
      const { offers } = await searchFlightOffers({
        origin: input.from,
        destination: input.to,
        date: input.date,
        adults: input.adults ?? 1,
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

  if (process.env.AMADEUS_API_KEY) {
    return {
      configured: true,
      results: [],
      message:
        "Amadeus is half set up: the client secret is missing. Add it on the server " +
        "to see live fares.",
    };
  }

  return {
    configured: true,
    results: [],
    message:
      "Live fares are not connected for Sabre yet. Use Amadeus, or record the " +
      "reservation by hand — the PNR queue and its deadlines still work.",
  };
}

export async function searchHotels(input: {
  city: string;
  checkIn: string;
  checkOut: string;
  adults?: number;
}): Promise<GdsConfiguredResult> {
  if (!hasAmadeus() && !hasSabre()) {
    return { configured: false, results: [], message: NOT_CONFIGURED_MESSAGE };
  }

  if (env.AMADEUS_CLIENT_ID && env.AMADEUS_CLIENT_SECRET) {
    try {
      const baseUrl = env.AMADEUS_HOST.replace(/\/$/, "");
      // Amadeus access token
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
      const params = new URLSearchParams({
        cityCode: input.city,
        checkInDate: input.checkIn,
        checkOutDate: input.checkOut,
        adults: String(input.adults ?? 1),
      });
      const response = await fetch(`${baseUrl}/v3/shopping/hotel-offers?${params.toString()}`, {
        headers: { Authorization: `Bearer ${tokenPayload.access_token}` },
      });
      const payload = (await response.json().catch(() => null)) as
        | { data?: unknown[]; errors?: Array<{ detail?: string }> }
        | null;
      if (!response.ok) {
        throw new Error(payload?.errors?.[0]?.detail ?? `Amadeus returned ${response.status}`);
      }
      const results = payload?.data ?? [];
      return {
        configured: true,
        results,
        message: results.length ? "" : "No hotels found for that city and dates.",
      };
    } catch (error) {
      return {
        configured: true,
        results: [],
        message: `Amadeus request failed: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
  }

  return {
    configured: true,
    results: [],
    message:
      "Live hotel prices are not connected for this provider yet. Add Amadeus hotel " +
      "credentials, or record the stay by hand — rate plans and vouchers still work.",
  };
}