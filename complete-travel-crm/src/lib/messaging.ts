/**
 * Shared outbound-message helpers.
 *
 * Every screen that offers "Send WhatsApp" must give the user a real choice:
 * send through the CRM inbox/provider, open WhatsApp Web, or send an email.
 * Keeping the endpoint calls here means the behaviour stays identical on
 * leads, quotations, invoices and bookings.
 */
import { api } from "@/lib/api/client";
import type { ConversationSummary } from "@/lib/api/types";

export type SendResult = {
  conversationId: string;
  delivery: string | null;
};

export function whatsappDigits(phone: string | undefined): string {
  return (phone ?? "").replace(/\D/g, "");
}

export function whatsappWebUrl(phone: string | undefined, message: string): string | null {
  const digits = whatsappDigits(phone);
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function mailtoUrl(
  email: string | undefined,
  subject: string,
  message: string,
): string | null {
  if (!email) return null;
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
}

/** Finds the existing thread for this contact, or creates one, then sends. */
export async function sendInCrmWhatsApp(input: {
  name: string;
  phone: string;
  email?: string | undefined;
  message: string;
  recordId?: string | undefined;
}): Promise<SendResult> {
  const phone = whatsappDigits(input.phone);
  if (!phone) throw new Error("Add a valid phone number before sending on WhatsApp");

  let conversationId: string | undefined;
  try {
    // The backend's `search` covers name/email/subject but not phone, so load
    // the (bounded) thread list and match the phone locally.
    const existing = await api.get<{ items: ConversationSummary[] }>("/conversations", {
      query: { pageSize: 500 },
    });
    const match = (existing.items ?? []).find(
      (item) => whatsappDigits(item.contactPhone) === phone,
    );
    conversationId = match?.id;
  } catch {
    // Search is an optimisation; creating a thread below still works.
  }

  if (!conversationId) {
    const created = await api.post<{ id: string }>("/conversations", {
      channel: "WhatsApp",
      contactName: input.name,
      contactPhone: input.phone,
      contactEmail: input.email ?? "",
      status: "In progress",
    });
    conversationId = created.id;
  }

  const response = await api.post<{ delivery?: string | null }>(
    `/conversations/${conversationId}/messages`,
    { body: input.message, channel: "WhatsApp", direction: "out" },
  );

  if (input.recordId) {
    await api
      .post(`/timeline/${input.recordId}`, {
        type: "whatsapp",
        body: input.message,
        meta: {
          conversationId,
          delivery: response.delivery ?? null,
          event: "whatsapp_sent",
        },
      })
      .catch(() => undefined);
  }

  return { conversationId, delivery: response.delivery ?? null };
}

/** Logs an outbound email/WhatsApp draft opened outside the CRM. */
export async function logOutboundActivity(input: {
  recordId?: string | undefined;
  type: "email" | "whatsapp";
  body: string;
  meta?: Record<string, unknown> | undefined;
}) {
  if (!input.recordId) return;
  await api
    .post(`/timeline/${input.recordId}`, {
      type: input.type,
      body: input.body,
      ...(input.meta ? { meta: input.meta } : {}),
    })
    .catch(() => undefined);
}
