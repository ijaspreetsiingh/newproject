/**
 * Canonical supplier directory.
 *
 * One row per real-world supplier (a hotel, DMC, airline, cab operator…).
 * Credential vault connections, rate cards, allotments, purchase records and
 * payables all point back here instead of duplicating a free-text supplier
 * name. Rows are soft-deleted so historic quotes keep their link.
 */
import { prisma, type Tx } from "../lib/prisma";
import { BadRequestError, ConflictError, NotFoundError } from "../lib/errors";


type Db = Tx | typeof prisma;

export const SUPPLIER_CATEGORIES = [
  "hotel",
  "flight",
  "transfer",
  "activity",
  "dmc",
  "visa",
  "insurance",
  "other",
] as const;

export const SUPPLIER_STATUSES = ["Active", "Pending", "Suspended", "Inactive"] as const;

export type SupplierInput = {
  name: string;
  code?: string;
  category?: string;
  contactName?: string;
  email?: string;
  phone?: string;
  gstin?: string;
  city?: string;
  country?: string;
  currency?: string;
  paymentTerms?: string;
  status?: string;
  notes?: string;
  legacyRecordId?: string | null;
};

function cleanCategory(value: unknown): string {
  const raw = String(value ?? "").trim().toLowerCase();
  return (SUPPLIER_CATEGORIES as readonly string[]).includes(raw) ? raw : "other";
}

function cleanStatus(value: unknown): string {
  const raw = String(value ?? "").trim();
  return (SUPPLIER_STATUSES as readonly string[]).includes(raw) ? raw : "Active";
}

export type SupplierDto = {
  id: string;
  name: string;
  code: string;
  category: string;
  contactName: string;
  email: string;
  phone: string;
  gstin: string;
  city: string;
  country: string;
  currency: string;
  paymentTerms: string;
  status: string;
  notes: string;
  legacyRecordId: string | null;
  createdAt: string;
  updatedAt: string;
};

export function supplierDto(row: Record<string, unknown>): SupplierDto {
  return {
    id: String(row["id"] ?? ""),
    name: String(row["name"] ?? ""),
    code: String(row["code"] ?? ""),
    category: String(row["category"] ?? "hotel"),
    contactName: String(row["contactName"] ?? ""),
    email: String(row["email"] ?? ""),
    phone: String(row["phone"] ?? ""),
    gstin: String(row["gstin"] ?? ""),
    city: String(row["city"] ?? ""),
    country: String(row["country"] ?? ""),
    currency: String(row["currency"] ?? "INR"),
    paymentTerms: String(row["paymentTerms"] ?? ""),
    status: String(row["status"] ?? "Active"),
    notes: String(row["notes"] ?? ""),
    legacyRecordId:
      row["legacyRecordId"] === null || row["legacyRecordId"] === undefined
        ? null
        : String(row["legacyRecordId"]),
    createdAt:
      row["createdAt"] instanceof Date
        ? (row["createdAt"] as Date).toISOString()
        : String(row["createdAt"] ?? ""),
    updatedAt:
      row["updatedAt"] instanceof Date
        ? (row["updatedAt"] as Date).toISOString()
        : String(row["updatedAt"] ?? ""),
  };
}

