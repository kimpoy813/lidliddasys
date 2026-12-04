"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";

/**
 * Row actions.
 *
 * Tables in this admin previously ended in a bare "Edit" text link, or in a
 * single unlabelled icon, and the audit trail ended in nothing at all. Every
 * row action is now an icon with a tooltip and an accessible name, in the same
 * place, at the same size, so the action column reads as a column.
 *
 * The icon is never the only affordance: each one carries `aria-label` and
 * `title`, so it is nameable by a screen reader and hoverable by a mouse. A
 * 36px hit area meets the pointer target floor while the glyph stays 15-17px,
 * which keeps a dense table from turning into a wall of buttons.
 */

const base =
  "inline-flex h-9 w-9 items-center justify-center rounded-md text-text-secondary transition-colors " +
  "hover:bg-surface-muted hover:text-brand-navy focus-visible:outline-none focus-visible:ring-2 " +
  "focus-visible:ring-[var(--ring)] focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-40";

export function RowActionLink({
  href,
  label,
  icon: Icon,
  download = false,
  tone = "default",
}: {
  href: string;
  /** Accessible name and tooltip. Say what it does to what: "View BA-2026-0001". */
  label: string;
  icon: LucideIcon;
  download?: boolean;
  tone?: "default" | "primary";
}) {
  return (
    <Link
      href={href}
      aria-label={label}
      title={label}
      download={download || undefined}
      className={`${base} ${tone === "primary" ? "text-brand-blue" : ""}`}
    >
      <Icon size={16} aria-hidden="true" />
    </Link>
  );
}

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

/** A row of actions that stays on one line and hides its own overflow. */
export function RowActions({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-end gap-0.5 whitespace-nowrap">{children}</div>
  );
}
