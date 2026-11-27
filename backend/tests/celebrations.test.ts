import { describe, expect, it } from "vitest";
import { celebrationWithin, celebrationsFor } from "../src/services/followups";

/**
 * Birthday and anniversary reminders.
 *
 * The only thing worth testing here is honesty: a reminder fires for a real
 * stored date and for nothing else. No invented dates, no double reminders for
 * one date, and 29 February still gets a greeting in a common year.
 */

const today = new Date("2026-11-13T10:00:00.000Z");

describe("celebrationWithin", () => {
  it("finds a date inside the window and counts the days", () => {
    expect(celebrationWithin("1991-11-16", today)).toEqual({
      onDate: "2026-11-16",
      daysAway: 3,
    });
  });

  it("counts today as today", () => {
    expect(celebrationWithin("1988-11-13", today)?.daysAway).toBe(0);
  });

  it("ignores a date outside the window", () => {
    expect(celebrationWithin("1990-03-04", today)).toBeNull();
  });

  it("looks into next year when the date has just passed", () => {
    // 9 days before the window closes would be outside; 6 days is inside.
    const lateDecember = new Date("2026-12-29T00:00:00.000Z");
    expect(celebrationWithin("1990-01-02", lateDecember)).toEqual({
      onDate: "2027-01-02",
      daysAway: 4,
    });
  });

  it("greets 29 February on 1 March in a common year", () => {
    const febTwentySix = new Date("2026-02-26T00:00:00.000Z");
    expect(celebrationWithin("1992-02-29", febTwentySix)).toEqual({
      onDate: "2026-03-01",
      daysAway: 3,
    });
  });

  it("refuses anything that is not a real date", () => {
    expect(celebrationWithin(undefined, today)).toBeNull();
    expect(celebrationWithin("", today)).toBeNull();
    expect(celebrationWithin("16/11/1991", today)).toBeNull();
    expect(celebrationWithin("1991-02-31", today)).toBeNull();
    expect(celebrationWithin("1991-13-01", today)).toBeNull();
    expect(celebrationWithin(19911116, today)).toBeNull();
  });

  it("respects the full ISO timestamp a date input can save", () => {
    expect(celebrationWithin("1991-11-16T00:00:00.000Z", today)?.onDate).toBe("2026-11-16");
  });
});

describe("celebrationsFor", () => {
  it("reads the birthday and the anniversary the customer record holds", () => {
    const due = celebrationsFor({ dob: "1991-11-16", anniversary: "2018-11-15" }, today);
    expect(due.map((item) => item.kind)).toEqual(["birthday", "anniversary"]);
    expect(due.map((item) => item.daysAway)).toEqual([3, 2]);
  });

  it("says nothing when the customer has no dates on record", () => {
    expect(celebrationsFor({}, today)).toEqual([]);
    expect(celebrationsFor(null, today)).toEqual([]);
  });

  it("only reports the date that is actually close", () => {
    const due = celebrationsFor({ dob: "1991-11-16", anniversary: "2018-04-02" }, today);
    expect(due).toHaveLength(1);
    expect(due[0]?.kind).toBe("birthday");
  });
});