export async function listSuppliers(
  db: Db,
  organizationId: string,
  options: { q?: string; category?: string; status?: string; includeInactive?: boolean } = {},
) {
  const where: Record<string, unknown> = { organizationId, deletedAt: null };
  if (options.category && options.category !== "all") where["category"] = options.category;
  if (options.status && options.status !== "all") where["status"] = options.status;
  else if (!options.includeInactive) where["status"] = { not: "Inactive" };
  const rows = await db.supplier.findMany({
    where,
    orderBy: [{ name: "asc" }],
    take: 500,
  });
  let items = rows.map((row) => supplierDto(row as unknown as Record<string, unknown>));
  const q = (options.q ?? "").trim().toLowerCase();
  if (q) {
    items = items.filter((item) =>
      [item.name, item.code, item.city, item.country, item.email]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }
  return items;
}

export async function createSupplier(args: {
  db?: Db;
  organizationId: string;
  input: SupplierInput;
  createdById?: string | null;
}) {
  const db = args.db ?? prisma;
  const name = args.input.name.trim();
  if (!name) throw new BadRequestError("Supplier name is required");
  const existing = await db.supplier.findFirst({
    where: { organizationId: args.organizationId, name, deletedAt: null },
    select: { id: true },
  });
  if (existing) throw new ConflictError(`A supplier named "${name}" already exists`);
  const row = await db.supplier.create({
    data: {
      organizationId: args.organizationId,
      name,
      code: args.input.code?.trim() ?? "",
      category: cleanCategory(args.input.category),
      contactName: args.input.contactName?.trim() ?? "",
      email: args.input.email?.trim() ?? "",
      phone: args.input.phone?.trim() ?? "",
      gstin: args.input.gstin?.trim().toUpperCase() ?? "",
      city: args.input.city?.trim() ?? "",
      country: args.input.country?.trim() ?? "",
      currency: (args.input.currency?.trim() || "INR").toUpperCase(),
      paymentTerms: args.input.paymentTerms?.trim() ?? "",
      status: cleanStatus(args.input.status),
      notes: args.input.notes?.trim() ?? "",
      legacyRecordId: args.input.legacyRecordId ?? null,
      createdById: args.createdById ?? null,
    },
  });
  return supplierDto(row as unknown as Record<string, unknown>);
}

export async function updateSupplier(args: {
  db?: Db;
  organizationId: string;
  supplierId: string;
  patch: Partial<SupplierInput>;
}) {
  const db = args.db ?? prisma;
  const existing = await db.supplier.findFirst({
    where: { id: args.supplierId, organizationId: args.organizationId, deletedAt: null },
  });
  if (!existing) throw new NotFoundError("Supplier");
  const name = args.patch.name !== undefined ? args.patch.name.trim() : existing.name;
  if (!name) throw new BadRequestError("Supplier name is required");
  if (name !== existing.name) {
    const clash = await db.supplier.findFirst({
      where: {
        organizationId: args.organizationId,
        name,
        deletedAt: null,
        id: { not: existing.id },
      },
      select: { id: true },
    });
    if (clash) throw new ConflictError(`A supplier named "${name}" already exists`);
  }
  const row = await db.supplier.update({
    where: { id: existing.id },
    data: {
      name,
      ...(args.patch.code !== undefined ? { code: args.patch.code.trim() } : {}),
      ...(args.patch.category !== undefined ? { category: cleanCategory(args.patch.category) } : {}),
      ...(args.patch.contactName !== undefined
        ? { contactName: args.patch.contactName.trim() }
        : {}),
      ...(args.patch.email !== undefined ? { email: args.patch.email.trim() } : {}),
      ...(args.patch.phone !== undefined ? { phone: args.patch.phone.trim() } : {}),
      ...(args.patch.gstin !== undefined ? { gstin: args.patch.gstin.trim().toUpperCase() } : {}),
      ...(args.patch.city !== undefined ? { city: args.patch.city.trim() } : {}),
      ...(args.patch.country !== undefined ? { country: args.patch.country.trim() } : {}),
      ...(args.patch.currency !== undefined
        ? { currency: args.patch.currency.trim().toUpperCase() || "INR" }
        : {}),
      ...(args.patch.paymentTerms !== undefined
        ? { paymentTerms: args.patch.paymentTerms.trim() }
        : {}),
      ...(args.patch.status !== undefined ? { status: cleanStatus(args.patch.status) } : {}),
      ...(args.patch.notes !== undefined ? { notes: args.patch.notes.trim() } : {}),
      ...(args.patch.legacyRecordId !== undefined
        ? { legacyRecordId: args.patch.legacyRecordId }
        : {}),
    },
  });
  return supplierDto(row as unknown as Record<string, unknown>);
}

export async function deleteSupplier(args: {
  db?: Db;
  organizationId: string;
  supplierId: string;
}) {
  const db = args.db ?? prisma;
  const existing = await db.supplier.findFirst({
    where: { id: args.supplierId, organizationId: args.organizationId, deletedAt: null },
  });
  if (!existing) throw new NotFoundError("Supplier");
  await db.supplier.update({
    where: { id: existing.id },
    data: { deletedAt: new Date(), status: "Inactive" },
  });
  return { deleted: true, id: existing.id };
}

/** Case-insensitive find-or-create used by migration and rate imports. */
export async function findOrCreateSupplierByName(args: {
  db?: Db;
  organizationId: string;
  name: string;
  category?: string;
  city?: string;
  country?: string;
  currency?: string;
  createdById?: string | null;
}) {
  const db = args.db ?? prisma;
  const name = args.name.trim();
  if (!name) return null;
  const all = await db.supplier.findMany({
    where: { organizationId: args.organizationId, deletedAt: null },
    select: { id: true, name: true },
  });
  const found = all.find((row) => row.name.trim().toLowerCase() === name.toLowerCase());
  if (found) return found.id;
  const created = await createSupplier({
    db,
    organizationId: args.organizationId,
    input: {
      name,
      category: args.category,
      city: args.city,
      country: args.country,
      currency: args.currency,
    },
    createdById: args.createdById,
  });
  return created.id;
}

/** Verifies a supplierId belongs to the org, returning null for blanks. */
export async function resolveSupplierId(
  db: Db,
  organizationId: string,
  supplierId: string | null | undefined,
): Promise<string | null> {
  const id = supplierId?.trim();
  if (!id) return null;
  const row = await db.supplier.findFirst({
    where: { id, organizationId, deletedAt: null },
    select: { id: true },
  });
  if (!row) throw new BadRequestError("The selected supplier does not exist in this workspace");
  return row.id;
}

/** Supplier + linked inventory counts for the directory screen. */
export async function supplierSummary(db: Db, organizationId: string) {
  const [suppliers, connections, hotelRates, activityRates, transportRates, allotments, payables] =
    await Promise.all([
      db.supplier.findMany({
        where: { organizationId, deletedAt: null },
        orderBy: { name: "asc" },
      }),
      db.supplierConnection.groupBy({
        by: ["supplierId"],
        where: { organizationId, supplierId: { not: null } },
        _count: { _all: true },
      }),
      db.hotelRate.groupBy({
        by: ["supplierId"],
        where: { organizationId, deletedAt: null, supplierId: { not: null } },
        _count: { _all: true },
      }),
      db.activityRate.groupBy({
        by: ["supplierId"],
        where: { organizationId, deletedAt: null, supplierId: { not: null } },
        _count: { _all: true },
      }),
      db.transportRate.groupBy({
        by: ["supplierId"],
        where: { organizationId, deletedAt: null, supplierId: { not: null } },
        _count: { _all: true },
      }),
      db.hotelAllotment.groupBy({
        by: ["supplierId"],
        where: { organizationId, deletedAt: null, supplierId: { not: null } },
        _count: { _all: true },
      }),
      db.payable.groupBy({
        by: ["supplierId"],
        where: { organizationId, supplierId: { not: null } },
        _count: { _all: true },
      }),
    ]);

  const counts = (rows: Array<{ supplierId: string | null; _count: { _all: number } }>) =>
    new Map(rows.map((row) => [row.supplierId as string, row._count._all]));
  const connectionCounts = counts(connections as never);
  const hotelCounts = counts(hotelRates as never);
  const activityCounts = counts(activityRates as never);
  const transportCounts = counts(transportRates as never);
  const allotmentCounts = counts(allotments as never);
  const payableCounts = counts(payables as never);

  return suppliers.map((row) => {
    const dto = supplierDto(row as unknown as Record<string, unknown>);
    return {
      ...dto,
      linked: {
        connections: connectionCounts.get(dto.id as string) ?? 0,
        hotelRates: hotelCounts.get(dto.id as string) ?? 0,
        activityRates: activityCounts.get(dto.id as string) ?? 0,
        transportRates: transportCounts.get(dto.id as string) ?? 0,
        hotelAllotments: allotmentCounts.get(dto.id as string) ?? 0,
        payables: payableCounts.get(dto.id as string) ?? 0,
      },
    };
  });
}
