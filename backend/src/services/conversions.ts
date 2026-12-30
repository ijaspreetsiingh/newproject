import type { Prisma } from "@prisma/client";
import { isSqlite, prisma } from "../lib/prisma";
import type { Tx } from "../lib/prisma";
import { BadRequestError, ConflictError, NotFoundError } from "../lib/errors";
import { parseJson, stringifyJson } from "../lib/utils";
import { MODULES, type ModuleDef } from "../domain/modules";
import { assertValidStatus, statusOf } from "../domain/record-status";
import { statusesFor } from "./module-statuses";
import {
  invoiceNumberPrefixInTx,
  nextInvoiceNumberInTx,
  nextReferenceInTx,
  resolveOwnerBranch,
  toRecordDto,
  type RecordDto,
} from "./records";
import { assertAgentCredit, chargeAgentCredit } from "./agent-credit";
import { reserveDepartureCapacity } from "./departure-capacity";
import { recordAudit } from "./audit";
import { addDaysToIsoDate, readInvoiceSettings } from "./org-settings";

/**
 * Transactional, idempotent Lead → Quote → Booking → Invoice conversions.
 *
 * The frontend used to create the target record, its relation rows and the
 * source update as separate HTTP calls. A timeout between them left a booking
 * with no link, a quotation still marked "Draft", or a duplicate invoice on
 * double-click. Everything below runs inside one database transaction and is
 * deduplicated by an `IdempotencyKey` row created in that same transaction.
 */

export type ConversionType =
  | "lead-to-customer"
  | "lead-to-quotation"
  | "itinerary-to-quotation"
  | "quotation-to-booking"
  | "booking-to-invoice";

export type ConversionTargetInput = {
  name?: string;
  reference?: string;
  detail?: string;
  destination?: string;
  owner?: string;
  branch?: string;
  date?: string;
  amount?: number;
  currency?: string;
  status?: string;
  stage?: "Hot" | "Warm" | "Cold" | null;
  pax?: number | null;
  email?: string;
  phone?: string;
  source?: string;
  notes?: string;
  tab?: string;
  extra?: Record<string, unknown>;
  meta?: Record<string, unknown>;
};

export type ConversionResult = {
  type: ConversionType;
  source: RecordDto;
  target: RecordDto;
  relationKinds: string[];
  alreadyProcessed: boolean;
};

const SOURCE_MODULE: Record<ConversionType, string> = {
  "lead-to-customer": "leads",
  "lead-to-quotation": "leads",
  "itinerary-to-quotation": "itineraries",
  "quotation-to-booking": "quotations",
  "booking-to-invoice": "bookings",
};

function moduleById(id: string): ModuleDef {
  const module = MODULES.find((entry) => entry.id === id);
  if (!module) throw new BadRequestError(`Unknown module: ${id}`);
  return module;
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "P2002"
  );
}

async function lockOrganization(
  tx: Tx,
  organizationId: string,
): Promise<void> {
  if (isSqlite) return;
  await tx.$queryRaw`SELECT id FROM "Organization" WHERE id = ${organizationId} FOR UPDATE`;
}

