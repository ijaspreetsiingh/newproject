import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler, ok, created } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { requirePermission } from "../middlewares/rbac";
import { validate } from "../middlewares/validate";
import { recordAudit } from "../services/audit";
import { BadRequestError, NotFoundError } from "../lib/errors";
import { refundRazorpayPayment } from "../services/payments";
import { refundStripePayment } from "../services/stripe";
import { refundPayPalPayment } from "../services/paypal";
import {
  createLedgerPayment,
  deleteLedgerPayment,
  generateReceiptPdf,
  ledgerTotals,
  mapPayment,
  syncRecordMoney,
} from "../services/payment-ledger";
import { eventPayment } from "../services/timeline";

const router = Router();
router.use(requireAuth);

const createSchema = z.object({
  module: z.enum(["finance", "bookings", "vouchers"]),
  reference: z.string().min(1).max(40),
  amount: z.number().positive().max(1_000_000_000),
  currency: z.string().max(8).optional(),
  method: z.string().max(40).optional(),
  kind: z.enum(["payment", "refund"]).optional(),
  referenceNo: z.string().max(120).optional(),
  note: z.string().max(400).optional(),
  paidOn: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});

/** The ledger for one document, plus its totals. */
router.get(
  "/",
  requirePermission("view"),
  asyncHandler(async (req, res) => {
    const moduleId = String(req.query.module ?? "finance");
    const reference = String(req.query.reference ?? "");
    if (!reference) return ok(res, { items: [], totals: null });

    const record = await prisma.record.findFirst({
      where: {
        organizationId: req.auth!.organizationId,
        moduleId,
        reference,
        deletedAt: null,
      },
      select: { amount: true, extra: true },
    });

    let rows = await prisma.payment.findMany({
      where: {
        organizationId: req.auth!.organizationId,
        moduleId,
        recordReference: reference,
      },
      orderBy: [{ paidOn: "desc" }, { createdAt: "desc" }],
    });

    // A record created before the ledger still carries one "received" number.
    // Move it into a real opening payment the first time anyone looks at it.
    if (rows.length === 0 && record) {
      const extra = JSON.parse(record.extra || "{}");
      if (Number(extra.received) > 0 || extra.ledgerMigrated) {
        await syncRecordMoney({
          organizationId: req.auth!.organizationId,
          moduleId,
          reference,
        });
        rows = await prisma.payment.findMany({
          where: {
            organizationId: req.auth!.organizationId,
            moduleId,
            recordReference: reference,
          },
          orderBy: [{ paidOn: "desc" }, { createdAt: "desc" }],
        });
      }
    }

    const totals = await ledgerTotals({
      organizationId: req.auth!.organizationId,
      moduleId,
      reference,
      total: record?.amount ?? 0,
    });

    return ok(res, { items: rows.map(mapPayment), totals });
  }),
);

/** Record money that arrived (or was refunded). */
router.post(
  "/",
  requirePermission("edit"),
  validate(createSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof createSchema>;
    const result = await createLedgerPayment({
      organizationId: req.auth!.organizationId,
      moduleId: body.module,
      reference: body.reference,
      amount: body.amount,
      currency: body.currency,
      method: body.method,
      kind: body.kind,
      referenceNo: body.referenceNo,
      note: body.note,
      paidOn: body.paidOn,
      createdById: req.auth!.userId,
    });

    await recordAudit({
      organizationId: req.auth!.organizationId,
      action: "Created",
      moduleId: body.module,
      label: `${body.kind === "refund" ? "Refund" : "Payment"} of ${
        result.payment.currency
      } ${body.amount.toLocaleString("en-IN")} on ${body.reference}`,
      meta: { paymentId: result.payment.id, receiptNo: result.payment.receiptNo },
      req,
    });

    // Timeline: write a "payment received" event on the linked record so the
    // agent can see the full payment history without opening the ledger.
    if (result.recordId) {
      void eventPayment(
        req.auth!.organizationId,
        result.recordId,
        body.amount,
        result.payment.currency || "INR",
        result.payment.method || "Cash",
        result.payment.receiptNo,
        req.auth!.userId,
        req.auth!.name,
      );
    }

    return created(res, result);
  }),
);

