"use client";

import type { LucideIcon } from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";

/**
 * The interactive row action.
 *
 * Separate from `row-actions.tsx` because that file must not be a client
 * boundary: server components pass it icon *components* as props, and React
 * cannot serialise a function into client props. This one needs `onClick`, so
 * it is `"use client"`, and it is only imported from client tables.
 */
const base =
  "touch-target-square-compact inline-flex h-9 w-9 items-center justify-center rounded-md text-text-secondary transition-colors " +
  "hover:bg-surface-muted hover:text-brand-navy focus-visible:outline-none focus-visible:ring-2 " +
  "focus-visible:ring-[var(--ring)] focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-40";

export function RowActionButton({
  onClick,
  label,
  icon: Icon,
  disabled = false,
  tone = "default",
  tipSide = "top",
}: {
  onClick: () => void;
  label: string;
  icon: LucideIcon;
  disabled?: boolean;
  tone?: "default" | "primary" | "danger";
  /** "end" anchors the tooltip to the right, for the last column in a table. */
  tipSide?: "top" | "end";
}) {
  const toneClass =
    tone === "primary"
      ? "text-brand-blue"
      : tone === "danger"
        ? "hover:bg-danger-50 hover:text-[var(--danger-700)]"
        : "";
  return (
    <Tooltip label={label} side={tipSide}>
      <button
        type="button"
        onClick={onClick}
        aria-label={label}
        disabled={disabled}
        className={`${base} ${toneClass}`}
      >
        <Icon size={16} aria-hidden="true" />
      </button>
    </Tooltip>
  );
}
