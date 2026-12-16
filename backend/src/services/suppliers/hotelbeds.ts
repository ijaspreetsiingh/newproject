/**
 * Hotelbeds adapter (Phase 1: health check only).
 *
 * Hotelbeds authenticates every call with a signature:
 *   X-Signature = SHA256(apiKey + secret + epochSeconds)
 * The status endpoint is read-only, so testing credentials never touches
 * inventory or creates a booking.
 */
import crypto from "node:crypto";
import { z } from "zod";
import type {
  HealthResult,
  SupplierAdapter,
  SupplierContext,
  SupplierCredentials,
} from "./types";

const HOSTS: Record<string, string> = {
  sandbox: "https://api.test.hotelbeds.com",
  production: "https://api.hotelbeds.com",
};

export const hotelbedsAdapter: SupplierAdapter = {
  key: "hotelbeds",
  name: "Hotelbeds",
  category: "hotel",
  credentialSchema: z.object({
    apiKey: z.string().min(1).max(300),
    secret: z.string().min(1).max(1000),
    host: z.string().url().max(300).optional(),
  }),
  capabilities: [{ product: "HOTEL", scope: "BOTH" }],

  async health(credentials: SupplierCredentials, ctx: SupplierContext): Promise<HealthResult> {
    const started = Date.now();
    const host = (credentials.host || HOSTS[ctx.environment] || HOSTS.sandbox).replace(/\/$/, "");
    const apiKey = credentials.apiKey ?? "";
    const secret = credentials.secret ?? "";
    const signature = crypto
      .createHash("sha256")
      .update(`${apiKey}${secret}${Math.floor(Date.now() / 1000)}`)
      .digest("hex");

    try {
      const response = await fetch(`${host}/hotel-api/1.0/status`, {
        method: "GET",
        headers: {
          Accept: "application/json",
          "Api-key": apiKey,
          "X-Signature": signature,
        },
        signal: ctx.signal ?? AbortSignal.timeout(12_000),
      });
      const latencyMs = Date.now() - started;

      if (response.status === 401 || response.status === 403) {
        return {
          ok: false,
          code: "AUTH_FAILED",
          message: "Hotelbeds rejected the API key or secret.",
          latencyMs,
        };
      }
      if (!response.ok) {
        return {
          ok: false,
          code: "SUPPLIER_DOWN",
          message: `Hotelbeds returned HTTP ${response.status} for the status endpoint.`,
          latencyMs,
        };
      }

      return {
        ok: true,
        message: `Hotelbeds accepted the signature in ${latencyMs} ms.`,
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
          ? "Hotelbeds did not respond within 12 seconds."
          : "Could not reach Hotelbeds. Check the host and the server's network access.",
        latencyMs,
      };
    }
  },
};