/**
 * Sends money back through Razorpay for a payment that arrived through
 * Razorpay, then records the refund in the ledger. A cash/bank refund uses
 * `POST /payments` with `kind: "refund"` instead.
 */
router.post(
  "/:id/refund",
  requirePermission("edit"),
  validate(
    z.object({
      amount: z.number().positive().max(1_000_000_000).optional(),
      reason: z.string().max(120).optional(),
    }),
  ),
  asyncHandler(async (req, res) => {
    const body = req.body as { amount?: number; reason?: string };
    const payment = await prisma.payment.findFirst({
      where: { id: req.params.id, organizationId: req.auth!.organizationId },
    });
    if (!payment) throw new NotFoundError("Payment");
    if (payment.kind === "refund") throw new BadRequestError("This entry is already a refund");
    if (payment.status !== "paid") {
      throw new BadRequestError("Only a received payment can be refunded");
    }
    const provider = (payment.provider || "").toLowerCase();
    if (!payment.providerPaymentId || !["razorpay", "stripe", "paypal"].includes(provider)) {
      throw new BadRequestError(
        "This payment has no online gateway reference. Record a manual refund instead.",
      );
    }
    if (body.amount && body.amount > payment.amount) {
      throw new BadRequestError("A refund cannot be more than the amount received");
    }

    let refund: { refundId: string; status: string; amount?: number };
    let methodLabel: string;
    if (provider === "stripe") {
      refund = await refundStripePayment({
        organizationId: req.auth!.organizationId,
        providerPaymentId: payment.providerPaymentId,
        amount: body.amount,
        reason: "requested_by_customer",
      });
      methodLabel = "Stripe";
    } else if (provider === "paypal") {
      refund = await refundPayPalPayment({
        organizationId: req.auth!.organizationId,
        captureId: payment.providerPaymentId,
        amount: body.amount ?? payment.amount,
        currency: payment.currency,
        note: body.reason,
      });
      methodLabel = "PayPal";
    } else {
      refund = await refundRazorpayPayment({
        organizationId: req.auth!.organizationId,
        providerPaymentId: payment.providerPaymentId,
        amount: body.amount,
        reason: body.reason,
      });
      methodLabel = "Razorpay";
    }

    const entries = await createLedgerPayment({
      organizationId: req.auth!.organizationId,
      moduleId: payment.moduleId,
      reference: payment.recordReference,
      amount: body.amount ?? payment.amount,
      currency: payment.currency,
      method: methodLabel,
      kind: "refund",
      referenceNo: refund.refundId,
      note: body.reason?.slice(0, 400) ?? `Refunded through ${methodLabel}`,
      createdById: req.auth!.userId,
    });

    await recordAudit({
      organizationId: req.auth!.organizationId,
      action: "Refunded",
      moduleId: payment.moduleId,
      label: `Refund of ${payment.currency} ${(body.amount ?? payment.amount).toLocaleString(
        "en-IN",
      )} on ${payment.recordReference}`,
      meta: { paymentId: payment.id, refundId: refund.refundId },
      req,
    });

    return created(res, { refund, ...entries });
  }),
);

router.delete(
  "/:id",
  requirePermission("edit"),
  asyncHandler(async (req, res) => {
    const result = await deleteLedgerPayment({
      organizationId: req.auth!.organizationId,
      paymentId: req.params.id,
    });
    await recordAudit({
      organizationId: req.auth!.organizationId,
      action: "Deleted",
      moduleId: "finance",
      label: `Payment ${req.params.id} removed`,
      req,
    });
    return ok(res, result);
  }),
);

