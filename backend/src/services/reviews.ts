import { prisma } from "../lib/prisma";
import { parseJson, stringifyJson } from "../lib/utils";
import { createNotification } from "../services/notifications";

export async function requestReview(organizationId: string, bookingId: string): Promise<{ id: string; bookingReference: string }> {
  const booking = await prisma.record.findFirst({
    where: { id: bookingId, organizationId, moduleId: "bookings", deletedAt: null },
  });
  if (!booking) throw new Error("Booking not found");

  const extra = parseJson<Record<string, unknown>>(booking.extra, {});
  extra.reviewRequestedAt = new Date().toISOString();
  extra.reviewStatus = "requested";
  await prisma.record.update({
    where: { id: booking.id },
    data: { extra: stringifyJson(extra) },
  });

  await createNotification({
    organizationId,
    title: `Review requested — ${booking.reference}`,
    body: `A review request was sent for trip ${booking.name}.`,
    moduleId: "bookings",
    recordId: booking.id,
    level: "info",
  });

  return { id: booking.id, bookingReference: booking.reference };
}

export const requestTripReview = requestReview;
export const createReviewRequest = requestReview;