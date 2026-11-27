import { describe, expect, it } from "vitest";
import {
  dayHeading,
  dayText,
  itineraryFromTemplate,
  normalizeSightseeingImport,
  normalizeTemplateImport,
  renumberDays,
} from "../src/services/itinerary-plan";

/**
 * The itinerary catalogue's promise is narrow and testable:
 *
 *   • a ready-made trip carries the order of the days — never a price;
 *   • an import either lands whole or says which row is wrong;
 *   • a day reads as a sentence, not as a spreadsheet cell.
 */

const template = {
  id: "tpl_goa",
  name: "Goa Beach Escape",
  destination: "Goa",
  travellers: 2,
  totalDays: 3,
};

describe("itineraryFromTemplate", () => {
  it("keeps the day order the template gave, and never invents a cost", () => {
    const plan = itineraryFromTemplate(template, [
      { dayNumber: 2, title: "Forts", description: "Aguada" },
      { dayNumber: 1, title: "Arrival", description: "Check-in", activities: ["Baga Beach"] },
      { dayNumber: 3, title: "Departure" },
    ]);

    expect(plan.days.map((day) => day.title)).toEqual(["Arrival", "Forts", "Departure"]);
    expect(plan.days.every((day) => day.cost === null)).toBe(true);
    expect(plan.hotel).toBeNull();
    expect(plan.days[0]?.activities).toEqual(["Baga Beach"]);
  });

  it("carries where the plan came from, so a viewer can say so", () => {
    const plan = itineraryFromTemplate(template, [{ dayNumber: 1, title: "Day one" }]);
    expect(plan.source).toEqual({ templateId: "tpl_goa", templateName: "Goa Beach Escape" });
    expect(plan.title).toBe("Goa Beach Escape");
    expect(plan.destination).toBe("Goa");
    expect(plan.markup).toBe(0);
  });

  it("takes a markup only when one is asked for", () => {
    const plan = itineraryFromTemplate(template, [{ dayNumber: 1, title: "Day one" }], {
      markup: 12,
    });
    expect(plan.markup).toBe(12);
  });

  it("falls back to two travellers rather than showing zero", () => {
    const plan = itineraryFromTemplate({ ...template, travellers: 0 }, [
      { dayNumber: 1, title: "Day one" },
    ]);
    expect(plan.travellers).toBe(2);
  });

  it("trims stray whitespace and drops empty activities", () => {
    const plan = itineraryFromTemplate(template, [
      { dayNumber: 1, title: "  Arrival  ", description: "  Land at noon ", activities: [" Baga ", "  "] },
    ]);
    expect(plan.days[0]).toMatchObject({
      title: "Arrival",
      description: "Land at noon",
      activities: ["Baga"],
    });
  });
});

describe("renumberDays", () => {
  it("renumbers 1..n so a template with a gap cannot ship", () => {
    const days = renumberDays([
      { title: "One", dayNumber: 1 },
      { title: "Two", dayNumber: 7 },
    ]);
    expect(days.map((day) => day.dayNumber)).toEqual([1, 2]);
  });
});

describe("dayText and dayHeading", () => {
  it("reads as a sentence: description, sightseeing, meals", () => {
    expect(
      dayText({
        description: "Drive to Munnar.",
        activities: ["Tea Museum"],
        meals: "CP",
      }),
    ).toBe("Drive to Munnar. · Sightseeing: Tea Museum · Meals: CP");
  });

  it("never leaves a dangling separator when parts are empty", () => {
    expect(dayText({ description: "", activities: [], meals: "" })).toBe("");
    expect(dayText({ description: "Arrival" })).toBe("Arrival");
    expect(dayText({ activities: ["Baga Beach"] })).toBe("Sightseeing: Baga Beach");
  });

  it("numbers a heading inline", () => {
    expect(dayHeading(2, "Munnar tea country")).toBe("Day 2 — Munnar tea country");
  });
});

