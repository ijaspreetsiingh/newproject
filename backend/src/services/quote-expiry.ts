import { prisma } from "../lib/prisma";
import { parseJson } from "../lib/utils";
import { todayIn } from "../lib/time";

/**
 * A quote carries its own validity date in `extra.validUntil`. Once that date
 * has passed the price is no longer true, so the record must say so.
 *
 * Without this sweep a "Sent" quote from three months ago stays Sent forever:
 * it never turns up on the Today list, and the customer is chased for a price
 * the agency can no longer honour. The check is idempotent, so running it from
 * both the hourly scheduler and a read path is safe.
 */
export async function expireStaleQuotations(organizationId?: string): Promise<number> {
  const organizations = await prisma.organization.findMany({
    where: organizationId ? { id: organizationId } : undefined,
    select: { id: true, timezone: true },
  });

  let expired = 0;
  for (const organization of organizations) {
    const today = todayIn(organization.timezone || "Asia/Kolkata");
    const rows = await prisma.record.findMany({
      where: {
        organizationId: organization.id,
        moduleId: "quotations",
        status: "Sent",
        deletedAt: null,
      },
      select: { id: true, extra: true },
    });

    const stale = rows
      .filter((row) => {
        const extra = parseJson<Record<string, unknown>>(row.extra ?? "{}", {});
        const validUntil = typeof extra["validUntil"] === "string" ? extra["validUntil"].trim() : "";
        return /^\d{4}-\d{2}-\d{2}$/.test(validUntil) && validUntil < today;
      })
      .map((row) => row.id);

    if (stale.length === 0) continue;

    const result = await prisma.record.updateMany({
      where: { organizationId: organization.id, id: { in: stale } },
      data: { status: "Expired" },
    });
    expired += result.count;
  }

  return expired;
}
