import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler, ok, created } from "../lib/http";
import { BadRequestError, NotFoundError, TooManyRequestsError } from "../lib/errors";
import { validate } from "../middlewares/validate";
import { leadFormLimiter, portalLookupLimiter } from "../middlewares/rateLimit";
import { nextReference } from "../services/records";
import type { ModuleDef } from "../domain/modules";
import { sendEmail } from "../services/email";
import { env } from "../config/env";
import { sha256 } from "../lib/utils";
import { generateInvoicePdf } from "../services/invoice-pdf";
import { parseJson } from "../lib/utils";
import jwt from "jsonwebtoken";
import { verifyUnsubscribeToken, unsubscribeEmail, unsubscribeUrl } from "../services/unsubscribe";
import { leadAttribution } from "../services/attribution";
import { verifyQuoteShare } from "../lib/quote-share";
import { verifyItineraryShare } from "../lib/itinerary-share";
import { generateQuotationPdf } from "../services/quotation-pdf";
import { readValue } from "../services/org-dataset";
import { readFormsCollection, readInventoryCollection } from "../services/table-datasets";
import { fireWorkflows } from "../services/automation";
import {
  quoteOptionDto,
  respondToPublicQuote,
  stripLineCosts,
} from "../services/quote-options";
import { serializeLineItem } from "../services/quote-versions";
import { summarizePricedLines } from "../services/quote-pricing";

/**
 * Public lead capture — the one marketing feature that puts this CRM on the
 * map: every travel company gets a working "enquire now" form with zero code.
 * The submission becomes a real lead in the Leads module, the team is alerted
 * by email (or your SMTP/WhatsApp queues) and the journey begins at once.
 */
const router = Router();

const leadSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email().max(160).toLowerCase(),
  phone: z.string().max(30).optional(),
  destination: z.string().max(160).optional(),
  travellers: z.coerce.number().int().min(1).max(99).optional(),
  /** Budget captured by a Form Builder question; becomes the lead's budget. */
  budget: z.coerce.number().int().min(0).max(100_000_000).optional(),
  notes: z.string().max(2000).optional(),
  /** Hidden field real people never fill. Bots do. */
  website: z.string().max(200).optional(),
  /** Which Form Builder form sent this enquiry (optional for the built-in form). */
  formId: z.string().max(80).optional(),
  formSlug: z.string().max(80).optional(),
  formName: z.string().max(160).optional(),
  /** Ad/website attribution sent by the hosted form as hidden fields. */
  source: z.string().max(80).optional(),
  utmSource: z.string().max(200).optional(),
  utmMedium: z.string().max(200).optional(),
  utmCampaign: z.string().max(200).optional(),
  utmTerm: z.string().max(200).optional(),
  utmContent: z.string().max(200).optional(),
  /** When the form was rendered, so an instant POST can be spotted. */
  renderedAt: z.coerce.number().int().optional(),
  /** Cloudflare Turnstile token, when the workspace configured a secret. */
  turnstileToken: z.string().max(4000).optional(),
});

/**
 * Cheap spam checks that need no third-party account: a honeypot field and a
 * minimum time between rendering the form and submitting it. A bot that fills
 * every input and posts in 80 ms is refused without telling it why.
 */
function looksAutomated(body: z.infer<typeof leadSchema>): boolean {
  if ((body.website ?? "").trim()) return true;
  if (body.renderedAt) {
    const age = Date.now() - body.renderedAt;
    if (age < 1_200 || age > 6 * 60 * 60_000) return true;
  }
  return false;
}

/** Verifies a Turnstile token when a secret is configured. */
async function turnstilePassed(token: string | undefined, ip: string | undefined): Promise<boolean> {
  if (!env.TURNSTILE_SECRET_KEY) return true;
  if (!token) return false;
  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        secret: env.TURNSTILE_SECRET_KEY,
        response: token,
        ...(ip ? { remoteip: ip } : {}),
      }),
    });
    const json = (await response.json()) as { success?: boolean };
    return Boolean(json.success);
  } catch {
    return false;
  }
}

