export type Row = Record<string, unknown>;
export type ColumnKind = "text" | "number" | "date";
export interface FilterRule {
  field: string;
  operator:
    | "="
    | "!="
    | ">"
    | ">="
    | "<"
    | "<="
    | "contains"
    | "containsAny"
    | "beginsWith"
    | "endsWith"
    | "between"
    | "null"
    | "notNull";
  value: unknown;
}
export interface FilterQuery {
  combinator: "and" | "or";
  rules: (FilterRule | FilterQuery)[];
  not?: boolean;
}
