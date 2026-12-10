import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";

/**
 * Row actions.
 *
 * Tables in this admin previously ended in a bare "Edit" text link, or in a
 * single unlabelled icon, and the audit trail ended in nothing at all. Every
 * row action is now an icon with a label, in the same place, at the same size,
 * so the action column reads as a column.
 *
 * **Knowing what an icon means.** An `aria-label` alone names the control for a
 * screen reader and says nothing to a mouse user, who is left guessing what a
 * glyph does. Each action carries an `aria-label` for assistive tech and a
 * visible tooltip for everyone else (components/ui/tooltip.tsx). The tooltip
 * text is the same words as the name.
 *
 * This file must stay free of `"use client"`. Three admin pages are server
 * components and pass `icon={FolderOpen}` — a function. Marking this module as
 * a client boundary is what broke them: React refuses to serialise a component
 * reference into client props, and the pages threw at request time with
 * "Functions cannot be passed directly to Client Components". The links here
 * are plain `<Link>`s and need no interactivity, so they render on the server.
 * `RowActionButton`, which needs `onClick`, is a client component in its own
 * file.
 */

const base =
  "touch-target-square-compact inline-flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center rounded-md text-text-secondary transition-colors " +
  "hover:bg-surface-muted hover:text-brand-navy focus-visible:outline-none focus-visible:ring-2 " +
  "focus-visible:ring-[var(--ring)] focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-40";

export function RowActionLink({
  href,
  label,
  icon: Icon,
  download = false,
  tone = "default",
  tipSide = "top",
}: {
  href: string;
  /** Accessible name and tooltip. Say what it does to what: "View BA-2026-0001". */
  label: string;
  icon: LucideIcon;
  download?: boolean;
  tone?: "default" | "primary";
  /** "end" anchors the tooltip to the right, for the last column in a table. */
  tipSide?: "top" | "end";
}) {
  return (
    <Tooltip label={label} side={tipSide}>
      <Link
        href={href}
        aria-label={label}
        prefetch={download ? false : undefined}
        download={download || undefined}
        className={`${base} ${tone === "primary" ? "text-brand-blue" : ""}`}
      >
        <Icon size={16} aria-hidden="true" />
      </Link>
    </Tooltip>
  );
}

/** A row of actions that stays on one line. */
export function RowActions({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-end gap-0.5 whitespace-nowrap">{children}</div>
  );
}
