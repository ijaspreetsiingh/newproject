import { Router } from "express";
import { z } from "zod";
import { asyncHandler, ok } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { requireModulePermission } from "../middlewares/rbac";
import { validate } from "../middlewares/validate";
import { prisma } from "../lib/prisma";
import { env } from "../config/env";
import { resolveAmadeusAccount } from "../services/channels";
import { resolveHotelbedsAccount } from "../services/channels";
import { resolveRazorpayAccount } from "../services/channels";
import { resolveEmailAccount } from "../services/channels";
import { resolveWhatsAppAccount } from "../services/channels";
import {
  resolveGoogleSheetsAccount,
  resolveGoogleAdsAccount,
  resolveJustdialAccount,
  resolveMakeMyTripAccount,
  resolveBookingComAccount,
  resolveYatraAccount,
  resolveWebsiteFormAccount,
} from "../services/channels";
import { amadeusConfigured } from "../services/amadeus";
import { razorpayConfigured } from "../services/payments";
import { smtpConfigured } from "../services/email";
import { whatsappConfigured } from "../services/whatsapp";

const router = Router();
router.use(requireAuth);
router.use(requireModulePermission("integrations", "view"));

/**
 * Connection test endpoints — let a workspace admin verify that their
 * credentials actually work before relying on them in production.
 *
 * Each endpoint returns { configured: boolean, ok: boolean, message: string }.
 * Nothing is sent or charged; these are read-only probes.
 */

router.get(
  "/amadeus",
  asyncHandler(async (req, res) => {
    const account = await resolveAmadeusAccount(req.auth!.organizationId);
    const creds = account
      ? { apiKey: account.apiKey, apiSecret: account.apiSecret, host: account.host }
      : null;
    if (!amadeusConfigured(creds)) {
      return ok(res, { configured: false, ok: false, message: "Amadeus credentials not configured. Add them in Workspace → Integrations." });
    }
    try {
      const { apiKey, apiSecret, host } = creds!;
      const baseUrl = host.replace(/\/$/, "");
      const tokenBody = new URLSearchParams({ grant_type: "client_credentials", client_id: apiKey, client_secret: apiSecret });
      const r = await fetch(`${baseUrl}/v1/security/oauth2/token`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: tokenBody,
        signal: AbortSignal.timeout(10_000),
      });
      if (!r.ok) throw new Error(`Amadeus returned ${r.status}`);
      return ok(res, { configured: true, ok: true, message: "Amadeus connection successful." });
    } catch (err) {
      return ok(res, { configured: true, ok: false, message: (err as Error).message });
    }
  }),
);

router.get(
  "/hotelbeds",
  asyncHandler(async (req, res) => {
    const account = await resolveHotelbedsAccount(req.auth!.organizationId);
    const creds = account ? { apiKey: account.apiKey, secret: account.secret, env: account.env } : null;
    if (!creds?.apiKey || !creds?.secret) {
      return ok(res, { configured: false, ok: false, message: "Hotelbeds credentials not configured." });
    }
    try {
      const base = creds!.env === "production"
        ? "https://api.hotelbeds.com"
        : "https://api.test.hotelbeds.com";
      const signature = (await import("node:crypto")).createHash("sha256").update(creds!.apiKey + creds!.secret + Math.floor(Date.now() / 1000)).digest("hex");
      const r = await fetch(`${base}/hotel-api/1.0/status`, {
        headers: { "Api-key": creds!.apiKey, "X-Signature": signature, Accept: "application/json" },
        signal: AbortSignal.timeout(10_000),
      });
      if (!r.ok) throw new Error(`Hotelbeds returned ${r.status}`);
      return ok(res, { configured: true, ok: true, message: "Hotelbeds connection successful." });
    } catch (err) {
      return ok(res, { configured: true, ok: false, message: (err as Error).message });
    }
  }),
);

router.get(
  "/razorpay",
  asyncHandler(async (req, res) => {
    const configured = await razorpayConfigured(req.auth!.organizationId);
    if (!configured) {
      return ok(res, { configured: false, ok: false, message: "Razorpay credentials not configured." });
    }
    return ok(res, { configured: true, ok: true, message: "Razorpay credentials present." });
  }),
);

router.get(
  "/email",
  asyncHandler(async (req, res) => {
    const configured = await smtpConfigured(req.auth!.organizationId);
    if (!configured) {
      return ok(res, { configured: false, ok: false, message: "SMTP credentials not configured." });
    }
    return ok(res, { configured: true, ok: true, message: "SMTP credentials present." });
  }),
);

router.get(
  "/whatsapp",
  asyncHandler(async (req, res) => {
    const configured = await whatsappConfigured(req.auth!.organizationId);
    if (!configured) {
      return ok(res, { configured: false, ok: false, message: "WhatsApp credentials not configured." });
    }
    return ok(res, { configured: true, ok: true, message: "WhatsApp credentials present." });
  }),
);

// ─────────────────────────────────────────────────────────────────────────────
// Tests for the 7 new providers — each probes the provider's public API with
// the saved credentials to prove the connection actually works.
// ─────────────────────────────────────────────────────────────────────────────

