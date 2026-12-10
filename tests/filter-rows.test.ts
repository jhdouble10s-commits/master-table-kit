import { describe, expect, it } from "vitest";
import { filterRows, matchesFilterQuery } from "../src/core";
const rows = [
  { name: "Blue Shirt", price: 20 },
  { name: "Red Hat", price: 30 },
  { name: "Green Coat", price: 50 },
];
const kinds = { name: "text", price: "number" } as const;
describe("public filtering pipeline", () => {
  it("ORs quick terms and ANDs column filters without mutating source", () => {
    const result = filterRows(rows, ["name", "price"], kinds, {
      quick: "shirt,\nHAT",
      rules: [{ field: "price", operator: ">", value: 25 }],
    });
    expect(result).toEqual([rows[1]]);
    expect(rows).toHaveLength(3);
  });
  it("combines a nested query with column rules", () => {
    expect(
      filterRows(rows, ["name"], kinds, {
        quick: "",
        rules: [],
        query: {
          combinator: "or",
          not: true,
          rules: [{ field: "name", operator: "contains", value: "coat" }],
        },
      }),
    ).toEqual(rows.slice(0, 2));
  });
  it("rejects invalid numeric and date values", () => {
    expect(
      matchesFilterQuery(
        {
          combinator: "and",
          rules: [{ field: "price", operator: ">", value: 0 }],
        },
        { price: "unknown" },
        kinds,
      ),
    ).toBe(false);
    expect(
      matchesFilterQuery(
        {
          combinator: "and",
          rules: [
            {
              field: "date",
              operator: "between",
              value: ["2026-01-01", "2026-12-31"],
            },
          ],
        },
        { date: "bad date" },
        { date: "date" },
      ),
    ).toBe(false);
  });
});
