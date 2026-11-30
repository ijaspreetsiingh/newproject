import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler, ok } from "../lib/http";
import { NotFoundError, ForbiddenError, BadRequestError } from "../lib/errors";
import { env, isProd } from "../config/env";
import crypto from "node:crypto";
import { htmlToText, recordInboundMessage } from "../services/inbox-inbound";
import { emitToOrg } from "../lib/socket";
import { sendWhatsApp } from "../services/whatsapp";
import { parseJson } from "../lib/utils";

/**
 * Inbound channel webhooks — no login, because the sender is Mailgun/Resend
 * or Meta, not a person.
 *
 * The organisation is identified by its slug in the URL, and the payload is
 * written into the shared inbox as a real inbound message. Both endpoints
 * answer with the thread they landed in, so a setup test can prove the wire
 * works instead of guessing.
 */
const router = Router();

const organizationBySlug = async (slug: string) => {
  const organization = await prisma.organization.findUnique({ where: { slug } });
  if (!organization) throw new NotFoundError("Travel company");
  return organization;
};

async function runWhatsAppFlow(organizationId: string, conversationId: string, phone: string, text: string) {
  const conversation = await prisma.conversation.findFirst({ where: { id: conversationId, organizationId } });
  if (!conversation || conversation.status === "Blocked") return;
  const lastFlowMessage = await prisma.message.findFirst({ where: { conversationId, direction: "out", meta: { contains: "botFlowId" } }, orderBy: { createdAt: "desc" } });
  let flow: { id: string; trigger: string; steps: Array<{ id: string; text?: string; next?: string | null }> } | null = null;
  let stepIndex = 0;
  if (lastFlowMessage) {
    const meta = parseJson<Record<string, unknown>>(lastFlowMessage.meta, {});
    const flowId = String(meta["botFlowId"] ?? "");
    const currentStep = String(meta["botStepId"] ?? "");
    const stored = await prisma.botFlow.findFirst({ where: { id: flowId, organizationId, isActive: true } });
    if (!stored) return;
    const steps = parseJson<Array<{ id: string; text?: string; next?: string | null }>>(stored.steps, []);
    const index = steps.findIndex((step) => step.id === currentStep);
    const nextId = steps[index]?.next;
    stepIndex = nextId ? steps.findIndex((step) => step.id === nextId) : index + 1;
    if (stepIndex < 0 || stepIndex >= steps.length) return;
    flow = { id: stored.id, trigger: stored.trigger, steps };
  } else {
    const activeFlows = await prisma.botFlow.findMany({ where: { organizationId, channel: "whatsapp", isActive: true }, orderBy: { updatedAt: "desc" } });
    const matched = activeFlows.find((candidate) => {
      const steps = parseJson<Array<{ meta?: Record<string, unknown> }>>(candidate.steps, []);
      const isChatBuilderFlow = steps.some((step) => typeof step.meta?.["frontendType"] === "string");
      return isChatBuilderFlow && candidate.trigger.split(",").map((word) => word.trim().toLowerCase()).filter(Boolean).some((word) => text.toLowerCase().includes(word));
    });
    if (!matched) return;
    flow = { id: matched.id, trigger: matched.trigger, steps: parseJson<Array<{ id: string; text?: string; next?: string | null }>>(matched.steps, []) };
    if (!flow.steps.length) return;
    await prisma.botFlow.update({ where: { id: flow.id }, data: { runs: { increment: 1 } } });
  }
  if (!flow) return;
  const step = flow.steps[stepIndex];
  const replyText = step?.text?.trim();
  if (!step || !replyText) return;
  const delivery = await sendWhatsApp({ organizationId, to: phone, body: replyText, template: "bot-flow", relatedReference: flow.id });
  const message = await prisma.message.create({
    data: { conversationId, direction: "out", channel: "WhatsApp", body: replyText, sentByName: "Automation", meta: JSON.stringify({ botFlowId: flow.id, botStepId: step.id, botStepIndex: stepIndex, providerRef: delivery.providerRef, delivery: delivery.status }) },
  });
  await prisma.conversation.update({ where: { id: conversationId }, data: { lastMessageAt: new Date() } });
  emitToOrg(organizationId, "message:new", { id: message.id, conversationId, direction: "out", channel: "WhatsApp", body: replyText, sentBy: "Automation", createdAt: message.createdAt.toISOString(), delivery: delivery.status, meta: { botFlowId: flow.id, botStepId: step.id, delivery: delivery.status } });
}

