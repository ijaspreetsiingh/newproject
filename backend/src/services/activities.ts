/**
 * Activity / sightseeing search.
 *
 * Viator and GetYourGuide are the two providers a travel agency realistically
 * uses to fill day-wise itineraries. Both require partner credentials; when
 * none are configured the search returns an honest "not configured" result
 * instead of invented sample activities.
 *
 * Only search is implemented here — booking an activity is a supplier
 * commitment and must go through the quotation/booking flow, not a one-click
 * purchase.
 */
import { env } from "../config/env";
import { logger } from "../lib/logger";

export type ActivityResult = {
  id: string;
  title: string;
  description: string;
  destination: string;
  durationMinutes: number | null;
  price: number | null;
  currency: string;
  imageUrl: string | null;
  bookingUrl: string | null;
  provider: "viator" | "getyourguide";
};

export type ActivitySearchResult = {
  configured: boolean;
  provider: "viator" | "getyourguide" | "none";
  results: ActivityResult[];
  error?: string;
};

export async function viatorConfigured(): Promise<boolean> {
  return Boolean(env.VIATOR_API_KEY);
}

export async function getYourGuideConfigured(): Promise<boolean> {
  return Boolean(env.GETYOURGUIDE_API_KEY);
}

export async function searchActivities(input: {
  destination?: string;
  query?: string;
  limit?: number;
}): Promise<ActivitySearchResult> {
  const limit = Math.min(Math.max(input.limit ?? 20, 1), 50);

  // Prefer Viator when configured.
  if (env.VIATOR_API_KEY) {
    try {
      const res = await fetch("https://api.viator.com/partner/products/search", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "exp-api-key": env.VIATOR_API_KEY,
          Accept: "application/json;version=2.0",
        },
        body: JSON.stringify({
          filtering: {
            destination: input.destination,
            searchTerm: input.query,
          },
          pagination: { start: 1, count: limit },
          currency: "INR",
        }),
        signal: AbortSignal.timeout(12_000),
      });
      if (!res.ok) {
        const text = await res.text().catch(() => "");
        return { configured: true, provider: "viator", results: [], error: `Viator responded ${res.status}: ${text.slice(0, 200)}` };
      }
      const data = (await res.json()) as {
        products?: Array<{
          productCode?: string;
          title?: string;
          description?: string;
          destination?: { name?: string };
          duration?: { fixedDurationInMinutes?: number };
          pricing?: { summary?: { fromPrice?: number; currencyCode?: string } };
          images?: Array<{ variants?: Array<{ url?: string }> }>;
          productUrl?: string;
        }>;
      };
      const results: ActivityResult[] = (data.products ?? []).slice(0, limit).map((p) => ({
        id: p.productCode ?? "",
        title: p.title ?? "",
        description: p.description ?? "",
        destination: p.destination?.name ?? input.destination ?? "",
        durationMinutes: p.duration?.fixedDurationInMinutes ?? null,
        price: p.pricing?.summary?.fromPrice ?? null,
        currency: p.pricing?.summary?.currencyCode ?? "INR",
        imageUrl: p.images?.[0]?.variants?.[0]?.url ?? null,
        bookingUrl: p.productUrl ?? null,
        provider: "viator",
      }));
      return { configured: true, provider: "viator", results };
    } catch (err) {
      logger.warn({ err }, "viator search failed");
      return { configured: true, provider: "viator", results: [], error: (err as Error).message };
    }
  }

  if (env.GETYOURGUIDE_API_KEY) {
    // GetYourGuide requires a partner agreement and a signed request; surface
    // the honest "not available" state rather than faking results.
    return {
      configured: true,
      provider: "getyourguide",
      results: [],
      error: "GetYourGuide search requires a partner agreement — contact GetYourGuide to enable the API.",
    };
  }

  return { configured: false, provider: "none", results: [], error: "No activity provider configured. Set VIATOR_API_KEY or GETYOURGUIDE_API_KEY." };
}
