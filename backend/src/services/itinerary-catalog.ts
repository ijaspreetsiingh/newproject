import { prisma } from "../lib/prisma";
import { parseJson } from "../lib/utils";
import {
  itineraryFromTemplate,
  type NormalizedTemplate,
  type QuoteItinerary,
  type SightseeingImportRow,
} from "./itinerary-plan";

/**
 * Itinerary catalog — the database half.
 *
 * Global rows (`organizationId = null`) come with the product: a travel agency
 * opens the quote builder and already has trips to start from. Rows owned by an
 * organisation are that agency's own — only they can edit or delete them.
 */

export type ItineraryTemplateDto = {
  id: string;
  organizationId: string | null;
  /** True for the shared catalogue, false for this agency's own trips. */
  isGlobal: boolean;
  name: string;
  destination: string;
  state: string | null;
  country: string;
  category: string;
  summary: string | null;
  nights: number;
  totalDays: number;
  travellers: number;
  pricePerPerson: number;
  currency: string;
  durationType: string;
  isActive: boolean;
  dayCount: number;
  createdAt: string;
  updatedAt: string;
};

export type ItineraryDayDto = {
  id: string;
  itineraryId: string;
  dayNumber: number;
  title: string;
  description: string | null;
  activities: string[];
  hotelId: string | null;
  transportId: string | null;
  meals: string;
  order: number;
};

export type ItineraryTemplateWithDays = ItineraryTemplateDto & { days: ItineraryDayDto[] };

export type SightseeingEntryDto = {
  id: string;
  organizationId: string | null;
  isGlobal: boolean;
  name: string;
  city: string;
  state: string | null;
  country: string;
  category: string;
  durationHours: number;
  entryFee: number | null;
  rating: number | null;
  isActive: boolean;
};

export type Page<T> = { items: T[]; total: number; limit: number; offset: number };

const TEMPLATE_SELECT = {
  id: true,
  organizationId: true,
  name: true,
  destination: true,
  state: true,
  country: true,
  category: true,
  summary: true,
  nights: true,
  totalDays: true,
  travellers: true,
  pricePerPerson: true,
  currency: true,
  durationType: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  _count: { select: { days: true } },
} as const;

const SIGHTSEEING_SELECT = {
  id: true,
  organizationId: true,
  name: true,
  city: true,
  state: true,
  country: true,
  category: true,
  durationHours: true,
  entryFee: true,
  rating: true,
  isActive: true,
} as const;

type TemplateRow = {
  id: string;
  organizationId: string | null;
  name: string;
  destination: string;
  state: string | null;
  country: string;
  category: string;
  summary: string | null;
  nights: number;
  totalDays: number;
  travellers: number;
  pricePerPerson: unknown;
  currency: string;
  durationType: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  _count?: { days: number };
};

const templateDto = (row: TemplateRow): ItineraryTemplateDto => ({
  id: row.id,
  organizationId: row.organizationId,
  isGlobal: row.organizationId === null,
  name: row.name,
  destination: row.destination,
  state: row.state,
  country: row.country,
  category: row.category,
  summary: row.summary,
  nights: row.nights,
  totalDays: row.totalDays,
  travellers: row.travellers,
  pricePerPerson: Number(row.pricePerPerson ?? 0),
  currency: row.currency,
  durationType: row.durationType,
  isActive: row.isActive,
  dayCount: row._count?.days ?? 0,
  createdAt: row.createdAt.toISOString(),
  updatedAt: row.updatedAt.toISOString(),
});

const dayDto = (row: {
  id: string;
  itineraryId: string;
  dayNumber: number;
  title: string;
  description: string | null;
  activities: string;
  hotelId: string | null;
  transportId: string | null;
  meals: string;
  order: number;
}): ItineraryDayDto => ({
  id: row.id,
  itineraryId: row.itineraryId,
  dayNumber: row.dayNumber,
  title: row.title,
  description: row.description,
  activities: parseJson<string[]>(row.activities, []),
  hotelId: row.hotelId,
  transportId: row.transportId,
  meals: row.meals,
  order: row.order,
});