/* ------------------------------------------------------------------ *
 * WhatsApp Cloud API
 * ------------------------------------------------------------------ */

/**
 * Meta's verification handshake. It calls this once when you save the webhook
 * URL in the app dashboard and expects the challenge echoed back verbatim.
 */
router.get(
  "/whatsapp/:slug",
  asyncHandler(async (req, res) => {
    const mode = String(req.query["hub.mode"] ?? "");
    const token = String(req.query["hub.verify_token"] ?? "");
    const challenge = String(req.query["hub.challenge"] ?? "");

    if (!env.WHATSAPP_VERIFY_TOKEN) {
      throw new BadRequestError(
        "Set WHATSAPP_VERIFY_TOKEN on the server before verifying the WhatsApp webhook",
      );
    }
    if (mode !== "subscribe" || token !== env.WHATSAPP_VERIFY_TOKEN) {
      throw new ForbiddenError("Verification token did not match");
    }
    await organizationBySlug(req.params.slug);
    // Meta reads the body as plain text, not JSON.
    return res.status(200).send(challenge);
  }),
);

const whatsappPayload = z
  .object({
    entry: z
      .array(
        z.object({
          changes: z
            .array(
              z.object({
                value: z
                  .object({
                    contacts: z
                      .array(
                        z.object({
                          profile: z.object({ name: z.string().optional() }).optional(),
                          wa_id: z.string().optional(),
                        }),
                      )
                      .optional(),
                    messages: z
                      .array(
                        z.object({
                          id: z.string().optional(),
                          from: z.string().optional(),
                          timestamp: z.string().optional(),
                          type: z.string().optional(),
                          text: z.object({ body: z.string() }).optional(),
                          button: z.object({ text: z.string().optional() }).optional(),
                          interactive: z
                            .object({
                              button_reply: z.object({ title: z.string().optional() }).optional(),
                              list_reply: z.object({ title: z.string().optional() }).optional(),
                            })
                            .optional(),
                        }),
                      )
                      .optional(),
                    statuses: z
                      .array(
                        z.object({
                          id: z.string().optional(), // WhatsApp message ID
                          recipient_id: z.string().optional(),
                          status: z.string().optional(), // sent | delivered | read | failed
                          timestamp: z.string().optional(),
                        }),
                      )
                      .optional(),
                  })
                  .optional(),
              }),
            )
            .optional(),
        }),
      )
      .optional(),
  })
  .passthrough();

/**
 * Proves a WhatsApp POST really came from Meta.
 *
 * Meta signs the raw body with the app secret (`X-Hub-Signature-256`). Without
 * a configured secret there is no way to tell Meta apart from anyone who knows
 * the organisation slug, so production refuses the request instead of writing
 * attacker-controlled messages into the shared inbox.
 */
function verifyMetaSignature(
  req: import("express").Request,
  rawBody: string,
): void {
  if (!env.WHATSAPP_APP_SECRET) {
    if (isProd) {
      throw new ForbiddenError(
        "WHATSAPP_APP_SECRET is not configured — refusing an unverifiable WhatsApp webhook",
      );
    }
    return; // development convenience only
  }

  const header = req.header("x-hub-signature-256") ?? "";
  const provided = header.startsWith("sha256=") ? header.slice(7) : "";
  if (!provided) throw new ForbiddenError("Missing WhatsApp signature");

  const expected = crypto
    .createHmac("sha256", env.WHATSAPP_APP_SECRET)
    .update(rawBody)
    .digest("hex");
  const expectedBuffer = Buffer.from(expected);
  const providedBuffer = Buffer.from(provided);
  if (
    expectedBuffer.length !== providedBuffer.length ||
    !crypto.timingSafeEqual(expectedBuffer, providedBuffer)
  ) {
    throw new ForbiddenError("WhatsApp signature did not match");
  }
}