/**
 * A published Form Builder form, read by the hosted page and by an iframe on
 * the client's own website. Only published forms are visible; a draft link
 * returns 404 so a half-finished form is never shown to a customer.
 */
router.get(
  "/forms/:orgSlug/:slug",
  asyncHandler(async (req, res) => {
    const organization = await prisma.organization.findUnique({ where: { slug: req.params.orgSlug } });
    if (!organization) throw new NotFoundError("Form");
    const forms = (await readFormsCollection(organization.id)) as Array<Record<string, unknown>> | null;
    const form = (forms ?? []).find(
      (entry) => entry["slug"] === req.params.slug && entry["published"] === true,
    );
    if (!form) throw new NotFoundError("Form");
    return ok(res, form);
  }),
);

/**
 * A published Website-builder landing page.
 *
 * Only the published page, its active web packages and its published forms are
 * returned, so a draft page or a deactivated package can never leak through a
 * guessed URL. Package itinerary/inclusions come from the linked tour package
 * so the popup shows the same day-wise plan the sales desk quotes.
 */
router.get(
  "/pages/:orgSlug/:slug",
  asyncHandler(async (req, res) => {
    const organization = await prisma.organization.findUnique({ where: { slug: req.params.orgSlug } });
    if (!organization) throw new NotFoundError("Page");

    const pages = await readValue<Array<Record<string, unknown>>>(organization.id, "crmWebsite", "pages");
    const page = (pages ?? []).find(
      (entry) => entry["slug"] === req.params.slug && entry["published"] === true,
    );
    if (!page) throw new NotFoundError("Page");

    const [webPackages, tourPackages, storedForms] = await Promise.all([
      readInventoryCollection(organization.id, "webPackages") as Promise<Array<Record<string, unknown>> | null>,
      readInventoryCollection(organization.id, "tourPackages") as Promise<Array<Record<string, unknown>> | null>,
      readFormsCollection(organization.id) as Promise<Array<Record<string, unknown>> | null>,
    ]);

    const slugOf = (row: Record<string, unknown>) => String(row["slug"] ?? "");
    const selected = Array.isArray(page["packageSlugs"]) ? (page["packageSlugs"] as unknown[]) : [];
    const bySlug = new Map(
      (webPackages ?? [])
        .filter((row) => row["published"] === true)
        .map((row) => [slugOf(row), row]),
    );

    const packages = selected
      .map((entry) => bySlug.get(String(entry)))
      .filter((row): row is Record<string, unknown> => Boolean(row))
      .map((row) => {
        const tour = (tourPackages ?? []).find((item) => item["id"] === row["tourPackageId"]);
        return tour
          ? {
              ...row,
              tourName: tour["name"],
              itinerary: tour["itinerary"] ?? [],
              inclusions: tour["inclusions"] ?? [],
              exclusions: tour["exclusions"] ?? [],
            }
          : row;
      });

    const formSlugs = [
      ...(typeof page["packageFormSlug"] === "string" ? [page["packageFormSlug"]] : []),
      ...(Array.isArray(page["contactFormSlugs"])
        ? (page["contactFormSlugs"] as unknown[]).map((entry) => String(entry))
        : []),
    ];
    const formBySlug = new Map(
      (storedForms ?? [])
        .filter((form) => form["published"] === true)
        .map((form) => [slugOf(form), form]),
    );
    const forms = formSlugs
      .map((slug) => formBySlug.get(slug))
      .filter((form): form is Record<string, unknown> => Boolean(form))
      .map((form) => ({
        slug: slugOf(form),
        title: String(form["title"] ?? form["name"] ?? "Enquiry form"),
        description: String(form["description"] ?? ""),
      }));

    return ok(res, {
      page,
      packages,
      forms,
      organization: {
        name: organization.name,
        slug: organization.slug,
        supportEmail: organization.supportEmail,
      },
    });
  }),
);