const sightseeingDto = (row: {
  id: string;
  organizationId: string | null;
  name: string;
  city: string;
  state: string | null;
  country: string;
  category: string;
  durationHours: number;
  entryFee: unknown;
  rating: unknown;
  isActive: boolean;
}): SightseeingEntryDto => ({
  id: row.id,
  organizationId: row.organizationId,
  isGlobal: row.organizationId === null,
  name: row.name,
  city: row.city,
  state: row.state,
  country: row.country,
  category: row.category,
  durationHours: row.durationHours,
  entryFee: row.entryFee === null ? null : Number(row.entryFee),
  rating: row.rating === null ? null : Number(row.rating),
  isActive: row.isActive,
});

/** Rows this caller may read: the shared catalogue plus their own. */
const visibleTo = (organizationId: string | null) =>
  organizationId
    ? { OR: [{ organizationId: null }, { organizationId }] }
    : { organizationId: null };

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/* ------------------------------------------------------------------ *
 * Templates
 * ------------------------------------------------------------------ */

export type TemplateFilters = {
  q?: string;
  destination?: string;
  category?: string;
  nights?: string;
  /** Only this agency's own trips. */
  mineOnly?: boolean;
  activeOnly?: boolean;
  limit?: number;
  offset?: number;
};

export async function listItineraryTemplates(
  organizationId: string,
  filters: TemplateFilters = {},
): Promise<Page<ItineraryTemplateDto>> {
  const limit = clamp(Math.trunc(filters.limit ?? 60), 1, 200);
  const offset = Math.max(Math.trunc(filters.offset ?? 0), 0);
  const q = filters.q?.trim();

  const and: Record<string, unknown>[] = [
    filters.mineOnly === true ? { organizationId } : visibleTo(organizationId),
  ];
  if (filters.activeOnly !== false) and.push({ isActive: true });
  if (filters.destination) {
    and.push({ destination: { contains: filters.destination, mode: "insensitive" } });
  }
  if (filters.category) {
    and.push({ category: { equals: filters.category, mode: "insensitive" } });
  }
  if (q) {
    and.push({
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { destination: { contains: q, mode: "insensitive" } },
        { state: { contains: q, mode: "insensitive" } },
        { summary: { contains: q, mode: "insensitive" } },
      ],
    });
  }
  if (filters.nights === "short") and.push({ nights: { lte: 3 } });
  if (filters.nights === "medium") and.push({ nights: { gte: 4, lte: 6 } });
  if (filters.nights === "long") and.push({ nights: { gte: 7 } });

  const where = { AND: and };

  const [rows, total] = await Promise.all([
    prisma.itineraryTemplate.findMany({
      where,
      orderBy: [{ destination: "asc" }, { nights: "asc" }, { name: "asc" }],
      take: limit,
      skip: offset,
      select: TEMPLATE_SELECT,
    }),
    prisma.itineraryTemplate.count({ where }),
  ]);

  return {
    items: rows.map((row) => templateDto(row as unknown as TemplateRow)),
    total,
    limit,
    offset,
  };
}

export async function getItineraryTemplate(
  id: string,
  organizationId: string,
): Promise<ItineraryTemplateWithDays | null> {
  const row = await prisma.itineraryTemplate.findFirst({
    where: { id, isActive: true, ...visibleTo(organizationId) },
    select: {
      ...TEMPLATE_SELECT,
      days: { orderBy: { order: "asc" } },
    },
  });
  if (!row) return null;
  const { days, ...rest } = row as unknown as TemplateRow & {
    days: Array<Parameters<typeof dayDto>[0]>;
  };
  return { ...templateDto(rest), days: days.map(dayDto) };
}

/** The plan a quote should start from. Costs stay `null` until someone prices it. */
export async function planFromTemplate(
  id: string,
  organizationId: string,
  options: { markup?: number } = {},
): Promise<{ template: ItineraryTemplateDto; itinerary: QuoteItinerary } | null> {
  const full = await getItineraryTemplate(id, organizationId);
  if (!full) return null;
  const { days, ...template } = full;
  return {
    template,
    itinerary: itineraryFromTemplate(full, days, options),
  };
}

export type TemplateInput = NormalizedTemplate;

