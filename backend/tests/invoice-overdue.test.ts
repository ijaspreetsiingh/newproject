import { describe, expect, it } from "vitest";
import { invoiceDueDate, isPastDue } from "../src/services/invoice-overdue";

describe("invoiceDueDate", () => {
  it("reads the keys the UI and API use", () => {
    expect(invoiceDueDate({ dueISO: "2026-11-10" })).toBe("2026-11-10");
    expect(invoiceDueDate({ dueDate: "2026-11-11T00:00:00Z" })).toBe("2026-11-11");
    expect(invoiceDueDate({ "Due Date": "2026-11-12" })).toBe("2026-11-12");
  });
  it("returns null when no valid date is stored", () => {
    expect(invoiceDueDate({})).toBeNull();
    expect(invoiceDueDate({ dueISO: "soon" })).toBeNull();
  });
});

describe("isPastDue", () => {
  const today = "2026-11-29";
  it("flags open invoices whose due date has passed", () => {
    expect(isPastDue("Sent", { dueISO: "2026-11-28" }, today)).toBe(true);
    expect(isPastDue("Partially paid", { dueISO: "2026-01-01" }, today)).toBe(true);
  });
  it("does not flag today, future, undated, or closed invoices", () => {
    expect(isPastDue("Sent", { dueISO: today }, today)).toBe(false);
    expect(isPastDue("Sent", { dueISO: "2026-12-01" }, today)).toBe(false);
    expect(isPastDue("Sent", {}, today)).toBe(false);
    for (const status of ["Draft", "Paid", "Cancelled", "Void", "Overdue"]) {
      expect(isPastDue(status, { dueISO: "2026-01-01" }, today)).toBe(false);
    }
  });
});
