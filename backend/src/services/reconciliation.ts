/**
 * Payment Reconciliation Service.
 *
 * Matches Razorpay payments to open invoices (Payment rows) automatically.
 *
 * Matching priority:
 *  1. providerPaymentId already stored     → 100% (already reconciled)
 *  2. providerOrderId match                → 100%
 *  3. recordReference match from notes     → 95%
 *  4. Unique amount match                  → 80%
 *
 * Results are written to Payment:
 *   status  → "paid"
 *   paidAt  → timestamp from Razorpay
 *   checkoutUrl → stores razorpayPaymentId for audit trail (re-using existing field)
 */

import { prisma } from "../lib/prisma";
import { recordAudit } from "./audit";
import { logger } from "../lib/logger";
import { BadRequestError, NotFoundError } from "../lib/errors";

export type ReconciliationItem = {
  paymentId: string;
  amount: number;
  currency: string;
  provider: string;
  status: "matched" | "unmatched" | "partial";
  invoiceId: string | null;
  invoiceRef: string | null;
  matchedAt: string | null;
  notes: string;
};

// ── helpers ───────────────────────────────────────────────────────────────────

/** All "open / unpaid" statuses we consider reconcilable */
const OPEN_STATUSES = [
  "pending",
  "Pending",
  "due",
  "Due",
  "created",
  "Created",
  "partial",
  "Partial",
];

async function markPaid(
  paymentId: string,
  razorpayPaymentId: string,
  paidAt: Date,
  confidence: number,
  matchMethod: string,
): Promise<void> {
  await prisma.payment.update({
    where: { id: paymentId },
    data: {
      status: "paid",
      paidAt,
      // Store reconciliation info in providerPaymentId (existing column)
      providerPaymentId: razorpayPaymentId,
      // Store match metadata in signature field (existing column, not used post-payment)
      signature: JSON.stringify({
        reconciled: true,
        matchMethod,
        confidence,
        reconciledAt: new Date().toISOString(),
      }),
    },
  });
}

/**
 * Try to reconcile a single Razorpay payment event.
 * Called from the webhook handler on payment.captured.
 */
export async function runSingleReconciliation(opts: {
  organizationId: string;
  razorpayPaymentId: string;
  razorpayOrderId: string | null;
  amount: number;
  currency: string;
  paidAt: Date;
  contact: string | null;
  notes: Record<string, string>;
}): Promise<{ matched: boolean; invoiceId: string | null; confidence: number }> {
  const { organizationId, razorpayPaymentId, razorpayOrderId, amount, currency, paidAt, notes } =
    opts;

  // Step 1: already reconciled?
  const alreadyDone = await prisma.payment.findFirst({
    where: { organizationId, providerPaymentId: razorpayPaymentId },
  });
  if (alreadyDone) return { matched: true, invoiceId: alreadyDone.id, confidence: 100 };

  // Step 2: match by Razorpay order ID
  if (razorpayOrderId) {
    const byOrder = await prisma.payment.findFirst({
      where: { organizationId, providerOrderId: razorpayOrderId, status: { in: OPEN_STATUSES } },
    });
    if (byOrder) {
      await markPaid(byOrder.id, razorpayPaymentId, paidAt, 100, "razorpay_order_id");
      await recordAudit({
        organizationId,
        action: "PaymentReconciled",
        moduleId: "finance",
        recordId: byOrder.id,
        label: `Auto-reconciled via Razorpay order ${razorpayOrderId}`,
      });
      return { matched: true, invoiceId: byOrder.id, confidence: 100 };
    }
  }

  // Step 3: match by reference from payment notes
  const refFromNotes = notes["invoice_ref"] ?? notes["reference"] ?? notes["booking_ref"] ?? null;
  if (refFromNotes) {
    const byRef = await prisma.payment.findFirst({
      where: { organizationId, recordReference: refFromNotes, status: { in: OPEN_STATUSES } },
    });
    if (byRef) {
      await markPaid(byRef.id, razorpayPaymentId, paidAt, 95, "reference_match");
      await recordAudit({
        organizationId,
        action: "PaymentReconciled",
        moduleId: "finance",
        recordId: byRef.id,
        label: `Auto-reconciled by reference "${refFromNotes}"`,
      });
      return { matched: true, invoiceId: byRef.id, confidence: 95 };
    }
  }

  // Step 4: unique amount match
  const byAmount = await prisma.payment.findMany({
    where: {
      organizationId,
      amount: { gte: amount - 1, lte: amount + 1 },
      currency,
      status: { in: OPEN_STATUSES },
    },
  });
  if (byAmount.length === 1) {
    await markPaid(byAmount[0].id, razorpayPaymentId, paidAt, 80, "amount_match");
    await recordAudit({
      organizationId,
      action: "PaymentReconciled",
      moduleId: "finance",
      recordId: byAmount[0].id,
      label: `Auto-reconciled by amount ${currency} ${amount}`,
    });
    return { matched: true, invoiceId: byAmount[0].id, confidence: 80 };
  }

  logger.info(
    { organizationId, razorpayPaymentId, amount, currency },
    "Razorpay payment unmatched — needs manual review",
  );
  return { matched: false, invoiceId: null, confidence: 0 };
}