/** Creates the target record with the same defaults as the workspace endpoint. */
async function createTargetRecord(
  tx: Tx,
  organizationId: string,
  module: ModuleDef,
  input: ConversionTargetInput,
  actor: { userId: string; userName: string },
) {
  assertValidStatus(module, input.status, await statusesFor(organizationId, module.id));
  const { ownerId, ownerName, branchId, branchName } = await resolveOwnerBranch(
    organizationId,
    input.owner,
    input.branch,
    tx,
  );
  let extra = { ...(input.extra ?? {}) };
  let currency = input.currency ?? "";
  const createdAt = new Date();
  const recordDate = input.date || createdAt.toISOString().slice(0, 10);
  if (module.id === "finance") {
    const organization = await tx.organization.findUnique({
      where: { id: organizationId },
      select: { settings: true },
    });
    const invoiceSettings = readInvoiceSettings(organization?.settings);
    if (!currency && invoiceSettings.currency) currency = invoiceSettings.currency;
    if (invoiceSettings.dueDays !== undefined && !extra["dueISO"]) {
      const due = addDaysToIsoDate(recordDate, invoiceSettings.dueDays);
      if (due) extra = { ...extra, dueISO: due };
    }
  }
  const extraJson = stringifyJson(extra);
  if (module.id === "bookings") {
    await assertAgentCredit(organizationId, extraJson, input.amount ?? 0, tx);
  }

  const invoicePrefix =
    module.id === "finance" ? await invoiceNumberPrefixInTx(tx, organizationId) : "";
  const reference = input.reference
    ? input.reference
    : module.id === "finance"
      ? await nextInvoiceNumberInTx(tx, organizationId, recordDate, invoicePrefix)
      : await nextReferenceInTx(tx, organizationId, module);

  const record = await tx.record.create({
    data: {
      organizationId,
      moduleId: module.id,
      tab: input.tab ?? module.tabs[0] ?? null,
      reference,
      name: input.name ?? "Converted record",
      detail: input.detail ?? "",
      destination: input.destination ?? "",
      ownerId,
      ownerName,
      branchId,
      branchName,
      date: recordDate,
      amount: input.amount ?? 0,
      currency,
      status: statusOf(module.id, input.status),
      stage: input.stage ?? null,
      pax: input.pax ?? null,
      email: input.email ?? "",
      phone: input.phone ?? "",
      source: input.source ?? (module.id === "leads" ? "Manual" : "Website"),
      notes: input.notes ?? "",
      extra: extraJson,
      meta: stringifyJson(input.meta ?? {}),
      createdById: actor.userId,
    },
  });

  /* The normal create endpoint enforces seat inventory and agent credit for
   * bookings. A conversion is still a booking, so it must enforce the same
   * controls — inside this transaction, so a later failure releases both. */
  if (module.id === "bookings") {
    await reserveDepartureCapacity(organizationId, extraJson, 1, tx);
    if ((input.amount ?? 0) > 0) {
      const charged = await chargeAgentCredit(organizationId, extraJson, input.amount ?? 0, tx);
      if (charged.accountId && !charged.charged) {
        throw new BadRequestError(
          "The agent's credit limit was reached by another booking — this conversion was not saved",
        );
      }
    }
  }

  return record;
}

async function link(
  tx: Tx,
  organizationId: string,
  fromId: string | null | undefined,
  toId: string | null | undefined,
  kind: string,
): Promise<boolean> {
  if (!fromId || !toId || fromId === toId) return false;
  await tx.recordRelation.upsert({
    where: { fromId_toId_kind: { fromId, toId, kind } },
    create: { organizationId, fromId, toId, kind },
    update: {},
  });
  return true;
}

async function patchSource(
  tx: Tx,
  organizationId: string,
  source: { id: string; moduleId: string; extra: string },
  patch: { status?: string; extra?: Record<string, unknown> },
  actor: { userId: string; userName: string },
) {
  if (patch.status) {
    const module = moduleById(source.moduleId);
    assertValidStatus(module, patch.status, await statusesFor(organizationId, module.id));
  }
  const previous = parseJson<Record<string, unknown>>(source.extra, {});
  return tx.record.update({
    where: { id: source.id },
    data: {
      ...(patch.status ? { status: patch.status } : {}),
      extra: stringifyJson({ ...previous, ...(patch.extra ?? {}) }),
      updatedById: actor.userId,
    },
  });
}

async function existingTarget(
  tx: Tx,
  organizationId: string,
  moduleId: string,
  id: string | null | undefined,
) {
  if (!id) return null;
  return tx.record.findFirst({
    where: { id, organizationId, moduleId, deletedAt: null },
  });
}

async function findInvoiceForBooking(
  tx: Tx,
  organizationId: string,
  bookingId: string,
) {
  return tx.record.findFirst({
    where: {
      organizationId,
      moduleId: "finance",
      deletedAt: null,
      extra: { contains: `"bookingId":"${bookingId}"` },
    },
  });
}

function defaultExtra(source: {
  reference: string;
  name: string;
  email: string;
  phone: string;
}): Record<string, unknown> {
  return {
    country: "India",
    tags: [],
    preferred: "WhatsApp",
    birthday: "",
    anniversary: "",
    lastContact: new Date().toISOString().slice(0, 10),
    leads: 1,
    bookings: 0,
    gstin: "",
    sourceLeadReference: source.reference,
  };
}

