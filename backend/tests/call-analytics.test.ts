import { describe, expect, it } from "vitest";
import { summariseCalls, type CallRow } from "../src/services/call-analytics";

/**
 * Call analytics must count only what was logged.
 *
 * These pin the three numbers a manager actually reads: how many calls
 * connected, how many became business, and when the phone is busiest.
 */

const at = (hour: number, day = 1) => new Date(2026, 0, day, hour, 0, 0);

const call = (over: Partial<CallRow>): CallRow => ({
  outcome: "Connected",
  direction: "Outbound",
  durationMinutes: 5,
  ownerName: "Ravi",
  calledAt: at(10),
  ...over,
});

describe("summariseCalls", () => {
  it("returns honest zeroes for an empty log", () => {
    const summary = summariseCalls([], 90);
    expect(summary.total).toBe(0);
    expect(summary.connectRate).toBe(0);
    expect(summary.conversionRate).toBe(0);
    expect(summary.averageMinutes).toBe(0);
    expect(summary.peakHour).toBeNull();
    expect(summary.byHour).toHaveLength(24);
  });

  it("counts answered calls, conversions and directions", () => {
    const summary = summariseCalls([
      call({ outcome: "Converted", durationMinutes: 10 }),
      call({ outcome: "Connected", durationMinutes: 10 }),
      call({ outcome: "No answer", durationMinutes: 0, direction: "Inbound" }),
      call({ outcome: "Busy", durationMinutes: 0 }),
    ]);

    expect(summary.total).toBe(4);
    expect(summary.answered).toBe(2);
    expect(summary.noAnswer).toBe(2);
    expect(summary.converted).toBe(1);
    expect(summary.connectRate).toBe(50);
    expect(summary.conversionRate).toBe(50);
    expect(summary.byDirection).toEqual({ Inbound: 1, Outbound: 3 });
  });

  it("averages talk time over answered calls only", () => {
    const summary = summariseCalls([
      call({ outcome: "Connected", durationMinutes: 10 }),
      call({ outcome: "Connected", durationMinutes: 6 }),
      call({ outcome: "No answer", durationMinutes: 0 }),
    ]);
    // 16 minutes over 2 answered calls, not over 3 logged calls.
    expect(summary.totalMinutes).toBe(16);
    expect(summary.averageMinutes).toBe(8);
  });

  it("finds the busiest hour and the top owner", () => {
    const summary = summariseCalls([
      call({ calledAt: at(11), ownerName: "Ravi" }),
      call({ calledAt: at(11), ownerName: "Ravi", outcome: "Converted" }),
      call({ calledAt: at(15), ownerName: "Neha" }),
    ]);
    expect(summary.peakHour).toEqual({ hour: 11, count: 2 });
    expect(summary.byOwner[0]).toEqual({ owner: "Ravi", calls: 2, converted: 1, minutes: 10 });
  });

  it("does not invent an owner when the log has none", () => {
    const summary = summariseCalls([call({ ownerName: "  " })]);
    expect(summary.byOwner[0]?.owner).toBe("Unassigned");
  });
});
