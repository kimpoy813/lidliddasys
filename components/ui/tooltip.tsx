/**
 * Tooltip for icon-only controls.
 *
 * An icon button whose only name is an `aria-label` is legible to a screen
 * reader and mute to everyone else — a sighted user is left guessing what the
 * glyph means. Every icon-only control in the product therefore renders through
 * this component: the control keeps its `aria-label` (the real name), and the
 * bubble beside it shows the same words on hover and on keyboard focus.
 *
 * It is pure markup. There is no `"use client"` here and no JavaScript: the
 * bubble is revealed by the `.tip` rules in globals.css. That matters because
 * these controls appear in server components — an earlier version of the row
 * actions put a client boundary in front of server-rendered tables and broke
 * three admin pages (see ui-ux-pro-max/audit-014).
 *
 * The bubble is `aria-hidden`: the control it labels already carries the name,
 * so exposing it again would make a screen reader announce "Edit, Edit".
 *
 * Do not add a native `title` alongside this — the browser would show its own
 * tooltip on top of the bubble after a delay, which reads as a bug.
 */
export function Tooltip({
  label,
  side = "start",
  children,
}: {
  /** The same words as the control's `aria-label`. */
  label: string;
  /** "end" anchors the bubble to the right; use it at a container's right edge. */
  side?: "start" | "end";
  children: React.ReactNode;
}) {
  return (
    <span className={`tip ${side === "end" ? "tip-end" : ""}`}>
      {children}
      <span className="tip-bubble" aria-hidden="true">
        {label}
      </span>
    </span>
  );
}