/**
 * Batch reconciliation — scans pending payments against Razorpay records
 * stored via providerOrderId. Safe to run any time.
 */
export async function runBatchReconciliation(
  organizationId: string,
): Promise<{ matched: number; unmatched: number }> {
  const openPayments = await prisma.payment.findMany({
    where: { organizationId, status: { in: OPEN_STATUSES } },
    orderBy: { createdAt: "asc" },
    take: 500,
  });

  // EmailOutbox rows tagged channel=razorpay carry the providerRef (Razorpay payment ID)
  const rzpEntries = await prisma.emailOutbox.findMany({
    where: { organizationId, channel: "razorpay", status: "sent", providerRef: { not: null } },
    take: 500,
  });

  let matched = 0;
  let unmatched = 0;

  for (const entry of rzpEntries) {
    if (!entry.providerRef) {
      unmatched++;
      continue;
    }

    // Reference match
    const byRef = entry.relatedReference
      ? openPayments.find((p) => p.recordReference === entry.relatedReference)
      : undefined;
    if (byRef) {
      await markPaid(
        byRef.id,
        entry.providerRef,
        entry.sentAt ?? new Date(),
        95,
        "batch_reference",
      );
      matched++;
      continue;
    }

    unmatched++;
  }

  return { matched, unmatched };
}

