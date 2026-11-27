import { prisma } from "../lib/prisma";
import { parseJson, stringifyJson } from "../lib/utils";
import { logger } from "../lib/logger";

function advanceDate(date: string, frequency: string): string {
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return date;
  const f = String(frequency || "monthly").toLowerCase();
  if (f === "weekly") d.setDate(d.getDate() + 7);
  else if (f === "biweekly") d.setDate(d.getDate() + 14);
  else if (f === "quarterly") d.setMonth(d.getMonth() + 3);
  else if (f === "yearly") d.setFullYear(d.getFullYear() + 1);
  else d.setMonth(d.getMonth() + 1);
  return d.toISOString().slice(0, 10);
}

async function organizations(orgId?: string): Promise<string[]> {
  if (orgId) return [orgId];
  const rows = await prisma.organization.findMany({ select: { id: true } });
  return rows.map((r) => r.id);
}

export async function generateDueRecurring(organizationId?: string): Promise<number> {
  let created = 0;
  const today = new Date().toISOString().slice(0, 10);
  for (const orgId of await organizations(organizationId)) {
    const templates = await prisma.record.findMany({
      where: { organizationId: orgId, moduleId: "bookings", deletedAt: null },
    });
    for (const rec of templates) {
      const extra = parseJson<Record<string, unknown>>(rec.extra, {});
      if (extra.recurring !== true && extra.recurring !== "true") continue;
      const nextDate = typeof extra.nextDate === "string" ? extra.nextDate : null;
      if (!nextDate || nextDate > today) continue;

      try {
        const newExtra = { ...extra };
        // The generated copy is a real booking, not a template trigger.
        newExtra.generatedFrom = rec.reference;
        newExtra.generatedOn = today;
        await prisma.record.create({
          data: {
            organizationId: orgId,
            moduleId: "bookings",
            reference: `${rec.reference}-R`,
            name: rec.name,
            detail: rec.detail,
            destination: rec.destination,
            ownerName: rec.ownerName,
            branchName: rec.branchName,
            branchId: rec.branchId,
            date: nextDate,
            amount: rec.amount,
            currency: rec.currency,
            status: "Confirmed",
            email: rec.email,
            phone: rec.phone,
            source: rec.source,
            notes: rec.notes,
            extra: stringifyJson(newExtra),
          },
        });
        extra.nextDate = advanceDate(nextDate, String(extra.frequency ?? "monthly"));
        await prisma.record.update({
          where: { id: rec.id },
          data: { extra: stringifyJson(extra) },
        });
        created++;
      } catch (error) {
        logger.warn({ err: error, ref: rec.reference }, "Recurring generation failed");
      }
    }
  }
  return created;
}