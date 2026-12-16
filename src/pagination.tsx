"use client";
export function TablePagination({
  total,
  offset,
  size,
  disabled,
  onPage,
  onSize,
}: {
  total: number;
  offset: number;
  size: number;
  disabled: boolean;
  onPage: (n: number) => void;
  onSize: (n: number) => void;
}) {
  const page = Math.floor(offset / size) + 1;
  const last = Math.max(1, Math.ceil(total / size));
  const buttons = [
    ["First page", "«", 1],
    ["Previous page", "‹", page - 1],
    ["Next page", "›", page + 1],
    ["Last page", "»", last],
  ] as const;
  return (
    <nav className="stk-pages" aria-label="Pagination">
      <select
        aria-label="Rows per page"
        disabled={disabled}
        value={size}
        onChange={(e) => onSize(Number(e.target.value))}
      >
        {Array.from(new Set([size, 50, 100, 200, 500, 1000]))
          .sort((a, b) => a - b)
          .map((n) => (
            <option key={n}>{n}</option>
          ))}
      </select>
      <span role="status">{total.toLocaleString()} rows</span>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const n = Number(new FormData(e.currentTarget).get("page"));
          if (
            !disabled &&
            Number.isInteger(n) &&
            n >= 1 &&
            n <= last &&
            n !== page
          )
            onPage(n);
        }}
      >
        <label>
          Page{" "}
          <input
            key={page}
            name="page"
            type="number"
            min={1}
            max={last}
            defaultValue={page}
            disabled={disabled || last === 1}
          />
        </label>{" "}
        / {last}
      </form>
      {buttons.map(([label, symbol, target]) => (
        <button
          type="button"
          key={label}
          aria-label={label}
          disabled={disabled || target === page || target < 1 || target > last}
          onClick={() => onPage(target)}
        >
          {symbol}
        </button>
      ))}
    </nav>
  );
}
