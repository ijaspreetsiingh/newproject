import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The companies screen's cross-module join.
 *
 * `buildCompanySummary` replaced four whole-module loads in the browser, so the
 * contract it has to keep is the one the screen used to compute by hand:
 *
 *  - a record belongs to a company by its stored `companyId`, or by name when
 *    the id is missing (imported and legacy rows often only carry the name);
 *  - closed leads and cancelled bookings are not pipeline;
 *  - money already received — through the payment ledger or an older
 *    `payments` array — is not outstanding;
 *  - ageing buckets follow the invoice's due date.
 *
 * The Prisma client is mocked so this runs in the normal unit suite, every time
 * CI runs `npm test`, without a database.
 */

type Row = Record<string, unknown>;

const tables: Record<string, Row[]> = {
  companies: [],
  customers: [],
  leads: [],
  bookings: [],
  finance: [],
};

vi.mock("../src/lib/prisma", () => ({
  containsText: (value: string) => ({ contains: value }),
  prisma: {
    record: {
      findMany: vi.fn(
        async ({ where }: { where: { moduleId: string } }) => tables[where.moduleId] ?? [],
      ),
    },
  },
}));

import { buildCompanySummary } from "../src/services/company-summary";

const auth = {
  organizationId: "org-1",
  roleKey: "company_admin",
  branchId: null,
  permissions: { modules: "*" as const, actions: "*" as const },
};

const daysAgo = (days: number): string =>
  new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);

const json = (value: unknown) => JSON.stringify(value);

function company(id: string, name: string): Row {
  return { id, name };
}

function customer(name: string, extra: Row, status = "Active"): Row {
  return {
    id: `cus-${name}`,
    reference: `CUS-${name}`,
    name,
    phone: "9876543210",
    email: `${name.toLowerCase()}@example.com`,
    source: "Website",
    status,
    notes: "",
    amount: 0,
    updatedAt: new Date("2026-01-02T03:04:05.000Z"),
    extra: json(extra),
  };
}

const lead = (status: string, extra: Row): Row => ({ status, extra: json(extra) });
const booking = (status: string, extra: Row): Row => ({ status, extra: json(extra) });

function invoice(options: {
  reference: string;
  amount: number;
  status?: string;
  tab?: string | null;
  extra?: Row;
}): Row {
  return {
    id: `inv-${options.reference}`,
    reference: options.reference,
    name: "Billed customer",
    tab: options.tab === undefined ? "Invoices" : options.tab,
    status: options.status ?? "Sent",
    amount: options.amount,
    extra: json(options.extra ?? {}),
  };
}

beforeEach(() => {
  for (const key of Object.keys(tables)) tables[key] = [];
  tables.companies = [company("com-1", "Acme Corp"), company("com-2", "Globex")];
});

