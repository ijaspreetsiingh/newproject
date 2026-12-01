import { describe, expect, it } from "vitest";
import { mapTemplateDaysToWizard } from "@/lib/itinerary-template";

describe("mapTemplateDaysToWizard", () => {
  it("orders catalog days and carries the real destination plan into the editor", () => {
    const days = mapTemplateDaysToWizard([
      {
        dayNumber: 2,
        title: "Explore Havelock",
        description: "Visit Radhanagar Beach.",
        activities: ["Beach visit", "Sunset"],
        meals: "Breakfast",
      },
      {
        dayNumber: 1,
        title: "Arrive in Port Blair",
        description: "Transfer to the hotel.",
        activities: ["Cellular Jail"],
        meals: "Breakfast & Dinner",
      },
    ]);

    expect(days.map((day) => day.title)).toEqual([
      "Arrive in Port Blair",
      "Explore Havelock",
    ]);
    expect(days[1]).toMatchObject({
      id: 2,
      desc: "Visit Radhanagar Beach.",
      activities: "Beach visit, Sunset",
      meals: "Breakfast",
      hotel: "",
      transport: "",
    });
  });
});
