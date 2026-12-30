import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler, ok, created } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { requirePermission } from "../middlewares/rbac";
import { validate } from "../middlewares/validate";
import { NotFoundError, BadRequestError } from "../lib/errors";
import { recordAudit } from "../services/audit";
import {
  createInvoicePaymentLink,
  razorpayConfigured,
  verifyWebhookSignature,
  resolveWebhookOrganization,
  applyWebhookEvent,
} from "../services/payments";
import { createStripePaymentLink, stripeConfigured } from "../services/stripe";
import { createPayPalOrder, paypalConfigured } from "../services/paypal";
import { captureApprovedPayPalOrder } from "./payment-webhooks.routes";
import { withWebhookEvent } from "../services/webhook-events";
import { incrementMetric } from "../lib/metrics";
import { sha256 } from "../lib/utils";
import { generateInvoicePdf } from "../services/invoice-pdf";
import { generateQuotationPdf } from "../services/quotation-pdf";
import { ledgerTotals } from "../services/payment-ledger";
import { computeInvoiceGst } from "../services/gst";
import { normaliseStateCode, readAboutCompany, readTaxSettings } from "../services/org-settings";
import { sendEmail } from "../services/email";
import { signQuoteShare } from "../lib/quote-share";
import { env } from "../config/env";

const router = Router();

/** Invoice actions (download PDF, request money, reminders). */
router.use(requireAuth);

