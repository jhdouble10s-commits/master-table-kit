import { dateOnly } from "./date.js";
import type { Row, ColumnKind, FilterRule, FilterQuery } from "./types.js";
export type { ColumnKind, FilterQuery } from "./types.js";
export const emptyFilterQuery = (): FilterQuery => ({
  combinator: "and",
  rules: [],
});

const isGroup = (item: FilterRule | FilterQuery): item is FilterQuery =>
  "rules" in item;

const isEmpty = (value: unknown) =>
  value == null || (typeof value === "string" && value.trim() === "");

const range = (value: unknown): [unknown, unknown] => {
  if (Array.isArray(value)) return [value[0], value[1]];
  const [start = "", end = ""] = String(value ?? "").split(",");
  return [start, end];
};

export function comparable(value: unknown, kind: ColumnKind): number | string | null {
  if (kind === "number") {
    if (isEmpty(value)) return null;
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
  }
  if (kind === "date") return dateOnly(value);
  return String(value ?? "").toLocaleLowerCase();
}

function matchesRule(
  rule: FilterRule,
  row: Row,
  kinds: Record<string, ColumnKind>,
) {
  const value = row[rule.field];
  if (rule.operator === "null") return isEmpty(value);
  if (rule.operator === "notNull") return !isEmpty(value);

  const kind = kinds[rule.field] || "text";
  const left = comparable(value, kind);
  if (left == null) return false;

  if (rule.operator === "between") {
    const [startValue, endValue] = range(rule.value);
    const start = comparable(startValue, kind);
    const end = comparable(endValue, kind);
    return start != null && end != null && left >= start && left <= end;
  }

  const right = comparable(rule.value, kind);
  if (right == null) return false;
  switch (rule.operator) {
    case "=":
      return left === right;
    case "!=":
      return left !== right;
    case ">":
      return left > right;
    case ">=":
      return left >= right;
    case "<":
      return left < right;
    case "<=":
      return left <= right;
    case "contains":
      return String(left).includes(String(right));
    case "containsAny": {
      const terms = String(rule.value ?? "")
        .split(/[\s,]+/u)
        .filter(Boolean);
      return terms.some((term) =>
        String(left).includes(term.toLocaleLowerCase()),
      );
    }
    case "beginsWith":
      return String(left).startsWith(String(right));
    case "endsWith":
      return String(left).endsWith(String(right));
    default:
      return false;
  }
}

export function matchesFilterQuery(
  query: FilterQuery,
  row: Row,
  kinds: Record<string, ColumnKind>,
): boolean {
  if (!query.rules.length) return true;
  const results = query.rules.map((item) =>
    isGroup(item)
      ? matchesFilterQuery(item, row, kinds)
      : matchesRule(item, row, kinds),
  );
  const matched =
    query.combinator === "or" ? results.some(Boolean) : results.every(Boolean);
  return query.not ? !matched : matched;
}

export function filterRuleCount(query: FilterQuery): number {
  return query.rules.reduce(
    (count, item) => count + (isGroup(item) ? filterRuleCount(item) : 1),
    0,
  );
}

export function filterRuleLabels(query: FilterQuery): string[] {
  return query.rules.flatMap((item) => {
    if (isGroup(item)) return filterRuleLabels(item);
    const operator =
      {
        "=": "=",
        "!=": "≠",
        ">": ">",
        ">=": "≥",
        "<": "<",
        "<=": "≤",
        contains: "contains",
        containsAny: "contains",
        beginsWith: "starts with",
        endsWith: "ends with",
        between: "between",
        null: "is empty",
        notNull: "is not empty",
      }[item.operator] || item.operator;
    if (item.operator === "null" || item.operator === "notNull")
      return `${item.field} ${operator}`;
    const value = Array.isArray(item.value)
      ? item.value.join(" ~ ")
      : String(item.value ?? "");
    return `${item.field} ${operator} ${value}`;
  });
}

export type FilterChip = { path: number[]; label: string };

export function filterChips(
  query: FilterQuery,
  parent: number[] = [],
): FilterChip[] {
  return query.rules.flatMap((item, index) => {
    const path = [...parent, index];
    if (isGroup(item)) return filterChips(item, path);
    const label = filterRuleLabels({ combinator: "and", rules: [item] })[0];
    return [{ path, label }];
  });
}

export function removeFilterRule(
  query: FilterQuery,
  path: number[],
): FilterQuery {
  if (!path.length) return query;
  const [index, ...rest] = path;
  return {
    ...query,
    rules: query.rules.flatMap((item, itemIndex) => {
      if (itemIndex !== index) return [item];
      if (!rest.length) return [];
      if (!isGroup(item)) return [item];
      const updated = removeFilterRule(item, rest);
      return updated.rules.length ? [updated] : [];
    }),
  };
}