/** Form metadata for the hosted lead page. */
router.get(
  "/lead-form/:slug",
  asyncHandler(async (req, res) => {
    const organization = await prisma.organization.findUnique({ where: { slug: req.params.slug } });
    if (!organization) throw new NotFoundError("Travel company");
    // A short public token ties the form to the org without leaking internals.
    const token = sha256(`${organization.id}:lead-form`).slice(0, 32);
    return ok(res, {
      organization: {
        name: organization.name,
        slug: organization.slug,
        supportEmail: organization.supportEmail,
      },
      token,
      // The hosted form renders the widget only when the server actually
      // verifies a token, so the two settings can never disagree silently.
      captcha: env.TURNSTILE_SECRET_KEY
        ? { provider: "turnstile", siteKey: env.TURNSTILE_SITE_KEY }
        : null,
    });
  }),
);

router.post(
  "/lead-form/:slug",
  leadFormLimiter,
  validate(leadSchema),
  asyncHandler(async (req, res) => {
    const organization = await prisma.organization.findUnique({ where: { slug: req.params.slug } });
    if (!organization) throw new NotFoundError("Travel company");

    const body = req.body as z.infer<typeof leadSchema>;

    /*
     * Refuse silently: a fake success leaves a spam bot with nothing to tune
     * against, while a real visitor never sees this path.
     */
    if (looksAutomated(body)) {
      return ok(res, {
        ok: true,
        reference: "",
        message: "Thank you! Your enquiry is with our travel desk — we will reply within one working day.",
      });
    }
    if (!(await turnstilePassed(body.turnstileToken, req.ip))) {
      throw new BadRequestError("Captcha verification failed. Please reload the page and try again.");
    }

    // A double-click or a retry must not become two leads with two owners.
    const recent = await prisma.record.findFirst({
      where: {
        organizationId: organization.id,
        moduleId: "leads",
        email: { equals: body.email, mode: "insensitive" },
        createdAt: { gte: new Date(Date.now() - 5 * 60_000) },
      },
      orderBy: { createdAt: "desc" },
      select: { reference: true },
    });
    if (recent) {
      return ok(res, {
        ok: true,
        reference: recent.reference,
        message: "Thank you! Your enquiry is already with our travel desk.",
      });
    }

    const attribution = leadAttribution(body);

    // Website enquiries can arrive in bursts — reference uniqueness matters
    // more than a perfect sequence, so retries add a time suffix on conflict.
    let reference = await nextReference(organization.id, {
      id: "leads",
      prefix: "LD",
    } as ModuleDef);
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const existing = await prisma.record.findFirst({
        where: { organizationId: organization.id, reference },
        select: { id: true },
      });
      if (!existing) break;
      reference = `${reference}-${Date.now().toString(36).slice(-4)}`;
    }

    const record = await prisma.record.create({
      data: {
        organizationId: organization.id,
        moduleId: "leads",
        tab: "Hot",
        reference,
        name: body.name,
        detail:
          `${body.destination ? `${body.travellers ?? 1} traveller(s) · ${body.destination}` : `${body.travellers ?? 1} traveller(s)`}` +
          (body.phone ? ` · Phone ${body.phone}` : ""),
        destination: body.destination ?? "",
        date: new Date().toISOString().slice(0, 10),
        email: body.email,
        phone: body.phone ?? "",
        // The table's Budget and Pax columns read these, so a form answer must
        // actually land here instead of only in the notes text.
        amount: body.budget ?? 0,
        pax: body.travellers ?? null,
        source: attribution.source,
        status: "New",
        notes: body.notes ?? "",
        extra: JSON.stringify({
          leadSource: `${attribution.source} form`,
          via: "public_form",
          attribution: attribution.details,
          ...(body.budget ? { budget: body.budget } : {}),
          ...(body.formSlug
            ? { formSlug: body.formSlug, formId: body.formId ?? "", formName: body.formName ?? "" }
            : {}),
        }),
        meta: JSON.stringify({
          publicForm: true,
          ...(body.formSlug ? { formSlug: body.formSlug } : {}),
        }),
      },
    });

    /*
     * A website enquiry is a real lead: run the same "new lead" automations a
     * hand-entered lead gets. Without this, a company could publish a form and
     * wonder why the welcome WhatsApp and callback task never happen.
     */
    void fireWorkflows({
      organizationId: organization.id,
      moduleId: "leads",
      recordId: record.id,
      event: "record.created",
      status: record.status,
      // No name override: the run resolves the workspace admin as the actor so
      // the lead is assigned to a real person, not to the literal "Website form".
    });

    // Notify the company's support inbox (queued if SMTP is not set up yet).
    const owner = await prisma.membership.findFirst({
      where: { organizationId: organization.id, roleKey: "company_admin", active: true },
      include: { user: { select: { email: true } } },
    });
    if (owner?.user.email) {
      await sendEmail({
        organizationId: organization.id,
        to: owner.user.email,
        subject: `New enquiry ${reference} — ${body.name}`,
        body: [
          `New enquiry from your website form:`,
          "",
          `Name: ${body.name}`,
          `Email: ${body.email}`,
          `Phone: ${body.phone ?? "—"}`,
          `Destination: ${body.destination ?? "—"}`,
          `Travellers: ${body.travellers ?? 1}`,
          body.notes ? `Message: ${body.notes}` : "",
          "",
          `Open it in Traveldesk → ${env.APP_URL}/workspace/leads`,
        ]
          .filter(Boolean)
          .join("\n"),
        template: "new_lead",
        relatedModule: "leads",
        relatedReference: reference,
      });
    }

    return created(res, {
      ok: true,
      reference,
      message:
        "Thank you! Your enquiry is with our travel desk — we will reply within one working day.",
    });
  }),
);

