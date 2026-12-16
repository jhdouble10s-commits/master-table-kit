import type { ColumnKind, FilterQuery, FilterRule, Row } from "./types.js";
import { matchesFilterQuery } from "./query-filter.js";
export interface FilterState {
  quick: string;
  rules: FilterRule[];
  query?: FilterQuery;
}
/** Commas/newlines separate quick-search alternatives; column rules are ANDed. */
export function filterRows<T extends Row>(
  rows: T[],
  fields: string[],
  kinds: Record<string, ColumnKind>,
  state: FilterState,
): T[] {
  const terms = state.quick
    .toLocaleLowerCase()
    .split(/[,\r\n]+/u)
    .map((s) => s.trim())
    .filter(Boolean);
  return rows.filter((row) => {
    const text = !terms.length
      ? ""
      : fields
          .map((field) => String(row[field] ?? ""))
          .join("\n")
          .toLocaleLowerCase();
    return (
      (!terms.length || terms.some((term) => text.includes(term))) &&
      (!state.query || matchesFilterQuery(state.query, row, kinds)) &&
      matchesFilterQuery({ combinator: "and", rules: state.rules }, row, kinds)
    );
  });
}
