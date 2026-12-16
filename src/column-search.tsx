"use client";
import { useEffect, useRef, useState } from "react";

import type { FilterRule as RuleType } from "./types.js";
import { dateOnly } from "./date.js";
import { filterRuleLabels, type ColumnKind } from "./query-filter.js";

const textOperators = [
  { value: "containsAny", label: "contains any word" },
  { value: "contains", label: "contains" },
  { value: "=", label: "equals" },
  { value: "!=", label: "does not equal" },
  { value: "beginsWith", label: "starts with" },
  { value: "endsWith", label: "ends with" },
];
const comparableOperators = [
  { value: "=", label: "=" },
  { value: "!=", label: "≠" },
  { value: ">", label: ">" },
  { value: ">=", label: "≥" },
  { value: "<", label: "<" },
  { value: "<=", label: "≤" },
  { value: "between", label: "between" },
];
const emptyOperators = [
  { value: "null", label: "is empty" },
  { value: "notNull", label: "is not empty" },
];
type Stage = "closed" | "column" | "operator" | "value";

export function ColumnSearch({
  columns,
  labels,
  kinds,
  rules,
  onChange,
}: {
  columns: string[];
  labels?: Record<string, string>;
  kinds: Record<string, ColumnKind>;
  rules: RuleType[];
  onChange: (rules: RuleType[]) => void;
}) {
  const [stage, setStage] = useState<Stage>("closed");
  const [column, setColumn] = useState("");
  const [operator, setOperator] = useState<RuleType["operator"]>("=");
  const [value, setValue] = useState("");
  const [endValue, setEndValue] = useState("");
  const [search, setSearch] = useState("");
  const [highlight, setHighlight] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement | HTMLTextAreaElement>(null);
  const options =
    stage === "operator"
      ? [
          ...(kinds[column] === "text" ? textOperators : comparableOperators),
          ...emptyOperators,
        ]
      : columns
          .filter((c) =>
            (labels?.[c] ?? c)
              .toLocaleLowerCase()
              .includes(search.toLocaleLowerCase()),
          )
          .map((c) => ({ value: c, label: labels?.[c] ?? c }));

  useEffect(() => {
    if (stage !== "closed") input.current?.focus();
  }, [stage, column]);
  useEffect(() => {
    const dismiss = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setStage("closed");
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, []);
  const choose = (choice: string) => {
    setHighlight(0);
    if (stage === "column") {
      setColumn(choice);
      setSearch("");
      setValue("");
      setEndValue("");
      setStage("operator");
    } else {
      setOperator(choice as RuleType["operator"]);
      if (choice === "null" || choice === "notNull") {
        onChange([...rules, { field: column, operator: choice, value: "" }]);
        setColumn("");
        setStage("column");
      } else setStage("value");
    }
  };
  const chooseAnotherColumn = () => {
    setColumn("");
    setOperator("=");
    setValue("");
    setSearch("");
    setHighlight(0);
    setStage("column");
  };
  const commit = () => {
    if (
      !value.trim() ||
      (kinds[column] === "text" && !value.split(/[\s,]+/u).some(Boolean)) ||
      (kinds[column] === "number" && !Number.isFinite(Number(value))) ||
      (kinds[column] === "date" && dateOnly(value) === null) ||
      (operator === "between" &&
        (!endValue.trim() ||
          (kinds[column] === "number" && !Number.isFinite(Number(endValue))) ||
          (kinds[column] === "date" && dateOnly(endValue) === null)))
    )
      return;
    onChange([
      ...rules,
      {
        field: column,
        operator,
        value: operator === "between" ? [value, endValue] : value,
      },
    ]);
    setColumn("");
    setValue("");
    setSearch("");
    setHighlight(0);
    setStage("column");
  };
  return (
    <div
      className="stk-column-search"
      ref={root}
      onClick={() => {
        if (stage === "closed") setStage("column");
      }}
    >
      {rules.map((rule, index) => {
        const label = filterRuleLabels({
          combinator: "and",
          rules: [{ ...rule, field: labels?.[rule.field] ?? rule.field }],
        })[0];
        return (
          <button
            type="button"
            className="stk-filter-chip"
            key={index}
            aria-label={`${label} remove filter`}
            onClick={(event) => {
              event.stopPropagation();
              onChange(rules.filter((_, i) => i !== index));
            }}
          >
            <span>{label}</span>
            <span aria-hidden="true">×</span>
          </button>
        );
      })}
      {column && stage !== "closed" && (
        <span className="stk-column-search-current">
          <button
            type="button"
            aria-label={`${column} change column`}
            onClick={chooseAnotherColumn}
          >
            {labels?.[column] ?? column}
          </button>
          {stage === "value"
            ? ` ${[...textOperators, ...comparableOperators].find((item) => item.value === operator)?.label || operator}`
            : ""}
        </span>
      )}
      {(() => {
        const textValue = stage === "value" && kinds[column] === "text";
        const Input = textValue ? "textarea" : "input";
        return (
          <Input
            ref={(element: HTMLInputElement | HTMLTextAreaElement | null) => {
              input.current = element;
            }}
            rows={textValue ? 1 : undefined}
            aria-label={
              stage === "value" ? `${column} filter value` : "Column search"
            }
            placeholder={
              stage === "closed" || stage === "column"
                ? "Search columns"
                : stage === "operator"
                  ? "Operator"
                  : "Value"
            }
            type={
              stage === "value"
                ? kinds[column] === "date"
                  ? "date"
                  : kinds[column] === "number"
                    ? "number"
                    : "text"
                : "text"
            }
            value={stage === "value" ? value : search}
            readOnly={stage === "operator"}
            onFocus={() => {
              if (stage === "closed") setStage("column");
            }}
            onChange={(event) => {
              if (stage === "value") setValue(event.target.value);
              else {
                setSearch(event.target.value);
                setHighlight(0);
              }
            }}
            onKeyDown={(event) => {
              if (
                event.key === "Backspace" &&
                column &&
                (stage === "operator" || (stage === "value" && value === ""))
              ) {
                event.preventDefault();
                chooseAnotherColumn();
                return;
              }
              if (event.key === "Escape") {
                setStage("closed");
                setColumn("");
                setSearch("");
                return;
              }
              if (
                (stage === "column" || stage === "operator") &&
                event.key === "ArrowDown"
              ) {
                event.preventDefault();
                setHighlight((i) => Math.min(i + 1, options.length - 1));
              }
              if (
                (stage === "column" || stage === "operator") &&
                event.key === "ArrowUp"
              ) {
                event.preventDefault();
                setHighlight((i) => Math.max(i - 1, 0));
              }
              if (event.key === "Enter") {
                event.preventDefault();
                if (stage === "value") commit();
                else if (options[highlight]) choose(options[highlight].value);
              }
            }}
          />
        );
      })()}
      {stage === "value" && operator === "between" && (
        <input
          aria-label={`${column} range end`}
          type={kinds[column] === "date" ? "date" : "number"}
          value={endValue}
          onChange={(event) => setEndValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              commit();
            }
          }}
        />
      )}
      {(stage === "column" || stage === "operator") && (
        <div
          className="stk-column-search-menu"
          role="listbox"
          aria-label={stage === "column" ? "Columns" : "Operator"}
        >
          {options.map((option, index) => (
            <button
              type="button"
              role="option"
              aria-selected={index === highlight}
              key={option.value}
              onMouseDown={(event) => event.preventDefault()}
              onClick={(event) => {
                event.stopPropagation();
                choose(option.value);
              }}
            >
              {option.label}
            </button>
          ))}
          {!options.length && (
            <span className="stk-muted">No matching columns.</span>
          )}
        </div>
      )}
    </div>
  );
}