export async function createItineraryTemplate(
  organizationId: string | null,
  input: NormalizedTemplate,
): Promise<ItineraryTemplateWithDays> {
  const row = await prisma.itineraryTemplate.create({
    data: {
      organizationId,
      name: input.name,
      destination: input.destination,
      state: input.state ?? null,
      country: input.country,
      category: input.category,
      summary: input.summary ?? null,
      nights: input.nights,
      totalDays: input.totalDays,
      travellers: input.travellers,
      pricePerPerson: input.pricePerPerson,
      currency: input.currency,
      durationType: input.durationType,
      days: {
        create: input.days.map((day, index) => ({
          dayNumber: day.dayNumber || index + 1,
          title: day.title,
          description: day.description || null,
          activities: JSON.stringify(day.activities ?? []),
          meals: day.meals || "CP",
          order: index + 1,
        })),
      },
    },
    select: { ...TEMPLATE_SELECT, days: { orderBy: { order: "asc" } } },
  });
  const { days, ...rest } = row as unknown as TemplateRow & {
    days: Array<Parameters<typeof dayDto>[0]>;
  };
  return { ...templateDto(rest), days: days.map(dayDto) };
}

/** Edit an agency's own template. Global rows are not editable from a workspace. */
export async function updateItineraryTemplate(
  organizationId: string,
  id: string,
  patch: Partial<{
    name: string;
    destination: string;
    state: string | null;
    category: string;
    summary: string | null;
    travellers: number;
    pricePerPerson: number;
    currency: string;
    durationType: string;
    isActive: boolean;
  }>,
): Promise<ItineraryTemplateDto | null> {
  const existing = await prisma.itineraryTemplate.findFirst({
    where: { id, organizationId, isActive: true },
    select: { id: true },
  });
  if (!existing) return null;
  const row = await prisma.itineraryTemplate.update({
    where: { id: existing.id },
    data: {
      ...(patch.name !== undefined ? { name: patch.name } : {}),
      ...(patch.destination !== undefined ? { destination: patch.destination } : {}),
      ...(patch.state !== undefined ? { state: patch.state } : {}),
      ...(patch.category !== undefined ? { category: patch.category } : {}),
      ...(patch.summary !== undefined ? { summary: patch.summary } : {}),
      ...(patch.travellers !== undefined ? { travellers: patch.travellers } : {}),
      ...(patch.pricePerPerson !== undefined ? { pricePerPerson: patch.pricePerPerson } : {}),
      ...(patch.currency !== undefined ? { currency: patch.currency } : {}),
      ...(patch.durationType !== undefined ? { durationType: patch.durationType } : {}),
      ...(patch.isActive !== undefined ? { isActive: patch.isActive } : {}),
    },
    select: TEMPLATE_SELECT,
  });
  return templateDto(row as unknown as TemplateRow);
}

/** Retire an agency's own template. The days go with it — nothing dangles. */
export async function deleteItineraryTemplate(
  organizationId: string,
  id: string,
): Promise<boolean> {
  const result = await prisma.itineraryTemplate.deleteMany({ where: { id, organizationId } });
  return result.count > 0;
}

/* ------------------------------------------------------------------ *
 * Sightseeing
 * ------------------------------------------------------------------ */

export type SightseeingFilters = {
  q?: string;
  city?: string;
  category?: string;
  mineOnly?: boolean;
  activeOnly?: boolean;
  limit?: number;
  offset?: number;
};

export async function listSightseeingEntries(
  organizationId: string,
  filters: SightseeingFilters = {},
): Promise<Page<SightseeingEntryDto>> {
  const limit = clamp(Math.trunc(filters.limit ?? 50), 1, 200);
  const offset = Math.max(Math.trunc(filters.offset ?? 0), 0);
  const q = filters.q?.trim();

  const and: Record<string, unknown>[] = [
    filters.mineOnly === true ? { organizationId } : visibleTo(organizationId),
  ];
  if (filters.activeOnly !== false) and.push({ isActive: true });
  if (filters.city) and.push({ city: { contains: filters.city, mode: "insensitive" } });
  if (filters.category) {
    and.push({ category: { equals: filters.category, mode: "insensitive" } });
  }
  if (q) {
    and.push({
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { city: { contains: q, mode: "insensitive" } },
        { state: { contains: q, mode: "insensitive" } },
      ],
    });
  }

  const where = { AND: and };

  const [rows, total] = await Promise.all([
    prisma.sightseeingEntry.findMany({
      where,
      orderBy: [{ city: "asc" }, { name: "asc" }],
      take: limit,
      skip: offset,
      select: SIGHTSEEING_SELECT,
    }),
    prisma.sightseeingEntry.count({ where }),
  ]);

  return {
    items: rows.map((row) => sightseeingDto(row as unknown as Parameters<typeof sightseeingDto>[0])),
    total,
    limit,
    offset,
  };
}