async function performConversion(
  tx: Tx,
  organizationId: string,
  type: ConversionType,
  sourceId: string,
  targetInput: ConversionTargetInput | undefined,
  actor: { userId: string; userName: string },
): Promise<ConversionResult> {
  await lockOrganization(tx, organizationId);

  const source = await tx.record.findFirst({
    where: { id: sourceId, organizationId, deletedAt: null },
  });
  if (!source) throw new NotFoundError("Source record");
  const expectedModule = SOURCE_MODULE[type];
  if (source.moduleId !== expectedModule) {
    throw new BadRequestError(
      `This conversion expects a ${expectedModule} record, but the selected record is a ${source.moduleId} record`,
    );
  }

  const sourceExtra = parseJson<Record<string, unknown>>(source.extra, {});
  const moduleFor = (id: string) => moduleById(id);
  const relationKinds: string[] = [];

  /* ── Lead → Customer ─────────────────────────────────────────────────── */
  if (type === "lead-to-customer") {
    const email = source.email.trim();
    const phone = source.phone.trim();
    const existing = email || phone
      ? await tx.record.findFirst({
          where: {
            organizationId,
            moduleId: "customers",
            deletedAt: null,
            OR: [
              ...(email ? [{ email: { equals: email, mode: "insensitive" as const } }] : []),
              ...(phone ? [{ phone }] : []),
            ],
          },
        })
      : null;

    let customer = existing;
    let alreadyProcessed = Boolean(existing);
    if (!customer) {
      const fallback = defaultExtra(source);
      customer = await createTargetRecord(
        tx,
        organizationId,
        moduleFor("customers"),
        {
          name: targetInput?.name ?? source.name,
          phone: targetInput?.phone ?? source.phone,
          email: targetInput?.email ?? source.email,
          source: targetInput?.source ?? source.source,
          status: targetInput?.status ?? "Prospect",
          notes: targetInput?.notes ?? `Auto-converted from Lead ${source.reference}`,
          amount: targetInput?.amount ?? source.amount,
          extra: {
            ...fallback,
            ...(targetInput?.extra ?? {}),
            leadReference: source.reference,
            leadRecordId: source.id,
          },
          meta: targetInput?.meta,
        },
        actor,
      );
      await recordAudit({
        organizationId,
        action: "Created",
        moduleId: "customers",
        recordId: customer.id,
        label: `${customer.reference} · ${customer.name}`,
        actorId: actor.userId,
        actorName: actor.userName,
        tx,
      });
    } else {
      alreadyProcessed = true;
    }

    if (await link(tx, organizationId, source.id, customer.id, "related")) {
      relationKinds.push("related");
    }
    const updatedSource = await patchSource(
      tx,
      organizationId,
      source,
      {
        extra: {
          convertedCustomerId: customer.id,
          convertedCustomerReference: customer.reference,
          customerConvertedAt: new Date().toISOString(),
        },
      },
      actor,
    );
    await recordAudit({
      organizationId,
      action: "Updated",
      moduleId: "leads",
      recordId: source.id,
      label: `${source.reference} → customer ${customer.reference}`,
      meta: { conversion: type, targetId: customer.id },
      actorId: actor.userId,
      actorName: actor.userName,
      tx,
    });
    return {
      type,
      source: toRecordDto(updatedSource),
      target: toRecordDto(customer),
      relationKinds,
      alreadyProcessed,
    };
  }

  /* ── Itinerary → Quotation ───────────────────────────────────────────── */
  if (type === "itinerary-to-quotation") {
    const existing = await existingTarget(tx, organizationId, "quotations", String(sourceExtra["convertedQuotationId"] ?? ""));
    if (existing) {
      if (await link(tx, organizationId, source.id, existing.id, "related")) relationKinds.push("related");
      const leadId = String(sourceExtra["sourceLeadId"] ?? "");
      if (await link(tx, organizationId, leadId, existing.id, "quoted")) relationKinds.push("quoted");
      const updatedSource = await patchSource(
        tx,
        organizationId,
        source,
        { extra: { convertedQuotationId: existing.id, convertedQuotationReference: existing.reference } },
        actor,
      );
      return { type, source: toRecordDto(updatedSource), target: toRecordDto(existing), relationKinds, alreadyProcessed: true };
    }

    const leadId = String(sourceExtra["sourceLeadId"] ?? "");
    const quote = await createTargetRecord(
      tx,
      organizationId,
      moduleFor("quotations"),
      {
        name: targetInput?.name ?? source.name,
        detail: targetInput?.detail ?? (source.detail || source.name),
        destination: targetInput?.destination ?? source.destination,
        owner: targetInput?.owner ?? source.ownerName,
        date: targetInput?.date ?? new Date().toISOString().slice(0, 10),
        amount: targetInput?.amount ?? source.amount,
        currency: targetInput?.currency ?? "INR",
        status: targetInput?.status ?? "Draft",
        pax: targetInput?.pax ?? source.pax,
        email: targetInput?.email ?? source.email,
        phone: targetInput?.phone ?? source.phone,
        notes: targetInput?.notes ?? "",
        extra: {
          ...(targetInput?.extra ?? {}),
          sourceItineraryId: source.id,
          sourceItineraryRef: source.reference,
          sourceLeadId: leadId,
        },
        meta: targetInput?.meta,
      },
      actor,
    );

    if (await link(tx, organizationId, leadId, quote.id, "quoted")) relationKinds.push("quoted");
    if (await link(tx, organizationId, source.id, quote.id, "related")) relationKinds.push("related");

    const updatedSource = await patchSource(
      tx,
      organizationId,
      source,
      {
        extra: {
          convertedQuotationId: quote.id,
          convertedQuotationReference: quote.reference,
        },
      },
      actor,
    );
    await recordAudit({
      organizationId,
      action: "Created",
      moduleId: "quotations",
      recordId: quote.id,
      label: `${quote.reference} · ${quote.name}`,
      meta: { conversion: type, sourceId: source.id },
      actorId: actor.userId,
      actorName: actor.userName,
      tx,
    });
    return {
      type,
      source: toRecordDto(updatedSource),
      target: toRecordDto(quote),
      relationKinds,
      alreadyProcessed: false,
    };
  }

  /* ── Lead → Quotation ────────────────────────────────────────────────── */
  if (type === "lead-to-quotation") {
    const existing = await existingTarget(tx, organizationId, "quotations", String(sourceExtra["quotedQuotationId"] ?? ""));
    if (existing) {
      if (await link(tx, organizationId, source.id, existing.id, "quoted")) relationKinds.push("quoted");
      const updatedSource = await patchSource(
        tx,
        organizationId,
        source,
        { extra: { quotedQuotationId: existing.id, quotedReference: existing.reference } },
        actor,
      );
      return { type, source: toRecordDto(updatedSource), target: toRecordDto(existing), relationKinds, alreadyProcessed: true };
    }

    const quote = await createTargetRecord(
      tx,
      organizationId,
      moduleFor("quotations"),
      {
        name: targetInput?.name ?? source.name,
        detail: targetInput?.detail ?? (source.detail || source.name),
        destination: targetInput?.destination ?? source.destination,
        owner: targetInput?.owner ?? source.ownerName,
        date: targetInput?.date ?? new Date().toISOString().slice(0, 10),
        amount: targetInput?.amount ?? source.amount,
        currency: targetInput?.currency ?? "INR",
        status: targetInput?.status ?? "Draft",
        pax: targetInput?.pax ?? source.pax,
        email: targetInput?.email ?? source.email,
        phone: targetInput?.phone ?? source.phone,
        notes: targetInput?.notes ?? "",
        extra: {
          ...(targetInput?.extra ?? {}),
          sourceLeadId: source.id,
          leadReference: source.reference,
        },
        meta: targetInput?.meta,
      },
      actor,
    );

    if (await link(tx, organizationId, source.id, quote.id, "quoted")) relationKinds.push("quoted");
    const updatedSource = await patchSource(
      tx,
      organizationId,
      source,
      { extra: { quotedQuotationId: quote.id, quotedReference: quote.reference } },
      actor,
    );
    await recordAudit({
      organizationId,
      action: "Created",
      moduleId: "quotations",
      recordId: quote.id,
      label: `${quote.reference} · ${quote.name}`,
      meta: { conversion: type, sourceId: source.id },
      actorId: actor.userId,
      actorName: actor.userName,
      tx,
    });
    return {
      type,
      source: toRecordDto(updatedSource),
      target: toRecordDto(quote),
      relationKinds,
      alreadyProcessed: false,
    };
  }

  /* ── Quotation → Booking ─────────────────────────────────────────────── */
  if (type === "quotation-to-booking") {
    const existing = await existingTarget(tx, organizationId, "bookings", String(sourceExtra["convertedBookingId"] ?? ""));
    if (existing) {
      if (await link(tx, organizationId, source.id, existing.id, "booked")) relationKinds.push("booked");
      const leadId = String(sourceExtra["sourceLeadId"] ?? "");
      if (await link(tx, organizationId, leadId, existing.id, "booked")) relationKinds.push("booked");
      const updatedSource = await patchSource(
        tx,
        organizationId,
        source,
        {
          status: source.status === "Accepted" ? undefined : "Accepted",
          extra: { convertedTo: existing.reference || existing.name, convertedBookingId: existing.id },
        },
        actor,
      );
      return { type, source: toRecordDto(updatedSource), target: toRecordDto(existing), relationKinds, alreadyProcessed: true };
    }

    const leadId = String(sourceExtra["sourceLeadId"] ?? "");
    const booking = await createTargetRecord(
      tx,
      organizationId,
      moduleFor("bookings"),
      {
        name: targetInput?.name ?? source.name,
        detail: targetInput?.detail ?? (source.detail || source.name),
        destination: targetInput?.destination ?? source.destination,
        owner: targetInput?.owner ?? source.ownerName,
        date: targetInput?.date ?? new Date().toISOString().slice(0, 10),
        amount: targetInput?.amount ?? source.amount,
        currency: targetInput?.currency ?? "INR",
        // A converted booking starts on the booking workflow's first stage, not
        // the quotation's "Draft" — that is a legacy status no booking board
        // column shows, so the new booking would be invisible until edited.
        status: targetInput?.status ?? moduleFor("bookings").statuses[0],
        pax: targetInput?.pax ?? source.pax,
        email: targetInput?.email ?? source.email,
        phone: targetInput?.phone ?? source.phone,
        notes: targetInput?.notes ?? source.notes,
        extra: {
          ...(targetInput?.extra ?? {}),
          sourceQuotationId: source.id,
          sourceLeadId: leadId,
          sourceItineraryId: String(sourceExtra["sourceItineraryId"] ?? ""),
          sourcePackageId: String(sourceExtra["sourcePackageId"] ?? ""),
          quotationNumber: source.reference,
          bookingStage: "Needs travel dates and supplier confirmation",
        },
        meta: targetInput?.meta,
      },
      actor,
    );

    if (await link(tx, organizationId, source.id, booking.id, "booked")) relationKinds.push("booked");
    if (await link(tx, organizationId, leadId, booking.id, "booked")) relationKinds.push("booked");

    const updatedSource = await patchSource(
      tx,
      organizationId,
      source,
      {
        status: "Accepted",
        extra: {
          convertedTo: booking.reference || booking.name,
          convertedBookingId: booking.id,
        },
      },
      actor,
    );
    await recordAudit({
      organizationId,
      action: "Created",
      moduleId: "bookings",
      recordId: booking.id,
      label: `${booking.reference} · ${booking.name}`,
      meta: { conversion: type, sourceId: source.id },
      actorId: actor.userId,
      actorName: actor.userName,
      tx,
    });
    return {
      type,
      source: toRecordDto(updatedSource),
      target: toRecordDto(booking),
      relationKinds,
      alreadyProcessed: false,
    };
  }

  /* ── Booking → Invoice ───────────────────────────────────────────────── */
  const storedInvoiceId = String(sourceExtra["convertedInvoiceId"] ?? "");
  const existing =
    (await existingTarget(tx, organizationId, "finance", storedInvoiceId)) ??
    (await findInvoiceForBooking(tx, organizationId, source.id));
  if (existing) {
    if (await link(tx, organizationId, source.id, existing.id, "invoiced")) relationKinds.push("invoiced");
    const updatedSource = await patchSource(
      tx,
      organizationId,
      source,
      {
        extra: {
          convertedInvoiceId: existing.id,
          convertedInvoiceReference: existing.reference,
        },
      },
      actor,
    );
    return { type, source: toRecordDto(updatedSource), target: toRecordDto(existing), relationKinds, alreadyProcessed: true };
  }

  const bookingExtra = sourceExtra;
  const paid = Number(targetInput?.extra?.["receivedAmount"] ?? bookingExtra["paid"] ?? 0);
  const amount = targetInput?.amount ?? source.amount;
  const invoice = await createTargetRecord(
    tx,
    organizationId,
    moduleFor("finance"),
    {
      name: targetInput?.name ?? source.name,
      detail: targetInput?.detail ?? (source.detail || source.name),
      destination: targetInput?.destination ?? source.destination,
      owner: targetInput?.owner ?? source.ownerName,
      date: targetInput?.date ?? new Date().toISOString().slice(0, 10),
      amount,
      currency: targetInput?.currency ?? source.currency ?? "INR",
      // Same rule as the booking hand-off: start the invoice on the finance
      // workflow's first stage ("Draft") rather than a legacy status the
      // finance board cannot place in a column.
      status: targetInput?.status ?? moduleFor("finance").statuses[0],
      tab: targetInput?.tab ?? "Invoices",
      pax: targetInput?.pax ?? source.pax,
      email: targetInput?.email ?? source.email,
      phone: targetInput?.phone ?? source.phone,
      notes: targetInput?.notes ?? "",
      extra: {
        ...(targetInput?.extra ?? {}),
        bookingId: source.id,
        bookingReference: source.reference,
        receivedAmount: Number.isFinite(paid) ? paid : 0,
        items:
          targetInput?.extra?.["items"] ??
          [
            {
              description: source.detail || source.name,
              quantity: 1,
              rate: amount,
              amount,
            },
          ],
      },
      meta: targetInput?.meta,
    },
    actor,
  );

  if (await link(tx, organizationId, source.id, invoice.id, "invoiced")) relationKinds.push("invoiced");

  const existingDocs = Array.isArray(bookingExtra["documents"])
    ? (bookingExtra["documents"] as Array<Record<string, unknown>>)
    : [];
  const nextDocId = Math.max(0, ...existingDocs.map((doc) => Number(doc["id"]) || 0)) + 1;
  const documents = existingDocs.some(
    (doc) => String(doc["reference"] ?? "") === invoice.reference,
  )
    ? existingDocs
    : [
        ...existingDocs,
        {
          id: nextDocId,
          name: `Invoice — ${invoice.reference}`,
          kind: "Invoice",
          at: new Date().toLocaleDateString("en-IN"),
          reference: invoice.reference,
        },
      ];

  const updatedSource = await patchSource(
    tx,
    organizationId,
    source,
    {
      extra: {
        documents,
        convertedInvoiceId: invoice.id,
        convertedInvoiceReference: invoice.reference,
      },
    },
    actor,
  );
  await recordAudit({
    organizationId,
    action: "Created",
    moduleId: "finance",
    recordId: invoice.id,
    label: `${invoice.reference} · ${invoice.name}`,
    meta: { conversion: type, sourceId: source.id },
    actorId: actor.userId,
    actorName: actor.userName,
    tx,
  });
  return {
    type,
    source: toRecordDto(updatedSource),
    target: toRecordDto(invoice),
    relationKinds,
    alreadyProcessed: false,
  };
}

