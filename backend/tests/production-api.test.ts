import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import type { Express } from "express";

/**
 * API + database regression tests for the production-gap work.
 *
 * These only run when TEST_DATABASE_URL points at a disposable, seeded
 * Postgres database. They create rows in that database (with unique names), so
 * never point them at a workspace anyone uses.
 *
 *   TEST_DATABASE_URL=postgresql://postgres@localhost:5432/traveldesk_test \
 *     npx vitest run tests/production-api.test.ts
 */

const testDatabaseUrl = process.env.TEST_DATABASE_URL ?? "";
const canRun =
  Boolean(testDatabaseUrl) && /@(localhost|127\.0\.0\.1)[:/]/.test(testDatabaseUrl);

const ownerEmail = process.env.TEST_OWNER_EMAIL ?? "owner@horizontravel.in";
const ownerPassword = process.env.TEST_OWNER_PASSWORD ?? "Traveldesk@123";
const run = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

describe.skipIf(!canRun)("production API regressions", () => {
  let app: Express;
  let prisma: typeof import("../src/lib/prisma").prisma;
  /*
   * The API signs people in with HttpOnly cookies — the login response never
   * echoes the token in its body, so an injected script cannot read a session.
   * The tests therefore share one cookie jar instead of a bearer header.
   *
   * Because the browser now rides a session cookie, every write is guarded by
   * double-submit CSRF: the token from `GET /auth/csrf` must be echoed in the
   * `x-csrf-token` header alongside the cookie the same call set.
   */
  let agent: ReturnType<typeof request.agent>;
  let csrfToken = "";
  let organizationId = "";
  let organizationSlug = "";

  const get = (path: string) => agent.get(`/api/v1${path}`);
  const post = (path: string, body: unknown = {}) =>
    agent
      .post(`/api/v1${path}`)
      .set("x-csrf-token", csrfToken)
      .send(body as object);
  const patch = (path: string, body: unknown = {}) =>
    agent
      .patch(`/api/v1${path}`)
      .set("x-csrf-token", csrfToken)
      .send(body as object);

  beforeAll(async () => {
    // Set this before importing anything that constructs the Prisma client or
    // reads validated env (`REQUIRE_EMAIL_VERIFICATION` must be on at import).
    process.env.DATABASE_URL = testDatabaseUrl;
    process.env.NODE_ENV = "test";
    process.env.REQUIRE_EMAIL_VERIFICATION = "true";
    process.env.JWT_ACCESS_SECRET =
      process.env.JWT_ACCESS_SECRET ?? "test-access-secret-000000000000000000";
    process.env.JWT_REFRESH_SECRET =
      process.env.JWT_REFRESH_SECRET ?? "test-refresh-secret-000000000000000000";
    process.env.SEED_ON_START = "false";

    const { createApp } = await import("../src/app");
    ({ prisma } = await import("../src/lib/prisma"));
    app = createApp();
    agent = request.agent(app);

    // Seeded owners are verified; make it explicit so an old seed cannot turn
    // every test into an email-verification failure.
    await prisma.user.updateMany({
      where: { email: ownerEmail.toLowerCase() },
      data: { emailVerified: true },
    });

    const login = await agent
      .post("/api/v1/auth/login")
      .send({ email: ownerEmail, password: ownerPassword });
    if (login.status !== 200) {
      throw new Error(`Seed the test database first: ${JSON.stringify(login.body)}`);
    }
    organizationId = login.body.data.membership.organizationId;

    // Issue the double-submit CSRF pair; supertest's agent keeps the cookie, we
    // keep the token to echo on every mutating request.
    const csrf = await agent.get("/api/v1/auth/csrf");
    if (csrf.status !== 200) {
      throw new Error(`Could not fetch a CSRF token: ${JSON.stringify(csrf.body)}`);
    }
    csrfToken = csrf.body.data.csrfToken as string;

    const organization = await prisma.organization.findUnique({
      where: { id: organizationId },
      select: { slug: true },
    });
    organizationSlug = organization?.slug ?? "";
  }, 60_000);

  afterAll(async () => {
    await prisma?.$disconnect();
  }, 30_000);

  it("enforces an agent's credit line and releases it on cancellation", async () => {
    const created = await post("/workspace/agents/records", {
      name: `Regression Agent ${run}`,
      email: `agent-${run}@example.com`,
    });
    expect(created.status).toBe(201);
    const agentId = created.body.data.id as string;

    // Opening the agent creates the account row.
    expect((await get(`/agents/${agentId}`)).status).toBe(200);
    const terms = await patch(`/agents/${agentId}`, {
      creditLimit: 1000,
      kycStatus: "verified",
      status: "Active",
    });
    expect(terms.status).toBe(200);

    const over = await post("/workspace/bookings/records", {
      name: `Over limit ${run}`,
      amount: 2000,
      extra: { agentRecordId: agentId },
    });
    expect(over.status).toBe(400);
    expect(over.body.error.message).toMatch(/Credit limit reached/);

    const within = await post("/workspace/bookings/records", {
      name: `Within limit ${run}`,
      amount: 400,
      status: "Confirmed",
      extra: { agentRecordId: agentId },
    });
    expect(within.status).toBe(201);
    const bookingId = within.body.data.id as string;

    expect((await get(`/agents/${agentId}`)).body.data.account.creditUsed).toBe(400);

    const cancelled = await patch(`/workspace/bookings/records/${bookingId}`, {
      status: "Cancelled",
    });
    expect(cancelled.status).toBe(200);
    expect((await get(`/agents/${agentId}`)).body.data.account.creditUsed).toBe(0);
  });

  it("erases a customer's contact data and hides the record", async () => {
    const email = `erase-${run}@example.com`;
    const created = await post("/workspace/customers/records", {
      name: "Erase Me",
      email,
      phone: "+91 98190 01219",
      notes: "passport P1234567",
    });
    expect(created.status).toBe(201);
    const recordId = created.body.data.id as string;

    const erased = await post("/privacy/erasure", { email, reason: "regression test" });
    expect(erased.status).toBe(200);
    expect(erased.body.data.recordsErased).toBeGreaterThanOrEqual(1);

    expect((await get(`/workspace/customers/records/${recordId}`)).status).toBe(404);
    const row = await prisma.record.findUnique({ where: { id: recordId } });
    expect(row?.email).toBe("");
    expect(row?.phone).toBe("");
    expect(row?.notes).toBe("");
    expect(row?.deletedAt).toBeTruthy();

    const audit = await prisma.auditLog.findFirst({
      where: { organizationId, action: "Erased" },
      orderBy: { createdAt: "desc" },
    });
    expect(audit).toBeTruthy();
  });

  it("silently refuses honeypot leads and throttles duplicate submissions", async () => {
    const email = `lead-${run}@example.com`;

    const spam = await request(app)
      .post(`/api/v1/public/lead-form/${organizationSlug}`)
      .send({
        name: "Spam Bot",
        email,
        website: "http://spam.example",
        renderedAt: Date.now() - 5000,
      });
    expect(spam.status).toBe(200);
    expect(spam.body.data.reference).toBe("");
    expect(await prisma.record.count({ where: { organizationId, email } })).toBe(0);

    const normal = await request(app)
      .post(`/api/v1/public/lead-form/${organizationSlug}`)
      .send({ name: "Real Traveller", email, renderedAt: Date.now() - 5000 });
    expect(normal.status).toBe(201);
    const reference = normal.body.data.reference as string;
    expect(reference).toMatch(/^LD-/);

    const duplicate = await request(app)
      .post(`/api/v1/public/lead-form/${organizationSlug}`)
      .send({ name: "Real Traveller", email, renderedAt: Date.now() - 5000 });
    expect(duplicate.status).toBe(200);
    expect(duplicate.body.data.reference).toBe(reference);
    expect(await prisma.record.count({ where: { organizationId, email } })).toBe(1);
  });

  it("records attendance and returns it in the monthly view", async () => {
    const checkIn = await post("/attendance/check-in");
    expect(checkIn.status).toBe(200);
    expect(checkIn.body.data.checkIn).toBeTruthy();

    const checkOut = await post("/attendance/check-out");
    expect(checkOut.status).toBe(200);
    expect(checkOut.body.data.checkOut).toBeTruthy();

    const me = await get("/attendance/me");
    expect(me.status).toBe(200);
    expect(me.body.data.days.length).toBeGreaterThanOrEqual(1);
  });

  it("issues a credit note, blocks over-crediting and nets it in GST returns", async () => {
    const today = new Date().toISOString().slice(0, 10);
    const invoice = await post("/workspace/finance/records", {
      name: `GST customer ${run}`,
      amount: 11800,
      date: today,
      status: "Sent",
      extra: { gstRate: 18, placeOfSupply: "27" },
    });
    expect(invoice.status).toBe(201);
    const invoiceReference = invoice.body.data.reference as string;

    const note = await post("/credit-notes", {
      invoiceReference,
      customerName: `GST customer ${run}`,
      amount: 1180,
      gstRate: 18,
      reason: "Regression refund",
      issuedOn: today,
    });
    expect(note.status).toBe(201);
    expect(note.body.data.currency).toBe("INR");
    expect(note.body.data.reference).toMatch(/^CN-/);
    const noteId = note.body.data.id as string;
    const noteReference = note.body.data.reference as string;

    const over = await post("/credit-notes", {
      invoiceReference,
      amount: 50000,
      gstRate: 18,
      reason: "Too much",
      issuedOn: today,
    });
    expect(over.status).toBe(400);
    expect(over.body.error.message).toMatch(/is left on/);

    const gstr1 = await get(`/gst/gstr1?from=${today}&to=${today}`);
    expect(gstr1.status).toBe(200);
    const row = gstr1.body.data.creditNotes.find(
      (entry: { creditNoteNumber: string }) => entry.creditNoteNumber === noteReference,
    );
    expect(row).toMatchObject({ taxable: 1000, igst: 0, cgst: 90, sgst: 90, total: 1180 });

    const gstr3b = await get(`/gst/gstr3b?from=${today}&to=${today}`);
    expect(gstr3b.status).toBe(200);
    expect(gstr3b.body.data.creditNotes.count).toBeGreaterThanOrEqual(1);
    expect(gstr3b.body.data.creditNotes.tax).toBeGreaterThanOrEqual(180);

    const csv = await get(`/gst/gstr1?format=csv&from=${today}&to=${today}`);
    expect(csv.status).toBe(200);
    expect(csv.text).toContain("9B Credit note");
    expect(csv.text).toContain(noteReference);

    const applied = await post(`/credit-notes/${noteId}/apply`);
    expect(applied.status).toBe(200);
    expect(applied.body.data.status).toBe("applied");
  });

  it("blocks settlement of a variance until it is explicitly overridden", async () => {
    const supplierName = `Regression Supplier ${run}`;
    const matched = await post("/payables", {
      supplierName,
      amount: 1000,
      poAmount: 1000,
      receivedAmount: 1000,
      invoiceAmount: 1000,
      gstRate: 18,
    });
    expect(matched.status).toBe(201);
    const matchedId = matched.body.data.payable.id as string;

    const match = await post(`/payables/${matchedId}/match`);
    expect(match.status).toBe(200);
    expect(match.body.data.match.status).toBe("matched");
    expect((await post(`/payables/${matchedId}/payments`, { amount: 1000 })).status).toBe(201);

    const variance = await post("/payables", {
      supplierName,
      amount: 1000,
      poAmount: 1000,
      receivedAmount: 900,
      invoiceAmount: 1000,
      gstRate: 18,
    });
    expect(variance.status).toBe(201);
    const varianceId = variance.body.data.payable.id as string;
    const verdict = await post(`/payables/${varianceId}/match`);
    expect(verdict.body.data.match.status).toBe("variance");

    expect((await post(`/payables/${varianceId}/payments`, { amount: 1000 })).status).toBe(400);
    expect(
      (await post(`/payables/${varianceId}/payments`, { amount: 1000, overrideMatch: true })).status,
    ).toBe(201);
  });

  it("gates password login until the emailed token verifies the address", async () => {
    const email = `verify-${run}@example.com`;
    const password = `Zx9!${Math.random().toString(36).slice(2, 10)}Aa1`;

    const registered = await request(app).post("/api/v1/auth/register").send({
      organizationName: `Verify Org ${run}`,
      name: "Verify User",
      email,
      password,
    });
    expect(registered.status).toBe(201);
    const userId = registered.body.data.user.id as string;

    const denied = await request(app).post("/api/v1/auth/login").send({ email, password });
    expect(denied.status).toBe(403);
    expect(denied.body.error.code).toBe("email_not_verified");

    const resent = await request(app)
      .post("/api/v1/auth/resend-verification")
      .send({ email });
    expect(resent.status).toBe(200);

    const { signEmailVerifyToken } = await import("../src/lib/jwt");
    const verified = await request(app)
      .post("/api/v1/auth/verify-email")
      .send({ token: signEmailVerifyToken(userId) });
    expect(verified.status).toBe(200);

    const allowed = await request(app).post("/api/v1/auth/login").send({ email, password });
    expect(allowed.status).toBe(200);
    expect(allowed.body.data.emailVerified).toBe(true);
  });

  it("keeps the audit log append-only and has the trigram search indexes", async () => {
    const audit = await prisma.auditLog.findFirst({
      where: { organizationId },
      select: { id: true },
    });
    expect(audit).toBeTruthy();

    await expect(
      prisma.$executeRaw`UPDATE "AuditLog" SET label = 'tampered' WHERE id = ${audit!.id}`,
    ).rejects.toThrow(/append-only/i);
    await expect(
      prisma.$executeRaw`DELETE FROM "AuditLog" WHERE id = ${audit!.id}`,
    ).rejects.toThrow(/append-only/i);

    // Deleting an organisation must still cascade, otherwise the trigger would
    // make account deletion impossible.
    const temp = await prisma.organization.create({
      data: { name: `Cascade ${run}`, slug: `cascade-${run}` },
    });
    await prisma.auditLog.create({
      data: { organizationId: temp.id, action: "Created" },
    });
    await prisma.organization.delete({ where: { id: temp.id } });
    expect(
      await prisma.auditLog.count({ where: { organizationId: temp.id } }),
    ).toBe(0);

    const indexes = await prisma.$queryRaw<Array<{ indexname: string }>>`
      SELECT indexname FROM pg_indexes WHERE tablename = 'Record'
    `;
    const names = indexes.map((row) => row.indexname);
    expect(names).toEqual(
      expect.arrayContaining(["Record_name_idx", "Record_detail_idx", "Record_destination_idx"]),
    );

    const extensions = await prisma.$queryRaw<Array<{ extname: string }>>`
      SELECT extname FROM pg_extension WHERE extname = 'pg_trgm'
    `;
    expect(extensions).toHaveLength(1);
  });

  it("consolidates foreign currency into the base currency without inventing rates", async () => {
    const { convertToBase, rateFor } = await import("../src/lib/fx");
    const ctx = {
      baseCurrency: "INR",
      rates: { INR: 1, USD: 84, EUR: 91 },
    };
    expect(convertToBase(100, "USD", ctx)).toBe(8400);
    expect(convertToBase(100, "INR", ctx)).toBe(100);
    expect(convertToBase(100, "GBP", ctx)).toBeNull();
    expect(rateFor("EUR", ctx)).toBe(91);
    expect(rateFor("GBP", ctx)).toBeNull();
  });

  it("summarises a company's contacts, pipeline, revenue and ageing from the server", async () => {
    const name = `Summary Co ${run}`;
    const created = await post("/workspace/companies/records", { name });
    expect(created.status).toBe(201);
    const companyId = created.body.data.id as string;

    expect(
      (await post("/workspace/customers/records", {
        name: `Summary Contact ${run}`,
        extra: { companyId },
      })).status,
    ).toBe(201);

    // One open lead and one won lead: only the open one is pipeline.
    expect(
      (await post("/workspace/leads/records", {
        name: `Open lead ${run}`,
        status: "Contacted",
        extra: { companyId },
      })).status,
    ).toBe(201);
    expect(
      (await post("/workspace/leads/records", {
        name: `Won lead ${run}`,
        status: "Won",
        extra: { companyId },
      })).status,
    ).toBe(201);

    // One live booking and one cancelled: only the live one counts.
    expect(
      (await post("/workspace/bookings/records", {
        name: `Live booking ${run}`,
        status: "Confirmed",
        extra: { companyId },
      })).status,
    ).toBe(201);
    expect(
      (await post("/workspace/bookings/records", {
        name: `Cancelled booking ${run}`,
        status: "Cancelled",
        extra: { companyId },
      })).status,
    ).toBe(201);

    const dueDate = new Date(Date.now() - 40 * 86_400_000).toISOString().slice(0, 10);
    const invoice = await post("/workspace/finance/records", {
      name,
      amount: 1000,
      tab: "Invoices",
      status: "Sent",
      extra: { companyId, dueDate },
    });
    expect(invoice.status).toBe(201);
    const reference = invoice.body.data.reference as string;

    const before = await get("/workspace/company-summary");
    expect(before.status).toBe(200);
    expect(before.body.data.companies[companyId]).toMatchObject({
      contacts: 1,
      openLeads: 1,
      bookings: 1,
      revenue: 1000,
      outstanding: 1000,
    });
    expect(before.body.data.companies[companyId].invoices[0]).toMatchObject({
      invoiceNo: reference,
      amount: 1000,
      bucket: "31-60",
    });
    expect(before.body.data.aging["31-60"]).toBeGreaterThanOrEqual(1000);

    // Money arrives through the ledger: the ageing must follow the payment.
    const payment = await post("/payments", { module: "finance", reference, amount: 400 });
    expect(payment.status).toBeLessThan(300);

    const after = await get("/workspace/company-summary");
    expect(after.body.data.companies[companyId].outstanding).toBe(600);
    expect(after.body.data.companies[companyId].invoices[0].amount).toBe(600);
  });

  it("rejects a stale package save with 409 and returns the winning version", async () => {
    const collection = "/inventory/tourPackages";
    const read = await get(collection);
    expect(read.status).toBe(200);
    const startVersion = Number(read.headers["x-dataset-version"] ?? 0);

    const name = `Version guard ${run}`;
    const created = await agent
      .post(`/api/v1${collection}`)
      .set("x-csrf-token", csrfToken)
      .set("If-Match", String(startVersion))
      .send({ name, destination: "Manali", price: 1200 });
    expect(created.status).toBe(201);
    const afterCreate = Number(created.headers["x-dataset-version"]);
    expect(afterCreate).toBe(startVersion + 1);

    // A second tab still holding the old version must not overwrite the list.
    const stale = await agent
      .post(`/api/v1${collection}`)
      .set("x-csrf-token", csrfToken)
      .set("If-Match", String(startVersion))
      .send({ name: `${name} (stale)`, destination: "Goa", price: 900 });
    expect(stale.status).toBe(409);
    expect(stale.body.error.code).toBe("conflict");
    // The response carries the current version so the client can resync.
    expect(Number(stale.headers["x-dataset-version"])).toBe(afterCreate);

    const latest = await get(collection);
    expect(latest.body.data.some((row: { name?: string }) => row.name === `${name} (stale)`)).toBe(
      false,
    );

    const item = (created.body.data as { id?: string | number }).id;
    const removed = await agent
      .delete(`/api/v1${collection}/${item}`)
      .set("x-csrf-token", csrfToken)
      .set("If-Match", String(afterCreate));
    expect(removed.status).toBe(200);
    expect(Number(removed.headers["x-dataset-version"])).toBe(afterCreate + 1);
  });

  /**
   * Phase 7 acceptance: the money journey a travel agency actually runs, all
   * the way through — an enquiry becomes a quotation, the quotation becomes a
   * booking, the booking becomes an invoice, and money settles it.
   *
   * Each hand-off goes through POST /conversions so it is one atomic,
   * idempotent step: a double-clicked "Confirm booking" must not raise a
   * second booking or invoice, and a converted record must land on its own
   * module's workflow (never a legacy status no board shows).
   */
  it("carries an enquiry through quotation, booking, invoice and payment exactly once", async () => {
    // 1. An enquiry arrives.
    const lead = await post("/workspace/leads/records", {
      name: `Journey lead ${run}`,
      email: `journey-${run}@example.com`,
      destination: "Bali",
      amount: 50000,
      status: "New",
    });
    expect(lead.status).toBe(201);
    const leadId = lead.body.data.id as string;

    // 2. Lead → Quotation. The status is left to the server; it must be a real
    //    quotation stage, never a legacy status.
    const quoted = await post("/conversions", {
      type: "lead-to-quotation",
      sourceId: leadId,
      idempotencyKey: `journey-quote-${run}`,
      target: { amount: 50000, currency: "INR", pax: 2 },
    });
    expect(quoted.status).toBe(201);
    expect(quoted.body.data.alreadyProcessed).toBe(false);
    expect(quoted.body.data.relationKinds).toContain("quoted");
    expect(quoted.body.data.target.moduleId).toBe("quotations");
    expect(["Draft", "Sent", "Accepted", "Expired", "Declined"]).toContain(
      quoted.body.data.target.status,
    );
    // The lead records which quotation it produced.
    expect(quoted.body.data.source.extra.quotedQuotationId).toBe(quoted.body.data.target.id);
    const quotationId = quoted.body.data.target.id as string;

    // 3. Quotation → Booking. A converted booking must start on the booking
    //    workflow (e.g. "Pending"), not the quotation's "Draft", which no
    //    booking board column shows.
    const booked = await post("/conversions", {
      type: "quotation-to-booking",
      sourceId: quotationId,
      idempotencyKey: `journey-booking-${run}`,
      target: { amount: 50000, currency: "INR", pax: 2 },
    });
    expect(booked.status).toBe(201);
    expect(booked.body.data.target.moduleId).toBe("bookings");
    expect(["Pending", "On hold", "Confirmed", "Completed", "Cancelled"]).toContain(
      booked.body.data.target.status,
    );
    expect(booked.body.data.relationKinds).toContain("booked");
    // The quotation is accepted and points at the booking it became.
    expect(booked.body.data.source.status).toBe("Accepted");
    expect(booked.body.data.source.extra.convertedBookingId).toBe(booked.body.data.target.id);
    const bookingId = booked.body.data.target.id as string;

    // 4. Booking → Invoice.
    const invoiceKey = `journey-invoice-${run}`;
    const invoiced = await post("/conversions", {
      type: "booking-to-invoice",
      sourceId: bookingId,
      idempotencyKey: invoiceKey,
      target: { amount: 50000, currency: "INR" },
    });
    expect(invoiced.status).toBe(201);
    expect(invoiced.body.data.target.moduleId).toBe("finance");
    // Serialised per organisation prefix + financial year, e.g. "HT-INV-26-27-0003".
    expect(invoiced.body.data.target.reference).toMatch(/INV-\d{2}-\d{2}-\d{4}$/);
    expect(["Draft", "Sent", "Partially paid", "Paid", "Overdue"]).toContain(
      invoiced.body.data.target.status,
    );
    expect(invoiced.body.data.relationKinds).toContain("invoiced");
    // The invoice remembers the booking it came from.
    expect(invoiced.body.data.target.extra.bookingId).toBe(bookingId);
    const invoiceId = invoiced.body.data.target.id as string;
    const invoiceReference = invoiced.body.data.target.reference as string;

    // Replaying the same idempotency key returns the first result (200) and
    // must not create a second invoice for the same booking.
    const replay = await post("/conversions", {
      type: "booking-to-invoice",
      sourceId: bookingId,
      idempotencyKey: invoiceKey,
      target: { amount: 50000, currency: "INR" },
    });
    expect(replay.status).toBe(200);
    expect(replay.body.data.alreadyProcessed).toBe(true);
    expect(replay.body.data.target.id).toBe(invoiceId);
    expect(
      await prisma.record.count({
        where: {
          organizationId,
          moduleId: "finance",
          deletedAt: null,
          extra: { contains: `"bookingId":"${bookingId}"` },
        },
      }),
    ).toBe(1);

    // 5. Money arrives. The ledger must clear the invoice balance.
    const payment = await post("/payments", {
      module: "finance",
      reference: invoiceReference,
      amount: 30000,
      method: "Bank transfer",
    });
    expect(payment.status).toBe(201);

    const ledger = await get(
      `/payments?module=finance&reference=${encodeURIComponent(invoiceReference)}`,
    );
    expect(ledger.status).toBe(200);
    expect(ledger.body.data.totals).toMatchObject({
      received: 30000,
      net: 30000,
      balance: 20000,
    });
  });
});
