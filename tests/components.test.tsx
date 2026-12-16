// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { ColumnSearch } from "../src/column-search";
import type { FilterRule } from "../src/types";
// Isolate the library's toolbar contract from AG Grid's DOM virtualization.
vi.mock("ag-grid-react", () => ({
  AgGridReact: ({ rowData }: { rowData: unknown[] }) => (
    <div data-testid="grid">{JSON.stringify(rowData)}</div>
  ),
}));
import { DataTable } from "../src/data-table";
import { RowSourceTable } from "../src/row-source-table";
import type { PageLoader, TablePage } from "../src/page";
afterEach(cleanup);
describe("React integration", () => {
  it("adds and removes a numeric range through keyboard interaction", async () => {
    const user = userEvent.setup();
    function Harness() {
      const [rules, setRules] = useState<FilterRule[]>([]);
      return (
        <ColumnSearch
          columns={["price"]}
          kinds={{ price: "number" }}
          rules={rules}
          onChange={setRules}
        />
      );
    }
    render(<Harness />);
    await user.click(screen.getByLabelText("Column search"));
    await user.keyboard("{Enter}");
    await user.click(screen.getByRole("option", { name: "between" }));
    await user.type(screen.getByLabelText("price filter value"), "10");
    await user.type(screen.getByLabelText("price range end"), "30{Enter}");
    const chip = screen.getByRole("button", {
      name: "price between 10 ~ 30 remove filter",
    });
    expect(chip).toBeTruthy();
    await user.click(chip);
    expect(screen.queryByRole("button", { name: /remove filter/ })).toBeNull();
  });
  it("filters table rows and resets through the toolbar", async () => {
    const user = userEvent.setup();
    render(
      <DataTable
        rows={[{ name: "Blue Shirt" }, { name: "Red Hat" }]}
        columns={[{ field: "name" }]}
      />,
    );
    await user.type(screen.getByLabelText("Search all columns"), "shirt");
    expect(screen.getByTestId("grid").textContent).toContain("Blue Shirt");
    expect(screen.getByTestId("grid").textContent).not.toContain("Red Hat");
    expect(screen.getByRole("status").textContent).toBe("1 / 2 rows");
    await user.click(screen.getByRole("button", { name: "Reset filters" }));
    expect(screen.getByRole("status").textContent).toBe("2 / 2 rows");
  });
  it("reports changes without mutating controlled filters", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <DataTable
        rows={[{ name: "Blue" }]}
        columns={[{ field: "name" }]}
        filters={{ quick: "", rules: [] }}
        onFiltersChange={onChange}
      />,
    );
    await user.type(screen.getByLabelText("Search all columns"), "b");
    expect(onChange).toHaveBeenCalledWith({ quick: "b", rules: [] });
    expect(
      (screen.getByLabelText("Search all columns") as HTMLTextAreaElement)
        .value,
    ).toBe("");
  });
});

type Item = { id: string; name: string };
const identity = (row: Item) => row.id;
const fields = [{ field: "name" as const, headerName: "Product" }];
it("discards a superseded server response and retries a failed refresh", async () => {
  const user = userEvent.setup();
  const pending: {
    signal: AbortSignal;
    resolve: (page: TablePage<Item>) => void;
    reject: () => void;
  }[] = [];
  const load: PageLoader<Item> = (_, signal) =>
    new Promise((resolve, reject) => pending.push({ resolve, reject, signal }));
  function table(refreshKey: number) {
    return (
      <RowSourceTable
        columns={fields}
        getRowId={identity}
        loadPage={load}
        refreshKey={refreshKey}
      />
    );
  }
  const view = render(table(1));
  view.rerender(table(2));
  expect(pending[0].signal.aborted).toBe(true);
  pending[1].resolve({ total: 1, rows: [{ id: "a", name: "latest" }] });
  expect(await screen.findByText(/latest/)).toBeTruthy();
  pending[0].resolve({ total: 1, rows: [{ id: "b", name: "stale" }] });
  await user.click(screen.getByLabelText("Column search"));
  expect(screen.getByRole("option", { name: "Product" })).toBeTruthy();
  expect(screen.queryByText(/stale/)).toBeNull();
  view.rerender(table(3));
  pending[2].reject();
  await user.click(await screen.findByText("Retry"));
  pending[3].resolve({ total: 1, rows: [{ id: "d", name: "restored" }] });
  expect(await screen.findByText(/restored/)).toBeTruthy();
});