/** Summary for the finance reconciliation panel. */
export async function getReconciliationSummary(
  organizationId: string,
  from?: Date,
  to?: Date,
): Promise<{
  total: number;
  matched: number;
  unmatched: number;
  partial: number;
  items: ReconciliationItem[];
}> {
  const payments = await prisma.payment.findMany({
    where: {
      organizationId,
      ...(from || to
        ? { createdAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  const items: ReconciliationItem[] = payments.map((p) => {
    // Reconciliation info is stored in the signature field as JSON
    const sigMeta = (() => {
      try {
        return p.signature ? (JSON.parse(p.signature) as Record<string, unknown>) : {};
      } catch {
        return {};
      }
    })();
    const reconciled = Boolean(sigMeta["reconciled"]);
    const isPaid = p.status === "paid" || p.status === "Paid";
    const status: "matched" | "unmatched" | "partial" = reconciled
      ? "matched"
      : p.status === "partial" || p.status === "Partial"
        ? "partial"
        : "unmatched";

    return {
      paymentId: p.id,
      amount: p.amount,
      currency: p.currency ?? "INR",
      provider: reconciled ? (sigMeta["bankLineId"] ? "bank statement" : "razorpay") : "manual",
      status,
      invoiceId: p.id,
      invoiceRef: p.referenceNo ?? p.recordReference ?? null,
      matchedAt: reconciled ? ((sigMeta["reconciledAt"] as string | null) ?? null) : null,
      notes: reconciled
        ? sigMeta["bankLineId"]
          ? `Matched to bank statement line on ${String(sigMeta["bankTxnDate"] ?? "")}`.trim()
          : `Matched via ${sigMeta["matchMethod"] ?? "auto"} (${sigMeta["confidence"] ?? "?"}% confidence)`
        : isPaid
          ? "Manually marked paid — match it to a bank line"
          : "Awaiting payment",
    };
  });

  return {
    total: items.length,
    matched: items.filter((i) => i.status === "matched").length,
    unmatched: items.filter((i) => i.status === "unmatched").length,
    partial: items.filter((i) => i.status === "partial").length,
    items,
  };
}

/* ── Bank statement import and manual matching ─────────────────────────── */

export type BankStatementRowInput = {
  date: string;
  description?: string;
  reference?: string;
  amount: number;
  direction?: "credit" | "debit";
  balance?: number | null;
};

export type BankStatementItem = {
  id: string;
  txnDate: string;
  description: string;
  reference: string;
  amount: number;
  direction: "credit" | "debit";
  balance: number | null;
  matchedPaymentId: string | null;
  matchedAt: string | null;
  matchedInvoiceRef: string | null;
  /** Best unmatched payment for this line, if any looks like a match. */
  suggestedPaymentId: string | null;
  suggestedInvoiceRef: string | null;
  suggestionReason: string;
};

const moneyNum = (value: unknown): number => {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "object" && value !== null && "toNumber" in value) {
    return Number((value as { toNumber: () => number }).toNumber());
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

function paymentSignature(payment: { signature: string | null }): Record<string, unknown> {
  try {
    return payment.signature ? (JSON.parse(payment.signature) as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function normaliseDate(input: string): Date {
  const value = input.trim();
  const direct = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (direct) {
    const date = new Date(`${direct[1]}-${direct[2]}-${direct[3]}T00:00:00.000Z`);
    if (!Number.isNaN(date.getTime())) return date;
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new BadRequestError(`Invalid statement date "${input}"`);
  }
  return new Date(Date.UTC(parsed.getFullYear(), parsed.getMonth(), parsed.getDate()));
}

/** Imports bank statement rows, skipping exact duplicates already in the books. */
export async function importBankStatementLines(
  organizationId: string,
  userId: string | null,
  rows: BankStatementRowInput[],
): Promise<{ imported: number; skipped: number }> {
  if (!rows.length) throw new BadRequestError("No statement rows to import");
  if (rows.length > 2000) throw new BadRequestError("Import at most 2000 statement rows at one time");
  const existing = await prisma.bankStatementLine.findMany({
    where: { organizationId },
    select: { txnDate: true, direction: true, amount: true, reference: true, description: true },
  });
  const keyOf = (row: { txnDate: Date | string; direction: string; amount: number; reference: string; description: string }) =>
    `${typeof row.txnDate === "string" ? row.txnDate : row.txnDate.toISOString().slice(0, 10)}|${row.direction}|${row.amount.toFixed(2)}|${row.reference.trim().toLowerCase()}|${row.description.trim().toLowerCase()}`;
  const seen = new Set(existing.map((line) => keyOf({ txnDate: line.txnDate, direction: line.direction, amount: moneyNum(line.amount), reference: line.reference, description: line.description })));

  const toCreate: Array<{
    organizationId: string;
    txnDate: Date;
    description: string;
    reference: string;
    amount: number;
    direction: string;
    balance: number | null;
    importedById: string | null;
  }> = [];
  let skipped = 0;
  for (const row of rows) {
    const txnDate = normaliseDate(String(row.date ?? ""));
    const amount = Math.abs(moneyNum(row.amount));
    if (!(amount > 0)) {
      skipped += 1;
      continue;
    }
    const direction = row.direction === "debit" ? "debit" : "credit";
    const description = String(row.description ?? "").trim().slice(0, 300);
    const reference = String(row.reference ?? "").trim().slice(0, 120);
    const balance = row.balance === null || row.balance === undefined ? null : moneyNum(row.balance);
    const key = keyOf({ txnDate, direction, amount, reference, description });
    if (seen.has(key)) {
      skipped += 1;
      continue;
    }
    seen.add(key);
    toCreate.push({
      organizationId,
      txnDate,
      description,
      reference,
      amount,
      direction,
      balance,
      importedById: userId,
    });
  }
  if (toCreate.length) await prisma.bankStatementLine.createMany({ data: toCreate });
  return { imported: toCreate.length, skipped };
}

/** Statement lines with matched invoice info and a suggested payment for each. */
export async function getBankStatement(
  organizationId: string,
  from?: Date,
  to?: Date,
): Promise<{ total: number; matched: number; unmatched: number; items: BankStatementItem[] }> {
  const [lines, payments, matchedLines] = await Promise.all([
    prisma.bankStatementLine.findMany({
      where: {
        organizationId,
        ...(from || to
          ? { txnDate: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } }
          : {}),
      },
      orderBy: [{ txnDate: "desc" }, { createdAt: "desc" }],
      take: 500,
    }),
    prisma.payment.findMany({
      where: { organizationId, kind: "payment" },
      orderBy: { createdAt: "desc" },
      take: 500,
    }),
    prisma.bankStatementLine.findMany({
      where: { organizationId, matchedPaymentId: { not: null } },
      select: { matchedPaymentId: true },
    }),
  ]);
  const matchedPaymentIds = new Map(payments.map((payment) => [payment.id, payment]));
  const consumed = new Set<string>(matchedLines.map((line) => line.matchedPaymentId ?? "").filter(Boolean));
  // Payments already reconciled by other means should not be suggested again.
  const alreadyMatchedPayments = new Set<string>(
    payments
      .filter((payment) => Boolean(paymentSignature(payment)["reconciled"]))
      .map((payment) => payment.id),
  );
  const openPayments = payments.filter(
    (payment) =>
      payment.status !== "failed" &&
      !consumed.has(payment.id) &&
      !alreadyMatchedPayments.has(payment.id),
  );

  const items: BankStatementItem[] = lines.map((line) => {
    const amount = moneyNum(line.amount);
    const matchedPayment = line.matchedPaymentId ? matchedPaymentIds.get(line.matchedPaymentId) : undefined;
    let suggestedPaymentId: string | null = null;
    let suggestedInvoiceRef: string | null = null;
    let suggestionReason = "";
    if (!line.matchedPaymentId && line.direction === "credit") {
      const lineRef = line.reference.trim().toLowerCase();
      const lineText = `${line.reference} ${line.description}`.toLowerCase();
      const byRef = lineRef
        ? openPayments.find((payment) => {
            const paymentRef = `${payment.referenceNo} ${payment.recordReference} ${payment.reference}`.toLowerCase();
            return paymentRef.includes(lineRef);
          })
        : undefined;
      if (byRef) {
        suggestedPaymentId = byRef.id;
        suggestedInvoiceRef = byRef.referenceNo || byRef.recordReference || null;
        suggestionReason = "Reference matches the payment reference";
      } else {
        const byAmount = openPayments.filter((payment) => Math.abs(moneyNum(payment.amount) - amount) <= 1);
        if (byAmount.length === 1) {
          const only = byAmount[0]!;
          suggestedPaymentId = only.id;
          suggestedInvoiceRef = only.referenceNo || only.recordReference || null;
          suggestionReason = "Unique payment with the same amount";
        } else if (byAmount.length > 1) {
          const byInvoiceInText = byAmount.find((payment) => {
            const invoiceRef = `${payment.referenceNo} ${payment.recordReference}`.trim().toLowerCase();
            return invoiceRef && lineText.includes(invoiceRef);
          });
          if (byInvoiceInText) {
            suggestedPaymentId = byInvoiceInText.id;
            suggestedInvoiceRef = byInvoiceInText.referenceNo || byInvoiceInText.recordReference || null;
            suggestionReason = "Amount matches and invoice number appears in the narration";
          }
        }
      }
    }
    return {
      id: line.id,
      txnDate: line.txnDate.toISOString().slice(0, 10),
      description: line.description,
      reference: line.reference,
      amount,
      direction: line.direction === "debit" ? "debit" : "credit",
      balance: line.balance === null ? null : moneyNum(line.balance),
      matchedPaymentId: line.matchedPaymentId,
      matchedAt: line.matchedAt ? line.matchedAt.toISOString() : null,
      matchedInvoiceRef: matchedPayment ? matchedPayment.referenceNo || matchedPayment.recordReference || null : null,
      suggestedPaymentId,
      suggestedInvoiceRef,
      suggestionReason,
    };
  });

  return {
    total: items.length,
    matched: items.filter((item) => item.matchedPaymentId).length,
    unmatched: items.filter((item) => !item.matchedPaymentId).length,
    items,
  };
}

/** Matches one bank statement line to one recorded payment. */
export async function matchBankLine(
  organizationId: string,
  lineId: string,
  paymentId: string,
  userId: string | null,
): Promise<BankStatementItem | { matched: true; lineId: string; paymentId: string }> {
  const [line, payment] = await Promise.all([
    prisma.bankStatementLine.findFirst({ where: { id: lineId, organizationId } }),
    prisma.payment.findFirst({ where: { id: paymentId, organizationId } }),
  ]);
  if (!line) throw new NotFoundError("Bank statement line");
  if (!payment) throw new NotFoundError("Payment");
  if (line.matchedPaymentId) throw new BadRequestError("This bank line is already matched. Unmatch it first.");
  const otherLine = await prisma.bankStatementLine.findFirst({
    where: { organizationId, matchedPaymentId: paymentId, id: { not: line.id } },
  });
  if (otherLine) throw new BadRequestError("This payment is already matched to another bank line.");

  const meta = paymentSignature(payment);
  const reconciledAt = new Date().toISOString();
  await prisma.$transaction([
    prisma.bankStatementLine.update({
      where: { id: line.id },
      data: { matchedPaymentId: payment.id, matchedAt: new Date() },
    }),
    prisma.payment.update({
      where: { id: payment.id },
      data: {
        signature: JSON.stringify({
          ...meta,
          reconciled: true,
          matchMethod: "bank_statement_match",
          confidence: 100,
          reconciledAt,
          bankLineId: line.id,
          bankTxnDate: line.txnDate.toISOString().slice(0, 10),
          reconciledBy: userId ?? "",
        }),
      },
    }),
  ]);
  await recordAudit({
    organizationId,
    action: "PaymentReconciled",
    moduleId: "finance",
    recordId: payment.id,
    label: `Payment matched to bank entry on ${line.txnDate.toISOString().slice(0, 10)} (${payment.referenceNo || payment.recordReference || "no invoice ref"})`,
    meta: { bankLineId: line.id, paymentId: payment.id },
  });
  return { matched: true, lineId: line.id, paymentId: payment.id };
}

/** Removes the match between a bank line and its payment. */
export async function unmatchBankLine(
  organizationId: string,
  lineId: string,
  userId: string | null,
): Promise<{ unmatched: true }> {
  const line = await prisma.bankStatementLine.findFirst({ where: { id: lineId, organizationId } });
  if (!line) throw new NotFoundError("Bank statement line");
  if (!line.matchedPaymentId) return { unmatched: true };
  const payment = await prisma.payment.findFirst({ where: { id: line.matchedPaymentId, organizationId } });
  await prisma.$transaction([
    prisma.bankStatementLine.update({
      where: { id: line.id },
      data: { matchedPaymentId: null, matchedAt: null },
    }),
    ...(payment
      ? [
          prisma.payment.update({
            where: { id: payment.id },
            data: {
              signature: JSON.stringify({
                ...paymentSignature(payment),
                reconciled: false,
                matchMethod: "unmatched",
                reconciledAt: new Date().toISOString(),
                unmatchedBy: userId ?? "",
              }),
            },
          }),
        ]
      : []),
  ]);
  await recordAudit({
    organizationId,
    action: "PaymentReconciled",
    moduleId: "finance",
    recordId: line.matchedPaymentId,
    label: `Bank entry on ${line.txnDate.toISOString().slice(0, 10)} unmatched from its payment`,
    meta: { bankLineId: line.id },
  });
  return { unmatched: true };
}

/** Deletes a bank statement line; a matched payment is released first. */
export async function deleteBankLine(
  organizationId: string,
  lineId: string,
  userId: string | null,
): Promise<{ deleted: true }> {
  const line = await prisma.bankStatementLine.findFirst({ where: { id: lineId, organizationId } });
  if (!line) throw new NotFoundError("Bank statement line");
  if (line.matchedPaymentId) await unmatchBankLine(organizationId, lineId, userId);
  await prisma.bankStatementLine.delete({ where: { id: line.id } });
  return { deleted: true };
}
