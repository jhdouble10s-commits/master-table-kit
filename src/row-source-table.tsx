"use client";
import {
  useState,
  useEffect,
  useRef,
  useMemo,
  type CSSProperties,
  type ReactNode,
} from "react";
import { AgGridReact } from "ag-grid-react";
import {
  AllCommunityModule,
  themeQuartz,
  type ColDef,
  type PostSortRowsParams,
  type SortChangedEvent,
  type ICellRendererParams,
} from "ag-grid-community";
import { ColumnSearch } from "./column-search.js";
import type { TableColumn } from "./data-table.js";
import type { Row } from "./types.js";
import {
  queryRows,
  validatePage,
  type TablePage,
  type PageRequest,
  type PageLoader,
} from "./page.js";
import { measureHeaderWidths } from "./row-source-header-widths.js";
import {
  animateSortedRows,
  captureSortPositions,
} from "./row-source-sort-motion.js";
import { copyCell } from "./copy-cell.js";
import { TableDownload } from "./download.js";
import { TablePagination } from "./pagination.js";
import { LinkCell } from "./links.js";
import { webUrl, type TableLink } from "./table-link-presentation.js";

/** Keep one view per table outside the component to restore it after remounts. */
export interface TableView {
  query?: PageRequest;
  widths: Map<string, number>;
  top: number;
  left: number;
}
export function createTableView(): TableView {
  return { widths: new Map(), top: 0, left: 0 };
}

export type RowSourceTableProps<T extends Row> = {
  columns: TableColumn<T>[];
  getRowId: (row: T) => string;
  name?: string;
  height?: CSSProperties["height"];
  pageSize?: number;
  toolbar?: ReactNode;
  className?: string;
  links?: Record<string, TableLink>;
  exportName?: string;
  onSelectionChange?: (rows: T[]) => void;
  refreshKey?: number | string;
  view?: TableView;
} & (
  | { rows: T[]; loadPage?: never }
  | { rows?: never; loadPage: PageLoader<T> }
);

const modules = [AllCommunityModule];
const selection = {
  mode: "multiRow",
  selectAll: "filtered",
  enableClickSelection: false,
} as const;
const defaults = {
  resizable: true,
  sortable: true,
  cellDataType: false,
  comparator: () => 0,
};
const rowHeight = 38;
const theme = themeQuartz.withParams({
  accentColor: "var(--stk-accent)",
  backgroundColor: "var(--stk-bg)",
  foregroundColor: "var(--stk-text)",
  headerBackgroundColor: "var(--stk-soft)",
  borderColor: "var(--stk-border)",
  rowHoverColor: "var(--stk-soft)",
  fontFamily: "inherit",
  fontSize: 14,
  headerHeight: 40,
  rowHeight,
});
function keepPageOrder<T>({ nodes }: PostSortRowsParams<T>) {
  nodes.sort((a, b) => a.sourceRowIndex - b.sourceRowIndex);
}
const empty: never[] = [];

