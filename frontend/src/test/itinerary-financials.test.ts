import { describe, expect, it } from "vitest";
import { calculateItineraryMargin } from "@/lib/itinerary-financials";

describe("calculateItineraryMargin", () => {
  it("does not invent a margin when supplier cost is missing", () => {
    expect(calculateItineraryMargin(85_000, 0)).toBeNull();
  });

  it("calculates margin only when a positive cost is available", () => {
    expect(calculateItineraryMargin(100_000, 65_000)).toEqual({
      amount: 35_000,
      percentage: 35,
    });
  });
});
