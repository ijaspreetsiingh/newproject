/**
 * Vouchers module — dataset router (legacy local dataset) + production Record-based routes.
 *
 * Legacy endpoint (dataset):
 *   GET /vouchers/pdf/:id  — PDF from org dataset
 *
 * Production endpoints (Record-based, work with the live API):
 *   GET  /vouchers/pdf/:recordId          — PDF for a Record-based voucher
 *   POST /vouchers/:id/send               — Email voucher to customer
 *   POST /vouchers/:id/cancel             — Cancel with reason
 *   GET  /vouchers/:id/verify-link        — Mint the signed public verification link
 *   GET  /vouchers/verify/:token          — Public verification page (signed link)
 */
import PDFDocument from "pdfkit";
import { usePdfFonts } from "../services/pdf-fonts";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler, ok } from "../lib/http";
import { NotFoundError, BadRequestError } from "../lib/errors";
import { requirePermission } from "../middlewares/rbac";
import { requireAuth } from "../middlewares/auth";
import { validate } from "../middlewares/validate";
import { readDataset } from "../services/org-dataset";
import { createDatasetRouter } from "./dataset.routes";
import { sendEmail } from "../services/email";
import { parseJson } from "../lib/utils";
import { env } from "../config/env";
import {
  signVoucherVerify,
  verifyVoucherVerify,
  VOUCHER_VERIFY_TTL_DAYS,
} from "../lib/voucher-verify";
import { recordAudit } from "../services/audit";
import { eventStatusChange } from "../services/timeline";

const fmtInr = (value: number) =>
  `INR ${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(Number(value) || 0)}`;

/* ─────────────────────────────────────────────────────────────────────────────
   Production router — works against prisma Record rows
   ───────────────────────────────────────────────────────────────────────────── */
/**
 * Public routes — a voucher is verified by the hotel or the traveller at the
 * desk, so this must work without a workspace session.
 */
const publicRouter = Router();

const productionRouter = Router();
productionRouter.use(requireAuth);

/** Stream a PDF for a Record-based voucher. */
productionRouter.get(
  "/pdf/:recordId",
  requirePermission("view"),
  asyncHandler(async (req, res) => {
    const { organizationId } = req.auth!;
    const record = await prisma.record.findFirst({
      where: { id: req.params.recordId, organizationId, moduleId: "vouchers", deletedAt: null },
    });
    if (!record) throw new NotFoundError("Voucher");

    const org = await prisma.organization.findUnique({ where: { id: organizationId } });
    const extra = parseJson<Record<string, unknown>>(record.extra as string, {});

    const doc = new PDFDocument({ size: "A4", margin: 50 });
    usePdfFonts(doc);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${record.reference.replace(/[^a-zA-Z0-9_-]/g, "")}.pdf"`,
    );
    doc.pipe(res);

    // Header: org branding
    const brandColor = org?.brandColor || "#2f5c50";
    doc.fontSize(18).font("Helvetica-Bold").fillColor("#17191a").text(org?.name ?? "Travel Agency");
    doc.fontSize(8).fillColor("#555555");
    if (org?.address) doc.text(org.address);
    const contactLine = [org?.supportEmail, org?.phone].filter(Boolean).join("  |  ");
    if (contactLine) doc.text(contactLine);
    if (org?.logoUrl) {
      // Logo if available — skip on error
      try { doc.image(org.logoUrl, 450, 50, { width: 100 }); } catch { /* noop */ }
    }

    doc.moveDown(1.5);
    doc.fontSize(14).font("Helvetica-Bold").fillColor(brandColor)
      .text(String(extra["voucherType"] ?? "VOUCHER").toUpperCase(), { align: "center" });
    doc.fontSize(9).font("Helvetica").fillColor("#555555");
    doc.text(`Voucher No: ${record.reference}`, { align: "center" });
    doc.text(`Issued: ${record.createdAt.toLocaleDateString("en-IN")}`, { align: "center" });
    doc.text(`Status: ${record.status}`, { align: "center" });
    doc.moveDown(1.5);

    // Booking box
    doc.roundedRect(50, doc.y, 495, 108, 6).fillAndStroke("#f8f9fa", "#e5e7eb");
    const top = doc.y + 12;
    doc.fillColor("#17191a").font("Helvetica-Bold").fontSize(10).text("Booking Details", 64, top);
    doc.font("Helvetica").fontSize(9).fillColor("#374151");
    doc.text(`Property / Service: ${record.detail || record.destination || "—"}`, 64, top + 18);
    doc.text(`Travel Dates: ${String(extra["travelDates"] ?? record.date ?? "—")}`, 64, top + 32);
    doc.text(`Guest: ${record.name}`, 64, top + 46);
    doc.text(`Contact: ${record.phone || "—"}`, 64, top + 60);
    doc.text(`Email: ${record.email || "—"}`, 64, top + 74);

    doc.y = top + 126;
    doc.font("Helvetica-Bold").fontSize(10).fillColor("#17191a").text("Payment Summary");
    doc.moveDown(0.5);
    doc.font("Helvetica").fontSize(10).fillColor("#374151");
    doc.text(`Total Amount: ${fmtInr(Number(record.amount) || 0)}`);
    doc.text(`Balance Due: ${fmtInr(Number(extra["balance"] ?? record.amount) || 0)}`);

    // Cancellation reason if any
    if (record.status === "Cancelled" && extra["cancelReason"]) {
      doc.moveDown(1);
      doc.font("Helvetica-Bold").fontSize(9).fillColor("#dc2626").text("CANCELLED");
      doc.font("Helvetica").fillColor("#374151").text(`Reason: ${String(extra["cancelReason"])}`);
    }

    doc.moveDown(2);
    doc.fontSize(8).fillColor("#6b7280").text(
      "This voucher is valid for the dates shown. Please carry a government photo ID at check-in. Cancellation as per the agency policy.",
    );
    doc.end();
  }),
);

