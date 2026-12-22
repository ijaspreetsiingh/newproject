/**
 * provider-inbound.routes.ts
 *
 * Signature-verified inbound webhooks (and one-off poll endpoints) for the 7
 * new lead-source providers.  None of these paths require a logged-in user —
 * the sender is a third-party service, not a CRM member.
 *
 * URL patterns (all under /inbound):
 *
 *   POST /inbound/justdial/:slug          – Justdial push notification
 *   POST /inbound/makemytrip/:slug        – MakeMyTrip enquiry webhook
 *   POST /inbound/booking-com/:slug       – Booking.com reservation webhook
 *   POST /inbound/yatra/:slug             – Yatra partner feed webhook
 *   POST /inbound/google-ads/:slug        – Google Ads lead form submission
 *   POST /inbound/website-form/:slug      – Embeddable website form submission
 *
 *   POST /inbound/google-sheets/:slug/sync  – Manual / scheduled pull from Sheet
 *
 * Every handler:
 *   1. Looks up the organisation by slug.
 *   2. Loads the saved credentials for that provider.
 *   3. Verifies the request signature / API key.
 *   4. Parses the inbound payload to extract name / email / phone / destination.
 *   5. Creates a leads Record via prisma (same pattern as public.routes.ts).
 *   6. Returns 200 so the upstream server does not retry.
 */
import { Router } from "express";
import crypto from "node:crypto";
import { prisma } from "../lib/prisma";
import { asyncHandler, ok, created } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { requireModulePermission } from "../middlewares/rbac";
import { fireWorkflows } from "../services/automation";
import { BadRequestError, NotFoundError, ForbiddenError } from "../lib/errors";
import { nextReference } from "../services/records";
import type { ModuleDef } from "../domain/modules";
import { sendEmail } from "../services/email";
import { env } from "../config/env";
import {
  resolveJustdialAccount,
  resolveMakeMyTripAccount,
  resolveBookingComAccount,
  resolveYatraAccount,
  resolveGoogleAdsAccount,
  resolveGoogleSheetsAccount,
  resolveWebsiteFormAccount,
} from "../services/channels";
import { parseJson, stringifyJson } from "../lib/utils";

const router = Router();

/** Constant-time string comparison for provider keys and signatures. */
function safeEqual(a: string, b: string | null | undefined): boolean {
  if (typeof b !== "string" || !b) return false;
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length > 0 && left.length === right.length && crypto.timingSafeEqual(left, right);
}

// ─── Shared helpers ───────────────────────────────────────────────────────────

/** Look up the organisation from its URL slug. */
async function orgBySlug(slug: string) {
  const org = await prisma.organization.findUnique({ where: { slug } });
  if (!org) throw new NotFoundError("Travel company");
  return org;
}

/**
 * Atomically create a lead record and return its reference.
 * Mirrors the pattern in public.routes.ts exactly.
 */
async function createLeadRecord(params: {
  organizationId: string;
  name: string;
  email: string;
  phone: string;
  destination: string;
  source: string;
  notes: string;
  extra: Record<string, unknown>;
}) {
  const LEADS_MODULE: ModuleDef = { id: "leads", prefix: "LD" } as ModuleDef;

  // De-duplicate: same email within 5 minutes = same lead.
  if (params.email) {
    const recent = await prisma.record.findFirst({
      where: {
        organizationId: params.organizationId,
        moduleId: "leads",
        email: { equals: params.email, mode: "insensitive" },
        createdAt: { gte: new Date(Date.now() - 5 * 60_000) },
      },
      select: { reference: true },
    });
    if (recent) return recent.reference;
  }

  let reference = await nextReference(params.organizationId, LEADS_MODULE);
  // Collision guard (very unlikely but safe).
  for (let i = 0; i < 3; i++) {
    const clash = await prisma.record.findFirst({
      where: { organizationId: params.organizationId, reference },
      select: { id: true },
    });
    if (!clash) break;
    reference = `${reference}-${Date.now().toString(36).slice(-4)}`;
  }

  const record = await prisma.record.create({
    data: {
      organizationId: params.organizationId,
      moduleId: "leads",
      tab: "Hot",
      reference,
      name: params.name || "Unknown",
      detail: params.destination
        ? `Enquiry via ${params.source} · ${params.destination}`
        : `Enquiry via ${params.source}`,
      destination: params.destination,
      date: new Date().toISOString().slice(0, 10),
      email: params.email,
      phone: params.phone,
      source: params.source,
      status: "New",
      notes: params.notes,
      extra: stringifyJson({ ...params.extra, via: "inbound_webhook", source: params.source }),
      meta: stringifyJson({ inbound: true }),
    },
  });

  // Provider leads must trigger the same automations as leads created in the CRM.
  await fireWorkflows({
    organizationId: params.organizationId,
    moduleId: "leads",
    recordId: record.id,
    event: "record.created",
    eventKey: `inbound:${record.id}`,
  });

  return reference;
}

