import crypto from "node:crypto";
import type { NextFunction, Response } from "express";
import { describe, expect, it } from "vitest";
import { verifyWebhookSignature } from "../src/services/payments";
import { permissionsForApiKeyScopes } from "../src/domain/rbac";
import { isSecretKey, maskValue, redactPii, redactSecrets, scrubText } from "../src/lib/redact";
import { buildSentryEnvelope } from "../src/services/sentry";
import { securityHeaders } from "../src/middlewares/security";
import { signUnsubscribeToken, verifyUnsubscribeToken } from "../src/services/unsubscribe";

const sign = (body: string, secret: string) =>
  crypto.createHmac("sha256", secret).update(body).digest("hex");

/**
 * Payment webhooks move money, so the two things that must never drift are:
 * the bytes that were signed are the bytes that were verified, and a secret
 * that is missing or wrong fails closed instead of throwing a 500.
 */
describe("Razorpay webhook signature", () => {
  const secret = "whsec_company_specific_0001";

  it("accepts a signature computed over the exact raw body", async () => {
    const raw = '{"event":"payment.captured","payload":{"payment":{"entity":{"id":"pay_1"}}}}';
    await expect(verifyWebhookSignature(raw, sign(raw, secret), secret)).resolves.toBe(true);
  });

  it("rejects a signature made with a different organisation's secret", async () => {
    const raw = '{"event":"payment.captured"}';
    await expect(
      verifyWebhookSignature(raw, sign(raw, "whsec_someone_else"), secret),
    ).resolves.toBe(false);
  });

  it("refuses an unparseable/absent secret or signature", async () => {
    const raw = '{"event":"payment.captured"}';
    await expect(verifyWebhookSignature(raw, undefined, secret)).resolves.toBe(false);
    await expect(verifyWebhookSignature(raw, sign(raw, secret), "")).resolves.toBe(false);
  });

  it("returns false instead of throwing on a truncated signature", async () => {
    // timingSafeEqual throws on a length mismatch; a webhook must answer 400,
    // not crash the process with a 500.
    const raw = '{"event":"payment.captured"}';
    await expect(verifyWebhookSignature(raw, "deadbeef", secret)).resolves.toBe(false);
  });

  it("does not accept a signature over re-serialised JSON", async () => {
    // Exactly the bug raw-body capture exists to prevent: the same event,
    // different whitespace, different signature.
    const received = '{"event": "payment.captured", "id": "evt_1"}';
    const reserialised = JSON.stringify(JSON.parse(received));
    await expect(
      verifyWebhookSignature(received, sign(reserialised, secret), secret),
    ).resolves.toBe(false);
  });
});

/**
 * An API key is a machine identity that usually lives in someone else's
 * dashboard. Granting it the power to delete records or approve refunds by
 * default is how an integration leak becomes a money loss.
 */
describe("API key scopes", () => {
  it("defaults to read-only", () => {
    const permissions = permissionsForApiKeyScopes([]);
    expect(permissions.actions).toEqual(["view", "export"]);
  });

  it("write allows create/edit but never delete or approve", () => {
    const permissions = permissionsForApiKeyScopes(["read", "write"]);
    expect(permissions.actions).toContain("create");
    expect(permissions.actions).toContain("edit");
    expect(permissions.actions).not.toContain("delete");
    expect(permissions.actions).not.toContain("approve");
  });

  it("treats legacy wildcard keys as read + write, not admin", () => {
    const permissions = permissionsForApiKeyScopes(["*"]);
    expect(permissions.actions).toEqual(["view", "export", "create", "edit"]);
    expect(permissions.modules).toBe("*");
  });

  it("only an explicit admin scope grants everything", () => {
    expect(permissionsForApiKeyScopes(["admin"])).toEqual({ modules: "*", actions: "*" });
  });
});

describe("secret redaction", () => {
  it("recognises credential-shaped keys", () => {
    for (const key of ["password", "apiKey", "api_key", "keySecret", "webhookSecret", "token"]) {
      expect(isSecretKey(key)).toBe(true);
    }
    expect(isSecretKey("host")).toBe(false);
    expect(isSecretKey("port")).toBe(false);
  });

  it("masks nested credentials but keeps the shape readable", () => {
    const redacted = redactSecrets({
      email: { host: "smtp.zoho.in", port: 465, pass: "supersecretpass" },
      whatsapp: { phoneNumberId: "12345", token: "EAAG-long-lived-token" },
    });
    expect(redacted.email.host).toBe("smtp.zoho.in");
    expect(redacted.email.port).toBe(465);
    expect(redacted.email.pass).not.toContain("supersecretpass");
    expect(redacted.whatsapp.token).not.toContain("long-lived");
    // Short values must not be revealed by the mask either.
    expect(maskValue("abc")).toBe("••••");
  });
});

