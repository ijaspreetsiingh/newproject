import { prisma } from "../lib/prisma";
import { parseJson, stringifyJson } from "../lib/utils";
import { createNotification } from "../services/notifications";
import { smtpConfigured, sendEmail } from "../services/email";
import { logger } from "../lib/logger";
import { invoiceDueDate } from "./invoice-overdue";

const TODAY = () => new Date().toISOString().slice(0, 10);

async function organizations(orgId?: string): Promise<string[]> {
  if (orgId) return [orgId];
  const rows = await prisma.organization.findMany({ select: { id: true } });
  return rows.map((r) => r.id);
}

export async function runDunning(organizationId?: string): Promise<number> {
  let processed = 0;
  for (const orgId of await organizations(organizationId)) {
    const overdue = await prisma.record.findMany({
      where: {
        organizationId: orgId,
        moduleId: "finance",
        deletedAt: null,
        status: { in: ["Overdue", "Sent", "Issued", "Unpaid", "Pending"] },
      },
    });

    const today = TODAY();
    for (const inv of overdue) {
      const extra = parseJson<Record<string, unknown>>(inv.extra, {});
      // No due date means nothing is overdue: falling back to the invoice date
      // would send a reminder for every unpaid invoice the day it is issued.
      const dueDate = invoiceDueDate(extra);
      if (!dueDate || dueDate >= today) continue;
      // Skip already-paid
      if (["Paid", "Cancelled", "Void", "Draft"].includes(inv.status)) continue;

      await createNotification({
        organizationId: orgId,
        title: `Payment overdue — ${inv.reference}`,
        body: `Invoice ${inv.reference} for ${inv.name} is overdue (${inv.amount} ${inv.currency}).`,
        moduleId: "finance",
        recordId: inv.id,
        level: "warning",
      });

      if (inv.email && (await smtpConfigured(orgId))) {
        try {
          await sendEmail({
            organizationId: orgId,
            to: inv.email,
            subject: `Payment reminder: invoice ${inv.reference}`,
            body: `Hello ${inv.name},\n\nThis is a reminder that invoice ${inv.reference} for ${inv.amount} ${inv.currency} is overdue. Please arrange payment at your earliest convenience.\n\nThank you.`,
            template: "dunning-reminder",
            relatedModule: "finance",
            relatedReference: inv.reference,
          });
        } catch (error) {
          logger.warn({ err: error, orgId, ref: inv.reference }, "Dunning email failed");
        }
      }
      processed++;
    }
  }
  return processed;
}