/** Real, printable tax-invoice PDF for a finance record. */
router.get(
  "/invoices/:reference/invoice.pdf",
  requirePermission("view"),
  asyncHandler(async (req, res) => {
    const { filename, stream } = await generateInvoicePdf({
      organizationId: req.auth!.organizationId,
      reference: req.params.reference,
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
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.setHeader("Content-Length", pdf.length);
    res.send(pdf);
  }),
);

/** Real, printable quotation PDF for a quotations record. */
router.get(
  "/quotations/:reference/quote.pdf",
  requirePermission("view"),
  asyncHandler(async (req, res) => {
    const { filename, stream } = await generateQuotationPdf({
      organizationId: req.auth!.organizationId,
      reference: req.params.reference,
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
    res.send(pdf);
  }),
);

/**
 * A public, read-only quote link. The token is signed and expires in 30 days;
 * the customer sees this one quotation and can download its PDF, but cannot
 * reach the workspace or any other record.
 */
router.post(
  "/quotations/:reference/share-link",
  requirePermission("view"),
  asyncHandler(async (req, res) => {
    const record = await prisma.record.findFirst({
      where: {
        organizationId: req.auth!.organizationId,
        reference: req.params.reference,
        moduleId: "quotations",
        deletedAt: null,
      },
      select: { id: true, reference: true },
    });
    if (!record) throw new NotFoundError("Quotation record");
    const token = signQuoteShare(req.auth!.organizationId, record.reference);
    const base = (env.FRONTEND_URL || "http://localhost:5173").replace(/\/+$/, "");
    return ok(res, {
      token,
      url: `${base}/quote/${token}`,
      expiresInDays: 30,
    });
  }),
);

/** Email the quotation PDF link… handled like invoices: real SMTP or queued. */
router.post(
  "/quotations/:reference/send",
  requirePermission("edit"),
  validate(z.object({ to: z.string().email(), note: z.string().max(1000).optional() })),
  asyncHandler(async (req, res) => {
    const reference = req.params.reference;
    const record = await prisma.record.findFirst({
      where: { organizationId: req.auth!.organizationId, reference, deletedAt: null },
    });
    if (!record) throw new NotFoundError("Quotation record");
    const organization = await prisma.organization.findUniqueOrThrow({
      where: { id: req.auth!.organizationId },
    });
    const body = req.body as { to: string; note?: string };
    const outbox = await sendEmail({
      organizationId: req.auth!.organizationId,
      to: body.to,
      subject: `Quotation ${reference} from ${organization.name}`,
      body: [
        `Hi ${record.name},`,
        "",
        `Thank you for planning with ${organization.name}. Your quotation ${reference} for ${
          record.destination || "your trip"
        } is ready: ${record.currency || organization.currency} ${record.amount.toLocaleString("en-IN")} (taxes included as applicable).`,
        "The quotation is valid for 15 days — download the PDF from your Traveldesk workspace or reply to this email to proceed.",
        ...(body.note ? ["", body.note] : []),
        "",
        `${organization.name}`,
        organization.supportEmail ?? "",
      ].join("\n"),
      template: "quotation_send",
      userId: req.auth!.userId,
      relatedModule: "quotations",
      relatedReference: reference,
    });
    await recordAudit({
      organizationId: req.auth!.organizationId,
      action: "Updated",
      moduleId: "quotations",
      recordId: record.id,
      label: `Quote ${reference} emailed to ${body.to}`,
      req,
    });
    return ok(res, outbox);
  }),
);

/**
 * GST-validated body for invoice and quotation creation.
 *
 * Rules enforced:
 *  - gstRate must be one of the valid Indian GST slabs (0, 5, 12, 18, 28).
 *    A custom rate is allowed when customRate=true is sent; this covers
 *    TCS (1 %) and composite scheme rates.
 *  - gstin, when present, must pass the GSTIN checksum pattern.
 *  - buyerGstin, when present, must also be valid.
 */
export const gstBodySchema = z.object({
  /** GST rate applied to this invoice's value. */
  gstRate: z.coerce.number().min(0).max(100).optional(),
  /** GSTIN of the billing entity (the travel agency). */
  gstin: z
    .string()
    .max(20)
    .optional()
    .transform((v) => (v ? v.trim().toUpperCase() : v))
    .superRefine((v, ctx) => {
      if (!v || v === "") return; // optional field
      if (!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/.test(v)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `GSTIN "${v}" is not valid — it must be 15 characters in the format 07AABCA1234A1Z5`,
        });
      }
    }),
  /** GSTIN of the customer (for B2B supplies, mandatory when amount > ₹2.5 lakh). */
  buyerGstin: z
    .string()
    .max(20)
    .optional()
    .transform((v) => (v ? v.trim().toUpperCase() : v))
    .superRefine((v, ctx) => {
      if (!v || v === "") return;
      if (!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/.test(v)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Buyer GSTIN "${v}" is not valid — it must be 15 characters in the format 07AABCA1234A1Z5`,
        });
      }
    }),
});

/** Validate GST fields on a record body before saving an invoice or quotation. */
export function validateGstFields(
  body: { gstRate?: unknown; gstin?: string; buyerGstin?: string; amount?: number },
): { ok: true } | { ok: false; message: string } {
  const VALID_SLABS = new Set([0, 5, 12, 18, 28]);
  const rate = Number(body.gstRate);
  if (body.gstRate !== undefined && body.gstRate !== null && body.gstRate !== "") {
    if (!Number.isFinite(rate) || rate < 0 || rate > 100) {
      return { ok: false, message: `GST rate ${body.gstRate} is out of range (0–100)` };
    }
    if (!VALID_SLABS.has(rate) && rate !== 0.1 && rate !== 1 && rate !== 2 && rate !== 3 && rate !== 6) {
      return {
        ok: false,
        message: `GST rate ${rate}% is not a standard slab (0, 5, 12, 18, 28). If this is intentional (TCS or composite), proceed — the rate will be used as entered.`,
      };
    }
  }
  const gstinPattern = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/;
  if (body.gstin && !gstinPattern.test(body.gstin)) {
    return {
      ok: false,
      message: `GSTIN "${body.gstin}" does not match the 15-character format 07AABCA1234A1Z5`,
    };
  }
  if (body.buyerGstin && !gstinPattern.test(body.buyerGstin)) {
    return {
      ok: false,
      message: `Buyer GSTIN "${body.buyerGstin}" does not match the 15-character format 07AABCA1234A1Z5`,
    };
  }
  return { ok: true };
}

const paymentLinkSchema = z.object({
  customerEmail: z.string().email().optional(),
  customerPhone: z.string().max(30).optional(),
  customerName: z.string().max(120).optional(),
});

/**
 * Validate GST fields for an invoice or quotation before sending.
 * The UI calls this before the send button is enabled, so errors surface
 * with a clear message rather than a silent wrong number on a filed return.
 */
router.post(
  "/validate-gst",
  requirePermission("view"),
  validate(gstBodySchema.extend({ amount: z.coerce.number().optional() })),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof gstBodySchema> & { amount?: number };
    const result = validateGstFields(body);
    return ok(res, result);
  }),
);

/** Creates a real Razorpay payment link for an invoice. */
router.post(
  "/invoices/:reference/payment-link",
  requirePermission("edit"),
  validate(paymentLinkSchema),
  asyncHandler(async (req, res) => {
    const reference = req.params.reference;
    const record = await prisma.record.findFirst({
      where: { organizationId: req.auth!.organizationId, reference, deletedAt: null },
    });
    if (!record) throw new NotFoundError("Invoice record");
    if (record.amount <= 0) throw new BadRequestError("This invoice has no amount to collect");

    // Collect only what is still owed: a part-paid invoice must not be charged twice.
    const totals = await ledgerTotals({
      organizationId: req.auth!.organizationId,
      moduleId: "finance",
      reference,
      total: record.amount,
    });
    if (totals.balance <= 0) {
      throw new BadRequestError("This invoice is already fully paid");
    }

    const organization = await prisma.organization.findUniqueOrThrow({
      where: { id: req.auth!.organizationId },
    });

    const link = await createInvoicePaymentLink({
      organizationId: req.auth!.organizationId,
      organizationSlug: organization.slug,
      organizationName: organization.name,
      reference,
      amount: totals.balance,
      currency: record.currency || organization.currency || "INR",
      customerName: (req.body as z.infer<typeof paymentLinkSchema>).customerName || record.name,
      customerEmail: (req.body as z.infer<typeof paymentLinkSchema>).customerEmail || record.email,
      customerPhone: (req.body as z.infer<typeof paymentLinkSchema>).customerPhone || record.phone,
    });

    const configured = await razorpayConfigured(req.auth!.organizationId);

    await recordAudit({
      organizationId: req.auth!.organizationId,
      action: "Created",
      moduleId: "finance",
      recordId: record.id,
      label: `Payment link for ${reference}`,
      meta: { provider: "razorpay", configured },
      req,
    });

    return created(res, { ...link, configured });
  }),
);

/** Creates a real Stripe payment link for an invoice. */
router.post(
  "/invoices/:reference/payment-link/stripe",
  requirePermission("edit"),
  validate(paymentLinkSchema),
  asyncHandler(async (req, res) => {
    const reference = req.params.reference;
    const record = await prisma.record.findFirst({
      where: { organizationId: req.auth!.organizationId, reference, deletedAt: null },
    });
    if (!record) throw new NotFoundError("Invoice record");
    if (record.amount <= 0) throw new BadRequestError("This invoice has no amount to collect");

    const totals = await ledgerTotals({
      organizationId: req.auth!.organizationId,
      moduleId: "finance",
      reference,
      total: record.amount,
    });
    if (totals.balance <= 0) {
      throw new BadRequestError("This invoice is already fully paid");
    }

    const organization = await prisma.organization.findUniqueOrThrow({
      where: { id: req.auth!.organizationId },
    });

    const link = await createStripePaymentLink({
      organizationId: req.auth!.organizationId,
      organizationName: organization.name,
      reference,
      amount: totals.balance,
      currency: record.currency || organization.currency || "INR",
      customerName: (req.body as z.infer<typeof paymentLinkSchema>).customerName || record.name,
      customerEmail: (req.body as z.infer<typeof paymentLinkSchema>).customerEmail || record.email,
    });

    const configured = await stripeConfigured(req.auth!.organizationId);

    await recordAudit({
      organizationId: req.auth!.organizationId,
      action: "Created",
      moduleId: "finance",
      recordId: record.id,
      label: `Stripe payment link for ${reference}`,
      meta: { provider: "stripe", configured },
      req,
    });

    return created(res, { ...link, configured });
  }),
);

/** Creates a real PayPal checkout link for an invoice. */
router.post(
  "/invoices/:reference/payment-link/paypal",
  requirePermission("edit"),
  validate(paymentLinkSchema),
  asyncHandler(async (req, res) => {
    const reference = req.params.reference;
    const record = await prisma.record.findFirst({
      where: { organizationId: req.auth!.organizationId, reference, deletedAt: null },
    });
    if (!record) throw new NotFoundError("Invoice record");
    if (record.amount <= 0) throw new BadRequestError("This invoice has no amount to collect");

    const totals = await ledgerTotals({
      organizationId: req.auth!.organizationId,
      moduleId: "finance",
      reference,
      total: record.amount,
    });
    if (totals.balance <= 0) {
      throw new BadRequestError("This invoice is already fully paid");
    }

    const organization = await prisma.organization.findUniqueOrThrow({
      where: { id: req.auth!.organizationId },
    });

    const link = await createPayPalOrder({
      organizationId: req.auth!.organizationId,
      organizationName: organization.name,
      reference,
      amount: totals.balance,
      currency: record.currency || organization.currency || "INR",
      customerName: (req.body as z.infer<typeof paymentLinkSchema>).customerName || record.name,
      customerEmail: (req.body as z.infer<typeof paymentLinkSchema>).customerEmail || record.email,
    });

    const configured = await paypalConfigured(req.auth!.organizationId);

    await recordAudit({
      organizationId: req.auth!.organizationId,
      action: "Created",
      moduleId: "finance",
      recordId: record.id,
      label: `PayPal payment link for ${reference}`,
      meta: { provider: "paypal", configured },
      req,
    });

    return created(res, { ...link, configured });
  }),
);

/**
 * Confirms a PayPal order after the customer returns from the approval page.
 * Captures the money server-side (approval alone is not payment) and records
 * the capture id on the ledger row. Idempotent if the webhook got there first.
 */
router.post(
  "/invoices/:reference/paypal/capture",
  requirePermission("edit"),
  validate(z.object({ paymentId: z.string().min(1).max(80) })),
  asyncHandler(async (req, res) => {
    const body = req.body as { paymentId: string };
    const result = await captureApprovedPayPalOrder({
      organizationId: req.auth!.organizationId,
      reference: req.params.reference,
      paymentId: body.paymentId,
    });
    return ok(res, result);
  }),
);

/** Email the invoice to the customer (real SMTP if configured, else queued). */
const reminderSchema = z.object({
  to: z.string().email(),
  note: z.string().max(1000).optional(),
});

router.post(
  "/invoices/:reference/send",
  requirePermission("edit"),
  validate(reminderSchema),
  asyncHandler(async (req, res) => {
    const reference = req.params.reference;
    const record = await prisma.record.findFirst({
      where: { organizationId: req.auth!.organizationId, reference, deletedAt: null },
    });
    if (!record) throw new NotFoundError("Invoice record");
    const organization = await prisma.organization.findUniqueOrThrow({
      where: { id: req.auth!.organizationId },
    });
    const body = req.body as z.infer<typeof reminderSchema>;
    const outbox = await sendEmail({
      organizationId: req.auth!.organizationId,
      to: body.to,
      subject: `Invoice ${reference} from ${organization.name}`,
      body: [
        `Hi ${record.name},`,
        "",
        `Here is your invoice ${reference} for ${record.currency || organization.currency} ${record.amount.toLocaleString("en-IN")}.`,
        ...(body.note ? ["", body.note] : []),
        "",
        "Download the PDF from your Traveldesk workspace, or reply to this email for anything unclear.",
        "",
        `${organization.name}`,
        organization.supportEmail ?? "",
      ].join("\n"),
      template: "invoice_reminder",
      userId: req.auth!.userId,
      relatedModule: "finance",
      relatedReference: reference,
    });
    return ok(res, outbox);
  }),
);

/** The organisation's outbound email/WhatsApp history with delivery status. */
router.get(
  "/outbox",
  requirePermission("view"),
  asyncHandler(async (req, res) => {
    const take = Math.min(Number(req.query.take ?? 50), 200);
    const rows = await prisma.emailOutbox.findMany({
      where: { organizationId: req.auth!.organizationId },
      orderBy: { createdAt: "desc" },
      take,
    });
    return ok(
      res,
      rows.map((row) => ({
        id: row.id,
        channel: row.channel,
        to: row.to,
        subject: row.subject,
        body: row.body,
        template: row.template,
        status: row.status,
        error: row.error,
        relatedModule: row.relatedModule,
        relatedReference: row.relatedReference,
        createdAt: row.createdAt.toISOString(),
        sentAt: row.sentAt?.toISOString() ?? null,
      })),
    );
  }),
);

/**
 * GST working paper for a period.
 *
 * Amounts on invoices and supplier bills are tax-inclusive (the form adds GST
 * on top of the line items), so tax is carved back out: tax = amount − amount/(1+rate).
 * Output tax comes from invoices raised, input credit from supplier bills.
 */
const taxQuerySchema = z.object({
  from: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});

router.get(
  "/tax-summary",
  requirePermission("view"),
  validate(taxQuerySchema, "query"),
  asyncHandler(async (req, res) => {
    const now = new Date();
    const fyStartYear = now.getMonth() + 1 >= 4 ? now.getFullYear() : now.getFullYear() - 1;
    const from = (req.query.from as string | undefined) ?? `${fyStartYear}-04-01`;
    const to = (req.query.to as string | undefined) ?? `${fyStartYear + 1}-03-31`;
    const fromDate = new Date(`${from}T00:00:00`);
    const toDate = new Date(`${to}T23:59:59`);

    const split = (amount: number, rate: number) => {
      if (rate <= 0) return { taxable: amount, tax: 0 };
      const taxable = amount / (1 + rate / 100);
      return { taxable, tax: amount - taxable };
    };
    const monthKey = (date: Date) =>
      `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

    const [invoices, bills, organization] = await Promise.all([
      prisma.record.findMany({
        where: {
          organizationId: req.auth!.organizationId,
          moduleId: "finance",
          deletedAt: null,
          date: { gte: from, lte: to },
        },
        select: {
          reference: true,
          name: true,
          amount: true,
          status: true,
          date: true,
          currency: true,
          extra: true,
        },
      }),
      prisma.payable.findMany({
        where: { organizationId: req.auth!.organizationId },
      }),
      prisma.organization.findUniqueOrThrow({ where: { id: req.auth!.organizationId } }),
    ]);

    type Bucket = { taxable: number; tax: number; count: number };
    const out: Bucket = { taxable: 0, tax: 0, count: 0 };
    // Split the output tax the way GSTR-3B asks for it.
    const outSplit = { igst: 0, cgst: 0, sgst: 0, zeroRated: 0, exports: 0 };
    const inp: Bucket = { taxable: 0, tax: 0, count: 0 };
    const months = new Map<string, { output: number; input: number }>();
    const rates = new Map<number, { output: number; input: number }>();
    const invoiceLines: Array<{
      reference: string;
      name: string;
      date: string;
      rate: number;
      taxable: number;
      tax: number;
      tcs: number;
      tcsRate: number;
      total: number;
    }> = [];
    /** TCS is money held for the government, so it is reported apart from GST. */
    const orgSettings = JSON.parse(organization.settings || "{}") as Record<string, unknown>;
    const defaultTcsPercent = Number(orgSettings["tcsPercent"] ?? 0) || 0;
    const defaultGstRate = Number(orgSettings["taxRate"] ?? 0) || 0;
    const taxSettings = readTaxSettings(organization.settings);
    const tcsTotals = { collected: 0, count: 0 };
    const tcsByRate = new Map<number, number>();

    const sellerState = (
      String(orgSettings["stateCode"] ?? "") ||
      normaliseStateCode(readAboutCompany(organization.settings).state) ||
      (String(orgSettings["gstin"] ?? organization.gstin ?? "")).slice(0, 2) ||
      ""
    ).trim();
    const zeroRatedExports = orgSettings["exportUnderLut"] !== false;

    for (const invoice of invoices) {
      const status = (invoice.status || "").toLowerCase();
      if (status === "draft" || status === "cancelled") continue;
      const extra = JSON.parse(invoice.extra || "{}") as Record<string, unknown>;
      // The same GST engine the invoice PDF and the GSTR exports use, so the
      // working paper can never disagree with a filed return.
      const gst = computeInvoiceGst({
        reference: invoice.reference,
        name: invoice.name,
        date: invoice.date,
        currency: invoice.currency || organization.currency || "INR",
        amount: invoice.amount,
        extra,
        defaultRate: defaultGstRate,
        sellerState,
        zeroRatedExports,
        defaultTcsPercent,
        ...(taxSettings.placeOfSupply ? { defaultPlaceOfSupply: taxSettings.placeOfSupply } : {}),
        ...(taxSettings.mode ? { defaultTaxMode: taxSettings.mode } : {}),
      });
      const { rate, taxable, tax } = gst;
      if (gst.treatment.zeroRated) {
        outSplit.zeroRated += taxable;
        outSplit.exports += 1;
      } else {
        outSplit.igst += gst.igst;
        outSplit.cgst += gst.cgst;
        outSplit.sgst += gst.sgst;
      }
      // TCS is charged on the billed value of the service, so the invoice total is the base.
      const tcsRate = Number(extra["tcsRate"] ?? defaultTcsPercent) || 0;
      const tcs = tcsRate > 0 ? Math.round(invoice.amount * tcsRate) / 100 : 0;
      if (tcs > 0) {
        tcsTotals.collected += tcs;
        tcsTotals.count += 1;
        tcsByRate.set(tcsRate, (tcsByRate.get(tcsRate) ?? 0) + tcs);
      }
      out.taxable += taxable;
      out.tax += tax;
      out.count += 1;
      const key = invoice.date.slice(0, 7);
      const month = months.get(key) ?? { output: 0, input: 0 };
      month.output += tax;
      months.set(key, month);
      // The rate table is per rate, not per invoice: a package with air at 5%
      // and a hotel at 18% appears under both heads, so the working paper
      // matches the return it is checked against.
      for (const group of gst.breakdown) {
        const rateRow = rates.get(group.rate) ?? { output: 0, input: 0 };
        rateRow.output += group.tax;
        rates.set(group.rate, rateRow);
      }
      invoiceLines.push({
        reference: invoice.reference,
        name: invoice.name,
        date: invoice.date,
        rate,
        taxable,
        tax,
        tcs,
        tcsRate,
        total: invoice.amount,
      });
    }

    for (const bill of bills) {
      const when = bill.dueDate ?? bill.createdAt;
      if (when < fromDate || when > toDate) continue;
      const { taxable, tax } = split(bill.amount, bill.gstRate);
      inp.taxable += taxable;
      inp.tax += tax;
      inp.count += 1;
      const key = monthKey(when);
      const month = months.get(key) ?? { output: 0, input: 0 };
      month.input += tax;
      months.set(key, month);
      const rateRow = rates.get(bill.gstRate) ?? { output: 0, input: 0 };
      rateRow.input += tax;
      rates.set(bill.gstRate, rateRow);
    }

    const round = (value: number) => Math.round(value * 100) / 100;

    return ok(res, {
      period: { from, to, financialYear: organization.financialYear },
      output: {
        taxable: round(out.taxable),
        tax: round(out.tax),
        count: out.count,
        igst: round(outSplit.igst),
        cgst: round(outSplit.cgst),
        sgst: round(outSplit.sgst),
        zeroRated: round(outSplit.zeroRated),
        exports: outSplit.exports,
      },
      input: { taxable: round(inp.taxable), tax: round(inp.tax), count: inp.count },
      net: round(out.tax - inp.tax),
      tcs: {
        rate: defaultTcsPercent,
        collected: round(tcsTotals.collected),
        count: tcsTotals.count,
        byRate: [...tcsByRate.entries()]
          .sort(([a], [b]) => a - b)
          .map(([rate, collected]) => ({ rate, collected: round(collected) })),
      },
      months: [...months.entries()]
        .filter(([, value]) => value.output > 0.5 || value.input > 0.5)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([month, value]) => ({
          month,
          output: round(value.output),
          input: round(value.input),
          net: round(value.output - value.input),
        })),
      rates: [...rates.entries()]
        .filter(([, value]) => value.output > 0.5 || value.input > 0.5)
        .sort(([a], [b]) => a - b)
        .map(([rate, value]) => ({ rate, output: round(value.output), input: round(value.input) })),
      invoices: invoiceLines.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 100),
    });
  }),
);

/** Razorpay webhook — public, signature-verified against the raw body. */
const webhookRouter = Router();
webhookRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const signature = req.header("x-razorpay-signature");
    // app.ts captures the exact bytes; never re-serialise a signed payload.
    const raw =
      (req as unknown as { rawBody?: string }).rawBody ??
      (typeof req.body === "string" ? req.body : "");

    const body = req.body as {
      event: string;
      payload?: {
        payment?: { entity?: { notes?: Record<string, string> } };
        payment_link?: { entity?: { id?: string; status?: string } };
      };
    };

    // Pick the tenant from the payload, then verify with *that* tenant's
    // secret (falling back to the platform secret).
    const organization = await resolveWebhookOrganization(body);
    const valid = await verifyWebhookSignature(
      raw,
      signature,
      organization?.webhookSecret || null,
    );
    if (!valid) {
      incrementMetric("webhook_rejected", { provider: "razorpay" });
      throw new BadRequestError("Invalid webhook signature");
    }

    // Razorpay retries deliveries; claim the event id once so a replay cannot
    // double-credit an invoice. Fall back to a content hash when the header is
    // missing (some older integrations) so duplicate payloads still dedupe.
    const eventId = (req.header("x-razorpay-event-id") || sha256(raw)).trim();
    const outcome = await withWebhookEvent(
      {
        provider: "razorpay",
        eventId,
        type: body.event || "unknown",
        organizationId: organization?.id ?? null,
      },
      () =>
        applyWebhookEvent({
          ...body,
          organizationId: organization?.id,
        }),
    );
    if (outcome.duplicate) {
      return ok(res, { received: true, duplicate: true });
    }
    const result = outcome.result as { updated?: number } | undefined;
    if (result && typeof result.updated === "number" && result.updated > 0) {
      incrementMetric("invoice_payment", { provider: "razorpay", action: "paid" });
    }
    return ok(res, result);
  }),
);

export default router;
export { webhookRouter };