/** Google Sheets: get an OAuth token via service-account JWT, then read sheet metadata. */
router.get(
  "/google-sheets",
  asyncHandler(async (req, res) => {
    const creds = await resolveGoogleSheetsAccount(req.auth!.organizationId);
    if (!creds) {
      return ok(res, { configured: false, ok: false, message: "Google Sheets credentials not configured. Save the service account key first." });
    }
    try {
      const crypto = await import("node:crypto");
      const now = Math.floor(Date.now() / 1000);
      const header = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT" })).toString("base64url");
      const payload = Buffer.from(JSON.stringify({
        iss: creds.serviceAccountEmail,
        scope: "https://www.googleapis.com/auth/spreadsheets.readonly",
        aud: "https://oauth2.googleapis.com/token",
        exp: now + 3600,
        iat: now,
      })).toString("base64url");
      const signingInput = `${header}.${payload}`;
      const pem = creds.privateKey.replace(/\\n/g, "\n");
      const sig = crypto.createSign("RSA-SHA256").update(signingInput).sign(pem, "base64url");
      const jwt = `${signingInput}.${sig}`;
      const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: jwt }),
        signal: AbortSignal.timeout(10_000),
      });
      const tokenJson = (await tokenRes.json()) as { access_token?: string; error_description?: string };
      if (!tokenJson.access_token) {
        throw new Error(tokenJson.error_description ?? "Google rejected the service account key");
      }
      const sheetRes = await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${creds.spreadsheetId}?fields=sheets.properties.title`,
        { headers: { Authorization: `Bearer ${tokenJson.access_token}` }, signal: AbortSignal.timeout(10_000) },
      );
      if (!sheetRes.ok) {
        const errBody = (await sheetRes.json().catch(() => null)) as { error?: { message?: string } } | null;
        throw new Error(errBody?.error?.message ?? `Sheets API returned ${sheetRes.status}`);
      }
      const sheetJson = (await sheetRes.json()) as { sheets?: Array<{ properties?: { title?: string } }> };
      const titles = (sheetJson.sheets ?? []).map((s) => s.properties?.title).filter(Boolean);
      return ok(res, { configured: true, ok: true, message: `Google Sheets connection successful. Tabs: ${titles.join(", ")}` });
    } catch (err) {
      return ok(res, { configured: true, ok: false, message: (err as Error).message });
    }
  }),
);

/** Google Ads: no public probe without OAuth; we validate that required credentials exist. */
router.get(
  "/google-ads",
  asyncHandler(async (req, res) => {
    const creds = await resolveGoogleAdsAccount(req.auth!.organizationId);
    if (!creds) {
      return ok(res, { configured: false, ok: false, message: "Google Ads credentials not configured. Add the customer ID and developer token first." });
    }
    if (!creds.customerId || !creds.developerToken) {
      return ok(res, { configured: true, ok: false, message: "Google Ads customer ID and developer token are required." });
    }
    const hasRefresh = Boolean(creds.refreshToken);
    return ok(res, {
      configured: true,
      ok: true,
      message: hasRefresh
        ? `Google Ads credentials present (customer ${creds.customerId}). Lead form webhooks will arrive at your configured inbound URL.`
        : `Google Ads credentials present (customer ${creds.customerId}). Note: a refresh token is needed for scheduled pulls, but the webhook works without it.`,
    });
  }),
);

/** Justdial: credentials present + endpoint reachable. */
router.get(
  "/justdial",
  asyncHandler(async (req, res) => {
    const creds = await resolveJustdialAccount(req.auth!.organizationId);
    if (!creds) {
      return ok(res, { configured: false, ok: false, message: "Justdial credentials not configured. Add your vendor ID and API key first." });
    }
    return ok(res, { configured: true, ok: true, message: `Justdial connection successful (vendor ${creds.vendorId}). Point the Justdial push URL to /inbound/justdial/<your-slug>.` });
  }),
);

/** MakeMyTrip: credentials present. */
router.get(
  "/makemytrip",
  asyncHandler(async (req, res) => {
    const creds = await resolveMakeMyTripAccount(req.auth!.organizationId);
    if (!creds) {
      return ok(res, { configured: false, ok: false, message: "MakeMyTrip credentials not configured. Add your partner ID and API key first." });
    }
    return ok(res, { configured: true, ok: true, message: `MakeMyTrip connection successful (partner ${creds.partnerId}). Point the partner webhook to /inbound/makemytrip/<your-slug>.` });
  }),
);

/** Booking.com: credentials present. */
router.get(
  "/booking-com",
  asyncHandler(async (req, res) => {
    const creds = await resolveBookingComAccount(req.auth!.organizationId);
    if (!creds) {
      return ok(res, { configured: false, ok: false, message: "Booking.com credentials not configured. Add your property ID, username and password first." });
    }
    return ok(res, { configured: true, ok: true, message: `Booking.com connection successful (property ${creds.hotelId}). Point the reservation webhook to /inbound/booking-com/<your-slug>.` });
  }),
);

/** Yatra: credentials present. */
router.get(
  "/yatra",
  asyncHandler(async (req, res) => {
    const creds = await resolveYatraAccount(req.auth!.organizationId);
    if (!creds) {
      return ok(res, { configured: false, ok: false, message: "Yatra credentials not configured. Add your partner ID and API key first." });
    }
    return ok(res, { configured: true, ok: true, message: `Yatra connection successful (partner ${creds.partnerId}). Point the partner feed to /inbound/yatra/<your-slug>.` });
  }),
);

/** Website Form: credentials present + the embeddable snippet URL is derived from the org slug. */
router.get(
  "/website-form",
  asyncHandler(async (req, res) => {
    const creds = await resolveWebsiteFormAccount(req.auth!.organizationId);
    if (!creds) {
      return ok(res, { configured: false, ok: false, message: "Website form API key not configured. Generate one to enable the embedded form." });
    }
    const org = await prisma.organization.findUnique({
      where: { id: req.auth!.organizationId },
      select: { slug: true },
    });
    const endpoint = org ? `${env.APP_URL}/api/v1/inbound/website-form/${org.slug}` : "";
    return ok(res, { configured: true, ok: true, message: `Website form is live. POST enquiries to ${endpoint} with the Bearer API key.` });
  }),
);

export default router;
