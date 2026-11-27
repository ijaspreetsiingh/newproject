/**
 * Live foreign-exchange rates.
 *
 * Fetches from ExchangeRate-API (free tier, no key required for a subset of
 * currencies) and caches for 1 hour in memory. The cache means a workspace
 * never sees stale prices for more than an hour without hammering a third-party
 * API on every request.
 *
 * The workspace can override any rate in Settings → Tax settings (stored in
 * organization.settings.fxRates). Manual overrides always win: a finance team
 * that locked the USD rate at 85 for a contract must see 85, not whatever
 * the market moved to this morning.
 *
 * Data source: open.er-api.com (free, no signup, up to 1 500 req/month).
 * Falls back to the hardcoded DEFAULT_FX_RATES when the API is unreachable.
 */

import { logger } from "../lib/logger";
import { DEFAULT_FX_RATES } from "../lib/fx";

const ER_API_BASE = "https://open.er-api.com/v6/latest/INR";

/** Currencies relevant to Indian travel agencies. */
export const TRACKED_CURRENCIES = [
  "INR", "USD", "EUR", "GBP", "AED", "SGD", "THB", "MYR", "IDR",
  "JPY", "NPR", "LKR", "BHD", "KWD", "OMR", "QAR", "SAR", "MUR",
  "ZAR", "MXN", "CAD", "AUD", "NZD", "CHF",
];

type Cache = {
  rates: Record<string, number>;
  fetchedAt: number;
};

let _cache: Cache | null = null;
const TTL_MS = 60 * 60 * 1000; // 1 hour

/**
 * Returns live INR-based rates with 1-hour cache.
 * Fail-open: returns hardcoded defaults on network or parse error.
 */
export async function fetchLiveRates(): Promise<Record<string, number>> {
  if (_cache && Date.now() - _cache.fetchedAt < TTL_MS) {
    return _cache.rates;
  }

  try {
    const res = await fetch(ER_API_BASE, {
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) throw new Error(`ExchangeRate-API responded ${res.status}`);

    const data = (await res.json()) as {
      result?: string;
      rates?: Record<string, number>;
    };

    if (data.result !== "success" || !data.rates) {
      throw new Error("Unexpected response shape from ExchangeRate-API");
    }

    // The API returns "how many units of X per 1 INR".
    // We store "how many INR per 1 unit of X" = 1 / rate.
    const rates: Record<string, number> = { INR: 1 };
    for (const code of TRACKED_CURRENCIES) {
      const r = data.rates[code];
      if (typeof r === "number" && r > 0 && code !== "INR") {
        // Rate from API: 1 INR = r units of `code`  →  1 unit of `code` = 1/r INR
        rates[code] = Math.round((1 / r) * 10000) / 10000;
      }
    }

    _cache = { rates, fetchedAt: Date.now() };
    logger.info({ currencies: Object.keys(rates).length }, "FX rates refreshed");
    return rates;
  } catch (err) {
    logger.warn({ err }, "FX live fetch failed — using default rates");
    return { ...DEFAULT_FX_RATES };
  }
}

/** Returns the last cached rates (or defaults) without network call. */
export function getCachedRates(): Record<string, number> {
  return _cache?.rates ?? { ...DEFAULT_FX_RATES };
}

/** Returns cache metadata for the settings panel. */
export function getFxCacheInfo(): {
  fetchedAt: string | null;
  ageSeconds: number | null;
  source: "live" | "default";
} {
  if (!_cache) return { fetchedAt: null, ageSeconds: null, source: "default" };
  return {
    fetchedAt: new Date(_cache.fetchedAt).toISOString(),
    ageSeconds: Math.floor((Date.now() - _cache.fetchedAt) / 1000),
    source: "live",
  };
}

/** Force a cache bust — called by the /settings/fx/refresh endpoint. */
export function bustFxCache(): void {
  _cache = null;
}