describe("normalizeTemplateImport", () => {
  it("accepts a bare array and a { templates } wrapper", () => {
    const row = {
      name: "Goa long weekend",
      destination: "Goa",
      days: [{ title: "Arrival" }],
    };
    const fromArray = normalizeTemplateImport([row]);
    const fromWrapper = normalizeTemplateImport({ templates: [row] });
    expect(fromArray.ok && fromArray.templates).toHaveLength(1);
    expect(fromWrapper.ok && fromWrapper.templates).toHaveLength(1);
  });

  it("fills the blanks a real spreadsheet export leaves behind", () => {
    const result = normalizeTemplateImport([
      {
        name: "  Goa long weekend ",
        destination: " Goa ",
        currency: "usd",
        days: [{}, { title: " Day two ", description: " Beach " }],
      },
    ]);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const [trip] = result.templates;
    expect(trip).toBeDefined();
    expect(trip!.name).toBe("Goa long weekend");
    expect(trip!.destination).toBe("Goa");
    expect(trip!.currency).toBe("USD");
    expect(trip!.country).toBe("India");
    expect(trip!.category).toBe("City break");
    expect(trip!.durationType).toBe("Fixed");
    expect(trip!.travellers).toBe(2);
    expect(trip!.pricePerPerson).toBe(0);
    // Two days, no nights given → one night, not zero.
    expect(trip!.nights).toBe(1);
    expect(trip!.totalDays).toBe(2);
    // An untitled day still has to be readable.
    expect(trip!.days[0]?.title).toBe("Day 1");
    expect(trip!.days[1]?.title).toBe("Day two");
    expect(trip!.days.map((day) => day.dayNumber)).toEqual([1, 2]);
  });

  it("keeps nights when the sheet gives them", () => {
    const result = normalizeTemplateImport([
      { name: "Trip", destination: "Goa", nights: 4, days: [{ title: "A" }] },
    ]);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.templates[0]?.nights).toBe(4);
  });

  it("keeps an explicit Customizable duration and drops anything else", () => {
    const result = normalizeTemplateImport([
      {
        name: "A",
        destination: "Goa",
        durationType: "Customizable",
        days: [{ title: "A" }],
      },
      { name: "B", destination: "Goa", durationType: "Whatever", days: [{ title: "B" }] },
    ]);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.templates.map((trip) => trip.durationType)).toEqual(["Customizable", "Fixed"]);
  });

  it("says exactly which row is wrong instead of failing silently", () => {
    const missingName = normalizeTemplateImport([{ destination: "Goa", days: [{ title: "A" }] }]);
    expect(missingName).toEqual({ ok: false, error: "Itinerary 1 has no name" });

    const missingDestination = normalizeTemplateImport([{ name: "Goa trip", days: [{ title: "A" }] }]);
    expect(missingDestination).toEqual({
      ok: false,
      error: "Itinerary 1 (Goa trip) has no destination",
    });

    const noDays = normalizeTemplateImport([{ name: "Goa trip", destination: "Goa", days: [] }]);
    expect(noDays).toEqual({ ok: false, error: "Itinerary 1 (Goa trip) has no days" });

    const secondRow = normalizeTemplateImport([
      { name: "Fine", destination: "Goa", days: [{ title: "A" }] },
      { name: "", destination: "Goa", days: [{ title: "B" }] },
    ]);
    expect(secondRow).toEqual({ ok: false, error: "Itinerary 2 has no name" });
  });

  it("rejects what it cannot import, with a sentence a person can act on", () => {
    expect(normalizeTemplateImport(null)).toEqual({
      ok: false,
      error: "Send a JSON array of itineraries, or { templates: [...] }",
    });
    expect(normalizeTemplateImport({})).toEqual({
      ok: false,
      error: "Send a JSON array of itineraries, or { templates: [...] }",
    });
    expect(normalizeTemplateImport([])).toEqual({
      ok: false,
      error: "The file has no itineraries in it",
    });
    expect(normalizeTemplateImport(["not an object"])).toEqual({
      ok: false,
      error: "Itinerary 1 is not an object",
    });
  });

  it("caps a pasted file at 500 trips", () => {
    const tooMany = Array.from({ length: 501 }, (_, index) => ({
      name: `Trip ${index}`,
      destination: "Goa",
      days: [{ title: "A" }],
    }));
    expect(normalizeTemplateImport(tooMany)).toEqual({
      ok: false,
      error: "Import at most 500 itineraries at a time",
    });
  });

  it("trims and bounds the free-text fields it stores", () => {
    const result = normalizeTemplateImport([
      {
        name: "x".repeat(300),
        destination: "Goa",
        summary: "y".repeat(900),
        days: [{ title: "A", activities: [" Taj Mahal ", "", "Agra Fort"] }],
      },
    ]);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const trip = result.templates[0]!;
    expect(trip.name).toHaveLength(120);
    expect(trip.summary).toHaveLength(400);
    expect(trip.days[0]?.activities).toEqual(["Taj Mahal", "Agra Fort"]);
  });
});

describe("normalizeSightseeingImport", () => {
  it("accepts a bare array and a { sightseeing } wrapper", () => {
    const row = { name: "Shore Temple", city: "Mahabalipuram" };
    expect(normalizeSightseeingImport([row]).ok).toBe(true);
    expect(normalizeSightseeingImport({ sightseeing: [row] }).ok).toBe(true);
  });

  it("defaults duration and category, and treats a missing fee as unknown", () => {
    const result = normalizeSightseeingImport([{ name: "Shore Temple", city: "Mahabalipuram" }]);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.entries[0]).toMatchObject({
      name: "Shore Temple",
      city: "Mahabalipuram",
      country: "India",
      category: "Experience",
      durationHours: 2,
      entryFee: null,
      rating: null,
    });
  });

  it("keeps a real fee and a real rating, and rejects impossible ones", () => {
    const result = normalizeSightseeingImport([
      { name: "Taj Mahal", city: "Agra", entryFee: 1100, rating: 4.8 },
      { name: "Free park", city: "Delhi", entryFee: 0, rating: 9 },
    ]);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.entries[0]).toMatchObject({ entryFee: 1100, rating: 4.8 });
    // A zero fee is "free or unknown", never a price of ₹0, and 9/5 is not a rating.
    expect(result.entries[1]).toMatchObject({ entryFee: null, rating: null });
  });

  it("names the place that has no city", () => {
    expect(normalizeSightseeingImport([{ name: "Shore Temple" }])).toEqual({
      ok: false,
      error: "Place 1 (Shore Temple) has no city",
    });
    expect(normalizeSightseeingImport([{ city: "Agra" }])).toEqual({
      ok: false,
      error: "Place 1 has no name",
    });
  });

  it("rejects empty files and absurd batch sizes", () => {
    expect(normalizeSightseeingImport([])).toEqual({
      ok: false,
      error: "The file has no places in it",
    });
    const tooMany = Array.from({ length: 2001 }, () => ({ name: "A", city: "B" }));
    expect(normalizeSightseeingImport(tooMany)).toEqual({
      ok: false,
      error: "Import at most 2,000 places at a time",
    });
  });
});