export async function createSightseeingEntry(
  organizationId: string | null,
  input: SightseeingImportRow,
): Promise<SightseeingEntryDto> {
  const row = await prisma.sightseeingEntry.create({
    data: {
      organizationId,
      name: input.name,
      city: input.city,
      state: input.state ?? null,
      country: input.country ?? "India",
      category: input.category ?? "Experience",
      durationHours: input.durationHours ?? 2,
      entryFee: input.entryFee ?? null,
      rating: input.rating ?? null,
    },
    select: SIGHTSEEING_SELECT,
  });
  return sightseeingDto(row as unknown as Parameters<typeof sightseeingDto>[0]);
}

export async function deleteSightseeingEntry(
  organizationId: string,
  id: string,
): Promise<boolean> {
  const result = await prisma.sightseeingEntry.deleteMany({ where: { id, organizationId } });
  return result.count > 0;
}

/** Cities and categories present in the catalogue, for the filter chips. */
export async function catalogFacets(
  organizationId: string,
): Promise<{ destinations: string[]; categories: string[]; cities: string[]; sightseeingCategories: string[] }> {
  const [templates, places] = await Promise.all([
    prisma.itineraryTemplate.findMany({
      where: { isActive: true, ...visibleTo(organizationId) },
      select: { destination: true, category: true },
      distinct: ["destination", "category"],
      take: 500,
    }),
    prisma.sightseeingEntry.findMany({
      where: { isActive: true, ...visibleTo(organizationId) },
      select: { city: true, category: true },
      distinct: ["city", "category"],
      take: 2000,
    }),
  ]);
  const unique = (values: string[]) =>
    Array.from(new Set(values.map((value) => value.trim()).filter(Boolean))).sort((a, b) =>
      a.localeCompare(b),
    );
  return {
    destinations: unique(templates.map((row) => row.destination)),
    categories: unique(templates.map((row) => row.category)),
    cities: unique(places.map((row) => row.city)),
    sightseeingCategories: unique(places.map((row) => row.category)),
  };
}

/* ------------------------------------------------------------------ *
 * Import
 * ------------------------------------------------------------------ */

/** Load a batch of templates. All of them land, or none do. */
export async function importItineraryTemplates(
  organizationId: string | null,
  templates: NormalizedTemplate[],
): Promise<number> {
  const created = await prisma.$transaction(
    templates.map((input) =>
      prisma.itineraryTemplate.create({
        data: {
          organizationId,
          name: input.name,
          destination: input.destination,
          state: input.state ?? null,
          country: input.country,
          category: input.category,
          summary: input.summary ?? null,
          nights: input.nights,
          totalDays: input.totalDays,
          travellers: input.travellers,
          pricePerPerson: input.pricePerPerson,
          currency: input.currency,
          durationType: input.durationType,
          days: {
            create: input.days.map((day, index) => ({
              dayNumber: day.dayNumber || index + 1,
              title: day.title,
              description: day.description || null,
              activities: JSON.stringify(day.activities ?? []),
              meals: day.meals || "CP",
              order: index + 1,
            })),
          },
        },
        select: { id: true },
      }),
    ),
  );
  return created.length;
}

export async function importSightseeingEntries(
  organizationId: string | null,
  entries: SightseeingImportRow[],
): Promise<number> {
  const created = await prisma.$transaction(
    entries.map((entry) =>
      prisma.sightseeingEntry.create({
        data: {
          organizationId,
          name: entry.name,
          city: entry.city,
          state: entry.state ?? null,
          country: entry.country ?? "India",
          category: entry.category ?? "Experience",
          durationHours: entry.durationHours ?? 2,
          entryFee: entry.entryFee ?? null,
          rating: entry.rating ?? null,
        },
        select: { id: true },
      }),
    ),
  );
  return created.length;
}
