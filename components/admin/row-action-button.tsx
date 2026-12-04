"use client";

import type { LucideIcon } from "lucide-react";

/**
 * The interactive row action.
 *
 * Separate from `row-actions.tsx` because that file must not be a client
 * boundary: server components pass it icon *components* as props, and React
 * cannot serialise a function into client props. This one needs `onClick`, so
 * it is `"use client"`, and it is only imported from client tables.
 */
const base =
  "inline-flex h-9 w-9 items-center justify-center rounded-md text-text-secondary transition-colors " +
  "hover:bg-surface-muted hover:text-brand-navy focus-visible:outline-none focus-visible:ring-2 " +
  "focus-visible:ring-[var(--ring)] focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-40";

export function RowActionButton({
  onClick,
  label,
  icon: Icon,
  disabled = false,
  tone = "default",
}: {
  onClick: () => void;
  label: string;
  icon: LucideIcon;
  disabled?: boolean;
  tone?: "default" | "primary" | "danger";
}) {
  const toneClass =
    tone === "primary"
      ? "text-brand-blue"
      : tone === "danger"
        ? "hover:bg-danger-50 hover:text-[var(--danger-700)]"
        : "";
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      disabled={disabled}
      className={`${base} ${toneClass}`}
    >
      <Icon size={16} aria-hidden="true" />
    </button>
  );
}