router.post(
  "/whatsapp/:slug",
  asyncHandler(async (req, res) => {
    const organization = await organizationBySlug(req.params.slug);
    const raw =
      (req as unknown as { rawBody?: string }).rawBody ?? JSON.stringify(req.body ?? {});
    verifyMetaSignature(req, raw);

    const parsed = whatsappPayload.safeParse(req.body);
    if (!parsed.success) throw new BadRequestError("Not a WhatsApp Cloud API payload");

    let accepted = 0;
    let statusUpdates = 0;

    for (const entry of parsed.data.entry ?? []) {
      for (const change of entry.changes ?? []) {
        const value = change.value;

        // ── Delivery / read receipts ──────────────────────────────────────
        // Meta sends status updates for messages we sent outbound.
        // We find the Message row by its meta.providerRef and update delivery.
        for (const statusEvent of value?.statuses ?? []) {
          const { id: waMessageId, status, recipient_id } = statusEvent;
          if (!waMessageId || !status) continue;

          // Map Meta status → our delivery vocabulary
          const delivery =
            status === "read"
              ? "read"
              : status === "delivered"
                ? "delivered"
                : status === "sent"
                  ? "sent"
                  : status === "failed"
                    ? "failed"
                    : null;

          if (!delivery) continue;

          // Find the outbox entry by providerRef (the WA message ID we saved when sending)
          const outboxEntry = await prisma.emailOutbox.findFirst({
            where: { organizationId: organization.id, providerRef: waMessageId },
          });

          if (outboxEntry) {
            await prisma.emailOutbox.update({
              where: { id: outboxEntry.id },
              // Keep provider delivery/read receipts so campaign analytics can
              // distinguish accepted, delivered, read, and failed messages.
              data: { status: delivery },
            });
          }

          // Find the Message row via relatedReference (conversationId stored there)
          // We stored the WA message ID in meta JSON on the Message row
          const message = await prisma.message.findFirst({
            where: {
              conversation: { organizationId: organization.id },
              meta: { contains: waMessageId },
            },
            include: { conversation: { select: { id: true } } },
          });

          if (message) {
            const currentMeta = (() => {
              try {
                return JSON.parse(message.meta) as Record<string, unknown>;
              } catch {
                return {};
              }
            })();
            await prisma.message.update({
              where: { id: message.id },
              data: { meta: JSON.stringify({ ...currentMeta, delivery, waMessageId }) },
            });

            // Push delivery update to every open browser tab via socket.io
            emitToOrg(organization.id, "message:delivery", {
              messageId: message.id,
              conversationId: message.conversation.id,
              delivery,
              waMessageId,
            });
            statusUpdates += 1;
          }
        }

        // ── Inbound messages ──────────────────────────────────────────────
        const name = value?.contacts?.[0]?.profile?.name ?? "";
        for (const message of value?.messages ?? []) {
          const body =
            message.text?.body ??
            message.button?.text ??
            message.interactive?.button_reply?.title ??
            message.interactive?.list_reply?.title ??
            (message.type && message.type !== "text" ? `[${message.type} message]` : "");
          if (!body) continue;
          const inbound = await recordInboundMessage({
            organizationId: organization.id,
            channel: "WhatsApp",
            contactName: name,
            contactPhone: message.from ?? "",
            body,
            externalId: message.id,
          });
          if (!inbound.duplicate && message.from) await runWhatsAppFlow(organization.id, inbound.conversationId, message.from, body).catch(() => undefined);
          accepted += 1;
        }
      }
    }

    return ok(res, { accepted, statusUpdates });
  }),
);

