"use client";
import { useEffect, useRef, useState } from "react";
import {
  buildTableWorkbook,
  tableFilename,
  type ExportColumn,
  type ExportLoader,
} from "./table-export.js";

export function TableDownload({
  name,
  columns,
  load,
  disabled,
}: {
  name: string;
  columns: ExportColumn[];
  load: ExportLoader;
  disabled?: boolean;
}) {
  const controller = useRef<AbortController | null>(null);
  const [progress, setProgress] = useState<string>();
  const [error, setError] = useState(false);
  useEffect(() => () => controller.current?.abort(), []);
  async function download() {
    if (controller.current) {
      controller.current.abort();
      return;
    }
    const active = new AbortController();
    controller.current = active;
    setProgress("");
    setError(false);
    try {
      const buffer = await buildTableWorkbook(
        columns,
        load,
        active.signal,
        (n, total) => setProgress(n + "/" + total),
      );
      active.signal.throwIfAborted();
      const link = document.createElement("a");
      const url = URL.createObjectURL(
        new Blob([buffer], {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        }),
      );
      link.href = url;
      link.download = tableFilename(name);
      document.body.append(link);
      try {
        link.click();
      } finally {
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    } catch {
      if (!active.signal.aborted) setError(true);
    } finally {
      controller.current = null;
      setProgress(undefined);
    }
  }
  return (
    <>
      <button
        type="button"
        disabled={progress === undefined && disabled}
        onClick={() => void download()}
      >
        {progress === undefined ? "Export XLSX" : "Cancel " + progress}
      </button>
      {error && <span role="alert">Export failed</span>}
    </>
  );
}
