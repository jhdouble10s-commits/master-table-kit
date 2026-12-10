"use client";
import {
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ClipboardEvent,
} from "react";
import { AgGridReact, type AgGridReactProps } from "ag-grid-react";
import {
  AllCommunityModule,
  themeQuartz,
  type ColDef,
  type GridApi,
} from "ag-grid-community";
import { ColumnSearch } from "./column-search.js";
import { filterRows, type FilterState } from "./filter-rows.js";
import type { ColumnKind, Row } from "./types.js";

export type TableColumn<T extends Row> = ColDef<T> & {
  field: Extract<keyof T, string>;
  kind?: ColumnKind;
};
export interface DataTableProps<T extends Row> {
  rows: T[];
  columns: TableColumn<T>[];
  /** Controlled filtering: pair with onFiltersChange. */
  filters?: FilterState;
  defaultFilters?: FilterState;
  onFiltersChange?: (filters: FilterState) => void;
  onSelectionChange?: (rows: T[]) => void;
  getRowId?: (row: T) => string;
  height?: CSSProperties["height"];
  pageSize?: number;
  loading?: boolean;
  className?: string;
  /** Additional AG Grid options; package-managed rows and filtering take precedence. */
  gridOptions?: Omit<AgGridReactProps<T>, "rowData" | "columnDefs" | "modules">;
}
const modules = [AllCommunityModule];
const defaultColDef = { sortable: true, resizable: true };
const emptyFilters: FilterState = { quick: "", rules: [] };

export function DataTable<T extends Row>({
  rows,
  columns,
  filters,
  defaultFilters,
  onFiltersChange,
  onSelectionChange,
  getRowId,
  height = 520,
  pageSize = 50,
  loading = false,
  className = "",
  gridOptions,
}: DataTableProps<T>) {
  const [internal, setInternal] = useState<FilterState>(
    () => defaultFilters ?? emptyFilters,
  );
  const current = filters ?? internal;
  const api = useRef<GridApi<T> | null>(null);
  const fields = useMemo(
    () => columns.map((column) => column.field),
    [columns],
  );
  const kinds = useMemo(
    () =>
      Object.fromEntries(
        columns.map((column) => [column.field, column.kind ?? "text"]),
      ),
    [columns],
  );
  const columnDefs = useMemo(
    () =>
      columns.map(({ kind: _kind, ...definition }) => definition as ColDef<T>),
    [columns],
  );
  const visibleRows = useMemo(
    () => filterRows(rows, fields, kinds, current),
    [rows, fields, kinds, current],
  );
  const change = (next: FilterState) => {
    if (filters === undefined) setInternal(next);
    onFiltersChange?.(next);
  };
  const copyCell = (event: ClipboardEvent<HTMLDivElement>) => {
    if (window.getSelection()?.toString()) return;
    if (
      (event.target as HTMLElement).closest(
        "input,textarea,[contenteditable=true]",
      )
    )
      return;
    const cell = api.current?.getFocusedCell();
    if (!cell || cell.rowPinned) return;
    const node = api.current?.getDisplayedRowAtIndex(cell.rowIndex);
    if (!node) return;
    const value = api.current?.getCellValue({
      rowNode: node,
      colKey: cell.column,
      useFormatter: true,
    });
    event.clipboardData.setData(
      "text/plain",
      value == null ? "" : String(value),
    );
    event.preventDefault();
  };
  return (
    <section
      className={`stk-table ${className}`}
      aria-label="Data table"
      aria-busy={loading}
    >
      <div className="stk-toolbar">
        <textarea
          aria-label="Search all columns"
          placeholder="Search all columns"
          title="Separate alternatives with commas or newlines"
          rows={1}
          value={current.quick}
          onChange={(e) => change({ ...current, quick: e.target.value })}
        />
        <ColumnSearch
          columns={fields}
          kinds={kinds}
          rules={current.rules}
          onChange={(rules) => change({ ...current, rules })}
        />
        <button type="button" onClick={() => change({ quick: "", rules: [] })}>
          Reset filters
        </button>
      </div>
      <p className="stk-count" role="status">
        {visibleRows.length} / {rows.length} rows
      </p>
      <div style={{ height, minHeight: 240 }} onCopy={copyCell}>
        <AgGridReact<T>
          theme={themeQuartz}
          defaultColDef={defaultColDef}
          pagination
          paginationPageSize={pageSize}
          paginationPageSizeSelector={Array.from(
            new Set([pageSize, 50, 100, 200]),
          ).sort((a, b) => a - b)}
          enableCellTextSelection
          ensureDomOrder
          rowSelection={
            onSelectionChange
              ? { mode: "multiRow", selectAll: "filtered" }
              : undefined
          }
          {...gridOptions}
          modules={modules}
          rowData={visibleRows}
          columnDefs={columnDefs}
          loading={loading}
          getRowId={
            getRowId ? (params) => getRowId(params.data) : gridOptions?.getRowId
          }
          onGridReady={(event) => {
            api.current = event.api;
            gridOptions?.onGridReady?.(event);
          }}
          onSelectionChanged={(event) => {
            onSelectionChange?.(event.api.getSelectedRows());
            gridOptions?.onSelectionChanged?.(event);
          }}
        />
      </div>
    </section>
  );
}