/* ------------------------------------------------------------------ *
 * Email
 * ------------------------------------------------------------------ */

/**
 * Inbound email, provider-neutral.
 *
 * Accepts the JSON body that Resend, Mailgun, Postmark and SendGrid forward
 * (they all send `from`, `subject` and either `text` or `html`), plus a plain
 * `{ from, subject, text }` from a custom script. If the server has a shared
 * secret configured, the provider must send it in `x-inbound-secret`.
 */
const emailPayload = z
  .object({
    from: z
      .union([z.string(), z.object({ email: z.string().optional(), name: z.string().optional() })])
      .optional(),
    sender: z.string().optional(),
    "from-name": z.string().optional(),
    fromName: z.string().optional(),
    subject: z.string().optional(),
    text: z.string().optional(),
    "body-plain": z.string().optional(),
    html: z.string().optional(),
    "body-html": z.string().optional(),
    "stripped-text": z.string().optional(),
    messageId: z.string().optional(),
    "Message-Id": z.string().optional(),
  })
  .passthrough();

router.post(
  "/email/:slug",
  asyncHandler(async (req, res) => {
    const organization = await organizationBySlug(req.params.slug);

    if (env.INBOUND_EMAIL_SECRET) {
      const provided =
        req.header("x-inbound-secret") ??
        (typeof req.query.secret === "string" ? req.query.secret : "");
      if (provided !== env.INBOUND_EMAIL_SECRET) {
        throw new ForbiddenError("Inbound secret did not match");
      }
    } else if (isProd) {
      // The slug is public (it is in every lead-form URL), so it cannot be the
      // only thing standing between the internet and the shared inbox.
      throw new ForbiddenError(
        "INBOUND_EMAIL_SECRET is not configured — refusing unauthenticated inbound email",
      );
    }

    const parsed = emailPayload.safeParse(req.body);
    if (!parsed.success) throw new BadRequestError("Not an inbound email payload");
    const payload = parsed.data;

    const fromField = payload.from;
    const rawFrom =
      typeof fromField === "string" ? fromField : (fromField?.email ?? payload.sender ?? "");
    // "Aarti Sharma <aarti@example.com>" → address + name.
    const angleMatch = rawFrom.match(/^(.*?)<([^>]+)>$/);
    const contactEmail = (angleMatch ? angleMatch[2] : rawFrom).trim().toLowerCase();
    if (!contactEmail.includes("@"))
      throw new BadRequestError("Inbound email has no sender address");

    const contactName =
      (angleMatch ? angleMatch[1] : "").replace(/^"|"$/g, "").trim() ||
      payload.fromName ||
      payload["from-name"] ||
      contactEmail.split("@")[0];

    const body =
      payload.text ??
      payload["body-plain"] ??
      payload["stripped-text"] ??
      (payload.html || payload["body-html"]
        ? htmlToText(payload.html ?? payload["body-html"] ?? "")
        : "");

    const result = await recordInboundMessage({
      organizationId: organization.id,
      channel: "Email",
      contactName,
      contactEmail,
      subject: payload.subject ?? "",
      body,
      externalId: payload.messageId ?? payload["Message-Id"],
    });

    return ok(res, result);
  }),
);

/** Public setup info the settings screen uses to show the exact webhook URLs. */
router.get(
  "/setup/:slug",
  asyncHandler(async (req, res) => {
    const organization = await organizationBySlug(req.params.slug);
    const base = env.APP_URL.replace(/\/$/, "");
    const slug = organization.slug;
    return ok(res, {
      organization: organization.name,
      emailWebhook: `${base}/api/v1/inbound/email/${slug}`,
      whatsappWebhook: `${base}/api/v1/inbound/whatsapp/${slug}`,
      whatsappVerifyTokenSet: Boolean(env.WHATSAPP_VERIFY_TOKEN),
      emailSecretRequired: Boolean(env.INBOUND_EMAIL_SECRET),
      justdialWebhook: `${base}/api/v1/inbound/justdial/${slug}`,
      makemytripWebhook: `${base}/api/v1/inbound/makemytrip/${slug}`,
      bookingComWebhook: `${base}/api/v1/inbound/booking-com/${slug}`,
      yatraWebhook: `${base}/api/v1/inbound/yatra/${slug}`,
    });
  }),
);

