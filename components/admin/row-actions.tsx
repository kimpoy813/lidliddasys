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
 *
 * This file must stay free of `"use client"`. Three admin pages are server
 * components and pass `icon={FolderOpen}` — a function. Marking this module as
 * a client boundary is what broke them: React refuses to serialise a component
 * reference into client props, and the pages threw at request time with
 * "Functions cannot be passed directly to Client Components". The links here
 * are plain `<Link>`s and need no interactivity, so they render on the server.
 * Only `RowActionButton`, which needs `onClick`, is a client component, and it
 * lives in its own file.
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

/** A row of actions that stays on one line and hides its own overflow. */
export function RowActions({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-end gap-0.5 whitespace-nowrap">{children}</div>
  );
}