/**
 * Customer portal lookup — a customer can look up their bookings by email +
 * booking reference. No password needed — the reference is secret enough.
 */
const customerLookupSchema = z.object({
  email: z.string().email().max(160).toLowerCase(),
  reference: z.string().min(2).max(40),
  /** Cloudflare Turnstile token, when the workspace configured a secret. */
  turnstileToken: z.string().max(4000).optional(),
});

// Per-email throttle on top of the per-IP limiter, so a distributed lookup
// sweep cannot enumerate references by rotating IPs. In-memory (single node);
// production multi-node should back this with Redis.
const portalLookupEmailBuckets = new Map<string, number[]>();
function portalLookupEmailThrottle(email: string): boolean {
  const key = email.toLowerCase();
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const max = 5;
  const hits = (portalLookupEmailBuckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (hits.length >= max) {
    portalLookupEmailBuckets.set(key, hits);
    return false;
  }
  hits.push(now);
  portalLookupEmailBuckets.set(key, hits);
  return true;
}

router.get(
  "/customer-portal/lookup",
  portalLookupLimiter,
  validate(customerLookupSchema, "query"),
  asyncHandler(async (req, res) => {
    const { email, reference, turnstileToken } = req.query as z.infer<typeof customerLookupSchema>;

    if (!portalLookupEmailThrottle(email)) {
      throw new TooManyRequestsError("Too many lookups for this email. Please wait a few minutes.");
    }

    // Verify Turnstile if configured — prevents distributed enumeration sweeps.
    if (!(await turnstilePassed(turnstileToken, req.ip))) {
      throw new BadRequestError("Captcha verification failed. Please reload the page and try again.");
    }

    // Find the organization via the booking reference + email match.
    // References are sequential per tenant (BK-2401 exists in many companies),
    // so a bare match could return a different agency's customer. Refuse to
    // guess when more than one organisation matches.
    const candidates = await prisma.record.findMany({
      where: {
        email,
        reference,
        deletedAt: null,
        moduleId: { in: ["bookings", "leads", "quotations", "finance"] },
      },
      orderBy: { createdAt: "desc" },
      take: 10,
    });
    if (candidates.length === 0)
      throw new NotFoundError("No booking found with this email and reference");
    const organizationIds = [...new Set(candidates.map((r) => r.organizationId))];
    if (organizationIds.length > 1) {
      throw new BadRequestError(
        "That reference is used by more than one company. Please open the link your travel company sent you.",
      );
    }
    const record = candidates[0];
    if (!record) throw new NotFoundError("No booking found with this email and reference");

    // Only return the specific record that matches the reference.
    // Do NOT return all related records for the email — that enables enumeration.
    const organization = await prisma.organization.findUnique({
      where: { id: record.organizationId },
    });

    return ok(res, {
      organization: {
        name: organization?.name ?? "Traveldesk",
        supportEmail: organization?.supportEmail ?? "",
        phone: organization?.phone ?? "",
        gstin: organization?.gstin ?? "",
        address: organization?.address ?? "",
      },
      customer: {
        name: record.name,
        email: record.email,
        phone: record.phone,
      },
      record: {
        id: record.id,
        reference: record.reference,
        moduleId: record.moduleId,
        name: record.name,
        destination: record.destination,
        status: record.status,
        amount: record.amount,
        currency: record.currency,
        date: record.date,
        // notes are internal staff comments and must never reach an
        // unauthenticated portal visitor.
        canDownloadInvoice: record.moduleId === "finance" && record.status !== "Draft",
        /*
         * A signed, 7-day token replaces "reference + email" as the invoice
         * download credential. Invoice references are sequential, so letting
         * anyone who knows an email pull a PDF by guessing a reference is a
         * data leak, not a feature.
         */
        invoiceDownloadToken:
          record.moduleId === "finance" && record.status !== "Draft"
            ? jwt.sign(
                {
                  sub: "invoice-download",
                  org: record.organizationId,
                  reference: record.reference,
                  email,
                },
                env.JWT_ACCESS_SECRET,
                { audience: "invoice-download", expiresIn: "7d" },
              )
            : null,
      },
    });
  }),
);

/**
 * Public invoice download.
 *
 * The credential is the signed token issued by the lookup above — never the
 * sequential reference. The token names one organisation, one invoice and one
 * email, so it cannot be reused to read somebody else's invoice.
 */
router.get(
  "/customer-portal/invoice/:token/download",
  asyncHandler(async (req, res) => {
    let claims: { sub: string; org: string; reference: string; email: string };
    try {
      claims = jwt.verify(req.params.token, env.JWT_ACCESS_SECRET, {
        audience: "invoice-download",
      }) as typeof claims;
    } catch {
      throw new NotFoundError("This invoice link has expired");
    }
    if (claims.sub !== "invoice-download") throw new NotFoundError("Invoice not found");

    const record = await prisma.record.findFirst({
      where: {
        organizationId: claims.org,
        reference: claims.reference,
        email: claims.email,
        moduleId: "finance",
        deletedAt: null,
        status: { not: "Draft" },
      },
    });
    if (!record) throw new NotFoundError("Invoice not found");

    const { stream, filename } = await generateInvoicePdf({
      organizationId: record.organizationId,
      reference: record.reference,
    });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    stream.pipe(res);
  }),
);

/* ------------------------------------------------------------------ *
 * Unsubscribe
 * ------------------------------------------------------------------ */

/** One-click opt-out linked from every marketing email. */
router.get(
  "/unsubscribe/:token",
  asyncHandler(async (req, res) => {
    let claims: { org: string; email: string };
    try {
      claims = verifyUnsubscribeToken(req.params.token);
    } catch {
      res
        .status(410)
        .type("html")
        .send(
          "<!doctype html><meta charset=utf-8><title>Link expired</title><p style='font-family:system-ui;padding:40px'>This unsubscribe link has expired. Reply to the email and the team will remove you.</p>",
        );
      return;
    }

    const organization = await prisma.organization.findUnique({ where: { id: claims.org } });
    if (!organization) throw new NotFoundError("Travel company");

    await unsubscribeEmail(claims.org, claims.email);

    const escapeHtml = (value: string) =>
      value
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;");

    res
      .status(200)
      .type("html")
      .send(
        `<!doctype html><meta charset=utf-8><title>Unsubscribed</title><div style="font-family:system-ui;max-width:520px;margin:80px auto;padding:0 24px"><h1 style="font-size:20px">You're unsubscribed</h1><p style="color:#555;line-height:1.6">${escapeHtml(organization.name)} will no longer send marketing email to <strong>${escapeHtml(claims.email)}</strong>. Booking confirmations and invoices are not affected.</p></div>`,
      );
  }),
);

/**
 * Public quotation, opened from the signed link the desk shares. Only the
 * record named in the token is returned, and no staff data or other records
 * are exposed. Unknown/expired links get a plain error, not a redirect into
 * the login screen.
 */
router.get(
  "/quote/:token",
  asyncHandler(async (req, res) => {
    const claims = verifyQuoteShare(req.params.token);
    const record = await prisma.record.findFirst({
      where: {
        organizationId: claims.org,
        reference: claims.reference,
        moduleId: "quotations",
        deletedAt: null,
      },
      include: {
        lineItems: { orderBy: [{ order: "asc" }, { createdAt: "asc" }] },
        quoteOptions: {
          orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
          include: { lines: { orderBy: [{ order: "asc" }, { createdAt: "asc" }] } },
        },
      },
    });
    if (!record) throw new NotFoundError("This quotation is no longer available");
    const organization = await prisma.organization.findUnique({
      where: { id: claims.org },
      select: { name: true, supportEmail: true, address: true, gstin: true, phone: true },
    });
    if (!organization) throw new NotFoundError("Travel company");
    const extra = parseJson<Record<string, unknown>>(record.extra as string, {});

    const allLines = record.lineItems as unknown as Record<string, unknown>[];
    const baseLines = allLines
      .filter((line) => !line["optionId"])
      .map(serializeLineItem)
      .map((line) => stripLineCosts(line as unknown as Record<string, unknown>));
    const options = (record.quoteOptions as unknown as Record<string, unknown>[]).map((option) => {
      const lines = allLines
        .filter((line) => line["optionId"] === option["id"])
        .map(serializeLineItem);
      return quoteOptionDto(option, lines, false);
    });
    const baseTotals = allLines.some((line) => !line["optionId"] && line["kind"] === "item")
      ? summarizePricedLines(
          allLines
            .filter((line) => !line["optionId"])
            .map((line) => serializeLineItem(line)),
        )
      : null;
    const pricing =
      extra["pricing"] && typeof extra["pricing"] === "object"
        ? (extra["pricing"] as Record<string, unknown>)
        : null;
    const randomValue = String(extra["randomValue"] ?? extra["ref"] ?? "");
    const locks = String(extra["locks"] ?? "");
    const validUntil = String(extra["validUntil"] ?? "");
    const expired =
      validUntil.trim().length > 0 &&
      /^\d{4}-\d{2}-\d{2}/.test(validUntil.trim()) &&
      validUntil.trim().slice(0, 10) < new Date().toISOString().slice(0, 10);
    return ok(res, {
      organization,
      reference: record.reference,
      customer: record.name,
      destination: record.destination,
      amount: record.amount,
      currency: record.currency,
      date: record.date,
      notes: record.notes,
      status: record.status,
      items: extra["quoteItems"] ?? "",
      dayPlan: extra["dayPlan"] ?? "",
      validUntil,
      expired,
      // Backwards-compatible string fields the legacy page rendered.
      randomValue,
      locks,
      // Server-priced lines/options (supplier costs redacted).
      lineItems: baseLines,
      options,
      totals:
        baseTotals ??
        (pricing
          ? {
              taxable: Number(pricing["taxable"] ?? 0),
              gst: Number(pricing["gst"] ?? 0),
              cgst: Number(pricing["cgst"] ?? 0),
              sgst: Number(pricing["sgst"] ?? 0),
              igst: Number(pricing["igst"] ?? 0),
              tcs: Number(pricing["tcs"] ?? 0),
              total: Number(pricing["total"] ?? record.amount),
            }
          : null),
      acceptedOptionId: record.acceptedOptionId ?? null,
      acceptedAt: record.acceptedAt?.toISOString() ?? null,
      customerDecisionNote: record.customerDecisionNote || "",
      customerDecision:
        extra["customerDecision"] && typeof extra["customerDecision"] === "object"
          ? extra["customerDecision"]
          : null,
      customerComment:
        extra["customerComment"] && typeof extra["customerComment"] === "object"
          ? extra["customerComment"]
          : null,
      customerComments: Array.isArray(extra["customerComments"]) ? extra["customerComments"] : [],
      canRespond: !expired && (record.status === "Draft" || record.status === "Sent"),
      pdfUrl: `/api/v1/public/quote/${encodeURIComponent(req.params.token)}/pdf`,
    });
  }),
);

/**
 * Public accept / decline / comment from the share link. Rate-limited like the
 * other token lookup endpoints; the decision itself is transactional and
 * idempotent (a double-click returns the same acceptance instead of erroring).
 */
router.post(
  "/quote/:token/respond",
  portalLookupLimiter,
  validate(
    z.object({
      decision: z.enum(["accept", "decline", "comment"]),
      optionId: z.string().max(80).nullable().optional(),
      comment: z.string().max(2000).optional(),
    }),
  ),
  asyncHandler(async (req, res) => {
    const claims = verifyQuoteShare(req.params.token);
    const body = req.body as {
      decision: "accept" | "decline" | "comment";
      optionId?: string | null;
      comment?: string;
    };
    const result = await respondToPublicQuote({
      organizationId: claims.org,
      reference: claims.reference,
      input: {
        decision: body.decision,
        optionId: body.optionId ?? null,
        comment: body.comment ?? "",
      },
    });
    return ok(res, result);
  }),
);

/** PDF version of the same shared quotation. */
router.get(
  "/quote/:token/pdf",
  asyncHandler(async (req, res) => {
    const claims = verifyQuoteShare(req.params.token);
    const { filename, stream } = await generateQuotationPdf({
      organizationId: claims.org,
      reference: claims.reference,
    });
    const chunks: Buffer[] = [];
    stream.on("data", (chunk: Buffer) => chunks.push(chunk));
    await new Promise<void>((resolve, reject) => {
      stream.on("end", resolve);
      stream.on("error", reject);
      stream.end();
    });
    const pdf = Buffer.concat(chunks);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `inline; filename="${filename}"`);
    res.setHeader("Content-Length", pdf.length);
    return res.send(pdf);
  }),
);

