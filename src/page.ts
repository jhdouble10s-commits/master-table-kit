import type { Row, ColumnKind } from "./types.js";
import { filterRows, type FilterState } from "./filter-rows.js";
import { comparable } from "./query-filter.js";

export interface PageRequest extends FilterState {
  offset: number;
  size: number;
  sort?: { colId: string; descending: boolean };
}
export type TablePage<T extends Row> = { rows: T[]; total: number };
export type PageLoader<T extends Row> = (
  request: PageRequest,
  signal: AbortSignal,
) => Promise<TablePage<T>>;
export type Field = { field: string; kind?: ColumnKind };

export function queryRows<T extends Row>(
  rows: T[],
  columns: Field[],
  query: Omit<PageRequest, "offset" | "size">,
) {
  const kinds = Object.fromEntries(
    columns.map((c) => [c.field, c.kind ?? "text"]),
  );
  const filtered = filterRows(
    rows,
    columns.map((c) => c.field),
    kinds,
    query,
  );
  if (!query.sort) return filtered;
  const { colId, descending } = query.sort;
  const kind = kinds[colId] ?? "text";
  // Sort a copy. Empty and invalid values belong at the end in both directions.
  return filtered
    .map((row) => ({
      row,
      key: row[colId] == null ? null : comparable(row[colId], kind),
    }))
    .sort((a, b) => {
      if (a.key === b.key) return 0;
      if (a.key === null) return 1;
      if (b.key === null) return -1;
      return (a.key < b.key ? -1 : 1) * (descending ? -1 : 1);
    })
    .map(({ row }) => row);
}

export function validatePage<T extends Row>(
  page: TablePage<T>,
  offset: number,
  size: number,
) {
  if (
    !Number.isSafeInteger(page.total) ||
    page.total < 0 ||
    !Array.isArray(page.rows) ||
    page.rows.length !== Math.min(size, Math.max(0, page.total - offset))
  )
    throw new Error("Incomplete page.");
  return page;
}