/** Printable receipt for one payment. */
router.get(
  "/:id/receipt",
  requirePermission("view"),
  asyncHandler(async (req, res) => {
    const { filename, stream } = await generateReceiptPdf({
      organizationId: req.auth!.organizationId,
      paymentId: req.params.id,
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

/* ─────────────────────────────────────────────────────────────────────────────
 * Refund Request Lifecycle
 *
 * Real-world travel agency flow:
 *   1. Customer/staff raises a refund request on a booking  →  POST /payments/refund-requests
 *   2. Manager reviews the pending list                     →  GET  /payments/refund-requests
 *   3. Manager approves/rejects                            →  PATCH /payments/refund-requests/:reqId
 *   4. On approval the system posts a refund ledger entry and updates the booking extra.
 *
 * The request is stored in the booking record's `extra.refundRequests[]` JSON
 * array — no extra DB migration needed.
 * ───────────────────────────────────────────────────────────────────────────── */

const refundRequestSchema = z.object({
  /** Backend id of the booking record. */
  bookingId: z.string().min(1).max(60),
  /** Display reference of the booking (LD-001, BK-003 etc.). */
  bookingReference: z.string().min(1).max(60),
  /** Amount requested for refund. */
  amount: z.number().positive().max(1_000_000_000),
  /** Why the customer is requesting a refund. */
  reason: z.string().min(3).max(600),
  /** Optional breakdown: cancellation charges the agency will deduct. */
  cancellationCharges: z.number().min(0).max(1_000_000_000).optional(),
});

const refundApprovalSchema = z.object({
  action: z.enum(["approve", "reject"]),
  note: z.string().max(400).optional(),
  /** Ops may override the refund amount on approval (e.g. less charges). */
  finalAmount: z.number().positive().max(1_000_000_000).optional(),
  method: z.string().max(60).optional(),
});

/**
 * Raise a refund request against a booking.
 * Anyone with booking edit permission can raise one; a manager approves.
 */
router.post(
  "/refund-requests",
  requirePermission("edit"),
  validate(refundRequestSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof refundRequestSchema>;
    const organizationId = req.auth!.organizationId;

    const record = await prisma.record.findFirst({
      where: { id: body.bookingId, organizationId, moduleId: "bookings", deletedAt: null },
    });
    if (!record) throw new NotFoundError("Booking record");
    if (record.status === "Cancelled" && body.amount > record.amount) {
      throw new BadRequestError("Refund amount exceeds the booking value");
    }

    const extra = JSON.parse(record.extra || "{}") as Record<string, unknown>;
    const existing = Array.isArray(extra["refundRequests"])
      ? (extra["refundRequests"] as Array<Record<string, unknown>>)
      : [];
    const pending = existing.filter((r) => r["status"] === "pending");
    if (pending.length >= 3) {
      throw new BadRequestError(
        "This booking already has 3 pending refund requests. Resolve them before adding more.",
      );
    }

    const requestId = `REF-${Date.now().toString(36).toUpperCase()}`;
    const newRequest = {
      id: requestId,
      bookingReference: body.bookingReference,
      amount: body.amount,
      cancellationCharges: body.cancellationCharges ?? 0,
      reason: body.reason,
      status: "pending",
      requestedBy: req.auth!.name,
      requestedById: req.auth!.userId,
      requestedAt: new Date().toISOString(),
    };

    await prisma.record.update({
      where: { id: record.id },
      data: {
        extra: JSON.stringify({ ...extra, refundRequests: [...existing, newRequest] }),
        updatedById: req.auth!.userId,
      },
    });

    await recordAudit({
      organizationId,
      action: "Created",
      moduleId: "bookings",
      recordId: record.id,
      label: `Refund request ${requestId} raised for ${body.bookingReference} · ₹${body.amount.toLocaleString("en-IN")}`,
      meta: { requestId, reason: body.reason },
      req,
    });

    return created(res, { ...newRequest, bookingId: record.id });
  }),
);

/**
 * List all pending refund requests across bookings for the organization.
 * Used by the ops/manager approval screen.
 */
router.get(
  "/refund-requests",
  requirePermission("view"),
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const statusFilter = (req.query.status as string | undefined) || "pending";

    // Scan booking records for embedded refund requests.
    // Limited to 2000 to keep the query fast; a finance export covers history.
    const records = await prisma.record.findMany({
      where: {
        organizationId,
        moduleId: "bookings",
        deletedAt: null,
        extra: { contains: '"refundRequests"' },
      },
      select: { id: true, reference: true, name: true, amount: true, extra: true },
      take: 2000,
      orderBy: { createdAt: "desc" },
    });

    const results: Array<Record<string, unknown>> = [];
    for (const record of records) {
      const extra = JSON.parse(record.extra || "{}") as Record<string, unknown>;
      const requests = Array.isArray(extra["refundRequests"])
        ? (extra["refundRequests"] as Array<Record<string, unknown>>)
        : [];
      for (const req of requests) {
        if (statusFilter !== "all" && req["status"] !== statusFilter) continue;
        results.push({
          ...req,
          bookingId: record.id,
          bookingReference: record.reference,
          customerName: record.name,
          bookingAmount: record.amount,
        });
      }
    }

    // Sort by requested date, newest first.
    results.sort((a, b) =>
      String(b["requestedAt"] ?? "").localeCompare(String(a["requestedAt"] ?? "")),
    );

    return ok(res, { items: results, total: results.length });
  }),
);

/**
 * Approve or reject a refund request.
 * On approval, creates a refund ledger entry and writes the decision back
 * to the booking extra so it appears on the booking timeline.
 */
router.patch(
  "/refund-requests/:requestId",
  requirePermission("edit"),
  validate(refundApprovalSchema),
  asyncHandler(async (req, res) => {
    const { requestId } = req.params;
    const body = req.body as z.infer<typeof refundApprovalSchema>;
    const organizationId = req.auth!.organizationId;

    // Find the booking that holds this request.
    const records = await prisma.record.findMany({
      where: {
        organizationId,
        moduleId: "bookings",
        deletedAt: null,
        extra: { contains: requestId },
      },
      select: { id: true, reference: true, name: true, email: true, phone: true,
        amount: true, currency: true, extra: true },
      take: 10,
    });

    let targetRecord = null;
    let targetRequest: Record<string, unknown> | null = null;
    let targetExtra: Record<string, unknown> = {};

    for (const record of records) {
      const extra = JSON.parse(record.extra || "{}") as Record<string, unknown>;
      const requests = Array.isArray(extra["refundRequests"])
        ? (extra["refundRequests"] as Array<Record<string, unknown>>)
        : [];
      const found = requests.find((r) => r["id"] === requestId);
      if (found) {
        targetRecord = record;
        targetRequest = found;
        targetExtra = extra;
        break;
      }
    }

    if (!targetRecord || !targetRequest) throw new NotFoundError("Refund request");
    if (targetRequest["status"] !== "pending") {
      throw new BadRequestError(
        `This request is already ${String(targetRequest["status"])} — it cannot be changed again.`,
      );
    }

    const finalAmount = body.finalAmount ?? Number(targetRequest["amount"]) ?? 0;
    const updatedRequest: Record<string, unknown> = {
      ...targetRequest,
      status: body.action === "approve" ? "approved" : "rejected",
      approvedBy: req.auth!.name,
      approvedById: req.auth!.userId,
      approvedAt: new Date().toISOString(),
      finalAmount,
      approvalNote: body.note ?? "",
      method: body.method ?? "Cash",
    };

    const updatedRequests = (
      Array.isArray(targetExtra["refundRequests"])
        ? (targetExtra["refundRequests"] as Array<Record<string, unknown>>)
        : []
    ).map((r) => (r["id"] === requestId ? updatedRequest : r));

    await prisma.record.update({
      where: { id: targetRecord.id },
      data: {
        extra: JSON.stringify({ ...targetExtra, refundRequests: updatedRequests }),
        updatedById: req.auth!.userId,
      },
    });

    // On approval: post a real refund entry to the payment ledger.
    if (body.action === "approve" && finalAmount > 0) {
      await createLedgerPayment({
        organizationId,
        moduleId: "bookings",
        reference: targetRecord.reference,
        amount: finalAmount,
        currency: targetRecord.currency || "INR",
        method: body.method || "Cash",
        kind: "refund",
        note: `Approved refund — ${String(targetRequest["reason"] ?? "").slice(0, 300)}`,
        createdById: req.auth!.userId,
      });
    }

    await recordAudit({
      organizationId,
      action: body.action === "approve" ? "Refunded" : "Updated",
      moduleId: "bookings",
      recordId: targetRecord.id,
      label: `Refund request ${requestId} ${body.action === "approve" ? "approved" : "rejected"} by ${req.auth!.name}`,
      meta: { requestId, action: body.action, finalAmount },
      req,
    });

    return ok(res, {
      ...updatedRequest,
      bookingId: targetRecord.id,
      bookingReference: targetRecord.reference,
    });
  }),
);

export default router;