/* ------------------------------------------------------------------ *
 * Justdial
 * Justdial pushes leads to a URL you register in their vendor portal.
 * Payload fields: leadid, name, mobile, email, city, category, date.
 * ------------------------------------------------------------------ */
router.post(
  "/justdial/:slug",
  asyncHandler(async (req, res) => {
    const organization = await organizationBySlug(req.params.slug);
    const body = req.body as Record<string, unknown>;

    const name = String(body.name ?? body.sender_name ?? "Justdial Lead").trim() || "Justdial Lead";
    const phone = String(body.mobile ?? body.phone ?? body.contact ?? "").replace(/\D/g, "");
    const email = String(body.email ?? "");
    const message = [
      body.category ? `Category: ${body.category}` : "",
      body.city ? `City: ${body.city}` : "",
      body.message ? String(body.message) : "",
    ]
      .filter(Boolean)
      .join(" | ") || "New Justdial enquiry";

    const result = await recordInboundMessage({
      organizationId: organization.id,
      channel: "Email",
      contactName: name,
      contactPhone: phone || undefined,
      contactEmail: email || undefined,
      body: message,
      externalId: String(body.leadid ?? body.lead_id ?? ""),
    });

    return ok(res, { accepted: true, conversationId: result.conversationId });
  }),
);

/* ------------------------------------------------------------------ *
 * MakeMyTrip
 * MMT sends a JSON payload to your registered partner webhook.
 * Fields vary; we map the common ones.
 * ------------------------------------------------------------------ */
router.post(
  "/makemytrip/:slug",
  asyncHandler(async (req, res) => {
    const organization = await organizationBySlug(req.params.slug);
    const body = req.body as Record<string, unknown>;

    const name = String(
      body.customerName ?? body.name ?? body.traveller_name ?? "MakeMyTrip Lead",
    ).trim() || "MakeMyTrip Lead";
    const phone = String(body.mobile ?? body.phone ?? body.contact_number ?? "").replace(/\D/g, "");
    const email = String(body.email ?? body.customerEmail ?? "");
    const destination = String(body.destination ?? body.packageName ?? body.package_name ?? "");
    const pax = body.pax ?? body.travellers ?? body.adult_count ?? "";
    const travelDate = body.travelDate ?? body.travel_date ?? body.departure_date ?? "";

    const message = [
      destination ? `Package: ${destination}` : "",
      pax ? `Pax: ${pax}` : "",
      travelDate ? `Travel date: ${travelDate}` : "",
      body.budget ? `Budget: ${body.budget}` : "",
    ]
      .filter(Boolean)
      .join(" | ") || "New MakeMyTrip enquiry";

    const result = await recordInboundMessage({
      organizationId: organization.id,
      channel: "Email",
      contactName: name,
      contactPhone: phone || undefined,
      contactEmail: email || undefined,
      body: message,
      externalId: String(body.enquiryId ?? body.bookingId ?? body.lead_id ?? ""),
    });

    return ok(res, { accepted: true, conversationId: result.conversationId });
  }),
);

/* ------------------------------------------------------------------ *
 * Booking.com
 * Booking.com sends XML or JSON reservation notifications. This handler
 * accepts both — it reads JSON directly and falls back to basic XML parsing.
 * ------------------------------------------------------------------ */
