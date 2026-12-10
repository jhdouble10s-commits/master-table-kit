# SOCP Table Kit

Reusable React tables and column filters extracted from SOCP_DATA. Built on **AG Grid Community**, with a standalone TypeScript filter engine. MIT licensed.

- Sortable, resizable columns; pagination; optional multi-row selection.
- Global search: comma/newline-separated terms match **any** term.
- Column search: text, numbers, dates, inclusive ranges, empty/non-empty values; rules combine with **AND**.
- Nested AND/OR/NOT filter queries through the API.
- Removable filter chips, keyboard navigation, focused-cell copy, and scoped CSS.
- No database, authentication, backend, or application data required.

## Install

The initial release is distributed through GitHub (not the npm registry):

```sh
npm install github:jhdouble10s-commits/socp-table-kit#v0.1.0 ag-grid-community@^36.2.0 ag-grid-react@^36.2.0
```

Your application must also have React and React DOM installed. Peer ranges allow React 18.3 and 19; this release is tested with React 19.3.1 and AG Grid 36.2.0. Git installs run the package's `prepare` build; use Node 24+ with npm and Git available. Do not disable lifecycle scripts for source installs.

## React example

```tsx
import { DataTable, type TableColumn } from "socp-table-kit";
import "socp-table-kit/styles.css";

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

Import `useState` from React and `FilterState` from `socp-table-kit`. Reset clears quick search, column rules, and the programmatic query. Nested query groups can be supplied via `filters.query`; this release does not include a visual nested-group editor.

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
import { filterRows, type FilterQuery } from "socp-table-kit/core";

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

Import `socp-table-kit/styles.css` once. Custom selectors use the `stk-` prefix; no global styles or Tailwind installation is required. Override `--stk-border`, `--stk-bg`, `--stk-text`, `--stk-accent`, and `--stk-soft` on `.stk-table` and `.stk-column-search`. The grid theme is separately configurable via `gridOptions.theme`.

For Next.js, render the table from a client component (`'use client'`) and import CSS in the application's appropriate global stylesheet entry. The table needs a browser DOM; the core filter functions do not. Filtering runs in memory on the supplied rows; server-side querying and persistence belong to the consuming application. This is a React library, not a native Vue/Angular component.

## Development

```sh
npm ci
npm run check       # TypeScript build, tests, and demo production build
npm run demo        # Local interactive demo with synthetic data
npm pack           # Installable .tgz with compiled JS, types, and CSS
```

Use Node 24+. The GitHub CI runs the same checks. Tests cover filter semantics, keyboard range entry, removing chips, resetting filters, and controlled state. See [NOTICE.md](NOTICE.md) for attribution and dependency notes.

## 한국어 안내

다른 React 프로그램에서 사용할 수 있도록 테이블과 컬럼 필터를 추출한 패키지입니다. 위 GitHub 설치 명령으로 설치하고 `DataTable`과 CSS를 가져오면 됩니다. DB 연결이나 원본 프로그램은 필요하지 않습니다. 숫자·날짜 컬럼에는 `kind`를 명시하세요. 필터 로직만 필요하면 `socp-table-kit/core`를 사용하세요. 현재 UI 문구는 영어이며, 중첩 AND/OR 조건은 API로 설정할 수 있습니다.

## License

[MIT](LICENSE). Third-party dependencies retain their own licenses.
