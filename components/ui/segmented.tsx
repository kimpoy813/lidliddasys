"use client";

import { useState, type ReactNode } from "react";

/**
 * Segmented control — a small set of mutually exclusive options rendered as a
 * single inset group. Used for view toggles (comfortable / compact) and tab-like
 * switches where a full tab panel would be heavier than the choice warrants.
 *
 * Each option is a real `<button>` with `aria-pressed`, so keyboard users can
 * move between them and screen readers announce the selected state.
 */
export interface SegmentedOption<T extends string> {
  value: T;
  label: ReactNode;
  icon?: ReactNode;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  size = "md",
  className = "",
}: {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  size?: "sm" | "md";
  className?: string;
}) {
  const [internal, setInternal] = useState<T | null>(null);
  const current = value ?? internal;

  const pad = size === "sm" ? "px-2.5 py-1 text-[12.5px]" : "px-3 py-1.5 text-[13px]";

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={`inline-flex items-center gap-0.5 rounded-md border border-border bg-tint-50 p-0.5 ${className}`}
    >
      {options.map((opt) => {
        const active = current === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            onClick={() => {
              setInternal(opt.value);
              onChange(opt.value);
            }}
            className={`inline-flex min-h-8 items-center gap-1.5 [@media(any-pointer:coarse)]:min-h-11 rounded-[5px] font-medium transition-colors ${pad} ${
              active
                ? "bg-surface text-accent-800 shadow-xs"
                : "text-text-secondary hover:text-text-primary"
            }`}
          >
            {opt.icon}
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
