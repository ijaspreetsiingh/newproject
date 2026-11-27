const NOT_CONFIGURED: Record<string, string> = {
  viator: "Viator not configured — add VIATOR_API_KEY in Settings",
  getyourguide: "GetYourGuide not configured — add GETYOURGUIDE_API_KEY in Settings",
};

export type ProviderFeedResult = {
  configured: boolean;
  results: unknown[];
  message: string;
};

function providerConfigured(provider: string): boolean {
  if (provider === "viator") return Boolean(process.env.VIATOR_API_KEY);
  if (provider === "getyourguide") return Boolean(process.env.GETYOURGUIDE_API_KEY);
  if (provider === "wikivoyage") return true;
  return false;
}

export async function fetchItineraries(provider: string): Promise<ProviderFeedResult> {
  const p = String(provider || "").toLowerCase();
  if (!providerConfigured(p)) {
    return { configured: false, results: [], message: NOT_CONFIGURED[p] || "Provider not configured" };
  }

  if (p === "wikivoyage") {
    try {
      const res = await fetch(
        "https://en.wikivoyage.org/w/api.php?action=query&list=search&srsearch=itinerary&format=json&origin=*",
      );
      const data = (await res.json().catch(() => null)) as { query?: { search?: unknown[] } } | null;
      const results = data?.query?.search ?? [];
      return { configured: true, results, message: results.length ? "" : "No itineraries found." };
    } catch (error) {
      return { configured: true, results: [], message: `Wikivoyage request failed: ${error instanceof Error ? error.message : String(error)}` };
    }
  }

  const key = p === "viator" ? process.env.VIATOR_API_KEY : process.env.GETYOURGUIDE_API_KEY;
  try {
    const url =
      p === "viator"
        ? "https://api.viator.com/partner/products/search"
        : "https://api.getyourguide.com/1/tours";
    const res = await fetch(url, {
      headers: p === "viator" ? { "exp-api-key": key || "", Accept: "application/json" } : { "X-ACCESS-TOKEN": key || "", Accept: "application/json" },
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      return { configured: true, results: [], message: `${p} returned ${res.status}` };
    }
    const results = Array.isArray(data) ? data : (((data as any)?.data ?? (data as any)?.products) ?? []);
    return { configured: true, results, message: results.length ? "" : "No itineraries returned." };
  } catch (error) {
    return { configured: true, results: [], message: `${p} request failed: ${error instanceof Error ? error.message : String(error)}` };
  }
}

export async function fetchSightseeing(provider: string, city: string): Promise<ProviderFeedResult> {
  const p = String(provider || "").toLowerCase();
  if (!providerConfigured(p)) {
    return { configured: false, results: [], message: NOT_CONFIGURED[p] || "Provider not configured" };
  }

  if (p === "wikivoyage") {
    try {
      const res = await fetch(
        `https://en.wikivoyage.org/w/api.php?action=query&prop=extracts&exintro=&explaintext=&titles=${encodeURIComponent(city)}&format=json&origin=*`,
      );
      const data = (await res.json().catch(() => null)) as { query?: { pages?: Record<string, { extract?: string; title?: string }> } } | null;
      const pages = Object.values(data?.query?.pages ?? {});
      const results = pages.map((pg) => ({ title: pg.title, summary: pg.extract }));
      return { configured: true, results, message: results.length ? "" : "No sightseeing found." };
    } catch (error) {
      return { configured: true, results: [], message: `Wikivoyage request failed: ${error instanceof Error ? error.message : String(error)}` };
    }
  }

  // Viator/GetYourGuide sightseeing shares the same search surface; reuse itineraries.
  return fetchItineraries(p);
}