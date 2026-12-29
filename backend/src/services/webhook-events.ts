import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { logger } from "../lib/logger";
import { incrementMetric } from "../lib/metrics";
import { alertInBackground } from "./alerting";

/**
 * Inbound payment webhook idempotency.
 *
 * Providers retry deliveries (network blips, non-2xx, timeouts) and can even
 * deliver the same event twice after a successful response. Every event id is
 * claimed once in `WebhookEvent`; a processed event is acknowledged without
 * running side effects again, while a previously failed event may be retried.
 * A concurrent duplicate that arrives while the first attempt is still running
 * is treated as a duplicate instead of double-crediting a payment.
 */

export type WebhookProvider = "stripe_platform" | "stripe_invoice" | "paypal" | "razorpay";

export type WebhookEventInput = {
  provider: WebhookProvider;
  eventId: string;
  type: string;
  organizationId?: string | null;
};

export type WebhookOutcome<T> =
  | { duplicate: true; result: undefined }
  | { duplicate: false; result: T };

const STALE_PROCESSING_MS = 5 * 60 * 1000;

function isUniqueViolation(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002"
  );
}

export async function withWebhookEvent<T>(
  input: WebhookEventInput,
  handler: () => Promise<T>,
): Promise<WebhookOutcome<T>> {
  const eventId = input.eventId.trim();
  if (!eventId) throw new Error("Webhook event id is required");

  const existing = await prisma.webhookEvent.findUnique({
    where: { provider_eventId: { provider: input.provider, eventId } },
  });

  if (existing) {
    if (existing.status === "processed" || existing.status === "ignored") {
      incrementMetric("webhook_event", {
        provider: input.provider,
        result: "duplicate",
      });
      return { duplicate: true, result: undefined };
    }
    if (
      existing.status === "processing" &&
      Date.now() - existing.receivedAt.getTime() < STALE_PROCESSING_MS
    ) {
      // Another request is handling the same event right now.
      incrementMetric("webhook_event", {
        provider: input.provider,
        result: "in_flight",
      });
      return { duplicate: true, result: undefined };
    }
    await prisma.webhookEvent.update({
      where: { id: existing.id },
      data: {
        status: "processing",
        attempts: { increment: 1 },
        error: "",
        type: input.type,
        organizationId: input.organizationId ?? existing.organizationId,
      },
    });
  } else {
    try {
      await prisma.webhookEvent.create({
        data: {
          provider: input.provider,
          eventId,
          type: input.type,
          organizationId: input.organizationId ?? null,
          status: "processing",
        },
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        incrementMetric("webhook_event", {
          provider: input.provider,
          result: "in_flight",
        });
        return { duplicate: true, result: undefined };
      }
      throw error;
    }
  }

  try {
    const result = await handler();
    await prisma.webhookEvent.update({
      where: { provider_eventId: { provider: input.provider, eventId } },
      data: { status: "processed", processedAt: new Date(), error: "" },
    });
    incrementMetric("webhook_event", { provider: input.provider, result: "processed" });
    return { duplicate: false, result };
  } catch (error) {
    const message = (error instanceof Error ? error.message : String(error)).slice(0, 500);
    await prisma.webhookEvent
      .update({
        where: { provider_eventId: { provider: input.provider, eventId } },
        data: { status: "failed", error: message },
      })
      .catch(() => undefined);
    incrementMetric("webhook_event", { provider: input.provider, result: "failed" });
    logger.error(
      { provider: input.provider, type: input.type, eventId, err: error },
      "Webhook processing failed",
    );
    alertInBackground({
      key: `webhook:${input.provider}:${input.type}`,
      title: `${input.provider} webhook failed (${input.type || "unknown"})`,
      body: `event ${eventId}: ${message}`,
      level: "error",
    });
    throw error;
  }
}

/** Marks an event as intentionally ignored (e.g. non-payment event type). */
export async function markWebhookIgnored(input: WebhookEventInput): Promise<void> {
  await prisma.webhookEvent
    .update({
      where: { provider_eventId: { provider: input.provider, eventId: input.eventId } },
      data: { status: "ignored", processedAt: new Date() },
    })
    .catch(() => undefined);
}

/** Test helper: clears recorded webhook events for a provider. */
export async function resetWebhookEvents(provider?: WebhookProvider): Promise<void> {
  await prisma.webhookEvent.deleteMany({
    where: provider ? { provider } : {},
  });
}
