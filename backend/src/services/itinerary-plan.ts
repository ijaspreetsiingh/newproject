/**
 * Itinerary catalog — pure helpers.
 *
 * Everything here is a plain function so it can be tested without a database.
 * The rule that shapes all of it: a template knows the *order of the days and
 * what happens on them*, and nothing else. It does not know what the trip will
 * cost this agency, so cost starts at `null` and the person quoting fills it in.
 */

export type TemplateDayInput = {
  dayNumber?: number;
  title: string;
  description?: string | null;
  activities?: string[];
  meals?: string | null;
};

/** One day as the quote builder stores it (`extra.itinerary.days[]`). */
export type QuoteDay = {
  title: string;
  description: string;
  cost: number | null;
  activities: string[];
};

/** The shape `extra.itinerary` takes on a quotation. */
export type QuoteItinerary = {
  title: string;
  destination: string;
  travellers: number;
  days: QuoteDay[];
  hotel: number | null;
  markup: number;
  /** Where the plan came from, so a viewer can say so. */
  source: { templateId: string; templateName: string };
};

export const ITINERARY_CATEGORIES = [
  "Beach",
  "Hill station",
  "Heritage",
  "Adventure",
  "Pilgrimage",
  "Wildlife",
  "City break",
  "Honeymoon",
  "International",
] as const;

export const SIGHTSEEING_CATEGORIES = [
  "Monument",
  "Temple",
  "Beach",
  "Museum",
  "Park",
  "Adventure",
  "Wildlife",
  "Market",
  "Viewpoint",
  "Experience",
] as const;

export const MEAL_PLANS = ["EP", "CP", "MAP", "AP"] as const;

/** "Day 2 — Munnar tea country" for headings that need the number inline. */
export function dayHeading(dayNumber: number, title: string): string {
  return `Day ${dayNumber} — ${title}`.trim();
}

/**
 * The sentence a traveller reads for a day: the description, then what is
 * planned, then the meals — never a price.
 */
export function dayText(day: {
  description?: string | null;
  activities?: string[];
  meals?: string | null;
}): string {
  const parts: string[] = [];
  const description = (day.description ?? "").trim();
  if (description) parts.push(description);
  const activities = (day.activities ?? []).map((item) => item.trim()).filter(Boolean);
  if (activities.length > 0) parts.push(`Sightseeing: ${activities.join(", ")}`);
  const meals = (day.meals ?? "").trim();
  if (meals) parts.push(`Meals: ${meals}`);
  return parts.join(" · ");
}

/**
 * Turn a catalog template into the plan a quotation starts from.
 *
 * Cost and hotel are `null` on purpose: the template carries no supplier cost,
 * so the quote must not show a number until the person quoting supplies one.
 */
export function itineraryFromTemplate(
  template: {
    id: string;
    name: string;
    destination: string;
    travellers: number;
    totalDays: number;
  },
  days: TemplateDayInput[],
  options: { markup?: number } = {},
): QuoteItinerary {
  const ordered = [...days].sort(
    (a, b) => (a.dayNumber ?? 0) - (b.dayNumber ?? 0) || 0,
  );
  return {
    title: template.name,
    destination: template.destination,
    travellers: template.travellers > 0 ? template.travellers : 2,
    days: ordered.map((day) => ({
      title: day.title.trim(),
      description: (day.description ?? "").trim(),
      cost: null,
      activities: (day.activities ?? []).map((item) => item.trim()).filter(Boolean),
    })),
    hotel: null,
    markup: options.markup ?? 0,
    source: { templateId: template.id, templateName: template.name },
  };
}

/** Day numbers must be 1..n with no gaps — a template that skips day 3 is broken. */
export function renumberDays<T extends TemplateDayInput>(days: T[]): Array<T & { dayNumber: number }> {
  return days.map((day, index) => ({ ...day, dayNumber: index + 1 }));
}

export type TemplateImportRow = {
  name: string;
  destination: string;
  state?: string;
  country?: string;
  category?: string;
  summary?: string;
  nights?: number;
  travellers?: number;
  pricePerPerson?: number;
  currency?: string;
  durationType?: string;
  days?: TemplateDayInput[];
};

export type NormalizedTemplate = {
  name: string;
  destination: string;
  state?: string;
  country: string;
  category: string;
  summary?: string;
  nights: number;
  totalDays: number;
  travellers: number;
  pricePerPerson: number;
  currency: string;
  durationType: string;
  days: Array<{
    dayNumber: number;
    title: string;
    description: string;
    activities: string[];
    meals?: string;
  }>;
};

export type TemplateImportResult =
  | { ok: true; templates: NormalizedTemplate[] }
  | { ok: false; error: string };

/**
 * Accepts the loose JSON an agency will actually paste (or export from a
 * spreadsheet) and either normalises it or says exactly what is wrong.
 */