/** Notify company admin about new inbound lead (best-effort, never throws). */
async function notifyAdmin(
  organizationId: string,
  reference: string,
  name: string,
  source: string,
) {
  try {
    const admin = await prisma.membership.findFirst({
      where: { organizationId, roleKey: "company_admin", active: true },
      include: { user: { select: { email: true } } },
    });
    if (!admin?.user.email) return;
    await sendEmail({
      organizationId,
      to: admin.user.email,
      subject: `New lead ${reference} via ${source} — ${name}`,
      body: [
        `A new lead has arrived via your ${source} integration.`,
        "",
        `Reference: ${reference}`,
        `Name: ${name}`,
        "",
        `Open in Traveldesk → ${env.APP_URL}/leads`,
      ].join("\n"),
      template: "new_lead",
      relatedModule: "leads",
      relatedReference: reference,
    });
  } catch {
    // Notification failure must never block the webhook 200 response.
  }
}

// ─── Justdial ─────────────────────────────────────────────────────────────────
// Justdial sends a form-encoded POST with fields: leadid, name, mobile, email,
// city, category, dcomments and a api_key header or query param.

router.post(
  "/justdial/:slug",
  asyncHandler(async (req, res) => {
    const org = await orgBySlug(req.params.slug);
    const creds = await resolveJustdialAccount(org.id);
    if (!creds) {
      throw new ForbiddenError("Justdial integration is not configured for this workspace");
    }

    // Justdial passes the API key as a query param or header.
    const incomingKey =
      String(req.query.api_key ?? req.headers["x-api-key"] ?? req.body?.api_key ?? "").trim();
    if (!safeEqual(incomingKey, creds.apiKey)) {
      throw new ForbiddenError("Invalid Justdial API key");
    }

    const body = req.body as Record<string, unknown>;
    const name = String(body.name ?? body.sender_name ?? "").trim() || "Justdial Lead";
    const phone = String(body.mobile ?? body.phone ?? "").trim();
    const email = String(body.email ?? "").trim();
    const destination =
      String(body.category ?? body.dcomments ?? "").slice(0, 160).trim();
    const notes = String(body.dcomments ?? body.leadid ?? "").trim();

    const reference = await createLeadRecord({
      organizationId: org.id,
      name,
      email,
      phone,
      destination,
      source: "Justdial",
      notes,
      extra: {
        leadId: String(body.leadid ?? ""),
        city: String(body.city ?? creds.city ?? ""),
        category: String(body.category ?? creds.category ?? ""),
      },
    });

    await notifyAdmin(org.id, reference, name, "Justdial");
    return ok(res, { ok: true, reference });
  }),
);

// ─── MakeMyTrip ───────────────────────────────────────────────────────────────
// MMT signs webhooks with HMAC-SHA256 using the apiSecret. The signature is
// sent in X-MMT-Signature header as hex.