describe("buildCompanySummary", () => {
  it("links records by companyId, falls back to the company name, and ignores strangers", async () => {
    tables.customers = [
      customer("By id", { companyId: "com-1" }),
      // Imported rows often carry only the name, in any casing.
      customer("By name", { companyName: "  acme corp " }),
      customer("stranger", {}),
    ];

    const summary = await buildCompanySummary(auth);

    expect(summary.companies["com-1"]?.contacts).toBe(2);
    expect(summary.companies["com-2"]?.contacts).toBe(0);
    expect(summary.companies["com-1"]?.contactList.map((row) => row.name)).toEqual([
      "By id",
      "By name",
    ]);
  });

  it("does not count closed leads or cancelled bookings as pipeline", async () => {
    tables.leads = [
      lead("New", { companyId: "com-1" }),
      lead("Contacted", { companyName: "Acme Corp" }),
      lead("Won", { companyId: "com-1" }),
      lead("Lost", { companyId: "com-1" }),
    ];
    tables.bookings = [
      booking("Confirmed", { companyId: "com-1" }),
      booking("Completed", { companyId: "com-1" }),
      booking("Cancelled", { companyId: "com-1" }),
      booking("Refunded", { companyId: "com-1" }),
    ];

    const summary = await buildCompanySummary(auth);

    expect(summary.companies["com-1"]?.openLeads).toBe(2);
    expect(summary.companies["com-1"]?.bookings).toBe(2);
  });

  it("follows the payment ledger so a paid invoice stops being outstanding", async () => {
    tables.finance = [
      // The ledger writes `received`/`balance` back after every payment.
      invoice({
        reference: "INV-1",
        amount: 1000,
        status: "Partially paid",
        extra: { companyId: "com-1", received: 400, balance: 600, dueDate: daysAgo(40) },
      }),
      invoice({
        reference: "INV-2",
        amount: 500,
        status: "Paid",
        extra: { companyId: "com-1", received: 500, balance: 0 },
      }),
      // Before the ledger, the invoice screen kept its own payments array.
      invoice({
        reference: "INV-3",
        amount: 900,
        extra: { companyId: "com-1", payments: [{ amount: 300 }, { amount: 100 }] },
      }),
      // No payment information at all: the whole invoice is due.
      invoice({ reference: "INV-4", amount: 250, extra: { companyId: "com-1" } }),
      // A cancelled invoice is neither revenue nor a receivable.
      invoice({
        reference: "INV-5",
        amount: 5000,
        status: "Cancelled",
        extra: { companyId: "com-1", balance: 5000 },
      }),
      // Not an invoice tab (an expense), so it never touches the numbers.
      invoice({ reference: "EXP-1", amount: 700, tab: "Expenses", extra: { companyId: "com-1" } }),
    ];

    const summary = await buildCompanySummary(auth);
    const entry = summary.companies["com-1"]!;

    expect(entry.outstanding).toBe(600 + 500 + 250);
    expect(entry.revenue).toBe(1000 + 500 + 900 + 250);
    expect(entry.invoices.map((row) => [row.invoiceNo, row.amount])).toEqual([
      ["INV-1", 600],
      ["INV-3", 500],
      ["INV-4", 250],
    ]);
  });

  it("buckets ageing by the invoice due date", async () => {
    tables.finance = [
      invoice({ reference: "INV-now", amount: 100, extra: { companyId: "com-1", dueDate: daysAgo(0) } }),
      invoice({ reference: "INV-10", amount: 200, extra: { companyId: "com-1", dueDate: daysAgo(10) } }),
      invoice({ reference: "INV-45", amount: 300, extra: { companyId: "com-1", dueDate: daysAgo(45) } }),
      invoice({ reference: "INV-90", amount: 400, extra: { companyId: "com-1", dueDate: daysAgo(90) } }),
    ];

    const summary = await buildCompanySummary(auth);
    const entry = summary.companies["com-1"]!;
    const buckets = Object.fromEntries(entry.invoices.map((row) => [row.invoiceNo, row.bucket]));

    expect(buckets).toEqual({
      "INV-now": "Current",
      "INV-10": "1-30",
      "INV-45": "31-60",
      "INV-90": "60+",
    });
    expect(summary.aging).toEqual({ Current: 100, "1-30": 200, "31-60": 300, "60+": 400 });
  });

  it("leaves out modules the role cannot read instead of failing the screen", async () => {
    tables.customers = [customer("Visible", { companyId: "com-1" })];
    tables.finance = [invoice({ reference: "INV-1", amount: 1000, extra: { companyId: "com-1" } })];

    const summary = await buildCompanySummary({
      ...auth,
      permissions: { modules: ["companies", "customers"], actions: "*" },
    });

    expect(summary.companies["com-1"]?.contacts).toBe(1);
    expect(summary.companies["com-1"]?.revenue).toBe(0);
    expect(summary.companies["com-1"]?.outstanding).toBe(0);
    expect(summary.companies["com-1"]?.invoices).toEqual([]);
  });
});