export async function runConversion(input: {
  organizationId: string;
  userId: string;
  userName: string;
  type: ConversionType;
  sourceId: string;
  idempotencyKey: string;
  target?: ConversionTargetInput;
}): Promise<ConversionResult> {
  const { organizationId, idempotencyKey } = input;
  const where = { organizationId_key: { organizationId, key: idempotencyKey } };

  const prior = await prisma.idempotencyKey.findUnique({ where });
  if (prior) {
    if (prior.operation !== input.type) {
      throw new ConflictError(
        "This idempotency key was already used for a different conversion",
      );
    }
    if (prior.status === "completed") {
      const stored = parseJson<ConversionResult>(prior.response, {} as ConversionResult);
      return { ...stored, alreadyProcessed: true };
    }
    throw new ConflictError("This conversion is already being processed");
  }

  try {
    return await prisma.$transaction(
      async (tx) => {
        await tx.idempotencyKey.create({
          data: {
            organizationId,
            key: idempotencyKey,
            operation: input.type,
            status: "pending",
          },
        });

        const result = await performConversion(
          tx,
          organizationId,
          input.type,
          input.sourceId,
          input.target,
          { userId: input.userId, userName: input.userName },
        );

        await tx.idempotencyKey.update({
          where,
          data: { status: "completed", response: stringifyJson(result) },
        });
        return result;
      },
      { timeout: 20_000 },
    );
  } catch (error) {
    if (isUniqueViolation(error)) {
      const stored = await prisma.idempotencyKey.findUnique({ where });
      if (stored?.operation === input.type && stored.status === "completed") {
        const result = parseJson<ConversionResult>(stored.response, {} as ConversionResult);
        return { ...result, alreadyProcessed: true };
      }
      if (stored) throw new ConflictError("This conversion is already being processed");
    }
    throw error;
  }
}

