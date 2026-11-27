import { prisma } from "../lib/prisma";
import { parseJson, stringifyJson } from "../lib/utils";

export function pointsForAmount(amount: number): number {
  return Math.floor((Number(amount) || 0) / 100);
}

export async function awardPointsOnPayment(payment: {
  organizationId: string;
  amount: number | string;
  recordReference?: string;
  moduleId?: string;
}): Promise<{ points: number; recordReference: string }> {
  const points = pointsForAmount(Number(payment.amount));
  const orgId = payment.organizationId;
  const ref = payment.recordReference || "";
  if (points <= 0) return { points: 0, recordReference: ref };

  // Credit points onto the linked booking/invoice record when one exists.
  if (ref) {
    const record = await prisma.record.findFirst({
      where: { organizationId: orgId, reference: ref, deletedAt: null },
    });
    if (record) {
      const extra = parseJson<Record<string, unknown>>(record.extra, {});
      const current = Number(extra.loyaltyPoints ?? 0) || 0;
      extra.loyaltyPoints = current + points;
      await prisma.record.update({
        where: { id: record.id },
        data: { extra: stringifyJson(extra) },
      });
    }
  }
  return { points, recordReference: ref };
}

export async function awardPointsManual(
  organizationId: string,
  amount: number,
  recordReference?: string,
): Promise<{ points: number }> {
  const result = await awardPointsOnPayment({ organizationId, amount, recordReference });
  return { points: result.points };
}