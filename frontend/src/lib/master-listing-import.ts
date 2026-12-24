/**
 * Helpers behind Master Listings → Bulk Upload.
 *
 * Parses pasted or uploaded CSV rows with columns:
 *   name, price, city, tags, description, image
 *
 * - Header row is optional
 * - Tags may be separated by commas or pipes (`|`)
 * - Prices may include `₹`, spaces and Indian/standard commas (e.g. "₹4,500")
 * - Invalid rows (missing name or negative/non-numeric price) are tracked separately
 */
import { createListingId, type ListingUnit, type MasterListing } from "@/lib/master-listings";

export type BulkCsvRow = {
  name: string;
  price: number;
  city: string;
  tags: string[];
  description: string;
  image: string;
};

export type ParsedBulkCsv = {
  rows: BulkCsvRow[];
  invalid: number;
  hasHeader: boolean;
};

export const BULK_CSV_HEADERS = ["name", "price", "city", "tags", "description", "image"] as const;

export const BULK_CSV_SAMPLE = [
  "name,price,city,tags,description,image",
  '"Snow Crest Retreat","₹4,500",Manali,"5 Star|Mountain View|Honeymoon","Boutique valley resort with heated rooms and breakfast",',
  '"Innova Crysta",3800,Shimla,"SUV|AC|7 Seater","Comfortable private vehicle for hill transfers",',
].join("\n");

/** RFC-4180 CSV parser: supports quoted fields, escaped quotes, CRLF and blank lines. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (inQuotes) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (char !== "\r") {
      field += char;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((entry) => entry.some((cell) => cell.trim() !== ""));
}

/** Parses prices such as "₹4,500", "₹ 1,25,000.50", "4500", or "Rs. 3,200". */
export function parsePriceValue(raw: string): number | null {
  const cleaned = raw
    .trim()
    .replace(/₹|rs\.?|inr/gi, "")
    .replace(/,/g, "")
    .replace(/\s+/g, "");
  if (!cleaned) return null;
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0) return null;
  return num;
}

/** Splits tags on either pipes (`|`) or commas (`,`), trimming and deduplicating. */
export function parseBulkTags(raw: string): string[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];
  const parts = trimmed.split(/[|,]/);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of parts) {
    const tag = part.trim();
    if (!tag) continue;
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(tag);
  }
  return out;
}

const NAME_HEADERS = new Set([
  "name",
  "title",
  "listing name",
  "hotel name",
  "property name",
  "property / hotel name",
  "vehicle",
  "vehicle name",
  "vehicle type",
  "activity",
  "activity name",
  "tour name",
]);

const PRICE_HEADERS = new Set([
  "price",
  "base price",
  "rate",
  "cost",
  "amount",
  "price / night (₹)",
  "price / person (₹)",
  "price per night",
  "price per day",
  "price per person",
  "per km rate (₹)",
]);

function looksLikeHeaderRow(row: string[]): boolean {
  const first = (row[0] ?? "")
    .trim()
    .toLowerCase()
    .replace(/^\ufeff/, "");
  const second = (row[1] ?? "").trim().toLowerCase();
  return NAME_HEADERS.has(first) || (PRICE_HEADERS.has(second) && first.includes("name"));
}

function findColumnIndex(headerRow: string[], candidates: string[], fallbackIndex: number): number {
  const normalized = headerRow.map((h) =>
    h
      .trim()
      .toLowerCase()
      .replace(/^\ufeff/, ""),
  );
  for (const candidate of candidates) {
    const idx = normalized.indexOf(candidate);
    if (idx !== -1) return idx;
  }
  const fuzzy = normalized.findIndex((h) => candidates.some((c) => h.includes(c)));
  return fuzzy !== -1 ? fuzzy : fallbackIndex;
}

/**
 * Parses CSV text into validated bulk listing rows.
 * Supports optional header row, flexible header names, ₹/comma prices, and pipe/comma tags.
 */
export function parseBulkListingsCsv(csvText: string): ParsedBulkCsv {
  const grid = parseCsv(csvText.replace(/^\ufeff/, ""));
  if (grid.length === 0) {
    return { rows: [], invalid: 0, hasHeader: false };
  }

  const firstRow = grid[0]!;
  const hasHeader = looksLikeHeaderRow(firstRow);
  const dataRows = hasHeader ? grid.slice(1) : grid;

  const colMap = hasHeader
    ? {
        name: findColumnIndex(firstRow, [...NAME_HEADERS], 0),
        price: findColumnIndex(firstRow, [...PRICE_HEADERS], 1),
        city: findColumnIndex(firstRow, ["city", "location", "destination"], 2),
        tags: findColumnIndex(firstRow, ["tags", "vibes", "tag", "category"], 3),
        description: findColumnIndex(firstRow, ["description", "desc", "notes", "summary"], 4),
        image: findColumnIndex(firstRow, ["image", "photo", "cover photo", "image url", "url"], 5),
      }
    : { name: 0, price: 1, city: 2, tags: 3, description: 4, image: 5 };

  const rows: BulkCsvRow[] = [];
  let invalid = 0;

  for (const row of dataRows) {
    const name = (row[colMap.name] ?? "").trim();
    const price = parsePriceValue(row[colMap.price] ?? "");
    if (!name || price === null) {
      invalid += 1;
      continue;
    }
    rows.push({
      name,
      price,
      city: (row[colMap.city] ?? "").trim(),
      tags: parseBulkTags(row[colMap.tags] ?? ""),
      description: (row[colMap.description] ?? "").trim(),
      image: (row[colMap.image] ?? "").trim(),
    });
  }

  return { rows, invalid, hasHeader };
}

/**
 * Splits parsed bulk rows into newly importable MasterListing records and duplicates
 * (case-insensitive match on name within the target type, including duplicates within the CSV).
 */
export function buildBulkImportBatch(
  rows: BulkCsvRow[],
  existingItems: MasterListing[],
  targetType: string,
  unit: ListingUnit,
): { toCreate: MasterListing[]; duplicates: number } {
  const existingNames = new Set(
    existingItems
      .filter((item) => item.type === targetType)
      .map((item) => item.name.trim().toLowerCase()),
  );

  const now = new Date().toISOString();
  const toCreate: MasterListing[] = [];
  let duplicates = 0;

  for (const row of rows) {
    const key = row.name.trim().toLowerCase();
    if (!key) continue;
    if (existingNames.has(key)) {
      duplicates += 1;
      continue;
    }
    existingNames.add(key);
    toCreate.push({
      id: createListingId("ml"),
      type: targetType,
      name: row.name.trim(),
      price: row.price,
      unit,
      city: row.city.trim(),
      tags: row.tags,
      description: row.description.trim(),
      image: row.image.trim(),
      createdAt: now,
      updatedAt: now,
    });
  }

  return { toCreate, duplicates };
}
