/**
 * Server-side pagination for list endpoints.
 *
 * Lists never return more than 500 rows: a supplier search can produce
 * thousands of fares, and shipping them all to the browser is how a page
 * becomes unresponsive. `capped` tells the client that rows were dropped so it
 * can say so instead of silently hiding inventory.
 */
export const MAX_LIST_ROWS = 500;
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

export type PaginationInput = {
  page?: number;
  pageSize?: number;
};

export type PaginationMeta = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  maxRows: number;
  capped: boolean;
};

export type Paginated<T> = { items: T[]; pagination: PaginationMeta };

export function paginate<T>(rows: T[], input: PaginationInput = {}): Paginated<T> {
  const cappedRows = rows.slice(0, MAX_LIST_ROWS);
  const total = cappedRows.length;

  const requestedPage = Math.max(1, Math.floor(input.page ?? 1));
  const pageSize = Math.min(
    MAX_PAGE_SIZE,
    Math.max(1, Math.floor(input.pageSize ?? DEFAULT_PAGE_SIZE)),
  );
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(requestedPage, totalPages);
  const start = (page - 1) * pageSize;

  return {
    items: cappedRows.slice(start, start + pageSize),
    pagination: {
      page,
      pageSize,
      total,
      totalPages,
      maxRows: MAX_LIST_ROWS,
      capped: rows.length > MAX_LIST_ROWS,
    },
  };
}
