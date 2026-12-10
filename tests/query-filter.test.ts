import { describe, expect, it } from "vitest";
import {
  filterRuleCount,
  matchesFilterQuery,
  removeFilterRule,
  type FilterQuery,
} from "../src/core";

const kinds = { name: "text", amount: "number", ordered: "date" } as const;
const row = {
  name: "Blue Shirt",
  amount: "20",
  ordered: "2026-10-30T23:00:00",
};

describe("query filter", () => {
  it("supports nested AND/OR groups", () => {
    const query: FilterQuery = {
      combinator: "and",
      rules: [
        { field: "amount", operator: "between", value: [10, 30] },
        {
          combinator: "or",
          rules: [
            { field: "name", operator: "contains", value: "shirt" },
            { field: "name", operator: "=", value: "pants" },
          ],
        },
      ],
    };
    expect(matchesFilterQuery(query, row, kinds)).toBe(true);
    expect(filterRuleCount(query)).toBe(3);
  });

  it("matches any whitespace or comma separated sequential text value", () => {
    const query: FilterQuery = {
      combinator: "and",
      rules: [
        {
          field: "name",
          operator: "containsAny",
          value: "pants,\n SHIRT  hat",
        },
      ],
    };
    expect(matchesFilterQuery(query, row, kinds)).toBe(true);
    expect(matchesFilterQuery(query, { ...row, name: "coat" }, kinds)).toBe(
      false,
    );
    const ordinary: FilterQuery = {
      combinator: "and",
      rules: [{ field: "name", operator: "contains", value: "Blue Shirt" }],
    };
    expect(matchesFilterQuery(ordinary, row, kinds)).toBe(true);
  });

  it("uses inclusive day precision for date ranges", () => {
    const query: FilterQuery = {
      combinator: "and",
      rules: [
        {
          field: "ordered",
          operator: "between",
          value: ["2026-10-30", "2026-10-30"],
        },
      ],
    };
    expect(matchesFilterQuery(query, row, kinds)).toBe(true);
  });

  it("handles empty and non-empty values", () => {
    expect(
      matchesFilterQuery(
        {
          combinator: "and",
          rules: [{ field: "missing", operator: "null", value: "" }],
        },
        row,
        { ...kinds, missing: "text" },
      ),
    ).toBe(true);
  });

  it("removes empty nested groups with the last chip", () => {
    const query: FilterQuery = {
      combinator: "or",
      rules: [
        {
          combinator: "and",
          rules: [{ field: "name", operator: "=", value: "Blue Shirt" }],
        },
      ],
    };
    expect(removeFilterRule(query, [0, 0]).rules).toEqual([]);
  });
});
