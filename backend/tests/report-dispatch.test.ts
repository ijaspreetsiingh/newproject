import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The report on screen, in Excel and in PDF must be the same report.
 *
 * A named report used to be exported through the generic builder, so "leads by
 * source" produced a bookings workbook with none of the rows on screen. These
 * tests pin the shared key list and the builder dispatch that fixes it.
 */

const state = vi.hoisted(() => ({ calls: 0 }));

const leadRow = {
  id: "lead1",
  organizationId: "org1",
  moduleId: "leads",
  tab: "Hot",
  reference: "LD-001",
  name: "Priya Mehta",
  detail: "Bali",
  destination: "Bali",
  ownerName: "Ravi",
  branchName: "Mumbai",
  date: "2026-01-15",
  amount: 50000,
  currency: "INR",
  status: "New",
  email: "priya@example.com",
  phone: "",
  source: "Facebook",
  notes: "",
  extra: "{}",
  meta: "{}",
  deletedAt: null,
};

vi.mock("../src/lib/prisma", () => ({
  prisma: {
    organization: {
      findUnique: async () => ({ currency: "INR", settings: "{}" }),
      findUniqueOrThrow: async () => ({
        id: "org1",
        name: "Test Travel",
        currency: "INR",
        address: "",
        gstin: "",
      }),
    },
    record: {
      findMany: async () => {
        state.calls += 1;
        return [leadRow];
      },
      count: async () => 1,
    },
    task: { count: async () => 0 },
  },
}));

vi.mock("../src/services/fx-live", () => ({ fetchLiveRates: async () => ({}) }));

const { REPORT_KEYS, SPECIAL_REPORT_KEYS, GENERIC_REPORT_KEYS, isNamedReport, reportTitle } =
  await import("../src/domain/reports");
const { runReport } = await import("../src/services/analytics");
const { buildReportWorkbook } = await import("../src/services/report-export");
const ExcelJS = await import("exceljs");

describe("report keys and dispatch", () => {
  beforeEach(() => {
    state.calls = 0;
  });

  it("keeps one unique list of 50+ report keys", () => {
    expect(REPORT_KEYS.length).toBeGreaterThanOrEqual(50);
    expect(new Set(REPORT_KEYS).size).toBe(REPORT_KEYS.length);
    expect(REPORT_KEYS).toContain("sales");
    expect(REPORT_KEYS).toContain("transfers-by-type");
    for (const key of [...SPECIAL_REPORT_KEYS, ...GENERIC_REPORT_KEYS]) {
      expect(REPORT_KEYS).toContain(key);
    }
  });

  it("routes named reports away from the generic builder", () => {
    expect(isNamedReport("leads-by-source")).toBe(true);
    expect(isNamedReport("destination")).toBe(true);
    expect(isNamedReport("sales")).toBe(false);
    expect(isNamedReport("team")).toBe(false);
    expect(reportTitle("leads-by-source")).toBe("Leads By Source");
  });

  it("runs the named report and returns its own rows", async () => {
    const data = await runReport("org1", "leads-by-source", {});
    expect(data.report).toBe("leads-by-source");
    expect(data.moduleId).toBe("leads");
    expect((data as { rows?: unknown[] }).rows?.[0]).toMatchObject({ label: "Facebook" });
  });

  it("exports the named report's rows into its own sheet", async () => {
    const { buffer, filename } = await buildReportWorkbook({
      organizationId: "org1",
      report: "leads-by-source",
      filters: {},
    });
    expect(filename).toContain("leads-by-source");
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer as unknown as Parameters<typeof workbook.xlsx.load>[0]);
    const rowsSheet = workbook.getWorksheet("Report rows");
    expect(rowsSheet).toBeTruthy();
    expect(String(rowsSheet?.getCell("A2").value)).toBe("Facebook");
  });
});