describe("PII scrubbing for logs and error reports", () => {
  it("masks emails, phone numbers, tokens and secret query params in free text", () => {
    const raw =
      "Lead Priya priya.mehta@example.com phone +91 98765 43210 failed with " +
      "Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1c2VyLTEifQ.signature123 at " +
      "/api/v1/public/portal?email=priya.mehta@example.com&token=abc123";
    const scrubbed = scrubText(raw);
    expect(scrubbed).not.toContain("priya.mehta@example.com");
    expect(scrubbed).not.toContain("98765");
    expect(scrubbed).not.toContain("eyJhbGci");
    expect(scrubbed).not.toContain("abc123");
    expect(scrubbed).toContain("[email]");
    expect(scrubbed).toContain("[phone]");
    expect(scrubbed).toContain("[redacted]");
  });

  it("redacts personal-data keys and secrets deeply without destroying structure", () => {
    const redacted = redactPii({
      requestId: "req-1",
      email: "priya@example.com",
      phone: "+91 98765 43210",
      passport: "Z1234567",
      nested: {
        contactEmail: "rahul@example.com",
        note: "called priya@example.com from 9876543210",
        password: "supersecretpass",
      },
      channels: { whatsapp: true },
    });
    expect(redacted.requestId).toBe("req-1");
    expect(redacted.email).toBe("[redacted]");
    expect(redacted.phone).toBe("[redacted]");
    expect(redacted.passport).toBe("[redacted]");
    expect(redacted.nested.contactEmail).toBe("[redacted]");
    expect(redacted.nested.note).not.toContain("priya@example.com");
    expect(redacted.nested.note).not.toContain("9876543210");
    expect(redacted.nested.password).not.toContain("supersecretpass");
    expect(redacted.channels.whatsapp).toBe(true);
  });

  it("scrubs Sentry envelopes before they leave the process", () => {
    const { body } = buildSentryEnvelope(
      new Error("Invoice failed for priya@example.com (token=abc123)"),
      {
        requestId: "req-9",
        email: "priya@example.com",
        phone: "9876543210",
        authorization: "Bearer super-secret-token",
      },
      { dsn: "https://key@sentry.example/1", environment: "test" },
    );
    expect(body).not.toContain("priya@example.com");
    expect(body).not.toContain("9876543210");
    expect(body).not.toContain("super-secret-token");
    expect(body).toContain("req-9");
  });
});

describe("security headers", () => {
  function run() {
    const headers = new Map<string, string>();
    const res = {
      setHeader: (name: string, value: string) => headers.set(name.toLowerCase(), value),
      removeHeader: (name: string) => headers.delete(name.toLowerCase()),
    } as unknown as Response;
    const next: NextFunction = () => undefined;
    securityHeaders({} as never, res, next);
    return headers;
  }

  it("sets a restrictive CSP and clickjacking headers on every response", () => {
    const headers = run();
    const csp = headers.get("content-security-policy") ?? "";
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(headers.get("x-frame-options")).toBe("DENY");
    expect(headers.get("x-content-type-options")).toBe("nosniff");
    expect(headers.get("referrer-policy")).toBe("strict-origin-when-cross-origin");
    expect(headers.get("permissions-policy")).toContain("camera=()");
    expect(headers.get("cross-origin-opener-policy")).toBe("same-origin");
  });

  it("adds HSTS and upgrade-insecure-requests only in production", () => {
    const previous = process.env.NODE_ENV;
    try {
      process.env.NODE_ENV = "development";
      expect(run().has("strict-transport-security")).toBe(false);
      process.env.NODE_ENV = "production";
      const prod = run();
      expect(prod.get("strict-transport-security")).toContain("max-age=31536000");
      expect(prod.get("content-security-policy")).toContain("upgrade-insecure-requests");
    } finally {
      if (previous === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = previous;
    }
  });
});

describe("unsubscribe links", () => {
  it("round-trips the organisation and the address", () => {
    const token = signUnsubscribeToken("org_1", "Priya@Example.com");
    const claims = verifyUnsubscribeToken(token);
    expect(claims.org).toBe("org_1");
    expect(claims.email).toBe("priya@example.com");
  });

  it("rejects a tampered token", () => {
    const token = signUnsubscribeToken("org_1", "priya@example.com");
    const [header, payload, signature] = token.split(".");
    // Swap the address in the payload while keeping the original signature.
    const forged = JSON.parse(Buffer.from(payload!, "base64url").toString("utf8"));
    forged.email = "someone-else@example.com";
    const tampered = [
      header,
      Buffer.from(JSON.stringify(forged), "utf8").toString("base64url"),
      signature,
    ].join(".");
    expect(() => verifyUnsubscribeToken(tampered)).toThrow();
  });
});
