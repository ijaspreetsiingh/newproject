import type { Prisma } from "@prisma/client";
import type { RecordRow } from "../lib/money";
import { containsText, prisma } from "../lib/prisma";
import type { Tx } from "../lib/prisma";
import { env } from "../config/env";
import { parseJson, stringifyJson } from "../lib/utils";
import type { ModuleDef } from "../domain/modules";
import { isBranchScoped } from "../domain/rbac";

export type RecordDto = {
  id: string;
  moduleId: string;
  tab: string | null;
  reference: string;
  name: string;
  detail: string;
  destination: string;
  owner: string;
  ownerId: string | null;
  branch: string;
  branchId: string | null;
  date: string;
  amount: number;
  currency: string;
  status: string;
  stage: string | null;
  pax: number | null;
  email: string;
  phone: string;
  source: string;
  notes: string;
  extra: Record<string, unknown>;
  meta: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
};

export function toRecordDto(record: RecordRow): RecordDto {
  return {
    id: record.id,
    moduleId: record.moduleId,
    tab: record.tab,
    reference: record.reference,
    name: record.name,
    detail: record.detail,
    destination: record.destination,
    owner: record.ownerName,
    ownerId: record.ownerId,
    branch: record.branchName,
    branchId: record.branchId,
    date: record.date,
    amount: record.amount,
    currency: record.currency || "",
    status: record.status,
    stage: record.stage ?? null,
    pax: record.pax ?? null,
    email: record.email,
    phone: record.phone,
    source: record.source,
    notes: record.notes,
    extra: parseJson<Record<string, unknown>>(record.extra, {}),
    meta: parseJson<Record<string, unknown>>(record.meta, {}),
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

/** Resolves free-text owner/branch names into tenant-scoped foreign keys. */
export async function resolveOwnerBranch(
  organizationId: string,
  ownerName?: string | null,
  branchName?: string | null,
  transaction?: Tx,
): Promise<{
  ownerId: string | null;
  ownerName: string;
  branchId: string | null;
  branchName: string;
}> {
  const db = transaction ?? prisma;
  let ownerId: string | null = null;
  let branchId: string | null = null;

  // "Unassigned" arrives from the forms as a sentinel. Stored literally it
  // becomes a phantom teammate in owner counts and filters, so it is no owner.
  const trimmedOwner = (ownerName ?? "").trim();
  const unassigned = trimmedOwner === "" || trimmedOwner.toLowerCase() === "unassigned";

  if (!unassigned) {
    const user = await db.user.findFirst({
      where: {
        name: { equals: trimmedOwner, mode: "insensitive" },
        memberships: { some: { organizationId, active: true } },
      },
      select: { id: true },
    });
    ownerId = user?.id ?? null;
  }

  const trimmedBranch = (branchName ?? "").trim();
  if (trimmedBranch) {
    const branch = await db.branch.findFirst({
      where: { organizationId, name: trimmedBranch },
      select: { id: true },
    });
    branchId = branch?.id ?? null;
  }

  return {
    ownerId,
    ownerName: unassigned ? "" : trimmedOwner,
    branchId,
    branchName: trimmedBranch,
  };
}

/**
 * Generates the next human-friendly reference, e.g. LD-2409.
 *
 * Uses a dedicated `Sequence` counter incremented inside a transaction that
 * locks the organisation row, so two concurrent creates never hand out the
 * same reference. The counter starts at 2401 to match the legacy starting
 * point; existing references above that number are migrated in on first use.
 */
export async function nextReference(organizationId: string, module: ModuleDef): Promise<string> {
  return prisma.$transaction((tx) => nextReferenceInTx(tx, organizationId, module));
}

/**
 * In-transaction variant of `nextReference`.
 *
 * Conversions create several rows (target record, relation, source update) in
 * one transaction. Opening a nested transaction for the reference would break
 * that atomicity — and on SQLite would deadlock — so this function assumes the
 * caller already holds the transaction and therefore the organisation lock.
 */
export async function nextReferenceInTx(
  tx: Tx,
  organizationId: string,
  module: ModuleDef,
): Promise<string> {
    // Pessimistic lock: serialises reference generation for this org.
    // PostgreSQL uses SELECT FOR UPDATE; SQLite serialises via WAL.
    const isPg = !env.DATABASE_URL.startsWith("file:");
    if (isPg) {
      await tx.$queryRaw`SELECT id FROM "Organization" WHERE id = ${organizationId} FOR UPDATE`;
    }

    // Migrate the highest existing reference into the counter on first use
    // so the numbering continues seamlessly from where the old scan left off.
    // Skip the O(n) scan entirely if a Sequence row already exists for this
    // module — the counter was already seeded on first use.
    const existingSeq = await tx.sequence.findUnique({
      where: {
        organizationId_moduleId_stem: { organizationId, moduleId: module.id, stem: "" },
      },
    });

    if (existingSeq) {
      // Already migrated: just increment — no O(n) scan needed.
      const seq = await tx.sequence.update({
        where: { organizationId_moduleId_stem: { organizationId, moduleId: module.id, stem: "" } },
        data: { lastNumber: { increment: 1 } },
      });
      return `${module.prefix}-${seq.lastNumber}`;
    }

    // First use: scan existing references to find the highest number so the
    // new counter continues from where the old data left off.
    const existing = await tx.record.findMany({
      where: { organizationId, moduleId: module.id },
      select: { reference: true },
    });
    let highestExisting = 2400;
    for (const row of existing) {
      const match = row.reference?.match(/(\d+)$/);
      if (!match) continue;
      const value = Number(match[1]);
      if (Number.isFinite(value) && value > highestExisting) highestExisting = value;
    }

    const seq = await tx.sequence.create({
      data: {
        organizationId,
        moduleId: module.id,
        stem: "",
        lastNumber: Math.max(2401, highestExisting + 1),
      },
    });
  return `${module.prefix}-${seq.lastNumber}`;
}

/**
 * The Indian financial year a date belongs to, as "26-27".
 * A financial year runs April → March, so January still belongs to the year
 * that started the previous April.
 */
export function financialYearLabel(date: string): string {
  const parsed = new Date(`${(date || "").slice(0, 10)}T00:00:00`);
  const when = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  const year = when.getFullYear();
  const month = when.getMonth() + 1;
  const start = month >= 4 ? year : year - 1;
  const short = (value: number) => String(value % 100).padStart(2, "0");
  return `${short(start)}-${short(start + 1)}`;
}

/** The invoice prefix the organisation configured, e.g. "HT-INV-". */
export async function invoiceNumberPrefix(organizationId: string): Promise<string> {
  return invoiceNumberPrefixInTx(prisma, organizationId);
}

/** In-transaction variant used by the conversion endpoint. */
export async function invoiceNumberPrefixInTx(
  db: Tx | typeof prisma,
  organizationId: string,
): Promise<string> {
  const organization = await db.organization.findUnique({
    where: { id: organizationId },
    select: { settings: true },
  });
  const settings = parseJson<{ invoicePrefix?: string }>(organization?.settings ?? "{}", {});
  return settings.invoicePrefix?.trim() || "INV-";
}

/**
 * Sequential, financial-year invoice numbers: HT-INV-26-27-0001.
 *
 * GST expects an unbroken serial series per financial year. The number is
 * derived from a `Sequence` counter keyed by organisation + "finance" +
 * the invoice stem (prefix + financial year), atomically incremented inside
 * a transaction. Deleting a record never re-uses a number and a gap is
 * visible rather than silently filled.
 */
export async function nextInvoiceNumber(
  organizationId: string,
  date: string,
  prefix: string,
): Promise<string> {
  return prisma.$transaction((tx) => nextInvoiceNumberInTx(tx, organizationId, date, prefix));
}

/** In-transaction variant of `nextInvoiceNumber`. */
export async function nextInvoiceNumberInTx(
  tx: Tx,
  organizationId: string,
  date: string,
  prefix: string,
): Promise<string> {
  const stem = `${prefix}${financialYearLabel(date)}-`;
    const isPg = !env.DATABASE_URL.startsWith("file:");
    if (isPg) {
      await tx.$queryRaw`SELECT id FROM "Organization" WHERE id = ${organizationId} FOR UPDATE`;
    }

    // Migrate the highest existing invoice number on first use so the
    // sequence continues seamlessly from the old scan-based approach.
    const existing = await tx.record.findMany({
      where: { organizationId, moduleId: "finance", reference: { startsWith: stem } },
      select: { reference: true },
    });
    let highestExisting = 0;
    for (const row of existing) {
      const match = row.reference.slice(stem.length).match(/^(\d+)$/);
      if (!match) continue;
      const value = Number(match[1]);
      if (Number.isFinite(value) && value > highestExisting) highestExisting = value;
    }

    const seq = await tx.sequence.upsert({
      where: {
        organizationId_moduleId_stem: { organizationId, moduleId: "finance", stem },
      },
      create: {
        organizationId,
        moduleId: "finance",
        stem,
        lastNumber: Math.max(1, highestExisting + 1),
      },
      update: { lastNumber: { increment: 1 } },
    });
  return `${stem}${String(seq.lastNumber).padStart(4, "0")}`;
}

/** Serialises a record for export / create / update payloads. */
export function normalizeExtra(input: unknown): string {
  return stringifyJson(input && typeof input === "object" ? input : {});
}

/**
 * Narrows a record query to the branch the caller is allowed to see.
 *
 * A branch-scoped role sees only records that belong to its own branch, plus
 * records that are not tied to a branch at all (shared, head-office items).
 * An explicit `branch` filter always wins, so a manager can still look at a
 * sibling branch if the permission layer above allows it.
 */
export function applyBranchScope(
  where: Prisma.RecordWhereInput,
  auth: { roleKey: string; branchId: string | null },
  requestedBranch?: string,
): Prisma.RecordWhereInput {
  if (requestedBranch) {
    // An explicit branch filter selects that branch exactly, so a name like
    // "Mumbai" never accidentally matches "Mumbai East".
    where.branchName = requestedBranch;
    // A query string must never widen a role's scope: asking for another
    // branch narrows to the caller's own branch, which matches nothing rather
    // than showing a sibling branch's records.
    if (isBranchScoped(auth.roleKey) && auth.branchId) where.branchId = auth.branchId;
    return where;
  }
  if (!isBranchScoped(auth.roleKey)) return where;
  // A branch-scoped role with no branch assigned must see nothing, not everything.
  // Returning an impossible filter (id = "") is safer than silently skipping scope.
  if (!auth.branchId) {
    where.id = "__no_branch_assigned__";
    return where;
  }
  // Keep branch scope in its own AND clause. If a caller has already filled
  // `where.OR` with a free-text search, appending the branch disjuncts to that
  // same `OR` would let any matching sibling-branch record through.
  where.AND = [
    ...(Array.isArray(where.AND) ? where.AND : where.AND ? [where.AND] : []),
    { OR: [{ branchId: auth.branchId }, { branchId: null }] },
  ];
  return where;
}

/**
 * Builds the where clause for a record list.
 *
 * `q` is the free-text search used by the workspace search box. It covers
 * name, reference, destination, email, phone, owner and notes so a user can
 * find a customer by any detail they remember.
 */
export function buildRecordWhere(
  organizationId: string,
  module: ModuleDef,
  query: Record<string, unknown>,
  auth?: { roleKey: string; branchId: string | null },
): Prisma.RecordWhereInput {
  const where: Prisma.RecordWhereInput = {
    organizationId,
    moduleId: module.id,
    deletedAt: null,
  };

  const {
    status,
    destination,
    owner,
    branch,
    source,
    search,
    tab,
    from,
    to,
    q,
    ownerId,
    stage,
    unassigned,
  } = query as Record<string, string | undefined>;

  if (status && status !== "all") where.status = { in: status.split(",") };
  if (stage && stage !== "all") where.stage = { in: stage.split(",") };
  if (destination) where.destination = containsText(destination);
  if (owner) where.ownerName = containsText(owner);
  if (source) where.source = { in: source.split(",") };
  if (tab && tab !== "all" && module.tabs.includes(tab)) where.tab = tab;
  if (from || to) {
    where.date = {
      ...(from ? { gte: from } : {}),
      ...(to ? { lte: to } : {}),
    };
  }
  if (ownerId) where.ownerId = ownerId;

  const freeText = search || q;
  if (freeText) {
    const match = containsText(freeText);
    where.OR = [
      { name: match },
      { reference: match },
      { destination: match },
      { email: match },
      { phone: match },
      { notes: match },
      { ownerName: match },
      { detail: match },
      // Custom field values live in the `extra` JSON column, and so does the
      // list of references a merged-away duplicate used to answer to. Searching
      // the raw column means typing an old reference ("LD-2401") still finds
      // the record that absorbed it, and a custom field is searchable at all.
      { extra: containsText(freeText) },
    ];
  }

  // "Unassigned" is an absence, not a name: a record nobody owns has a blank
  // ownerName, so it needs its own flag instead of an owner= lookup. Applied
  // last so it composes with the free-text OR above instead of replacing it.
  if (unassigned === "1" || unassigned === "true") where.ownerName = "";

  return applyBranchScope(where, auth ?? { roleKey: "company_admin", branchId: null }, branch);
}
