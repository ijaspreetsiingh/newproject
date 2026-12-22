export type Pagination = {
  page: number;
  pageSize: number;
  skip: number;
  take: number;
  cursor?: string;
  hasMore?: boolean;
};

const clamp = (n: number, min: number, max: number) => Math.min(Math.max(n, min), max);

/**
 * Normalises page / pageSize query params into a safe Prisma skip/take pair.
 *
 * Offset-based pagination. pageSize ceiling raised to 1000 so large exports
 * and busy module screens can fetch more per round trip without hitting the
 * old 500-row wall.
 */
export function getPagination(query: Record<string, unknown>, defaultSize = 25): Pagination {
  const page = clamp(Number(query.page) || 1, 1, 1_000);
  const pageSize = clamp(Number(query.pageSize) || defaultSize, 1, 1_000);
  return { page, pageSize, skip: (page - 1) * pageSize, take: pageSize };
}

/**
 * Cursor-based pagination params for deep scrolling past large datasets.
 *
 * Uses the last item's `id` as the cursor: the next page fetches items whose
 * id sorts after the cursor, avoiding the `skip` cost that grows with depth.
 *
 * Query params:
 *   cursor  – id of the last item from the previous page
 *   limit   – page size (default 100, max 1000)
 *   order   – "asc" | "desc" sort direction on the cursor field
 */
export type CursorPagination = {
  cursor: string | undefined;
  take: number;
  order: "asc" | "desc";
};

export function getCursorPagination(
  query: Record<string, unknown>,
  defaultSize = 100,
): CursorPagination {
  const cursor = typeof query.cursor === "string" ? query.cursor : undefined;
  const take = clamp(Number(query.limit) || defaultSize, 1, 1_000);
  const order = query.order === "asc" ? "asc" : "desc";
  return { cursor, take, order };
}

/**
 * Prisma findMany options for cursor-based pagination.
 *
 * Fetches `take + 1` items so the caller can detect `hasMore`. The cursor
 * item itself is excluded via `skip: 1` when a cursor is present.
 */
export function cursorFindOptions<TOrderBy>(
  orderBy: TOrderBy,
  cp: CursorPagination,
) {
  return {
    orderBy,
    ...(cp.cursor ? { cursor: { id: cp.cursor }, skip: 1 } : {}),
    take: cp.take + 1,
  };
}

/**
 * Splits the fetched items into the page and a hasMore flag.
 *
 * When `cursorFindOptions` fetched `take + 1` items, the extra item signals
 * that more pages exist. Returns `{ items, hasMore }`.
 */
export function cursorSlice<T>(items: T[], take: number) {
  const hasMore = items.length > take;
  return { items: hasMore ? items.slice(0, take) : items, hasMore };
}

export function paginated<T>(items: T[], total: number, p: Pagination) {
  return {
    items,
    meta: {
      page: p.page,
      pageSize: p.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / p.pageSize)),
    },
  };
}

export function paginatedCursor<T extends { id: string }>(items: T[], cp: CursorPagination) {
  const { items: page, hasMore } = cursorSlice(items, cp.take);
  return {
    items: page,
    meta: {
      cursor: page[page.length - 1]?.id ?? null,
      hasMore,
      take: cp.take,
      order: cp.order,
    },
  };
}
