/**
 * One list of report keys for the screen, the API, Excel and PDF.
 *
 * There used to be three hand-written copies of this list in the reports
 * router and a fourth in the export service. A new report was then valid on
 * screen but exported as a different report — or not at all. Everything now
 * reads from here, and `isNamedReport` decides which builder owns a key in
 * exactly one place.
 */

/** Broad reports that have their own builder. */
export const CORE_REPORT_KEYS = [
  "sales",
  "bookings",
  "operations",
  "finance",
  "b2b",
  "marketing",
  "team",
  "destination",
  "supplier",
  "cancellation",
  "refund",
  "commission",
  "tcs",
  "agent",
] as const;

/** Reports with a dedicated builder (a few also appear in CORE_REPORT_KEYS). */
export const SPECIAL_REPORT_KEYS = [
  "destination",
  "cancellation",
  "refund",
  "commission",
  "tcs",
  "supplier",
  "agent",
] as const;

/** Reports that group real records by one field. */
export const GENERIC_REPORT_KEYS = [
  "revenue-by-month",
  "revenue-by-branch",
  "revenue-by-owner",
  "bookings-by-status",
  "bookings-by-destination",
  "leads-by-source",
  "leads-by-status",
  "leads-by-owner",
  "leads-by-destination",
  "visa-by-country",
  "visa-by-status",
  "support-by-status",
  "support-by-priority",
  "flight-by-status",
  "hotel-by-status",
  "package-by-status",
  "transfer-by-status",
  "group-by-status",
  "invoice-by-status",
  "expense-by-vendor",
  "agent-by-status",
  "supplier-by-status",
  "task-by-status",
  "campaign-by-status",
  "customer-by-type",
  "customer-by-status",
  "operations-by-status",
  "invoices-by-payment-mode",
  "visa-by-destination",
  "quotations-by-status",
  "quotations-by-destination",
  "leads-by-branch",
  "customers-by-branch",
  "tasks-by-owner",
  "flights-by-destination",
  "hotels-by-destination",
  "packages-by-destination",
  "transfers-by-type",
] as const;

/** Every report the UI can ask for. */
export const REPORT_KEYS = [
  ...CORE_REPORT_KEYS,
  ...GENERIC_REPORT_KEYS.filter((key) => !(CORE_REPORT_KEYS as readonly string[]).includes(key)),
] as const;

const NAMED = new Set<string>([...SPECIAL_REPORT_KEYS, ...GENERIC_REPORT_KEYS]);
const ALL = new Set<string>(REPORT_KEYS);

/** Does this key belong to a named (row-based) report instead of a broad one? */
export const isNamedReport = (report: string): boolean => NAMED.has(report);

/** Guard for callers that accept a report name from a URL. */
export const isReportKey = (report: string): boolean => ALL.has(report);

/** "leads-by-source" → "Leads by source" for file names and PDF headings. */
export const reportTitle = (report: string): string =>
  report
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
