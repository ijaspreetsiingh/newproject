import { logger } from "../lib/logger";
import { prisma } from "../lib/prisma";
import { parseJson } from "../lib/utils";
import { resolveAudience, type AudienceFilters } from "./campaigns";
import { sendSms } from "./sms";

const FALLBACK_DELAY_MS = 24 * 60 * 60 * 1000;
const POLL_MS = 5 * 60 * 1000;
const phoneKey = (phone: string) => phone.replace(/\D/g, "").slice(-10);

/** Sends SMS only for campaign WhatsApp messages still unread 24 hours later. */
export async function runWhatsAppSmsFallbacks(now = new Date()): Promise<void> {
  const dueBefore = new Date(now.getTime() - FALLBACK_DELAY_MS);
  const pending = await prisma.emailOutbox.findMany({
    where: {
      channel: "whatsapp",
      relatedModule: "campaigns",
      status: { in: ["queued", "sent", "delivered"] },
      createdAt: { lte: dueBefore },
    },
    orderBy: { createdAt: "asc" },
    take: 200,
  });

  for (const message of pending) {
    try {
      const campaign = await prisma.campaign.findFirst({ where: { id: message.relatedReference, organizationId: message.organizationId } });
      if (!campaign) continue;
      const audience = parseJson<AudienceFilters & { fallbackSms?: boolean }>(campaign.audience, {});
      if (!audience.fallbackSms) continue;
      const marker = `wa-fallback:${message.id}`;
      const previous = await prisma.messageLog.findFirst({ where: { organizationId: message.organizationId, channel: "SMS", relatedModule: marker } });
      if (previous && previous.status !== "failed") continue;

      const eligible = await resolveAudience(message.organizationId, campaign.audienceModule, "whatsapp", audience);
      const member = eligible.eligible.find((candidate) => phoneKey(candidate.phone) === phoneKey(message.to));
      if (!member) continue;
      // SMS consent may be stored against the email or the phone number;
      // use the same email-then-phone lookup as the audience resolver.
      const emailKey = member.email.trim().toLowerCase();
      const phoneLast10 = phoneKey(member.phone);
      const consents = await prisma.consentRecord.findMany({
        where: { organizationId: message.organizationId },
      });
      const consent =
        (emailKey
          ? consents.find((row) => row.contactEmail.trim().toLowerCase() === emailKey)
          : undefined) ??
        (phoneLast10
          ? consents.find((row) => phoneKey(row.contactPhone) === phoneLast10)
          : undefined);
      if (!consent?.sms) {
        await prisma.messageLog.create({ data: { organizationId: message.organizationId, channel: "SMS", direction: "out", toAddress: message.to, body: "SMS fallback skipped: recipient has not opted in to SMS.", status: "skipped", relatedModule: marker, relatedReference: campaign.id, createdById: message.userId } });
        continue;
      }

      const result = await sendSms({
        organizationId: message.organizationId,
        to: message.to,
        body: message.body,
        userId: message.userId ?? undefined,
        relatedModule: marker,
        relatedReference: campaign.id,
      });
      logger.info({ campaignId: campaign.id, outboxId: message.id, status: result.status }, "WhatsApp unread SMS fallback attempted");
    } catch (error) {
      logger.warn({ err: error, outboxId: message.id }, "WhatsApp SMS fallback failed; it will retry");
    }
  }
}

let timer: ReturnType<typeof setInterval> | null = null;

export function startWhatsAppSmsFallbackScheduler(): void {
  if (timer) return;
  setTimeout(() => void runWhatsAppSmsFallbacks().catch((err) => logger.warn({ err }, "WhatsApp fallback initial pass failed")), 30_000);
  timer = setInterval(() => void runWhatsAppSmsFallbacks().catch((err) => logger.warn({ err }, "WhatsApp fallback scheduler failed")), POLL_MS);
  logger.info({ pollMs: POLL_MS }, "WhatsApp unread SMS fallback scheduler started");
}

export function stopWhatsAppSmsFallbackScheduler(): void {
  if (timer) { clearInterval(timer); timer = null; }
}
