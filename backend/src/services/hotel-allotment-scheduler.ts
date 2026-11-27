import { prisma } from "../lib/prisma";
import { logger } from "../lib/logger";
import { recordAudit } from "./audit";

const PAGE_SIZE = 250;

function localDate(timeZone: string): string {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());
    const get = (type: Intl.DateTimeFormatPartTypes) =>
      parts.find((part) => part.type === type)?.value ?? "00";
    return `${get("year")}-${get("month")}-${get("day")}`;
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function releaseDate(contractFrom: string, releaseDays: number): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(contractFrom)) return null;
  const arrival = new Date(`${contractFrom}T00:00:00.000Z`);
  if (Number.isNaN(arrival.getTime()) || arrival.toISOString().slice(0, 10) !== contractFrom) {
    return null;
  }
  arrival.setUTCDate(arrival.getUTCDate() - releaseDays);
  return arrival.toISOString().slice(0, 10);
}

/** Releases only unconsumed rooms once their contracted release date arrives. */
export async function releaseHotelAllotments(organizationId: string): Promise<number> {
  const organization = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: { timezone: true },
  });
  const today = localDate(organization?.timezone || "Asia/Kolkata");
  let cursor: string | undefined;
  let released = 0;

  for (;;) {
    const allotments = await prisma.hotelAllotment.findMany({
      where: { organizationId, status: "Open", deletedAt: null },
      orderBy: { id: "asc" },
      take: PAGE_SIZE,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
    });
    if (allotments.length === 0) break;
    cursor = allotments[allotments.length - 1]!.id;

    for (const allotment of allotments) {
      const dueDate = releaseDate(allotment.contractFrom, allotment.releaseDays);
      if (!dueDate || dueDate > today) continue;

      // The snapshot guard leaves a concurrent room hold untouched. It will
      // be reconsidered on the next scheduler pass with the updated count.
      const result = await prisma.hotelAllotment.updateMany({
        where: {
          id: allotment.id,
          organizationId,
          status: "Open",
          deletedAt: null,
          totalRooms: allotment.totalRooms,
          usedRooms: allotment.usedRooms,
        },
        data: { totalRooms: allotment.usedRooms, status: "Released" },
      });
      if (result.count > 0) released += 1;
    }
  }

  if (released > 0) {
    await recordAudit({
      organizationId,
      action: "Updated",
      moduleId: "hotels",
      label: `Automatically released unused rooms in ${released} hotel allotment${released === 1 ? "" : "s"}`,
      meta: { released, date: today },
    });
    logger.info({ organizationId, released, date: today }, "Released unused hotel allotments");
  }
  return released;
}

let timer: ReturnType<typeof setInterval> | undefined;

/** Run on the elected scheduler process; the DB claim makes each release safe to retry. */
export function startHotelAllotmentScheduler(): void {
  if (timer) return;
  const run = async () => {
    try {
      const organizations = await prisma.organization.findMany({ select: { id: true } });
      for (const organization of organizations) {
        await releaseHotelAllotments(organization.id);
      }
    } catch (error) {
      logger.warn({ err: error }, "Hotel allotment release failed; it will retry on the next poll");
    }
  };
  void run();
  timer = setInterval(() => void run(), 60 * 60 * 1000);
  timer.unref?.();
  logger.info("Hotel allotment release scheduler started");
}

export function stopHotelAllotmentScheduler(): void {
  if (timer) clearInterval(timer);
  timer = undefined;
}
