/**
 * Atomic hotel allotment holds.
 *
 * Holding rooms is a conditional UPDATE (`usedRooms <= totalRooms - rooms`),
 * never a read-then-write, so ten concurrent requests for the last room can
 * never oversell the contract. Each hold also gets an audit row keyed by an
 * optional idempotency key, so a retried quote/booking request does not take
 * the rooms twice.
 */
import type { HotelAllotmentHold } from "@prisma/client";
import { prisma, type Tx } from "../lib/prisma";
import { BadRequestError, ConflictError, NotFoundError } from "../lib/errors";

export type ReserveAllotmentInput = {
  organizationId: string;
  allotmentId: string;
  rooms: number;
  recordId?: string | null;
  moduleId?: string;
  checkIn?: string;
  checkOut?: string;
  idempotencyKey?: string | null;
  createdById?: string | null;
};

export type ReleaseAllotmentInput = {
  organizationId: string;
  allotmentId: string;
  rooms?: number;
  holdId?: string | null;
  recordId?: string | null;
};

function assertRooms(rooms: number): number {
  const value = Math.floor(Number(rooms));
  if (!Number.isFinite(value) || value < 1 || value > 10000) {
    throw new BadRequestError("rooms must be between 1 and 10000");
  }
  return value;
}

/** Holds rooms on an allotment inside a transaction. */
export async function reserveAllotmentInTx(
  tx: Tx,
  input: ReserveAllotmentInput,
) {
  const organizationId = input.organizationId;
  const rooms = assertRooms(input.rooms);
  const idempotencyKey = input.idempotencyKey?.trim() || null;

  if (idempotencyKey) {
    const existingHold = await tx.hotelAllotmentHold.findUnique({
      where: { organizationId_idempotencyKey: { organizationId, idempotencyKey } },
    });
    if (existingHold) {
      if (
        existingHold.allotmentId !== input.allotmentId ||
        existingHold.rooms !== rooms ||
        existingHold.status !== "held"
      ) {
        throw new ConflictError(
          "This idempotency key was already used for a different allotment hold",
        );
      }
      const allotment = await tx.hotelAllotment.findFirst({
        where: { id: existingHold.allotmentId, organizationId, deletedAt: null },
      });
      if (!allotment) throw new NotFoundError("Allotment");
      return { allotment, hold: existingHold, replayed: true };
    }
  }

  const existing = await tx.hotelAllotment.findFirst({
    where: { id: input.allotmentId, organizationId, deletedAt: null },
  });
  if (!existing) throw new NotFoundError("Allotment");

  const claimed = await tx.hotelAllotment.updateMany({
    where: {
      id: existing.id,
      organizationId,
      deletedAt: null,
      status: "Open",
      totalRooms: { gte: rooms },
      usedRooms: { lte: existing.totalRooms - rooms },
    },
    data: { usedRooms: { increment: rooms } },
  });

  if (claimed.count === 0) {
    // A concurrent retry with the same idempotency key may have committed
    // first; the conditional UPDATE failed because its rooms are already
    // taken. Treat that as a replay of the winning hold, not as "no rooms".
    if (idempotencyKey) {
      const racedHold = await tx.hotelAllotmentHold.findUnique({
        where: { organizationId_idempotencyKey: { organizationId, idempotencyKey } },
      });
      if (
        racedHold &&
        racedHold.allotmentId === existing.id &&
        racedHold.rooms === rooms &&
        racedHold.status === "held"
      ) {
        const allotment = await tx.hotelAllotment.findUniqueOrThrow({ where: { id: existing.id } });
        return { allotment, hold: racedHold, replayed: true };
      }
    }
    const latest = await tx.hotelAllotment.findFirst({
      where: { id: existing.id, organizationId, deletedAt: null },
    });
    if (!latest) throw new NotFoundError("Allotment");
    throw new BadRequestError(
      latest.status !== "Open"
        ? `This allotment is ${latest.status.toLowerCase()} and cannot accept new rooms`
        : `Only ${Math.max(0, latest.totalRooms - latest.usedRooms)} room(s) free on this allotment — ${rooms} requested`,
    );
  }

  const hold = await tx.hotelAllotmentHold.create({
    data: {
      organizationId,
      allotmentId: existing.id,
      recordId: input.recordId ?? null,
      moduleId: input.moduleId ?? "",
      rooms,
      checkIn: input.checkIn ?? "",
      checkOut: input.checkOut ?? "",
      status: "held",
      idempotencyKey,
      createdById: input.createdById ?? null,
    },
  });
  const allotment = await tx.hotelAllotment.findUniqueOrThrow({ where: { id: existing.id } });
  return { allotment, hold, replayed: false };
}

