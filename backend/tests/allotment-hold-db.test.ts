import { describe, expect, it } from "vitest";

/**
 * Atomic allotment holds against a real database.
 *
 * Runs only when `TEST_DATABASE_URL` points at a disposable local database,
 * same convention as `money-db.test.ts`. Every row this test creates belongs
 * to a throwaway organization that is deleted afterwards (relations cascade).
 */
const testDatabaseUrl = process.env.TEST_DATABASE_URL ?? "";
const canRun = Boolean(testDatabaseUrl) && /@(localhost|127\.0\.0\.1)[:/]/.test(testDatabaseUrl);

describe.skipIf(!canRun)("atomic hotel allotment holds", () => {
  it("never oversells under concurrent requests and replays idempotent holds", async () => {
    process.env.DATABASE_URL = testDatabaseUrl;
    const { prisma } = await import("../src/lib/prisma");
    const { reserveAllotment, releaseAllotment } = await import("../src/services/allotment-hold");

    const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const organization = await prisma.organization.create({
      data: { name: `Allotment test ${suffix}`, slug: `allotment-test-${suffix}` },
    });
    const organizationId = organization.id;

    try {
      const limited = await prisma.hotelAllotment.create({
        data: {
          organizationId,
          hotelName: "Test Resort",
          totalRooms: 5,
          usedRooms: 0,
          status: "Open",
        },
      });

      // Twenty callers race for five rooms, one room each.
      const attempts = await Promise.allSettled(
        Array.from({ length: 20 }, (_, index) =>
          reserveAllotment({
            organizationId,
            allotmentId: limited.id,
            rooms: 1,
            moduleId: "quotations",
            recordId: `quote-${index}`,
            checkIn: "2026-05-10",
            checkOut: "2026-05-12",
          }),
        ),
      );
      const fulfilled = attempts.filter((entry) => entry.status === "fulfilled");
      const rejected = attempts.filter((entry) => entry.status === "rejected");
      expect(fulfilled).toHaveLength(5);
      expect(rejected).toHaveLength(15);

      const afterRace = await prisma.hotelAllotment.findUniqueOrThrow({ where: { id: limited.id } });
      expect(afterRace.usedRooms).toBe(5);
      const activeHolds = await prisma.hotelAllotmentHold.count({
        where: { allotmentId: limited.id, status: "held" },
      });
      expect(activeHolds).toBe(5);

      // One more request cannot take a room that is not free.
      await expect(
        reserveAllotment({ organizationId, allotmentId: limited.id, rooms: 1 }),
      ).rejects.toThrow(/Only 0 room\(s\) free/);

      // A retried request with the same idempotency key takes rooms once.
      const idempotent = await prisma.hotelAllotment.create({
        data: {
          organizationId,
          hotelName: "Idempotent Inn",
          totalRooms: 3,
          usedRooms: 0,
          status: "Open",
        },
      });
      const key = `hold-key-${suffix}`;
      const [first, second] = await Promise.all([
        reserveAllotment({
          organizationId,
          allotmentId: idempotent.id,
          rooms: 2,
          idempotencyKey: key,
          checkIn: "2026-06-01",
          checkOut: "2026-06-03",
        }),
        reserveAllotment({
          organizationId,
          allotmentId: idempotent.id,
          rooms: 2,
          idempotencyKey: key,
          checkIn: "2026-06-01",
          checkOut: "2026-06-03",
        }),
      ]);
      expect(first.hold.id).toBe(second.hold.id);
      expect([first.replayed, second.replayed].sort()).toEqual([false, true]);

      const afterIdempotent = await prisma.hotelAllotment.findUniqueOrThrow({
        where: { id: idempotent.id },
      });
      expect(afterIdempotent.usedRooms).toBe(2);

      // Reusing the same key for a different request is a conflict.
      await expect(
        reserveAllotment({
          organizationId,
          allotmentId: idempotent.id,
          rooms: 1,
          idempotencyKey: key,
        }),
      ).rejects.toThrow(/idempotency key/);

      // Releasing by hold id frees the rooms once; a repeat is a replay.
      const released = await releaseAllotment({
        organizationId,
        allotmentId: idempotent.id,
        holdId: first.hold.id,
      });
      expect(released.replayed).toBe(false);
      expect(released.allotment.usedRooms).toBe(0);
      const replay = await releaseAllotment({
        organizationId,
        allotmentId: idempotent.id,
        holdId: first.hold.id,
      });
      expect(replay.replayed).toBe(true);
      expect(replay.allotment.usedRooms).toBe(0);

      // A closed allotment refuses new holds.
      const closed = await prisma.hotelAllotment.create({
        data: {
          organizationId,
          hotelName: "Closed Lodge",
          totalRooms: 4,
          usedRooms: 0,
          status: "Closed",
        },
      });
      await expect(
        reserveAllotment({ organizationId, allotmentId: closed.id, rooms: 1 }),
      ).rejects.toThrow(/closed/i);
    } finally {
      await prisma.organization.delete({ where: { id: organizationId } });
      await prisma.$disconnect();
    }
  }, 60000);
});
