import { DESTS } from "@/lib/crm-data";

/**
 * Helpers behind Master Listings → Bulk Upload.
 *
 * The Upload button used to capture only the file name and show a success
 * toast, so nothing was ever persisted. These pure helpers parse the CSV the
 * user picks and map each row to the exact shape the `master-listings`
 * collections store, so the caller only has to POST them.
 */

export type BulkListingTab = "Hotels" | "Transports" | "Activities";

export type ParsedListingRows = {
  collection: string;
  rows: Array<Record<string, unknown>>;
  /** Rows the header/mapping could not turn into a listing (missing name). */
  skipped: number;
};

const DEFAULT_CITY = DESTS[0] ?? "Manali";

/** Minimal RFC-4180 CSV reader: handles quoted fields, escaped quotes and CRLF. */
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

const HEADERS: Record<BulkListingTab, string[]> = {
  Hotels: ["Hotel Name", "City", "Category", "Room Type", "Price / Night (₹)", "Status"],
  Transports: ["Vehicle Type", "City", "Seats", "AC", "Per KM Rate (₹)", "Status"],
  Activities: ["Activity Name", "City", "Duration", "Price / Person (₹)", "Status"],
};

const COLLECTIONS: Record<BulkListingTab, string> = {
  Hotels: "hotels",
  Transports: "transports",
  Activities: "activities",
};

const SAMPLE: Record<BulkListingTab, Record<string, string>> = {
  Hotels: {
    "Hotel Name": "Himalayan Grand Resort",
    City: "Manali",
    Category: "5 Star",
    "Room Type": "Deluxe Room",
    "Price / Night (₹)": "4500",
    Status: "Active",
  },
  Transports: {
    "Vehicle Type": "Innova Crysta",
    City: "Manali",
    Seats: "7",
    AC: "AC",
    "Per KM Rate (₹)": "18",
    Status: "Active",
  },
  Activities: {
    "Activity Name": "Solang Valley Paragliding",
    City: "Manali",
    Duration: "2 Hours",
    "Price / Person (₹)": "2500",
    Status: "Active",
  },
};

export function bulkListingHeaders(tab: BulkListingTab): string[] {
  return [...HEADERS[tab]];
}

export function bulkListingSample(tab: BulkListingTab): Record<string, string> {
  return { ...SAMPLE[tab] };
}

function toNumber(value: string, fallback: number): number {
  const trimmed = value.trim();
  if (!trimmed) return fallback;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function textOr(value: string, fallback: string): string {
  const trimmed = value.trim();
  return trimmed || fallback;
}

/** Parses a CSV string into the collection rows for the active tab. */
export function parseListingCsv(tab: BulkListingTab, csvText: string): ParsedListingRows {
  const grid = parseCsv(csvText);
  const collection = COLLECTIONS[tab];
  if (grid.length < 2) return { collection, rows: [], skipped: 0 };

  const [headerRow, ...dataRows] = grid;
  if (!headerRow) return { collection, rows: [], skipped: 0 };
  const headerIndex = new Map<string, number>();
  headerRow.forEach((header, index) => {
    headerIndex.set(header.trim().toLowerCase(), index);
  });
  const cell = (row: string[], header: string): string => {
    const index = headerIndex.get(header.toLowerCase());
    return index === undefined ? "" : (row[index] ?? "");
  };

  let skipped = 0;
  const rows: Array<Record<string, unknown>> = [];
  for (const row of dataRows) {
    if (tab === "Hotels") {
      const name = textOr(cell(row, "Hotel Name"), "");
      if (!name) {
        skipped += 1;
        continue;
      }
      rows.push({
        name,
        city: textOr(cell(row, "City"), DEFAULT_CITY),
        category: textOr(cell(row, "Category"), "3 Star"),
        roomType: textOr(cell(row, "Room Type"), "Deluxe Room"),
        price: toNumber(cell(row, "Price / Night (₹)"), 0),
        status: textOr(cell(row, "Status"), "Active"),
      });
    } else if (tab === "Transports") {
      const vehicle = textOr(cell(row, "Vehicle Type"), "");
      if (!vehicle) {
        skipped += 1;
        continue;
      }
      rows.push({
        vehicle,
        city: textOr(cell(row, "City"), DEFAULT_CITY),
        seats: toNumber(cell(row, "Seats"), 4),
        ac: textOr(cell(row, "AC"), "AC"),
        perKm: toNumber(cell(row, "Per KM Rate (₹)"), 0),
        status: textOr(cell(row, "Status"), "Active"),
      });
    } else {
      const name = textOr(cell(row, "Activity Name"), "");
      if (!name) {
        skipped += 1;
        continue;
      }
      rows.push({
        name,
        city: textOr(cell(row, "City"), DEFAULT_CITY),
        duration: textOr(cell(row, "Duration"), ""),
        price: toNumber(cell(row, "Price / Person (₹)"), 0),
        status: textOr(cell(row, "Status"), "Active"),
      });
    }
  }
  return { collection, rows, skipped };
}