export async function reserveAllotment(input: ReserveAllotmentInput) {
  try {
    return await prisma.$transaction((tx) => reserveAllotmentInTx(tx, input));
  } catch (error) {
    // Two retries with the same idempotency key raced: the loser's claim was
    // rolled back with the transaction, so return the winner's hold.
    const code = (error as { code?: string } | null)?.code;
    const idempotencyKey = input.idempotencyKey?.trim();
    if (code === "P2002" && idempotencyKey) {
      const existingHold = await prisma.hotelAllotmentHold.findUnique({
        where: {
          organizationId_idempotencyKey: {
            organizationId: input.organizationId,
            idempotencyKey,
          },
        },
      });
      if (existingHold && existingHold.status === "held") {
        const allotment = await prisma.hotelAllotment.findFirst({
          where: {
            id: existingHold.allotmentId,
            organizationId: input.organizationId,
            deletedAt: null,
          },
        });
        if (allotment) return { allotment, hold: existingHold, replayed: true };
      }
    }
    throw error;
  }
}

export async function releaseAllotmentInTx(
  tx: Tx,
  input: ReleaseAllotmentInput,
) {
  const organizationId = input.organizationId;
  let rooms = input.rooms !== undefined ? assertRooms(input.rooms) : 0;
  let hold: HotelAllotmentHold | null = null;

  if (input.holdId) {
    hold = await tx.hotelAllotmentHold.findFirst({
      where: {
        id: input.holdId,
        organizationId,
        allotmentId: input.allotmentId,
      },
    });
    if (!hold) throw new NotFoundError("Allotment hold");
    if (hold.status === "released") {
      const allotment = await tx.hotelAllotment.findFirst({
        where: { id: input.allotmentId, organizationId, deletedAt: null },
      });
      if (!allotment) throw new NotFoundError("Allotment");
      return { allotment, hold, replayed: true };
    }
    if (hold.status === "consumed") {
      throw new BadRequestError("This hold was already consumed by a booking and cannot be released");
    }
    rooms = rooms || hold.rooms;
  }
  if (rooms < 1) rooms = assertRooms(input.rooms ?? 0);

  const existing = await tx.hotelAllotment.findFirst({
    where: { id: input.allotmentId, organizationId, deletedAt: null },
  });
  if (!existing) throw new NotFoundError("Allotment");

  const released = await tx.hotelAllotment.updateMany({
    where: {
      id: existing.id,
      organizationId,
      deletedAt: null,
      usedRooms: { gte: rooms },
    },
    data: { usedRooms: { decrement: rooms } },
  });
  if (released.count === 0) {
    throw new BadRequestError(
      `Cannot release ${rooms} room(s) — only ${existing.usedRooms} are held`,
    );
  }

  if (hold) {
    hold = await tx.hotelAllotmentHold.update({
      where: { id: hold.id },
      data: { status: "released", releasedAt: new Date() },
    });
  }
  const allotment = await tx.hotelAllotment.findUniqueOrThrow({ where: { id: existing.id } });
  return { allotment, hold, replayed: false };
}

export async function releaseAllotment(input: ReleaseAllotmentInput) {
  return prisma.$transaction((tx) => releaseAllotmentInTx(tx, input));
}
