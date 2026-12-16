# Master Table Kit

React tables for local arrays and paged APIs, built on **AG Grid Community**. Includes a standalone TypeScript filter engine. MIT licensed.

[한국어 안내](#한국어-안내) · [Mobile and dark theme](docs/mobile-dark.png)

![Inventory demo with synthetic product data](docs/inventory.png)

- Sortable, resizable columns; pagination; optional multi-row selection.
- Global search: comma/newline-separated terms match **any** term.
- Column search: text, numbers, dates, inclusive ranges, empty/non-empty values; rules combine with **AND**.
- Nested AND/OR/NOT filter queries through the API.
- Removable filter chips, keyboard navigation, focused-cell copy, and scoped CSS.
- No database, authentication, backend, or application data required.

## Install

Download the [compiled package](https://github.com/jhdouble10s-commits/master-table-kit/releases/download/v1.0.0/master-table-kit-1.0.0.tgz) and install the local file. This works with npm configurations that block Git dependencies.

```sh
npm install ./master-table-kit-1.0.0.tgz ag-grid-community@^36.2.0 ag-grid-react@^36.2.0
```

Alternatively, install from the GitHub tag if your package manager allows Git dependencies and build scripts.

```sh
npm install github:jhdouble10s-commits/master-table-kit#v1.0.0 ag-grid-community@^36.2.0 ag-grid-react@^36.2.0
```

Your application must also have React and React DOM installed. Peer ranges allow React 18.3 and 19; this release is tested with React 19.3.1 and AG Grid 36.2.0. Git installs run the package's `prepare` build; use Node 24+ with npm and Git available. Do not disable lifecycle scripts for source installs.

## RowSourceTable

Use `RowSourceTable` for page-scoped selection, column filters, server queries, sorting, image previews and XLSX downloads. The original `DataTable`, `ColumnSearch`, CSS classes and `/core` exports remain available. When moving from v0.1.0, update package imports from `socp-table-kit` to `master-table-kit`, including the stylesheet. The original Git tag remains available.

```tsx
"use client";
import { useState } from "react";
import {
  createTableView,
  RowSourceTable,
  type TableColumn,
} from "master-table-kit";
import "master-table-kit/styles.css";

type Item = { id: string; name: string; price: number };
const rows: Item[] = [
  { id: "001", name: "Canvas tote", price: 24 },
  { id: "002", name: "Notebook", price: 8 },
];
const columns: TableColumn<Item>[] = [
  { field: "id", headerName: "Item ID", width: 120 },
  { field: "name", headerName: "Product", flex: 1 },
  { field: "price", headerName: "Price", kind: "number" },
];
const getRowId = (item: Item) => item.id;

export default function Inventory() {
  const [view] = useState(createTableView);
  const [count, setCount] = useState(0);
  return (
    <RowSourceTable
      name="Inventory"
      rows={rows}
      columns={columns}
      getRowId={getRowId}
      exportName="Inventory"
      view={view}
      toolbar={<span>{count} selected</span>}
      onSelectionChange={(items) => setCount(items.length)}
    />
  );
}
```

### Server paging

Pass exactly one of `rows` or `loadPage`. Use a stable loader reference. The [demo](demo/main.tsx) simulates an asynchronous server with synthetic data.

```tsx
import type { PageLoader } from "master-table-kit";

const loadPage: PageLoader<Item> = async (request, signal) => {
  const response = await fetch("/api/inventory", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
    signal,
  });
  if (!response.ok) throw new Error("Request failed");
  return response.json();
};

// Inside your component
<RowSourceTable columns={columns} loadPage={loadPage} getRowId={getRowId} />;
```

- Requests include zero-based `offset`, `size`, `quick`, `rules` and optional `sort` with `colId` (the field key) and `descending`. Filter and sort before slicing. The server must enforce authorization and validate fields, operators and page sizes.
- Return `{ rows, total }` with the total **filtered** count and a full page, except at the end. Use a stable tie-breaker for consistent paging. The component cancels stale loads and offers retry on failure. Change `refreshKey` to reload.
- Use `queryRows(rows, columns, request)` from `master-table-kit/core` to apply the same filters and sort order to an in-memory array.

### Display and export options

| Option                         | Behavior                                                                                                                                                                                             |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `getRowId`                     | Required unique, stable string ID. Checkboxes select rows on the current page.                                                                                                                       |
| `pageSize`, `height`           | Initial page size (50) and grid height (520px).                                                                                                                                                      |
| `columns`                      | Flat field keys with AG Grid definitions. Use `kind` for number and date comparisons. Search menus display column labels.                                                                            |
| `view`                         | Keep one `createTableView()` per tab in the parent. Remount with a different React key when switching tabs. Search, sort, page, scroll and resized widths are held in memory.                        |
| `links`                        | Map a field to `{ urlField, label? }`. HTTP(S) image paths support hover and dialog previews. Only enable this for trusted image sources.                                                            |
| `toolbar`, `name`, `className` | Custom actions, accessible table name and container class.                                                                                                                                           |
| `exportName`                   | Enables XLSX export of filtered rows across pages. Reads raw values for columns without `hide: true`. Remote loaders receive up to 1,000 rows per call. The workbook is assembled in browser memory. |

Search, sorting and export use flat row values. Only provide authorized data to the browser. Hidden columns are a display setting. The package contains no application credentials, database adapter or business logic.

## DataTable example

```tsx
import { DataTable, type TableColumn } from "master-table-kit";
import "master-table-kit/styles.css";

type Product = { id: string; name: string; price: number; ordered: string };
const rows: Product[] = [
  { id: "1", name: "Blue Shirt", price: 20, ordered: "2026-12-01" },
  { id: "2", name: "Red Hat", price: 30, ordered: "2026-12-05" },
];
const columns: TableColumn<Product>[] = [
  { field: "id", headerName: "ID", width: 90 },
  { field: "name", flex: 1 },
  { field: "price", kind: "number" },
  { field: "ordered", kind: "date" },
];

export default function App() {
  return <DataTable rows={rows} columns={columns} getRowId={(row) => row.id} />;
}
```

Columns accept AG Grid `ColDef` options plus `kind` (`text`, `number`, or `date`; default `text`). Use flat record keys for searchable fields. `headerName` changes the grid header; the filter chooser currently displays the field key. Search evaluates raw row values, not formatted cell output or value getters.

### Props

| Prop                         | Description                                                                                                               |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `rows`, `columns`            | Required records and column definitions. Memoize these when creating them inside a component.                             |
| `height`                     | Grid height; defaults to 520px.                                                                                           |
| `pageSize`                   | Initial page size, defaults to 50.                                                                                        |
| `loading`                    | Displays AG Grid's loading state.                                                                                         |
| `getRowId`                   | Stable ID callback, recommended when rows update or selection is enabled.                                                 |
| `defaultFilters`             | Initial uncontrolled `{ quick, rules, query? }` state.                                                                    |
| `filters`, `onFiltersChange` | Controlled filter state and change callback. Supply both for editable controlled filtering.                               |
| `onSelectionChange`          | Enables multi-row selection and reports selected records. Filtering may remove selected rows.                             |
| `gridOptions`                | Additional AG Grid options, including theme, renderers and event callbacks. Managed rows/columns/modules take precedence. |
| `className`                  | Additional class on the outer section.                                                                                    |

For controlled filtering:

```tsx
const [filters, setFilters] = useState<FilterState>({ quick: "", rules: [] });
<DataTable
  rows={rows}
  columns={columns}
  filters={filters}
  onFiltersChange={setFilters}
/>;
```

Import `useState` from React and `FilterState` from `master-table-kit`. Reset clears quick search, column rules, and the programmatic query. Nested query groups can be supplied via `filters.query`; this release does not include a visual nested-group editor.

### Standalone column search

```tsx
<ColumnSearch
  columns={["name", "price"]}
  kinds={{ name: "text", price: "number" }}
  rules={rules}
  onChange={setRules}
/>
```

Import `ColumnSearch` and `FilterRule` from the package, keep `rules` in `useState<FilterRule[]>([])`, and import the CSS. Click a column, choose an operator, then enter a value and press Enter. Use Up/Down and Enter for menus, Escape to close, and Backspace to return to column selection. Numeric/date ranges require both endpoints. UI labels currently use English.

### Filter engine without React

```ts
import { filterRows, type FilterQuery } from "master-table-kit/core";

const query: FilterQuery = {
  combinator: "and",
  rules: [{ field: "price", operator: "between", value: [10, 30] }],
};
const result = filterRows(
  rows,
  ["name", "price"],
  { name: "text", price: "number" },
  {
    quick: "shirt,hat",
    rules: [],
    query,
  },
);
```

The `/core` entry has no React or AG Grid imports and works in Node. It also exports `matchesFilterQuery`, `emptyFilterQuery`, `filterRuleCount`, `filterRuleLabels`, `filterChips`, `removeFilterRule`, and `dateOnly`.

Supported operators: `=`, `!=`, `>`, `>=`, `<`, `<=`, `contains`, `containsAny`, `beginsWith`, `endsWith`, `between`, `null`, `notNull`. `containsAny` splits on whitespace and commas. Text comparisons are case insensitive. Empty means null, undefined, or whitespace-only text. Numbers must be finite. Dates use the runtime's local calendar day; use consistent ISO date inputs and runtime time zones for consistent server/client results. Empty groups match all rows. Empty nested groups are pruned when their final rule is removed.

## Styling and framework use

Import `master-table-kit/styles.css` once. Custom selectors use the `stk-` prefix; no global styles or Tailwind installation is required. Override `--stk-border`, `--stk-bg`, `--stk-text`, `--stk-accent`, and `--stk-soft` on `.stk-table` and `.stk-column-search`. The grid theme is separately configurable via `gridOptions.theme`.

For Next.js, render the table from a client component (`'use client'`) and import CSS in the application's appropriate global stylesheet entry. The table needs a browser DOM; the core filter functions do not. Use the loader contract above for remote data. This is a React library, not a native Vue/Angular component.

## Development

```sh
npm ci
npm run check       # TypeScript build, tests, and demo production build
npm run demo        # Local interactive demo with synthetic data
npm pack           # Installable .tgz with compiled JS, types, and CSS
```

Use Node 24+. The GitHub CI runs the same checks. Tests cover filter semantics, keyboard range entry, removing chips, resetting filters, and controlled state. See [NOTICE.md](NOTICE.md) for attribution and dependency notes.

## 한국어 안내

공통 테이블을 독립적으로 사용할 수 있는 React 패키지입니다. [배포 파일](https://github.com/jhdouble10s-commits/master-table-kit/releases/tag/v1.0.0)을 받아 위 명령으로 설치하고 `RowSourceTable`과 CSS를 가져오세요. 로컬 배열은 `rows`, 서버 조회는 `loadPage`로 연결합니다. 전체 선택은 현재 페이지에 적용되고 엑셀에는 검색 결과 전체가 저장됩니다. 기존 `DataTable`과 `ColumnSearch`도 유지합니다. DB 연결이나 원본 프로그램은 필요하지 않습니다. 숫자·날짜 컬럼에는 `kind`를 명시하세요. 필터 로직만 필요하면 `master-table-kit/core`를 사용하세요. 현재 UI 문구는 영어이며, 중첩 AND/OR 조건은 API로 설정할 수 있습니다.

## License

[MIT](LICENSE). Third-party dependencies retain their own licenses.