router.post(
  "/booking-com/:slug",
  asyncHandler(async (req, res) => {
    const organization = await organizationBySlug(req.params.slug);

    // Booking.com sometimes sends XML; parse conservatively.
    let data: Record<string, unknown> = {};
    const contentType = String(req.headers["content-type"] ?? "");
    if (contentType.includes("xml")) {
      const raw = String((req as unknown as { rawBody?: string }).rawBody ?? "");
      // Extract key fields with simple regex — no xml2js dep needed.
      const extract = (tag: string) => {
        const m = raw.match(new RegExp(`<${tag}[^>]*>([^<]+)<\/${tag}>`, "i"));
        return m ? m[1]!.trim() : "";
      };
      data = {
        guestName: extract("customer_name") || extract("guest_name"),
        phone: extract("customer_phone") || extract("phone"),
        email: extract("customer_email") || extract("email"),
        reservationId: extract("reservation_id") || extract("booking_id"),
        roomType: extract("room_type") || extract("property_name"),
        checkin: extract("checkin") || extract("arrival_date"),
        checkout: extract("checkout") || extract("departure_date"),
      };
    } else {
      data = req.body as Record<string, unknown>;
    }

    const name = String(data.guestName ?? data.guest_name ?? data.customerName ?? "Booking.com Guest").trim() || "Booking.com Guest";
    const phone = String(data.phone ?? data.customerPhone ?? "").replace(/\D/g, "");
    const email = String(data.email ?? data.customerEmail ?? "");
    const roomType = String(data.roomType ?? data.room_type ?? data.propertyName ?? "");
    const checkin = String(data.checkin ?? data.arrival_date ?? "");
    const checkout = String(data.checkout ?? data.departure_date ?? "");

    const message = [
      roomType ? `Room/Property: ${roomType}` : "",
      checkin ? `Check-in: ${checkin}` : "",
      checkout ? `Check-out: ${checkout}` : "",
      data.guests ? `Guests: ${data.guests}` : "",
      data.totalPrice ? `Total: ${data.totalPrice}` : "",
    ]
      .filter(Boolean)
      .join(" | ") || "New Booking.com reservation";

    const result = await recordInboundMessage({
      organizationId: organization.id,
      channel: "Email",
      contactName: name,
      contactPhone: phone || undefined,
      contactEmail: email || undefined,
      body: message,
      externalId: String(data.reservationId ?? data.reservation_id ?? data.bookingId ?? ""),
    });

    return ok(res, { accepted: true, conversationId: result.conversationId });
  }),
);

/* ------------------------------------------------------------------ *
 * Yatra
 * Yatra partner feed sends lead/booking data as JSON POST.
 * ------------------------------------------------------------------ */
router.post(
  "/yatra/:slug",
  asyncHandler(async (req, res) => {
    const organization = await organizationBySlug(req.params.slug);
    const body = req.body as Record<string, unknown>;

    const name = String(body.customerName ?? body.name ?? body.traveller_name ?? "Yatra Lead").trim() || "Yatra Lead";
    const phone = String(body.mobile ?? body.phone ?? body.contact ?? "").replace(/\D/g, "");
    const email = String(body.email ?? body.customerEmail ?? "");
    const packageName = String(body.packageName ?? body.package_name ?? body.destination ?? "");
    const travelDate = String(body.travelDate ?? body.travel_date ?? body.departure_date ?? "");
    const pax = body.pax ?? body.travellers ?? body.passenger_count ?? "";

    const message = [
      packageName ? `Package: ${packageName}` : "",
      pax ? `Pax: ${pax}` : "",
      travelDate ? `Travel date: ${travelDate}` : "",
    ]
      .filter(Boolean)
      .join(" | ") || "New Yatra enquiry";

    const result = await recordInboundMessage({
      organizationId: organization.id,
      channel: "Email",
      contactName: name,
      contactPhone: phone || undefined,
      contactEmail: email || undefined,
      body: message,
      externalId: String(body.enquiryId ?? body.lead_id ?? body.bookingId ?? ""),
    });

    return ok(res, { accepted: true, conversationId: result.conversationId });
  }),
);

export default router;
