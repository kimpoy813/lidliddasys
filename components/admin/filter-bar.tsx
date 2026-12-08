"use client";

import { X, SlidersHorizontal } from "lucide-react";
import { Input, Select } from "@/components/ui/field";
import { Search } from "lucide-react";
import { LocalizedText, useTranslation } from "@/components/i18n/language-provider";


/**
 * Filter bar for record tables.
 *
 * The complaints table had four selects in a row, a result count in a separate
 * strip below them, and a "clear" link that only appeared once something was
 * already filtered. The parts that matter were split across three places.
 *
 * This keeps them together: the controls, the count, and a chip per active
 * filter that removes just that one. A reader can therefore see what is being
 * filtered without reading four dropdowns, and can undo one thing without
 * resetting everything.
 */

export type FilterDef =
  | {
      kind: "search";
      id: string;
      label: string;
      placeholder: string;
      value: string;
      onChange: (value: string) => void;
    }
  | {
      kind: "select";
      id: string;
      label: string;
      /** Label of the "no filter" option, e.g. "All statuses". */
      allLabel: string;
      value: string;
      options: { value: string; label: string }[];
      onChange: (value: string) => void;
      width?: string;
    };

export function FilterBar({
  filters,
  resultCount,
  totalCount,
  noun = "records",
  onClearAll,
}: {
  filters: FilterDef[];
  resultCount: number;
  totalCount: number;
  /** What the rows are called, for the count line: "records", "accounts". */
  noun?: string;
  onClearAll: () => void;
}) {
  const t = useTranslation();
  const active = filters.filter((f) =>
    f.kind === "search" ? f.value.trim() !== "" : f.value !== "All"
  );
  const filtered = active.length > 0;

  return (
    <div className="rounded-lg border border-border-tint bg-tint-50 p-3.5">
      <div className="flex flex-col gap-2.5 md:flex-row md:flex-wrap">
        {filters.map((f) => {
          if (f.kind === "search") {
            return (
              <div key={f.id} className="relative min-w-0 flex-1">
                <label htmlFor={f.id} className="sr-only">
                  {t(f.label)}
                </label>
                <Search
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
                  aria-hidden="true"
                />
                <Input
                  id={f.id}
                  type="search"
                  value={f.value}
                  onChange={(e) => f.onChange(e.target.value)}
                  placeholder={f.placeholder}
                  className="h-9 pl-9"
                />
              </div>
            );
          }
          return (
            <div key={f.id} className={f.width}>
              <label htmlFor={f.id} className="sr-only">
                {t(f.label)}
              </label>
              <Select
                id={f.id}
                className="h-9 w-full text-[13.5px]"
                value={f.value}
                onChange={(e) => f.onChange(e.target.value)}
              >
                <option value="All">{t(f.allLabel)}</option>
                {f.options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {t(o.label)}
                  </option>
                ))}
              </Select>
            </div>
          );
        })}
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1.5">
        <SlidersHorizontal size={13} className="text-text-muted" aria-hidden="true" />
        <p className="text-[12.5px] text-text-muted" role="status" aria-live="polite">
          <span className="tnum font-semibold text-text-primary">{resultCount}</span> {t("of")} {" "}
          <span className="tnum">{totalCount}</span> {t(noun)}
          {filtered ? "" : ` ${t("in total")}`}
        </p>

        {/* One chip per active filter, so it is visible what is applied and
            each can be removed on its own. */}
        {active.map((f) => {
          const label =
            f.kind === "search"
              ? `“${f.value.trim()}”`
              : t(f.options.find((o) => o.value === f.value)?.label ?? f.value);
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => (f.kind === "search" ? f.onChange("") : f.onChange("All"))}
              className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2 py-0.5 text-[11.5px] font-medium text-text-secondary transition-colors hover:border-[var(--danger-200)] hover:text-[var(--danger-700)]"
            >
              {label}
              <X size={11} aria-hidden="true" />
              <span className="sr-only"><LocalizedText>remove this filter</LocalizedText></span>
            </button>
          );
        })}

        {filtered && (
          <button
            type="button"
            onClick={onClearAll}
            className="ml-auto text-[12px] font-semibold text-brand-blue hover:underline"
          >
            <LocalizedText>Clear all
          </LocalizedText></button>
        )}
      </div>
    </div>
  );
}
