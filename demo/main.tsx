import { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  RowSourceTable,
  createTableView,
  queryRows,
  type TableColumn,
  type PageLoader,
} from "../src/index";
import "../src/styles.css";
import "./demo.css";

const products = [
  "Canvas tote",
  "Pocket notebook",
  "Pencil case",
  "Desk tray",
  "Steel ruler",
  "Weekly planner",
  "Pen holder",
  "Binder clips",
];
const colors = ["Sage", "Ochre", "Indigo", "Graphite", "Clay", "Mint", "Ivory"];
const rows = Array.from({ length: 248 }, (_, i) => ({
  id: String(i + 1).padStart(5, "0"),
  name: products[i % products.length],
  color: colors[(i * 3) % colors.length],
  stock: (i * 43 + 80) % 123,
  price: Math.round((4.5 + ((i * 13) % 50)) * 100) / 100,
  received: "2026-11-" + String(1 + (i % 28)).padStart(2, "0"),
  photo:
    i % products.length === 1 ? new URL("swatch.svg", location.href).href : "",
}));
type Product = (typeof rows)[number];
const columns: TableColumn<Product>[] = [
  { field: "id", headerName: "Item ID", width: 115 },
  { field: "name", headerName: "Product", minWidth: 170, flex: 2 },
  {
    field: "color",
    headerName: "Color",
    minWidth: 120,
    flex: 1,
    cellRenderer: ({ value }: { value: string }) => (
      <span>
        <i className={"tone " + value} />
        {value}
      </span>
    ),
  },
  {
    field: "stock",
    headerName: "In stock",
    kind: "number",
    width: 124,
    cellRenderer: ({ value }: { value: number }) => (
      <span className={value < 20 ? "stock low" : "stock"}>{value}</span>
    ),
  },
  {
    field: "price",
    headerName: "Price",
    kind: "number",
    width: 122,
    valueFormatter: ({ value }) => "$" + Number(value).toFixed(2),
  },
  {
    field: "received",
    headerName: "Received",
    kind: "date",
    minWidth: 144,
    flex: 1,
  },
  { field: "photo", headerName: "Photo", width: 108, sortable: false },
];
const links = { photo: { urlField: "photo", label: "Preview" } };
const getRowId = (row: Product) => row.id;
const loadPage: PageLoader<Product> = async (request, signal) => {
  await new Promise((resolve) => setTimeout(resolve, 250));
  signal.throwIfAborted();
  const filtered = queryRows(rows, columns, request);
  return {
    rows: filtered.slice(request.offset, request.offset + request.size),
    total: filtered.length,
  };
};
function Demo() {
  const [views] = useState(() => ({
    local: createTableView(),
    remote: createTableView(),
  }));
  const [remote, setRemote] = useState(false);
  const [dark, setDark] = useState(false);
  const [count, setCount] = useState(0);
  return (
    <main data-dark={dark}>
      <div className="wrap">
        <header>
          <span className="brand">
            <svg
              aria-hidden="true"
              width="28"
              height="28"
              viewBox="0 0 28 28"
              fill="none"
            >
              <rect width="28" height="28" rx="7" fill="currentColor" />
              <path
                d="M6 8H22M6 14H22M6 20H22M12 8V20"
                stroke="white"
                strokeWidth="2"
              />
            </svg>{" "}
            Master Table Kit
          </span>
          <button
            type="button"
            aria-pressed={dark}
            onClick={() => setDark((d) => !d)}
          >
            {dark ? "Light mode" : "Dark mode"}
          </button>
        </header>
        <div className="heading">
          <h1>Inventory</h1>
          <div className="modes">
            {["Local", "Server demo"].map((title, i) => (
              <button
                type="button"
                key={title}
                aria-pressed={remote === Boolean(i)}
                onClick={() => {
                  setCount(0);
                  setRemote(Boolean(i));
                }}
              >
                {title}
              </button>
            ))}
          </div>
        </div>
        <RowSourceTable<Product>
          key={String(remote)}
          view={remote ? views.remote : views.local}
          {...(remote ? { loadPage } : { rows })}
          name="Inventory"
          height="clamp(300px, 58vh, 720px)"
          columns={columns}
          links={links}
          getRowId={getRowId}
          exportName="Inventory"
          onSelectionChange={(selected) => setCount(selected.length)}
          toolbar={<span className="selected">{count} selected</span>}
        />
      </div>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<Demo />);
