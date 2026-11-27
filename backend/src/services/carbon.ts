import { parseJson } from "../lib/utils";

function asExtra(booking: any): Record<string, unknown> {
  if (!booking) return {};
  if (typeof booking.extra === "string") return parseJson<Record<string, unknown>>(booking.extra, {});
  if (booking.extra && typeof booking.extra === "object") return booking.extra as Record<string, unknown>;
  return {};
}

function nightsFrom(booking: any, extra: Record<string, unknown>): number {
  const direct = Number(extra.nights ?? extra.hotelNights ?? extra.nightCount ?? 0);
  if (Number.isFinite(direct) && direct > 0) return Math.round(direct);

  const checkIn = extra.checkIn ?? extra.checkin ?? extra.hotelCheckIn;
  const checkOut = extra.checkOut ?? extra.checkout ?? extra.hotelCheckOut;
  if (typeof checkIn === "string" && typeof checkOut === "string") {
    const a = Date.parse(checkIn);
    const b = Date.parse(checkOut);
    if (!Number.isNaN(a) && !Number.isNaN(b) && b > a) {
      return Math.round((b - a) / (24 * 60 * 60 * 1000));
    }
  }
  if (booking?.startDate && booking?.endDate) {
    const a = Date.parse(booking.startDate);
    const b = Date.parse(booking.endDate);
    if (!Number.isNaN(a) && !Number.isNaN(b) && b > a) {
      return Math.round((b - a) / (24 * 60 * 60 * 1000));
    }
  }
  return 0;
}

export function estimateTripCarbon(booking: any): {
  kg: number;
  breakdown: { flights: number; hotels: number; transfers: number };
} {
  const extra = asExtra(booking);
  const flights = Number(extra.flights ?? extra.flightCount ?? extra.flightSegments ?? extra.sectors ?? 0) || 0;
  const transfers = Number(extra.transfers ?? extra.transferCount ?? extra.transferSegments ?? 0) || 0;
  const nights = nightsFrom(booking, extra);

  const flightKg = flights * 250;
  const hotelKg = nights * 40;
  const transferKg = transfers * 10;

  return {
    kg: flightKg + hotelKg + transferKg,
    breakdown: { flights: flightKg, hotels: hotelKg, transfers: transferKg },
  };
}