router.post(
  "/makemytrip/:slug",
  asyncHandler(async (req, res) => {
    const org = await orgBySlug(req.params.slug);
    const creds = await resolveMakeMyTripAccount(org.id);
    if (!creds) {
      throw new ForbiddenError("MakeMyTrip integration is not configured for this workspace");
    }

    // The signature is the only proof the POST came from MakeMyTrip, so it is
    // required: a missing header or an unset secret must both be rejected.
    if (!creds.apiSecret) {
      throw new ForbiddenError("MakeMyTrip webhook secret is not configured for this workspace");
    }
    const rawBody =
      (req as unknown as { rawBody?: string }).rawBody ?? JSON.stringify(req.body ?? {});
    const provided = String(req.headers["x-mmt-signature"] ?? "");
    const expected = crypto
      .createHmac("sha256", creds.apiSecret)
      .update(rawBody)
      .digest("hex");
    if (!safeEqual(provided, expected)) {
      throw new ForbiddenError("MakeMyTrip signature did not match");
    }

    const body = req.body as Record<string, unknown>;
    const enquiry = (body.enquiry ?? body.lead ?? body) as Record<string, unknown>;
    const name = String(enquiry.customerName ?? enquiry.name ?? "").trim() || "MakeMyTrip Lead";
    const phone = String(enquiry.mobile ?? enquiry.phone ?? "").trim();
    const email = String(enquiry.email ?? "").trim();
    const destination = String(enquiry.destination ?? enquiry.package ?? "").slice(0, 160).trim();
    const notes = String(enquiry.remarks ?? enquiry.message ?? "").trim();

    const reference = await createLeadRecord({
      organizationId: org.id,
      name,
      email,
      phone,
      destination,
      source: "MakeMyTrip",
      notes,
      extra: {
        enquiryId: String(enquiry.enquiryId ?? enquiry.id ?? ""),
        packageName: String(enquiry.package ?? ""),
        supplierCode: creds.supplierCode,
      },
    });

    await notifyAdmin(org.id, reference, name, "MakeMyTrip");
    return ok(res, { ok: true, reference });
  }),
);

// ─── Booking.com ──────────────────────────────────────────────────────────────
// Booking.com Connectivity API sends XML or JSON over HTTPS with HTTP Basic auth.

router.post(
  "/booking-com/:slug",
  asyncHandler(async (req, res) => {
    const org = await orgBySlug(req.params.slug);
    const creds = await resolveBookingComAccount(org.id);
    if (!creds) {
      throw new ForbiddenError("Booking.com integration is not configured for this workspace");
    }

    // HTTP Basic auth verification — a missing header must never pass.
    const authHeader = String(req.headers.authorization ?? "");
    if (!authHeader.startsWith("Basic ")) {
      throw new ForbiddenError("Booking.com webhook requires HTTP Basic credentials");
    }
    const decoded = Buffer.from(authHeader.slice(6), "base64").toString("utf8");
    const [user, pass] = decoded.split(":");
    if (!safeEqual(user ?? "", creds.username) || !safeEqual(pass ?? "", creds.password)) {
      throw new ForbiddenError("Invalid Booking.com credentials");
    }

    const body = req.body as Record<string, unknown>;
    const reservation =
      (body.reservation ?? body.booking ?? body) as Record<string, unknown>;
    const guest = (reservation.guest ?? reservation.booker ?? {}) as Record<string, unknown>;
    const name =
      `${String(guest.first_name ?? guest.firstName ?? "").trim()} ${String(guest.last_name ?? guest.lastName ?? "").trim()}`.trim() ||
      "Booking.com Guest";
    const phone = String(guest.telephone ?? guest.phone ?? "").trim();
    const email = String(guest.email ?? "").trim();
    const destination = String(
      reservation.hotel_name ?? reservation.hotelName ?? creds.hotelId,
    ).slice(0, 160);
    const checkin = String(reservation.arrival ?? reservation.checkin ?? "").slice(0, 10);
    const checkout = String(reservation.departure ?? reservation.checkout ?? "").slice(0, 10);
    const notes = checkin ? `Check-in: ${checkin}  Check-out: ${checkout}` : "";

    const reference = await createLeadRecord({
      organizationId: org.id,
      name,
      email,
      phone,
      destination,
      source: "Booking.com",
      notes,
      extra: {
        reservationId: String(reservation.id ?? reservation.reservation_id ?? ""),
        hotelId: creds.hotelId,
        checkin,
        checkout,
        rooms: reservation.rooms ?? reservation.room_count ?? 1,
      },
    });

    await notifyAdmin(org.id, reference, name, "Booking.com");
    return ok(res, { ok: true, reference });
  }),
);