export function normalizeTemplateImport(raw: unknown): TemplateImportResult {
  const list = Array.isArray(raw)
    ? raw
    : raw && typeof raw === "object" && Array.isArray((raw as { templates?: unknown }).templates)
      ? ((raw as { templates: unknown[] }).templates)
      : null;
  if (!list) return { ok: false, error: "Send a JSON array of itineraries, or { templates: [...] }" };
  if (list.length === 0) return { ok: false, error: "The file has no itineraries in it" };
  if (list.length > 500) return { ok: false, error: "Import at most 500 itineraries at a time" };

  const templates: NormalizedTemplate[] = [];
  for (const [index, item] of list.entries()) {
    const row = item as TemplateImportRow | null;
    const where = `Itinerary ${index + 1}`;
    if (!row || typeof row !== "object") return { ok: false, error: `${where} is not an object` };
    const name = String(row.name ?? "").trim();
    const destination = String(row.destination ?? "").trim();
    if (!name) return { ok: false, error: `${where} has no name` };
    if (!destination) return { ok: false, error: `${where} (${name}) has no destination` };
    const rawDays = Array.isArray(row.days) ? row.days : [];
    if (rawDays.length === 0) return { ok: false, error: `${where} (${name}) has no days` };
    const days = renumberDays(
      rawDays.map((day, dayIndex) => {
        const source = day as TemplateDayInput | null;
        return {
          dayNumber: dayIndex + 1,
          title: String(source?.title ?? "").trim() || `Day ${dayIndex + 1}`,
          description: String(source?.description ?? "").trim(),
          activities: Array.isArray(source?.activities)
            ? source!.activities!.map((activity) => String(activity).trim()).filter(Boolean)
            : [],
          meals: String(source?.meals ?? "").trim(),
        };
      }),
    );
    const totalDays = days.length;
    const nights = Number(row.nights) > 0 ? Math.trunc(Number(row.nights)) : Math.max(totalDays - 1, 1);
    templates.push({
      name: name.slice(0, 120),
      destination: destination.slice(0, 120),
      state: row.state ? String(row.state).trim() : undefined,
      country: row.country ? String(row.country).trim() : "India",
      category: row.category ? String(row.category).trim() : "City break",
      summary: row.summary ? String(row.summary).trim().slice(0, 400) : undefined,
      nights,
      totalDays,
      travellers: Number(row.travellers) > 0 ? Math.trunc(Number(row.travellers)) : 2,
      pricePerPerson: Number(row.pricePerPerson) > 0 ? Number(row.pricePerPerson) : 0,
      currency: row.currency ? String(row.currency).trim().toUpperCase().slice(0, 3) : "INR",
      durationType: row.durationType === "Customizable" ? "Customizable" : "Fixed",
      days,
    });
  }
  return { ok: true, templates };
}

export type SightseeingImportRow = {
  name: string;
  city: string;
  state?: string;
  country?: string;
  category?: string;
  durationHours?: number;
  entryFee?: number | null;
  rating?: number | null;
};

export function normalizeSightseeingImport(
  raw: unknown,
):
  | { ok: true; entries: SightseeingImportRow[] }
  | { ok: false; error: string } {
  const list = Array.isArray(raw)
    ? raw
    : raw && typeof raw === "object" && Array.isArray((raw as { sightseeing?: unknown }).sightseeing)
      ? (raw as { sightseeing: unknown[] }).sightseeing
      : null;
  if (!list) return { ok: false, error: "Send a JSON array of places, or { sightseeing: [...] }" };
  if (list.length === 0) return { ok: false, error: "The file has no places in it" };
  if (list.length > 2000) return { ok: false, error: "Import at most 2,000 places at a time" };

  const entries: SightseeingImportRow[] = [];
  for (const [index, item] of list.entries()) {
    const row = item as SightseeingImportRow | null;
    const name = String(row?.name ?? "").trim();
    const city = String(row?.city ?? "").trim();
    if (!name) return { ok: false, error: `Place ${index + 1} has no name` };
    if (!city) return { ok: false, error: `Place ${index + 1} (${name}) has no city` };
    const fee = Number(row?.entryFee);
    const rating = Number(row?.rating);
    entries.push({
      name: name.slice(0, 120),
      city: city.slice(0, 80),
      state: row?.state ? String(row.state).trim() : undefined,
      country: row?.country ? String(row.country).trim() : "India",
      category: row?.category ? String(row.category).trim() : "Experience",
      durationHours: Number(row?.durationHours) > 0 ? Math.trunc(Number(row?.durationHours)) : 2,
      entryFee: Number.isFinite(fee) && fee > 0 ? fee : null,
      rating: Number.isFinite(rating) && rating > 0 && rating <= 5 ? rating : null,
    });
  }
  return { ok: true, entries };
}
