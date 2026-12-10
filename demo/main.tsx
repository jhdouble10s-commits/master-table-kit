import { createRoot } from "react-dom/client";
import { DataTable, type TableColumn } from "../src/index";
import "../src/styles.css";
type Product = { id: string; name: string; price: number; ordered: string };
const rows: Product[] = Array.from({ length: 150 }, (_, i) => ({
  id: String(i + 1),
  name: ["Blue Shirt", "Green Jacket", "Red Hat"][i % 3],
  price: 10 + i,
  ordered: `2026-12-${String((i % 28) + 1).padStart(2, "0")}`,
}));
const columns: TableColumn<Product>[] = [
  { field: "id", headerName: "ID", width: 90 },
  { field: "name", flex: 1 },
  { field: "price", kind: "number" },
  { field: "ordered", kind: "date" },
];
createRoot(document.getElementById("root")!).render(
  <main
    style={{
      maxWidth: 1200,
      margin: "40px auto",
      padding: 24,
      fontFamily: "system-ui",
    }}
  >
    <h1>SOCP Table Kit</h1>
    <p>
      Search, combine column filters, sort, resize, paginate, and copy a focused
      cell.
    </p>
    <DataTable rows={rows} columns={columns} getRowId={(row) => row.id} />
  </main>,
);