/** Email the voucher PDF to the customer. */
productionRouter.post(
  "/:id/send",
  requirePermission("edit"),
  validate(z.object({ to: z.string().email().optional(), note: z.string().max(500).optional() })),
  asyncHandler(async (req, res) => {
    const { organizationId, userId } = req.auth!;
    const body = req.body as { to?: string; note?: string };

    const record = await prisma.record.findFirst({
      where: { id: req.params.id, organizationId, moduleId: "vouchers", deletedAt: null },
    });
    if (!record) throw new NotFoundError("Voucher");

    const to = body.to || record.email;
    if (!to || !to.includes("@")) {
      throw new BadRequestError("Add a valid customer email before sending");
    }

    // Generate PDF buffer in memory
    const pdfBuffer: Buffer = await new Promise((resolve, reject) => {
      const doc = new PDFDocument({ size: "A4", margin: 50 });
      usePdfFonts(doc);
      const chunks: Buffer[] = [];
      doc.on("data", (c: Buffer) => chunks.push(c));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);
      doc.fontSize(14).font("Helvetica-Bold").text(`VOUCHER — ${record.reference}`);
      doc.fontSize(10).font("Helvetica").moveDown(1);
      doc.text(`Guest: ${record.name}`);
      doc.text(`Property / Service: ${record.detail || "—"}`);
      doc.text(`Amount: ${fmtInr(Number(record.amount) || 0)}`);
      doc.text(`Status: ${record.status}`);
      doc.end();
    });

    const result = await sendEmail({
      organizationId,
      to,
      subject: `Voucher ${record.reference} — ${record.name}`,
      body: body.note?.trim() || `Please find your voucher ${record.reference} attached. Contact us for any queries.`,
      template: "voucher",
      userId,
      relatedModule: "vouchers",
      relatedReference: record.reference,
      attachments: [{ filename: `${record.reference}.pdf`, content: pdfBuffer, contentType: "application/pdf" }],
    });

    // Mark as Sent if it was Issued
    if (record.status === "Issued") {
      await prisma.record.update({ where: { id: record.id }, data: { status: "Sent", updatedById: userId } });
      void eventStatusChange(organizationId, record.id, "Issued", "Sent", userId, req.auth!.name);
    }

    await recordAudit({ organizationId, action: "Updated", moduleId: "vouchers", recordId: record.id, label: `Voucher ${record.reference} emailed to ${to}`, req });
    return ok(res, { status: result.status, to });
  }),
);

