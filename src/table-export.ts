import type { Row as SourceRow } from "./types.js";

export type ExportColumn = { field: string; label: string };
export type ExportPage = {
  rows: SourceRow[];
  total: number;
  columns?: { id: string; label: string }[];
};
export type ExportLoader = (
  offset: number,
  size: number,
  signal: AbortSignal,
) => Promise<ExportPage>;
export async function buildTableWorkbook(
  columns: ExportColumn[],
  load: ExportLoader,
  signal: AbortSignal,
  progress: (count: number, total: number) => void,
) {
  const { default: write } = await import("write-excel-file/universal");
  const sheet: (string | number | boolean)[][] = [columns.map((c) => c.label)];
  let count = 0,
    total: number | undefined,
    schema: string | undefined;
  do {
    signal.throwIfAborted();
    const page = await load(count, 1000, signal);
    signal.throwIfAborted();
    if (page.total > 1048575) throw new Error("Excel row limit exceeded.");
    const currentSchema = JSON.stringify(page.columns ?? []);
    if (
      total !== undefined &&
      (total !== page.total || schema !== currentSchema)
    )
      throw new Error("Data changed during export.");
    total = page.total;
    schema = currentSchema;
    if (!Number.isSafeInteger(total) || total <= 0)
      throw new Error("No rows to export.");
    if (
      !page.rows.length ||
      page.rows.length > 1000 ||
      count + page.rows.length > total
    )
      throw new Error("Incomplete export page.");
    for (const row of page.rows)
      sheet.push(
        columns.map(({ field }) => {
          const value = row[field];
          if (
            (typeof value === "number" && Number.isFinite(value)) ||
            typeof value === "boolean"
          )
            return value;
          return String(value ?? "");
        }),
      );
    count += page.rows.length;
    progress(count, total);
  } while (count < total);
  signal.throwIfAborted();
  const blob = await write(sheet).toBlob();
  signal.throwIfAborted();
  return blob.arrayBuffer();
}
export function tableFilename(name: string) {
  const safe = [...name]
    .map((c) => (c.charCodeAt(0) < 32 || '\\/:*?"<>|'.includes(c) ? "_" : c))
    .join("");
  return `${safe.slice(0, 100) || "Data"}.xlsx`;
}
