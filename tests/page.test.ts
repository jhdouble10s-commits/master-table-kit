import { expect, it, vi } from "vitest";
import { queryRows, validatePage, webUrl } from "../src/core";
import { buildTableWorkbook, tableFilename } from "../src/table-export";

const rows = [
  { id: "01", price: "10" },
  { id: "02", price: null },
  { id: "03", price: "2" },
  { id: "04", price: "2" },
];
const columns = [{ field: "id" }, { field: "price", kind: "number" as const }];
it("sorts numeric data, keeps ties stable and puts nulls last", () => {
  const sorted = (descending: boolean) =>
    queryRows(rows, columns, {
      quick: "",
      rules: [],
      sort: { colId: "price", descending },
    }).map((row) => row.id);
  expect(sorted(false)).toEqual(["03", "04", "01", "02"]);
  expect(sorted(true)).toEqual(["01", "03", "04", "02"]);
  expect(rows[0].id).toBe("01");
});
it("rejects incomplete pages but accepts a page beyond a shrunken result", () => {
  expect(() => validatePage({ rows, total: 6 }, 0, 5)).toThrow();
  expect(() => validatePage({ rows: [], total: -1 }, 0, 5)).toThrow();
  expect(validatePage({ rows: [], total: 4 }, 5, 5).total).toBe(4);
});
it("accepts web links without embedded credentials", () => {
  expect(webUrl(" https://example.org/a.png ")).toBe(
    "https://example.org/a.png",
  );
  for (const url of [
    "javascript:alert(1)",
    "data:text/plain,abc",
    "https://user:pass@example.org",
  ])
    expect(webUrl(url)).toBeUndefined();
});
const fields = [{ field: "id", label: "ID" }];
it("writes a workbook across pages and sanitizes filenames", async () => {
  const progress = vi.fn();
  const bytes = await buildTableWorkbook(
    fields,
    async (offset) => ({ rows: rows.slice(offset, offset + 2), total: 4 }),
    new AbortController().signal,
    progress,
  );
  expect([...new Uint8Array(bytes, 0, 2)]).toEqual([80, 75]);
  expect(progress.mock.calls).toEqual([
    [2, 4],
    [4, 4],
  ]);
  expect(tableFilename("A/B")).toBe("A_B.xlsx");
});
it("stops export if the total changes or cancellation is requested", async () => {
  const c = new AbortController();
  await expect(
    buildTableWorkbook(
      fields,
      async (offset) => ({
        rows: rows.slice(offset, offset + 1),
        total: offset ? 2 : 4,
      }),
      c.signal,
      vi.fn(),
    ),
  ).rejects.toThrow(/changed/);
  const load = vi.fn();
  c.abort();
  await expect(
    buildTableWorkbook(fields, load, c.signal, vi.fn()),
  ).rejects.toThrow();
  expect(load).not.toHaveBeenCalled();
});