/** Cancel a voucher with a mandatory reason. */
productionRouter.post(
  "/:id/cancel",
  requirePermission("edit"),
  validate(z.object({ reason: z.string().min(3, "Provide a cancellation reason").max(400) })),
  asyncHandler(async (req, res) => {
    const { organizationId, userId, name: actorName } = req.auth!;
    const { reason } = req.body as { reason: string };

    const record = await prisma.record.findFirst({
      where: { id: req.params.id, organizationId, moduleId: "vouchers", deletedAt: null },
    });
    if (!record) throw new NotFoundError("Voucher");
    if (record.status === "Cancelled") throw new BadRequestError("Voucher is already cancelled");
    if (record.status === "Used") throw new BadRequestError("Used vouchers cannot be cancelled");

    const extra = parseJson<Record<string, unknown>>(record.extra as string, {});
    const prevStatus = record.status;

    await prisma.record.update({
      where: { id: record.id },
      data: {
        status: "Cancelled",
        extra: JSON.stringify({ ...extra, cancelReason: reason }),
        updatedById: userId,
      },
    });

    void eventStatusChange(organizationId, record.id, prevStatus, "Cancelled", userId, actorName);
    await recordAudit({ organizationId, action: "Updated", moduleId: "vouchers", recordId: record.id, label: `Voucher ${record.reference} cancelled — ${reason}`, req });
    return ok(res, { cancelled: true, reason });
  }),
);

/** Mint the signed link a hotel desk uses to verify this voucher. */
productionRouter.get(
  "/:id/verify-link",
  requirePermission("view"),
  asyncHandler(async (req, res) => {
    const { organizationId } = req.auth!;
    const record = await prisma.record.findFirst({
      where: { id: req.params.id, organizationId, moduleId: "vouchers", deletedAt: null },
      select: { id: true, reference: true },
    });
    if (!record) throw new NotFoundError("Voucher");

    // The link names this voucher *and* the agency that issued it; neither
    // half on its own can open it.
    const token = signVoucherVerify(organizationId, record.id);
    return ok(res, {
      token,
      url: `${env.APP_URL.replace(/\/+$/, "")}/api/v1/vouchers/verify/${encodeURIComponent(token)}`,
      expiresAt: new Date(Date.now() + VOUCHER_VERIFY_TTL_DAYS * 86400_000).toISOString(),
    });
  }),
);

/**
 * Public voucher verification, opened from the signed link shared with the
 * traveller. No workspace session is needed, but the token carries both the
 * record and its organisation and the lookup is filtered by both, so a
 * guessed record id — or a link minted in another agency — reads nothing.
 */
publicRouter.get(
  "/verify/:token",
  asyncHandler(async (req, res) => {
    const claims = verifyVoucherVerify(req.params.token);
    const record = await prisma.record.findFirst({
      where: {
        id: claims.recordId,
        organizationId: claims.org,
        moduleId: "vouchers",
        deletedAt: null,
      },
      select: {
        reference: true,
        status: true,
        name: true,
        detail: true,
        date: true,
        extra: true,
      },
    });
    if (!record) throw new NotFoundError("Voucher not found or invalid");

    const organization = await prisma.organization.findUnique({
      where: { id: claims.org },
      select: { name: true, supportEmail: true, phone: true },
    });
    if (!organization) throw new NotFoundError("Voucher not found or invalid");

    const extra = parseJson<Record<string, unknown>>(record.extra as string, {});
    return ok(res, {
      valid: record.status !== "Cancelled",
      reference: record.reference,
      status: record.status,
      guest: record.name,
      property: record.detail || "—",
      travelDates: String(extra["travelDates"] ?? record.date ?? "—"),
      agency: organization.name,
      agencyContact: organization.supportEmail || organization.phone || "",
    });
  }),
);

/* ─────────────────────────────────────────────────────────────────────────────
   Legacy dataset router — kept for backward-compat with any existing dataset
   ───────────────────────────────────────────────────────────────────────────── */
const legacyRouter = createDatasetRouter({
  settingsKey: "crmVouchers",
  setup: () => {
    // No additional legacy endpoints — the PDF route above supersedes the old one.
  },
});

// Merge: the production router handles /pdf/:recordId, /:id/send, /:id/cancel
// and /:id/verify-link behind auth; the legacy router keeps dataset CRUD
// (GET /, POST /, PATCH /:key). The public router is exported separately
// because the dataset router applies requireAuth to everything mounted inside
// it — mounting /verify/:token there would make the public verification link
// demand a workspace session.
legacyRouter.use("/", productionRouter);

export const voucherPublicRoutes = publicRouter;
export default legacyRouter;
