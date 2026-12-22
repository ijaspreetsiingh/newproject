import { prisma } from "../lib/prisma";
import { parseJson } from "../lib/utils";
import { sendEmail } from "./email";
import { sendWhatsApp } from "./whatsapp";
import { sendSms } from "./sms";
import { unsubscribeUrl } from "./unsubscribe";

/**
 * Campaign audiences and sending.
 *
 * Two promises this file keeps:
 *
 *  1. The preview and the send run the *same* query, so "12 people" in the
 *     composer is exactly who receives the message.
 *  2. A contact who opted out of a channel is never messaged on it. Consent is
 *     read from ConsentRecord, keyed by email address, so it survives edits to
 *     the record itself. Contacts with no consent row at all are treated as
 *     existing customers we may still email (that is what an agency's own list
 *     is), and the composer says so — WhatsApp and SMS are held to the stricter
 *     rule because Meta and telecom rules require an opt-in.
 */

export type AudienceFilters = { statuses?: string[]; recordIds?: string[]; fallbackSms?: boolean; templateName?: string };

export type AudienceMember = {
  id: string;
  reference: string;
  name: string;
  email: string;
  phone: string;
  status: string;
};

export type AudiencePreview = {
  eligible: AudienceMember[];
  skippedNoAddress: number;
  skippedOptedOut: number;
  total: number;
};

const addressFor = (record: { email: string; phone: string }, channel: string) =>
  channel === "email" ? record.email.trim() : record.phone.trim();