export function RowSourceTable<T extends Row>({
  rows,
  loadPage,
  columns,
  getRowId,
  name = "Data table",
  height = 520,
  pageSize = 50,
  toolbar,
  className = "",
  links,
  exportName,
  onSelectionChange,
  refreshKey,
  view,
}: RowSourceTableProps<T>) {
  const [session] = useState(() => view ?? createTableView());
  const [initialSort] = useState(session.query?.sort);
  const [query, setQuery] = useState<PageRequest>(
    () =>
      session.query ?? {
        quick: "",
        rules: [],
        size: Number.isSafeInteger(pageSize) && pageSize > 0 ? pageSize : 50,
        offset: 0,
      },
  );
  const [quick, setQuick] = useState(query.quick);
  const restore = useRef({ top: session.top, left: session.left });
  useEffect(() => {
    session.query = query;
  }, [session, query]);
  const [generation, setGeneration] = useState(0);
  const [retry, setRetry] = useState(0);
  const [page, setPage] = useState<TablePage<T>>();
  const [pending, setPending] = useState(true);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [widths, setWidths] = useState<Record<string, number>>({});
  const root = useRef<HTMLDivElement>(null);
  const grid = useRef<AgGridReact<T>>(null);
  const nextRow = useRef(0);
  const positions = useRef<ReturnType<typeof captureSortPositions>>(null);
  const frame = useRef(0);
  const scrollFrame = useRef(0);
  const animations = useRef<Animation[]>([]);
  const previous = useRef<PageRequest | undefined>(undefined);
  const visible = useMemo(() => columns.filter((c) => !c.hide), [columns]);
  const fields = useMemo(() => visible.map((c) => c.field), [visible]);
  const labels = useMemo(
    () =>
      Object.fromEntries(
        visible.map((c) => {
          const label = c.headerName ?? c.field;
          return [
            c.field,
            visible.filter((x) => (x.headerName ?? x.field) === label).length >
            1
              ? label + " · " + c.field
              : label,
          ];
        }),
      ),
    [visible],
  );
  const kinds = useMemo(
    () => Object.fromEntries(visible.map((c) => [c.field, c.kind ?? "text"])),
    [visible],
  );
  const { quick: search, rules, sort } = query;
  const result = useMemo(
    () =>
      rows
        ? queryRows(rows, visible, { quick: search, rules, sort })
        : undefined,
    [rows, visible, search, rules, sort],
  );
  const read = useMemo<PageLoader<T>>(
    () =>
      loadPage ??
      (async ({ offset, size }) => ({
        total: result?.length ?? 0,
        rows: result?.slice(offset, offset + size) ?? [],
      })),
    [loadPage, result],
  );
  const columnDefs = useMemo(
    () =>
      columns.map(({ kind: _kind, ...definition }) => {
        const col = definition as ColDef<T>;
        const label = definition.headerName ?? definition.field;
        const link = links?.[definition.field];
        const width = session.widths.get(col.colId ?? definition.field);
        return {
          ...col,
          ...(width
            ? {
                initialFlex: undefined,
                flex: undefined,
                width: undefined,
                initialWidth: width,
              }
            : {}),
          ...(initialSort?.colId === definition.field
            ? {
                initialSort: initialSort.descending
                  ? ("desc" as const)
                  : ("asc" as const),
              }
            : {}),
          minWidth: Math.max(col.minWidth ?? 0, widths[label] ?? 0, 60),
          ...(link && !col.cellRenderer
            ? {
                cellRenderer: ({ data, value }: ICellRendererParams<T>) => {
                  const url = data?.[link.urlField];
                  return webUrl(url) ? (
                    <LinkCell
                      url={url}
                      label={link.label ?? String(value ?? "")}
                    />
                  ) : link.label ? (
                    ""
                  ) : (
                    String(value ?? "")
                  );
                },
              }
            : {}),
        };
      }),
    [columns, widths, links, session, initialSort],
  );
  useEffect(() => {
    if (quick === search) return;
    const timer = setTimeout(
      () => setQuery((q) => ({ ...q, offset: 0, quick })),
      loadPage ? 250 : 80,
    );
    return () => clearTimeout(timer);
  }, [quick, search, loadPage]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setPending(true);
    setFailed(false);
    async function load() {
      try {
        const data = await read(query, signal);
        if (signal.aborted) return;
        validatePage(data, query.offset, query.size);
        if (query.offset >= data.total && query.offset > 0) {
          const offset =
            Math.floor(Math.max(0, data.total - 1) / query.size) * query.size;
          setQuery((q) => (q === query ? { ...q, offset } : q));
          return;
        }
        const last = previous.current;
        const changed =
          last &&
          (last.rules !== query.rules ||
            last.quick !== query.quick ||
            last.sort !== query.sort);
        if (changed) nextRow.current = 0;
        positions.current = changed ? captureSortPositions(root.current) : null;
        previous.current = query;
        setPage(data);
      } catch {
        if (!signal.aborted) {
          setPage(undefined);
          setFailed(true);
        }
      } finally {
        if (!signal.aborted) setPending(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [query, read, retry, refreshKey]);

  useEffect(() => {
    const container = root.current;
    if (!ready || !container) return;
    let measurement = 0;
    const measure = () => {
      cancelAnimationFrame(measurement);
      measurement = requestAnimationFrame(() => {
        const names = visible.map((c) => c.headerName ?? c.field);
        const next = measureHeaderWidths(container, names);
        if (next)
          setWidths((old) =>
            names.every((n) => old[n] === next[n]) ? old : next,
          );
      });
    };
    measure();
    const observer = new MutationObserver(measure);
    observer.observe(document.documentElement, {
      attributeFilter: ["data-font", "data-theme-preset"],
    });
    document.fonts?.addEventListener("loadingdone", measure);
    return () => {
      cancelAnimationFrame(measurement);
      observer.disconnect();
      document.fonts?.removeEventListener("loadingdone", measure);
    };
  }, [visible, ready]);
  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current);
      cancelAnimationFrame(scrollFrame.current);
      for (const animation of animations.current) animation.cancel();
    },
    [],
  );

  function changeSort({ api }: SortChangedEvent<T>) {
    const column = api
      .getColumnState()
      .find((c) => c.sort === "asc" || c.sort === "desc");
    const field = columns.find(
      (c) => (c.colId ?? c.field) === column?.colId,
    )?.field;
    const sort =
      column && field
        ? { colId: field, descending: column.sort === "desc" }
        : undefined;
    setQuery((q) =>
      q.sort?.colId === sort?.colId && q.sort?.descending === sort?.descending
        ? q
        : { ...q, sort, offset: 0 },
    );
  }
  function resize(size: number) {
    const top = grid.current?.api.getVerticalPixelRange().top ?? 0;
    const anchor = query.offset + Math.floor(top / rowHeight);
    nextRow.current = anchor % size;
    setQuery((q) => ({ ...q, size, offset: anchor - (anchor % size) }));
  }
  const busy = pending || quick !== search;
  return (
    <section
      className={"stk-table stk-source " + className}
      aria-label={name}
      aria-busy={busy}
    >
      <div className="stk-toolbar">
        <textarea
          aria-label="Search all columns"
          rows={1}
          value={quick}
          placeholder="Search all columns"
          onChange={(e) => setQuick(e.target.value)}
        />
        <ColumnSearch
          key={generation}
          columns={fields}
          labels={labels}
          kinds={kinds}
          rules={rules}
          onChange={(rules) => setQuery((q) => ({ ...q, rules, offset: 0 }))}
        />
        <button
          type="button"
          aria-label="Reset filters"
          onClick={() => {
            setQuick("");
            setQuery((q) => ({ ...q, quick: "", rules: [], offset: 0 }));
            setGeneration((n) => n + 1);
          }}
        >
          Reset
        </button>
        {exportName && (
          <TableDownload
            name={exportName}
            disabled={busy || !page?.total}
            columns={visible.map((c) => ({
              field: c.field,
              label: c.headerName ?? c.field,
            }))}
            load={(offset, size, signal) =>
              read({ ...query, offset, size }, signal)
            }
          />
        )}
        {toolbar}
      </div>
      {failed && (
        <div role="alert">
          Could not load rows.{" "}
          <button type="button" onClick={() => setRetry((n) => n + 1)}>
            Retry
          </button>
        </div>
      )}
      <div
        ref={root}
        style={{ height, minHeight: 200, minWidth: 0 }}
        onCopy={(event) => copyCell(grid.current?.api ?? null, event)}
      >
        <AgGridReact<T>
          ref={grid}
          theme={theme}
          modules={modules}
          defaultColDef={defaults}
          columnDefs={columnDefs}
          rowData={page?.rows ?? empty}
          loading={pending && !page}
          getRowId={({ data }) => getRowId(data)}
          onColumnResized={({ column, finished, source }) => {
            if (column && finished && source === "uiColumnResized")
              session.widths.set(column.getColId(), column.getActualWidth());
          }}
          onBodyScroll={({ top, left }) => {
            session.top = top;
            session.left = left;
          }}
          onGridReady={() => setReady(true)}
          rowSelection={selection}
          onSelectionChanged={({ api }) =>
            onSelectionChange?.(api.getSelectedRows())
          }
          maintainColumnOrder
          suppressScrollOnNewData
          suppressFieldDotNotation
          suppressMultiSort
          enableCellTextSelection
          ensureDomOrder
          onSortChanged={changeSort}
          postSortRows={keepPageOrder}
          onRowDataUpdated={({ api }) => {
            const count = api.getDisplayedRowCount();
            if (count) {
              const { top, left } = restore.current;
              if (top || left) {
                cancelAnimationFrame(scrollFrame.current);
                scrollFrame.current = requestAnimationFrame(() => {
                  root.current
                    ?.querySelector(".ag-grid-viewport")
                    ?.scrollTo({ top, left });
                  restore.current = { top: 0, left: 0 };
                });
              } else
                api.ensureIndexVisible(
                  Math.min(count - 1, nextRow.current),
                  "top",
                );
            }
            nextRow.current = 0;
            cancelAnimationFrame(frame.current);
            for (const animation of animations.current) animation.cancel();
            const before = positions.current;
            positions.current = null;
            if (before)
              frame.current = requestAnimationFrame(() => {
                if (root.current)
                  animations.current = animateSortedRows(root.current, before);
              });
          }}
        />
      </div>
      <TablePagination
        size={query.size}
        offset={query.offset}
        total={page?.total ?? 0}
        disabled={busy || failed}
        onSize={resize}
        onPage={(n) => setQuery((q) => ({ ...q, offset: (n - 1) * q.size }))}
      />
    </section>
  );
}