// ─── Yatra ────────────────────────────────────────────────────────────────────

router.post(
  "/yatra/:slug",
  asyncHandler(async (req, res) => {
    const org = await orgBySlug(req.params.slug);
    const creds = await resolveYatraAccount(org.id);
    if (!creds) {
      throw new ForbiddenError("Yatra integration is not configured for this workspace");
    }

    // Yatra passes the API key in a custom header or body field.
    const incomingKey = String(
      req.headers["x-yatra-apikey"] ?? req.headers["x-api-key"] ?? req.body?.apiKey ?? "",
    ).trim();
    if (!safeEqual(incomingKey, creds.apiKey)) {
      throw new ForbiddenError("Invalid Yatra API key");
    }

    const body = req.body as Record<string, unknown>;
    const lead = (body.lead ?? body.enquiry ?? body) as Record<string, unknown>;
    const name = String(lead.name ?? lead.customerName ?? "").trim() || "Yatra Lead";
    const phone = String(lead.mobile ?? lead.phone ?? "").trim();
    const email = String(lead.email ?? "").trim();
    const destination = String(lead.destination ?? lead.package ?? "").slice(0, 160).trim();
    const notes = String(lead.remarks ?? lead.notes ?? "").trim();

    const reference = await createLeadRecord({
      organizationId: org.id,
      name,
      email,
      phone,
      destination,
      source: "Yatra",
      notes,
      extra: {
        enquiryId: String(lead.enquiryId ?? lead.id ?? ""),
        packageName: String(lead.packageName ?? lead.package ?? ""),
      },
    });

    await notifyAdmin(org.id, reference, name, "Yatra");
    return ok(res, { ok: true, reference });
  }),
);

// ─── Google Ads (Lead Form Extension webhook) ─────────────────────────────────
// Google sends a signed POST with header X-Goog-Signature when a user submits
// a lead form ad. The key is the developerToken used as a shared secret here.

router.post(
  "/google-ads/:slug",
  asyncHandler(async (req, res) => {
    const org = await orgBySlug(req.params.slug);
    const creds = await resolveGoogleAdsAccount(org.id);
    if (!creds) {
      throw new ForbiddenError("Google Ads integration is not configured for this workspace");
    }

    // For Google Ads webhook we validate via developer token header — it must be present.
    const incomingKey = String(req.headers["x-goog-developer-token"] ?? "").trim();
    if (!safeEqual(incomingKey, creds.developerToken)) {
      throw new ForbiddenError("Invalid Google Ads developer token");
    }

    const body = req.body as Record<string, unknown>;
    // Google Ads Lead Form payloads wrap the user data in a "user_column_data" array.
    const columns = Array.isArray(body.user_column_data)
      ? (body.user_column_data as Array<{ column_id?: string; string_value?: string }>)
      : [];

    const colValue = (id: string) =>
      columns.find(
        (c) => c.column_id?.toUpperCase() === id.toUpperCase(),
      )?.string_value?.trim() ?? "";

    const name =
      colValue("FULL_NAME") ||
      `${colValue("FIRST_NAME")} ${colValue("LAST_NAME")}`.trim() ||
      String(body.name ?? "").trim() ||
      "Google Ads Lead";
    const phone = colValue("PHONE_NUMBER") || String(body.phone ?? "").trim();
    const email = colValue("EMAIL") || String(body.email ?? "").trim();
    const destination =
      colValue("DESTINATION") ||
      colValue("INTEREST") ||
      String(body.destination ?? "").slice(0, 160).trim();
    const campaignName = String(body.campaign_name ?? body.campaign ?? "").trim();
    const notes = campaignName ? `Campaign: ${campaignName}` : "";

    const reference = await createLeadRecord({
      organizationId: org.id,
      name,
      email,
      phone,
      destination,
      source: "Google Ads",
      notes,
      extra: {
        gclidLeadId: String(body.gclid_lead_id ?? body.lead_id ?? ""),
        campaignId: String(body.campaign_id ?? ""),
        campaignName,
        adGroupId: String(body.ad_group_id ?? ""),
        formId: String(body.form_id ?? ""),
      },
    });

    await notifyAdmin(org.id, reference, name, "Google Ads");
    return ok(res, { ok: true, reference });
  }),
);