/** Public itinerary view from a signed share link. */
router.get(
  "/itinerary/:token",
  asyncHandler(async (req, res) => {
    const claims = verifyItineraryShare(req.params.token);
    const record = await prisma.record.findFirst({
      where: {
        organizationId: claims.org,
        id: claims.recordId,
        moduleId: "itineraries",
        deletedAt: null,
      },
    });
    if (!record) throw new NotFoundError("This itinerary is no longer available");
    const organization = await prisma.organization.findUnique({
      where: { id: claims.org },
      select: { name: true, supportEmail: true, address: true, gstin: true, phone: true },
    });
    if (!organization) throw new NotFoundError("Travel company");
    const extra = parseJson<Record<string, unknown>>(record.extra as string, {});
    return ok(res, {
      organization,
      reference: record.reference,
      customer: record.name,
      destination: record.destination,
      startDate: extra["startDate"] ?? record.date,
      endDate: extra["endDate"] ?? "",
      duration: extra["duration"] ?? "",
      pax: record.pax ?? extra["pax"] ?? 1,
      price: record.amount,
      currency: record.currency,
      days: Array.isArray(extra["itineraryDays"]) ? extra["itineraryDays"] : [],
      inclusions: Array.isArray(extra["inclusions"]) ? extra["inclusions"] : [],
      exclusions: Array.isArray(extra["exclusions"]) ? extra["exclusions"] : [],
      pdfUrl: `/api/v1/public/itinerary/${encodeURIComponent(req.params.token)}/pdf`,
    });
  }),
);

router.get(
  "/itinerary/:token/pdf",
  asyncHandler(async (req, res) => {
    const claims = verifyItineraryShare(req.params.token);
    const { streamItineraryPdf } = await import("../services/itinerary-pdf");
    await streamItineraryPdf(res, claims.org, claims.recordId);
  }),
);

export default router;
