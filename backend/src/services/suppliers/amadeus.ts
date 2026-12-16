/**
 * Amadeus flight adapter (Phase 1: health check only).
 *
 * Search/order logic still lives in `services/amadeus.ts`; this adapter is the
 * supplier-agnostic entry point and will absorb that code next. The health
 * check is the same OAuth token exchange every Amadeus call needs, so it is a
 * real credential test, not a ping.
 */
import { z } from "zod";
import type {
  HealthResult,
  SupplierAdapter,
  SupplierContext,
  SupplierCredentials,
} from "./types";

const HOSTS: Record<string, string> = {
  sandbox: "https://test.api.amadeus.com",
  production: "https://api.amadeus.com",
};

export const amadeusFlightAdapter: SupplierAdapter = {
  key: "amadeus",
  name: "Amadeus",
  category: "flight",
  credentialSchema: z.object({
    clientId: z.string().min(1).max(300),
    clientSecret: z.string().min(1).max(1000),
    host: z.string().url().max(300).optional(),
  }),
  capabilities: [{ product: "FLIGHT", scope: "BOTH", multiCity: true }],

  async health(credentials: SupplierCredentials, ctx: SupplierContext): Promise<HealthResult> {
    const started = Date.now();
    const host = (credentials.host || HOSTS[ctx.environment] || HOSTS.sandbox).replace(/\/$/, "");

    try {
      const response = await fetch(`${host}/v1/security/oauth2/token`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "client_credentials",
          client_id: credentials.clientId ?? "",
          client_secret: credentials.clientSecret ?? "",
        }),
        signal: ctx.signal ?? AbortSignal.timeout(12_000),
      });
      const latencyMs = Date.now() - started;

      if (response.status === 401 || response.status === 403) {
        return {
          ok: false,
          code: "AUTH_FAILED",
          message: "Amadeus rejected these credentials. Check the API key and secret.",
          latencyMs,
        };
      }
      if (response.status === 429) {
        return {
          ok: false,
          code: "RATE_LIMITED",
          message: "Amadeus rate-limited the test. Credentials look valid; try again shortly.",
          latencyMs,
        };
      }
      if (!response.ok) {
        return {
          ok: false,
          code: "SUPPLIER_DOWN",
          message: `Amadeus returned HTTP ${response.status}.`,
          latencyMs,
        };
      }

      return {
        ok: true,
        message: `Amadeus issued an access token in ${latencyMs} ms.`,
        latencyMs,
        details: { host },
      };
    } catch (error) {
      const latencyMs = Date.now() - started;
      const timedOut = error instanceof Error && error.name === "AbortError";
      return {
        ok: false,
        code: timedOut ? "SUPPLIER_TIMEOUT" : "UNKNOWN",
        message: timedOut
          ? "Amadeus did not respond within 12 seconds."
          : "Could not reach Amadeus. Check the host and the server's network access.",
        latencyMs,
      };
    }
  },
};
