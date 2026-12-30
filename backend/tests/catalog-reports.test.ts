import { describe, expect, it, vi } from "vitest";

/**
 * Pins the catalogue builders that replace the old "planned" empty states:
 * call log reports, profit & loss, and the lead traveller/flight/bill reports.
 * Each must read the real tenant tables and never fall back to another report.
 */

const lead = {
  id: "lead1",
  organizationId: "org1",
  moduleId: "leads",
  reference: "LD-001",
  name: "Priya Mehta",
  destination: "Bali",
  pax: 2,
  amount: 80000,
  status: "Won",
  date: "2026-12-10",
  extra: JSON.stringify({
    travellers: [{ name: "Priya", age: "34", passport: "P123" }],
    flight: true,
    visa: true,
  }),
};

vi.mock("../src/lib/prisma", () => ({
  prisma: {
    callLog: {
      findMany: async () => [
        { outcome: "Connected", ownerName: "Ravi", contactName: "A", contactPhone: "", direction: "Outbound", durationMinutes: 10, calledAt: new Date("2026-12-01T10:00:00Z") },
        { outcome: "Connected", ownerName: "Ravi", contactName: "B", contactPhone: "", direction: "Outbound", durationMinutes: 5, calledAt: new Date("2026-12-02T10:00:00Z") },
        { outcome: "Converted", ownerName: "Neha", contactName: "C", contactPhone: "", direction: "Inbound", durationMinutes: 20, calledAt: new Date("2026-12-03T10:00:00Z") },
      ],
    },
    record: {
      findMany: async (args: { where?: { moduleId?: string } }) => {
        const moduleId = args.where?.moduleId;
        if (moduleId === "leads") return [lead];
        if (moduleId === "quotations") return [{ id: "q1" }];
        if (moduleId === "bookings") return [{ id: "b1" }];
        if (moduleId === "finance") {
          return [
            { id: "i1", reference: "INV-1", amount: 118000, status: "Sent", date: "2026-12-15", extra: JSON.stringify({ gst: 18 }) },
          ];
        }
        return [];
      },
    },
    payable: {
      findMany: async () => [
        { amount: 59000, gstRate: 18, dueDate: new Date("2026-12-20T00:00:00Z"), createdAt: new Date("2026-12-05T00:00:00Z") },
      ],
    },
    expense: {
      findMany: async () => [
        { amount: 10000, gstRate: 0, spentOn: new Date("2026-12-21T00:00:00Z"), createdAt: new Date("2026-12-21T00:00:00Z") },
      ],
    },
    recordRelation: {
      findMany: async () => [
        { fromId: "lead1", toId: "q1", kind: "quoted" },
        { fromId: "q1", toId: "b1", kind: "booked" },
        { fromId: "b1", toId: "i1", kind: "invoiced" },
      ],
    },
    payment: {
      findMany: async () => [
        { reference: "INV-1", recordReference: "INV-1", amount: 50000 },
      ],
    },
  },
}));

const { buildCatalogReport } = await import("../src/services/catalog-reports");

describe("catalog report builders", () => {
  it("groups the call log by outcome for calls-report", async () => {
    const data = await buildCatalogReport("org1", "calls-by-outcome", {});
    expect(data?.rows).toEqual([
      { outcome: "Connected", calls: 2 },
      { outcome: "Converted", calls: 1 },
    ]);
  });

  it("returns the latest call rows for call-history", async () => {
    const data = await buildCatalogReport("org1", "call-history-data", {});
    expect(data?.rows).toHaveLength(3);
    expect(data?.rows?.[0]).toMatchObject({ owner: "Ravi", outcome: "Connected", durationMinutes: 10 });
  });

  it("groups calls per user with conversions and minutes", async () => {
    const data = await buildCatalogReport("org1", "user-calls-data", {});
    expect(data?.rows).toEqual([
      { owner: "Ravi", calls: 2, converted: 0, minutes: 15 },
      { owner: "Neha", calls: 1, converted: 1, minutes: 20 },
    ]);
  });

  it("computes monthly profit and loss from invoices, payables and expenses", async () => {
    const data = await buildCatalogReport("org1", "profit-loss-data", {});
    // 118000 with 18% GST → 100000 net revenue; 59000 → 50000 cost; 10000 expense.
    expect(data?.rows).toEqual([
      { month: "2026-12", revenue: 100000, cost: 50000, expenses: 10000, profit: 40000, margin: 40 },
    ]);
  });

  it("lists travellers saved on leads", async () => {
    const data = await buildCatalogReport("org1", "lead-traveller-data", {});
    expect(data?.rows).toEqual([
      { lead: "Priya Mehta", traveller: "Priya", age: "34", passport: "P123", visa: "Required" },
    ]);
  });

  it("lists leads that asked for a flight", async () => {
    const data = await buildCatalogReport("org1", "lead-flight-data", {});
    expect(data?.rows).toEqual([
      { lead: "Priya Mehta", route: "Bali", airline: "", cabin: "", pax: 2, fare: 80000 },
    ]);
  });

  it("shows the invoice and payment balance for each billed lead", async () => {
    const data = await buildCatalogReport("org1", "lead-bill-data", {});
    expect(data?.rows).toEqual([
      { lead: "Priya Mehta", invoice: "INV-1", amount: 118000, paid: 50000, balance: 68000, status: "Sent" },
    ]);
  });
});
