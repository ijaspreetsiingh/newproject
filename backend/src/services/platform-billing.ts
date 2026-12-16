/**
 * Platform subscription billing records.
 *
 * A platform invoice is money a tenant pays *us*, not money their customer
 * pays them. It deliberately shares the `Payment` table with the agency ledger
 * but lives in its own provider/module namespace, so it can never show up in a
 * finance report, a customer portal ledger or an agency data export:
 *
 *   provider     = "platform"
 *   moduleId     = "billing"
 *   recordReference = ""          (the finance ledger filters on this)
 *
 * Keeping it here means the tenant Billing screen and the super-admin console
 * read the exact same rows — one source of truth, no duplicated invoice state.
 */
import { prisma } from "../lib/prisma";
import { parseJson, stringifyJson } from "../lib/utils";

export const PLATFORM_BILLING_PROVIDER = "platform";
export const PLATFORM_BILLING_MODULE = "billing";

export type PlatformInvoiceStatus = "paid" | "pending" | "void";

/**
 * The shape `prisma.payment` returns through the extended client: money
 * decimals are normalised to plain numbers at the read boundary.
 */
export type PlatformInvoiceRow = {
  id: string;
  organizationId: string;
  reference: string;
  receiptNo: string | null;
  amount: number;
  currency: string;
  status: string;
  method: string;
  paidOn: Date | null;
  createdAt: Date;
  note: string;
  meta: string;
};

type InvoiceMeta = {
  planKey?: string;
  planName?: string;
  billingCycle?: string;
  periodStart?: string | null;
  periodEnd?: string | null;
  notes?: string;
  source?: string;
  recordedBy?: string;
};

export type PlatformInvoiceDto = {
  id: string;
  number: string;
  organizationId: string;
  organizationName: string;
  organizationSlug: string;
  amount: number;
  currency: string;
  status: string;
  method: string;
  date: string;
  paidOn: string | null;
  createdAt: string;
  planKey: string | null;
  planName: string | null;
  billingCycle: string | null;
  periodStart: string | null;
  periodEnd: string | null;
  notes: string;
};

/** Converts a Prisma payment row into the shape both consoles render. */
export function mapPlatformInvoice(
  payment: PlatformInvoiceRow,
  organization?: { name: string; slug: string },
): PlatformInvoiceDto {
  const meta = parseJson<InvoiceMeta>(payment.meta, {});
  return {
    id: payment.id,
    number: payment.reference || payment.receiptNo || payment.id,
    organizationId: payment.organizationId,
    organizationName: organization?.name ?? "",
    organizationSlug: organization?.slug ?? "",
    amount: Number(payment.amount),
    currency: payment.currency,
    status: payment.status,
    method: payment.method,
    date: (payment.paidOn ?? payment.createdAt).toISOString(),
    paidOn: payment.paidOn?.toISOString() ?? null,
    createdAt: payment.createdAt.toISOString(),
    planKey: meta.planKey ?? null,
    planName: meta.planName ?? null,
    billingCycle: meta.billingCycle ?? null,
    periodStart: meta.periodStart ?? null,
    periodEnd: meta.periodEnd ?? null,
    notes: meta.notes || payment.note || "",
  };
}

/**
 * Next invoice number for one tenant, e.g. SUB-2026-0007.
 *
 * Sequential per company per calendar year. The unique receiptNo constraint is
 * the final guard — if two platform admins click "Issue invoice" together the
 * loser retries with the next free number instead of duplicating one.
 */
export async function nextPlatformInvoiceNumber(organizationId: string): Promise<string> {
  const year = new Date().getFullYear();
  const start = new Date(Date.UTC(year, 0, 1));
  const seq = await prisma.payment.count({
    where: {
      organizationId,
      provider: PLATFORM_BILLING_PROVIDER,
      moduleId: PLATFORM_BILLING_MODULE,
      createdAt: { gte: start },
    },
  });

  for (let attempt = 1; attempt <= 50; attempt += 1) {
    const candidate = `SUB-${year}-${String(seq + attempt).padStart(4, "0")}`;
    const taken = await prisma.payment.findFirst({
      where: { organizationId, receiptNo: candidate },
      select: { id: true },
    });
    if (!taken) return candidate;
  }

  // Extremely unlikely fallback; still unique and still obviously an invoice.
  return `SUB-${year}-${Date.now().toString().slice(-6)}`;
}

export type CreatePlatformInvoiceInput = {
  organizationId: string;
  amount: number;
  currency: string;
  status?: PlatformInvoiceStatus;
  paidOn?: Date | null;
  method?: string;
  planKey?: string | null;
  planName?: string | null;
  billingCycle?: string | null;
  periodStart?: Date | null;
  periodEnd?: Date | null;
  notes?: string;
  createdById?: string | null;
  providerPaymentId?: string | null;
  providerOrderId?: string | null;
  source?: string;
  recordedBy?: string;
};

/** Creates one platform invoice and returns the row. */
export async function createPlatformInvoice(
  input: CreatePlatformInvoiceInput,
): Promise<PlatformInvoiceRow> {
  const status: PlatformInvoiceStatus = input.status ?? "paid";
  const number = await nextPlatformInvoiceNumber(input.organizationId);
  const periodStart = input.periodStart?.toISOString() ?? null;
  const periodEnd = input.periodEnd?.toISOString() ?? null;
  const periodLabel =
    input.periodStart && input.periodEnd
      ? `${input.periodStart.toLocaleDateString("en-IN")} – ${input.periodEnd.toLocaleDateString("en-IN")}`
      : "";
  const note =
    input.notes?.trim() ||
    [input.planName, input.billingCycle, periodLabel].filter(Boolean).join(" · ");

  const meta: InvoiceMeta = {
    ...(input.planKey ? { planKey: input.planKey } : {}),
    ...(input.planName ? { planName: input.planName } : {}),
    ...(input.billingCycle ? { billingCycle: input.billingCycle } : {}),
    periodStart,
    periodEnd,
    notes: note,
    source: input.source ?? "manual",
    ...(input.recordedBy ? { recordedBy: input.recordedBy } : {}),
  };

  return prisma.payment.create({
    data: {
      organizationId: input.organizationId,
      moduleId: PLATFORM_BILLING_MODULE,
      recordReference: "",
      kind: "payment",
      reference: number,
      receiptNo: number,
      amount: input.amount,
      currency: input.currency,
      method: input.method ?? "Manual",
      status,
      provider: PLATFORM_BILLING_PROVIDER,
      providerPaymentId: input.providerPaymentId ?? null,
      providerOrderId: input.providerOrderId ?? null,
      paidOn: status === "paid" ? (input.paidOn ?? new Date()) : null,
      paidAt: status === "paid" ? (input.paidOn ?? new Date()) : null,
      note,
      meta: stringifyJson(meta),
      createdById: input.createdById ?? null,
    },
  });
}
