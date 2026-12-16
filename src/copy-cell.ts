import type { ClipboardEvent } from "react";
import type { GridApi } from "ag-grid-community";
export function copyCell<T>(
  api: GridApi<T> | null,
  event: ClipboardEvent<HTMLDivElement>,
) {
  if (window.getSelection()?.toString()) return;
  if (
    (event.target as HTMLElement).closest(
      "input,textarea,[contenteditable=true]",
    )
  )
    return;
  const cell = api?.getFocusedCell();
  if (!cell || cell.rowPinned) return;
  const node = api?.getDisplayedRowAtIndex(cell.rowIndex);
  if (!node) return;
  const value = api?.getCellValue({
    rowNode: node,
    colKey: cell.column,
    useFormatter: true,
  });
  event.clipboardData.setData("text/plain", value == null ? "" : String(value));
  event.preventDefault();
}