// ─── Website Form ─────────────────────────────────────────────────────────────
// The embedded JS widget posts name/email/phone/destination with the workspace
// API key in the Authorization header as "Bearer <apiKey>".

router.post(
  "/website-form/:slug",
  asyncHandler(async (req, res) => {
    const org = await orgBySlug(req.params.slug);
    const creds = await resolveWebsiteFormAccount(org.id);
    if (!creds) {
      throw new ForbiddenError("Website Form integration is not configured for this workspace");
    }

    // Verify API key (sent as Bearer token or X-Api-Key header).
    const authHeader = String(req.headers.authorization ?? "").trim();
    const headerKey = authHeader.startsWith("Bearer ")
      ? authHeader.slice(7)
      : String(req.headers["x-api-key"] ?? req.body?.apiKey ?? "").trim();
    if (!safeEqual(headerKey, creds.apiKey)) {
      throw new ForbiddenError("Invalid website form API key");
    }

    // CORS origin check.
    if (creds.allowedDomains) {
      const allowed = creds.allowedDomains
        .split(/[\s,]+/)
        .filter(Boolean)
        .map((d) => d.toLowerCase().replace(/^https?:\/\//, "").replace(/\/$/, ""));
      const origin = String(
        req.headers.origin ?? req.headers.referer ?? "",
      )
        .toLowerCase()
        .replace(/^https?:\/\//, "")
        .replace(/\/.*$/, "");
      if (allowed.length > 0 && !allowed.some((d) => origin.endsWith(d))) {
        throw new ForbiddenError("Domain not allowed");
      }
    }

    const body = req.body as Record<string, unknown>;
    const name = String(body.name ?? "").trim() || "Website Enquiry";
    const email = String(body.email ?? "").trim();
    const phone = String(body.phone ?? "").trim();
    const destination = String(body.destination ?? "").slice(0, 160).trim();
    const notes = String(body.message ?? body.notes ?? "").trim();

    const reference = await createLeadRecord({
      organizationId: org.id,
      name,
      email,
      phone,
      destination,
      source: creds.leadSourceLabel || "Website",
      notes,
      extra: {
        formId: creds.formId,
        travellers: Number(body.travellers ?? 1),
        via: "website_form",
      },
    });

    await notifyAdmin(org.id, reference, name, creds.leadSourceLabel || "Website");
    return created(res, {
      ok: true,
      reference,
      message: "Thank you! Your enquiry is with our travel desk.",
    });
  }),
);

// ─── Meta Lead Ads (Facebook & Instagram lead forms) ─────────────────────────
// Meta calls GET once to verify the webhook (hub.challenge handshake), then
// POSTs `leadgen` events. Each event only carries a lead id, so the handler
// fetches the actual form answers from the Graph API with the stored token.

async function resolveMetaLeadConfig(organizationId: string) {
  const connection = await prisma.integrationConnection.findFirst({
    where: { organizationId, provider: "Meta Ads", status: "Connected" },
  });
  if (!connection) return null;
  const config = parseJson<Record<string, unknown>>(connection.config, {});
  const accessToken = String(config["accessToken"] ?? "").trim();
  if (!accessToken) return null;
  return {
    accessToken,
    appSecret: String(config["appSecret"] ?? "").trim(),
    verifyToken: String(config["verifyToken"] ?? "").trim(),
    pageId: String(config["pageId"] ?? "").trim(),
  };
}

router.get(
  "/meta/:slug",
  asyncHandler(async (req, res) => {
    const org = await orgBySlug(req.params.slug);
    const creds = await resolveMetaLeadConfig(org.id);
    if (!creds) {
      throw new ForbiddenError("Meta integration is not configured for this workspace");
    }
    const mode = String(req.query["hub.mode"] ?? "");
    const token = String(req.query["hub.verify_token"] ?? "");
    const challenge = String(req.query["hub.challenge"] ?? "");
    if (mode !== "subscribe" || !creds.verifyToken || token !== creds.verifyToken) {
      throw new ForbiddenError("Meta verification token did not match");
    }
    // Meta expects the raw challenge back, not a JSON envelope.
    return res.status(200).send(challenge);
  }),
);

router.post(
  "/meta/:slug",
  asyncHandler(async (req, res) => {
    const org = await orgBySlug(req.params.slug);
    const creds = await resolveMetaLeadConfig(org.id);
    if (!creds) {
      throw new ForbiddenError("Meta integration is not configured for this workspace");
    }

    // Without an app secret the sender cannot be verified, so refuse the POST.
    if (!creds.appSecret) {
      throw new ForbiddenError("Meta app secret is not configured for this workspace");
    }
    const rawBody =
      (req as unknown as { rawBody?: string }).rawBody ?? JSON.stringify(req.body ?? {});
    const header = String(req.headers["x-hub-signature-256"] ?? "");
    const provided = header.startsWith("sha256=") ? header.slice(7) : "";
    const expected = crypto
      .createHmac("sha256", creds.appSecret)
      .update(rawBody)
      .digest("hex");
    if (!safeEqual(provided, expected)) {
      throw new ForbiddenError("Meta signature did not match");
    }

    const body = req.body as {
      object?: string;
      entry?: Array<{
        id?: string;
        changes?: Array<{ field?: string; value?: Record<string, unknown> }>;
      }>;
    };

    const references: string[] = [];

    for (const entry of body.entry ?? []) {
      for (const change of entry.changes ?? []) {
        if (change.field !== "leadgen") continue;
        const value = change.value ?? {};
        const leadgenId = String(value.leadgen_id ?? "").trim();
        if (!leadgenId) continue;

        // Fetch the form answers for this lead id.
        const graphUrl = new URL(`https://graph.facebook.com/v20.0/${encodeURIComponent(leadgenId)}`);
        graphUrl.searchParams.set("access_token", creds.accessToken);
        graphUrl.searchParams.set("fields", "field_data,created_time,ad_id,adset_id,campaign_id,form_id");
        const graphRes = await fetch(graphUrl, { signal: AbortSignal.timeout(10_000) });
        const lead = (await graphRes.json().catch(() => null)) as {
          field_data?: Array<{ name?: string; values?: string[] }>;
          error?: { message?: string };
        } | null;
        if (!graphRes.ok || !lead) continue;

        const field = (names: string[]): string => {
          for (const wanted of names) {
            const hit = lead.field_data?.find(
              (row) => row.name?.toLowerCase() === wanted.toLowerCase(),
            );
            const first = hit?.values?.[0];
            if (first) return String(first).trim();
          }
          return "";
        };

        const name =
          field(["full_name", "name"]) ||
          `${field(["first_name"])} ${field(["last_name"])}`.trim() ||
          "Meta Lead";
        const email = field(["email", "email_address"]);
        const phone = field(["phone_number", "phone", "mobile"]);
        const destination = field([
          "destination",
          "travel_destination",
          "city",
          "preferred_destination",
        ]).slice(0, 160);
        const notes = field(["message", "comments", "travel_requirements"]).slice(0, 2000);

        const reference = await createLeadRecord({
          organizationId: org.id,
          name,
          email,
          phone,
          destination,
          source: "Meta Ads",
          notes,
          extra: {
            leadgenId,
            pageId: String(value.page_id ?? entry.id ?? creds.pageId),
            formId: String(value.form_id ?? ""),
            adId: String(value.ad_id ?? ""),
            campaignId: String((lead as { campaign_id?: string }).campaign_id ?? ""),
          },
        });
        references.push(reference);
        await notifyAdmin(org.id, reference, name, "Meta Ads");
      }
    }

    // Always 200 so Meta does not retry the whole batch.
    return ok(res, { ok: true, received: references.length, references });
  }),
);

// ─── Google Sheets manual/scheduled sync ─────────────────────────────────────
// Called by the frontend "Sync Now" button or a cron job.
// Fetches rows from the configured sheet and upserts them as leads.
// Uses the Google Sheets API v4 with a service account JWT.

router.post(
  "/google-sheets/:slug/sync",
  requireAuth,
  requireModulePermission("integrations", "edit"),
  asyncHandler(async (req, res) => {
    const org = await orgBySlug(req.params.slug);
    if (req.auth!.organizationId !== org.id) {
      throw new ForbiddenError("This Google Sheets integration belongs to another workspace");
    }
    const creds = await resolveGoogleSheetsAccount(org.id);
    if (!creds) {
      throw new ForbiddenError("Google Sheets integration is not configured for this workspace");
    }

    // Build a service-account JWT to get a Google OAuth2 access token.
    let accessToken: string;
    try {
      const now = Math.floor(Date.now() / 1000);
      const header = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT" })).toString("base64url");
      const payload = Buffer.from(
        JSON.stringify({
          iss: creds.serviceAccountEmail,
          scope: "https://www.googleapis.com/auth/spreadsheets.readonly",
          aud: "https://oauth2.googleapis.com/token",
          exp: now + 3600,
          iat: now,
        }),
      ).toString("base64url");
      const signingInput = `${header}.${payload}`;
      // privateKey from the service account JSON (may have escaped newlines).
      const pem = creds.privateKey.replace(/\\n/g, "\n");
      const sig = crypto.createSign("RSA-SHA256").update(signingInput).sign(pem, "base64url");
      const jwt = `${signingInput}.${sig}`;
      const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
          assertion: jwt,
        }),
        signal: AbortSignal.timeout(10_000),
      });
      const tokenJson = (await tokenRes.json()) as { access_token?: string; error?: string };
      if (!tokenJson.access_token) {
        throw new Error(tokenJson.error ?? "Failed to get Google access token");
      }
      accessToken = tokenJson.access_token;
    } catch (err) {
      throw new BadRequestError(
        `Google Sheets auth failed: ${(err as Error).message}. Check your service account credentials.`,
      );
    }

    // Fetch the sheet data.
    const sheetName = encodeURIComponent(creds.sheetName);
    const sheetsUrl = `https://sheets.googleapis.com/v4/spreadsheets/${creds.spreadsheetId}/values/${sheetName}`;
    const sheetsRes = await fetch(sheetsUrl, {
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(15_000),
    });
    if (!sheetsRes.ok) {
      const errBody = (await sheetsRes.json().catch(() => null)) as { error?: { message?: string } } | null;
      throw new BadRequestError(
        `Google Sheets API error: ${errBody?.error?.message ?? sheetsRes.status}`,
      );
    }
    const sheetsData = (await sheetsRes.json()) as { values?: string[][] };
    const rows = sheetsData.values ?? [];
    if (rows.length < 2) {
      return ok(res, { synced: 0, skipped: 0, message: "Sheet is empty or has only headers" });
    }

    // Map header row to column indices.
    const headers = rows[0].map((h: string) => h.toLowerCase().trim());
    const col = (names: string[]) => {
      for (const n of names) {
        const idx = headers.indexOf(n);
        if (idx >= 0) return idx;
      }
      return -1;
    };
    const nameIdx = col(["name", "customer name", "full name", "contact name"]);
    const emailIdx = col(["email", "email address"]);
    const phoneIdx = col(["phone", "mobile", "contact"]);
    const destIdx = col(["destination", "package", "tour"]);
    const notesIdx = col(["notes", "remarks", "message"]);

    let synced = 0;
    let skipped = 0;

    for (const row of rows.slice(1)) {
      const name = nameIdx >= 0 ? String(row[nameIdx] ?? "").trim() : "";
      const email = emailIdx >= 0 ? String(row[emailIdx] ?? "").trim() : "";
      const phone = phoneIdx >= 0 ? String(row[phoneIdx] ?? "").trim() : "";
      if (!name && !email && !phone) { skipped++; continue; }

      await createLeadRecord({
        organizationId: org.id,
        name: name || "Sheet Row",
        email,
        phone,
        destination: destIdx >= 0 ? String(row[destIdx] ?? "").slice(0, 160) : "",
        source: "Google Sheets",
        notes: notesIdx >= 0 ? String(row[notesIdx] ?? "") : "",
        extra: { via: "google_sheets_sync", spreadsheetId: creds.spreadsheetId },
      });
      synced++;
    }

    return ok(res, {
      synced,
      skipped,
      message: `Synced ${synced} leads from Google Sheets (${skipped} blank rows skipped)`,
    });
  }),
);

export default router;
