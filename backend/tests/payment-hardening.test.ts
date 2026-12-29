import crypto from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { verifyStripeWebhook } from "../src/services/stripe";
import { verifyPayPalWebhook } from "../src/services/paypal";
import { phoneMatches } from "../src/modules/customer-auth.routes";
import { hitWindow } from "../src/lib/rate-limit-store";

const stripeSecret = "whsec_test_secret_123";
const nowSeconds = () => Math.floor(Date.now() / 1000);

function stripeHeader(body: string, secret: string, timestamp = nowSeconds(), extraV1?: string) {
  const sig = crypto.createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");
  return `t=${timestamp},v1=${sig}${extraV1 ? `,v1=${extraV1}` : ""}`;
}

describe("Stripe webhook verification", () => {
  const body = '{"id":"evt_1","type":"checkout.session.completed"}';

  it("accepts a fresh valid signature over the raw body", () => {
    expect(verifyStripeWebhook(body, stripeHeader(body, stripeSecret), stripeSecret)).toBe(true);
  });

  it("rejects stale timestamps outside the tolerance window", () => {
    const old = nowSeconds() - 301;
    expect(verifyStripeWebhook(body, stripeHeader(body, stripeSecret, old), stripeSecret)).toBe(false);
  });

  it("still accepts a timestamp inside the configured tolerance", () => {
    const recent = nowSeconds() - 60;
    expect(verifyStripeWebhook(body, stripeHeader(body, stripeSecret, recent), stripeSecret)).toBe(true);
  });

  it("accepts a matching signature when multiple v1 signatures are present (rotation)", () => {
    const header = stripeHeader(body, stripeSecret, nowSeconds(), "0".repeat(64));
    expect(verifyStripeWebhook(body, header, stripeSecret)).toBe(true);
  });

  it("rejects tampered bodies, wrong secrets and malformed headers", () => {
    const header = stripeHeader(body, stripeSecret);
    expect(verifyStripeWebhook(body + " ", header, stripeSecret)).toBe(false);
    expect(verifyStripeWebhook(body, header, "whsec_wrong")).toBe(false);
    expect(verifyStripeWebhook(body, "v1=deadbeef", stripeSecret)).toBe(false);
    expect(verifyStripeWebhook(body, `t=${nowSeconds()},v1=short`, stripeSecret)).toBe(false);
    expect(verifyStripeWebhook(body, undefined, stripeSecret)).toBe(false);
    expect(verifyStripeWebhook(body, header, "")).toBe(false);
  });
});

describe("PayPal webhook verification", () => {
  const raw = JSON.stringify({
    id: "WH-1",
    event_type: "PAYMENT.CAPTURE.COMPLETED",
    resource: { id: "CAPTURE-1" },
  });
  const headers = {
    authAlgo: "SHA256withRSA",
    certUrl: "https://api.sandbox.paypal.com/v1/notifications/certs/CERT-1",
    transmissionId: "tx-1",
    transmissionSig: "sig",
    transmissionTime: "2026-01-01T00:00:00Z",
  };
  const credentials = {
    webhookId: "WH-ID-1",
    clientId: "client",
    clientSecret: "secret",
    environment: "sandbox" as const,
  };

  function mockFetch(verifyStatus = "SUCCESS", status = 200) {
    return vi.fn(async (url: string | URL | Request) => {
      const target = String(url);
      if (target.endsWith("/v1/oauth2/token")) {
        return new Response(JSON.stringify({ access_token: "token-1" }), { status: 200 });
      }
      if (target.endsWith("/v1/notifications/verify-webhook-signature")) {
        return new Response(JSON.stringify({ verification_status: verifyStatus }), { status });
      }
      return new Response("not found", { status: 404 });
    }) as unknown as typeof fetch;
  }

  it("calls PayPal's verification API with the event and accepts SUCCESS", async () => {
    const fetchImpl = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      const target = String(url);
      if (target.endsWith("/v1/oauth2/token")) {
        return new Response(JSON.stringify({ access_token: "token-1" }), { status: 200 });
      }
      expect(target).toContain("api-m.sandbox.paypal.com/v1/notifications/verify-webhook-signature");
      const body = JSON.parse(String(init?.body));
      expect(body.webhook_id).toBe("WH-ID-1");
      expect(body.transmission_id).toBe("tx-1");
      expect(body.webhook_event.id).toBe("WH-1");
      return new Response(JSON.stringify({ verification_status: "SUCCESS" }), { status: 200 });
    }) as unknown as typeof fetch;
    await expect(verifyPayPalWebhook(raw, headers, credentials, fetchImpl)).resolves.toBe(true);
  });

  it("rejects non-SUCCESS responses and verification failures", async () => {
    await expect(verifyPayPalWebhook(raw, headers, credentials, mockFetch("FAILURE"))).resolves.toBe(false);
    await expect(verifyPayPalWebhook(raw, headers, credentials, mockFetch("SUCCESS", 500))).resolves.toBe(false);
  });

  it("rejects certificate URLs outside paypal.com and missing headers", async () => {
    for (const certUrl of [
      "https://evilpaypal.com/cert",
      "https://paypal.com.evil.com/cert",
      "http://127.0.0.1/cert",
      "not-a-url",
    ]) {
      await expect(
        verifyPayPalWebhook(raw, { ...headers, certUrl }, credentials, mockFetch()),
      ).resolves.toBe(false);
    }
    await expect(
      verifyPayPalWebhook(raw, { ...headers, transmissionSig: undefined }, credentials, mockFetch()),
    ).resolves.toBe(false);
    await expect(
      verifyPayPalWebhook(raw, headers, { ...credentials, webhookId: "" }, mockFetch()),
    ).resolves.toBe(false);
  });
});

describe("customer portal phone matching", () => {
  it("matches full numbers with or without country code", () => {
    expect(phoneMatches("+91 98765 43210", "9876543210")).toBe(true);
    expect(phoneMatches("09876543210", "9876543210")).toBe(true);
    expect(phoneMatches("919876543210", "9876543210")).toBe(true);
    expect(phoneMatches("9876543210", "9876543210")).toBe(true);
  });

  it("does not match partial numbers, fragments or unrelated numbers", () => {
    expect(phoneMatches("9876543210", "76543210")).toBe(false);
    expect(phoneMatches("9876543210", "654321")).toBe(false);
    expect(phoneMatches("9876543210", "86543210")).toBe(false);
    expect(phoneMatches("9876543210", "9876543211")).toBe(false);
    expect(phoneMatches("", "9876543210")).toBe(false);
    expect(phoneMatches("null", "9876543210")).toBe(false);
    expect(phoneMatches(null, "9876543210")).toBe(false);
  });
});

describe("hitWindow throttle", () => {
  it("enforces the limit in the in-memory fallback and resets per key", async () => {
    const memory = new Map<string, { count: number; resetAt: number }>();
    const keyA = `test-a-${Date.now()}-${Math.random()}`;
    const keyB = `test-b-${Date.now()}-${Math.random()}`;
    expect(await hitWindow(keyA, 60_000, 3, memory)).toBe(true);
    expect(await hitWindow(keyA, 60_000, 3, memory)).toBe(true);
    expect(await hitWindow(keyA, 60_000, 3, memory)).toBe(true);
    expect(await hitWindow(keyA, 60_000, 3, memory)).toBe(false);
    expect(await hitWindow(keyB, 60_000, 3, memory)).toBe(true);
  });
});
