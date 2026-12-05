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
  side = "top",
  children,
}: {
  /** The same words as the control's `aria-label`. */
  label: string;
  /**
   * Where the bubble goes. The default suits a table row, where the space above
   * belongs to the header row and the bubble cannot escape the scroll
   * container. A control in a sticky top bar must use a `bottom*` side: a bubble
   * above it lands off the top of the window and gets cut off.
   *
   * - `top` — above, centred
   * - `bottom` — below, centred
   * - `bottom-start` — below, aligned to the control's left edge
   * - `bottom-end` — below, aligned to the control's right edge
   * - `end` — above, aligned to the control's right edge (last column)
   */
  side?: "top" | "end" | "bottom" | "bottom-start" | "bottom-end";
  children: React.ReactNode;
}) {
  const placement =
    side === "top"
      ? ""
      : side === "end"
        ? "tip-end"
        : `tip-below ${
            side === "bottom"
              ? "tip-below-mid"
              : side === "bottom-start"
                ? "tip-below-start"
                : "tip-below-end"
          }`;

  return (
    <span className={`tip ${placement}`}>
      {children}
      <span className="tip-bubble" aria-hidden="true">
        {label}
      </span>
    </span>
  );
}