export async function resolveAudience(
  organizationId: string,
  moduleId: string,
  channel: string,
  filters: AudienceFilters,
): Promise<AudiencePreview> {
  const statuses = (filters.statuses ?? []).filter(Boolean);
  const recordIds = (filters.recordIds ?? []).filter(Boolean);

  const [records, consents] = await Promise.all([
    prisma.record.findMany({
      where: {
        organizationId,
        moduleId,
        deletedAt: null,
        ...(statuses.length ? { status: { in: statuses } } : {}),
        ...(recordIds.length ? { id: { in: recordIds } } : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 2000,
    }),
    prisma.consentRecord.findMany({ where: { organizationId } }),
  ]);

  const consentByEmail = new Map(
    consents.map((row) => [row.contactEmail.trim().toLowerCase(), row]),
  );

  const eligible: AudienceMember[] = [];
  let skippedNoAddress = 0;
  let skippedOptedOut = 0;

  for (const record of records) {
    const address = addressFor(record, channel);
    if (!address || (channel === "email" && !address.includes("@"))) {
      skippedNoAddress += 1;
      continue;
    }

    const consent = consentByEmail.get(record.email.trim().toLowerCase());
    // For WhatsApp and SMS marketing, a missing consent record is not proof of
    // opt-in. Email keeps its existing-list behavior, while an explicit opt-out
    // on any channel always excludes the contact.
    const optedOut =
      channel === "whatsapp"
        ? !consent?.whatsapp
        : channel === "sms"
          ? !consent?.sms
          : Boolean(consent && !consent.email);
    if (optedOut) {
      skippedOptedOut += 1;
      continue;
    }

    eligible.push({
      id: record.id,
      reference: record.reference,
      name: record.name,
      email: record.email,
      phone: record.phone,
      status: record.status,
    });
  }

  return { eligible, skippedNoAddress, skippedOptedOut, total: records.length };
}

/** Replaces {{name}}, {{reference}} and {{destination}} in a campaign body. */
export function personalize(body: string, member: AudienceMember, destination?: string) {
  return body
    .replaceAll("{{name}}", member.name || "there")
    .replaceAll("{{reference}}", member.reference)
    .replaceAll("{{destination}}", destination || "your trip");
}

export type SendResult = { sent: number; failed: number; skipped: number; total: number };

/**
 * Sends one campaign to its audience.
 *
 * Sequential on purpose: a travel agency sends a few hundred messages, and a
 * burst is the fastest way to get an SMTP account or a WhatsApp number
 * rate-limited or banned. Each result is recorded before the next message, so
 * a crash mid-send leaves the counts correct rather than optimistic.
 */
export async function sendCampaign(input: {
  organizationId: string;
  campaignId: string;
  userId?: string | null;
}): Promise<SendResult> {
  const campaign = await prisma.campaign.findFirst({
    where: { id: input.campaignId, organizationId: input.organizationId },
  });
  if (!campaign) throw new Error("Campaign not found");

  const filters = parseJson<AudienceFilters>(campaign.audience, {});
  const audience = await resolveAudience(
    input.organizationId,
    campaign.audienceModule,
    campaign.channel,
    filters,
  );

  await prisma.campaign.update({
    where: { id: campaign.id },
    data: {
      status: "sending",
      total: audience.eligible.length,
      sent: 0,
      failed: 0,
      skipped: audience.skippedNoAddress + audience.skippedOptedOut,
    },
  });

  /*
   * Resume safely. If the process restarted mid-send, the audience is
   * recomputed from the same rule and anyone already in the outbox for this
   * campaign is skipped — nobody gets the same campaign twice. SMS logs to
   * MessageLog instead of the outbox, so those rows are read too.
   */
  const [alreadySent, alreadyTexted] = await Promise.all([
    prisma.emailOutbox.findMany({
      where: {
        organizationId: input.organizationId,
        relatedModule: "campaigns",
        relatedReference: campaign.id,
        status: { not: "failed" },
      },
      select: { to: true },
    }),
    campaign.channel === "sms"
      ? prisma.messageLog.findMany({
          where: {
            organizationId: input.organizationId,
            channel: "SMS",
            relatedModule: "campaigns",
            relatedReference: campaign.id,
            status: { not: "failed" },
          },
          select: { toAddress: true },
        })
      : Promise.resolve([] as { toAddress: string }[]),
  ]);
  const sentTo = new Set([
    ...alreadySent.map((row) => row.to.trim().toLowerCase()),
    ...alreadyTexted.map((row) => row.toAddress.trim().toLowerCase()),
  ]);

  let sent = 0;
  let failed = 0;
  let queued = 0;

  for (const member of audience.eligible) {
    const address = addressFor(member, campaign.channel);
    if (sentTo.has(address.trim().toLowerCase())) {
      sent += 1;
      continue;
    }
    const body = personalize(campaign.body, member);
    try {
      let result =
        campaign.channel === "whatsapp"
          ? await sendWhatsApp({
              organizationId: input.organizationId,
              to: addressFor(member, campaign.channel),
              body,
              template: "campaign",
              ...(filters.templateName ? { templateName: filters.templateName } : {}),
              userId: input.userId ?? null,
              relatedReference: campaign.id,
            })
          : campaign.channel === "sms"
            ? await sendSms({
                organizationId: input.organizationId,
                to: addressFor(member, campaign.channel),
                body,
                userId: input.userId ?? undefined,
                relatedModule: "campaigns",
                relatedReference: campaign.id,
              })
            : await sendEmail({
                organizationId: input.organizationId,
                to: addressFor(member, campaign.channel),
                subject: campaign.subject || campaign.name,
                // Marketing email must always carry a working way out.
                body: `${body}\n\n—\nUnsubscribe: ${unsubscribeUrl(input.organizationId, member.email)}`,
                template: "campaign",
                userId: input.userId ?? null,
                relatedModule: "campaigns",
                relatedReference: campaign.id,
              });

      // WhatsApp writes its outbox row without relatedModule; tag it so the
      // campaign can show its own delivery log. (SMS already logs with the tag.)
      if (campaign.channel === "whatsapp" && "id" in result) {
        await prisma.emailOutbox.update({
          where: { id: result.id },
          data: { relatedModule: "campaigns", relatedReference: campaign.id },
        });
      }

      if (result.status === "failed") failed += 1;
      else if (result.status === "queued") queued += 1;
      else sent += 1;
    } catch {
      failed += 1;
    }

    await prisma.campaign.update({
      where: { id: campaign.id },
      data: { sent, failed },
    });
  }

  await prisma.campaign.update({
    where: { id: campaign.id },
    data: {
      status: failed > 0 && sent === 0 && queued === 0 ? "failed" : queued > 0 ? (sent > 0 ? "partial" : "queued") : "sent",
      lastSentAt: new Date(),
    },
  });

  return {
    sent,
    failed,
    skipped: audience.skippedNoAddress + audience.skippedOptedOut,
    total: audience.eligible.length,
  };
}
