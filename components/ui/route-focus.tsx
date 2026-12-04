"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Move focus to the main region after a page change.
 *
 * A client-side navigation swaps the page body without moving focus, so a
 * screen reader or keyboard user is left at a control that no longer exists on
 * the new page, and the reading position stays on the previous page's content.
 * (ui-ux-pro-max `focus-on-route-change`, WCAG 2.4.3.)
 *
 * The region is focused with `preventScroll` so nothing jumps visually: the
 * new page still opens at the top, but the next Tab starts from the top of the
 * new content instead of the old one. On the first render the visitor just
 * arrived, so focus is left exactly where the browser put it.
 *
 * `targetId` is the id of the <main> element in the matching shell. Pages
 * rendered without a shell (print views) simply do not mount this.
 */
export function RouteFocus({ targetId }: { targetId: string }) {
  const pathname = usePathname();

  useEffect(() => {
    const main = document.getElementById(targetId);
    if (!main) return;
    // tabIndex is applied here rather than in JSX so the region only becomes
    // focusable for this programmatic move, not a tab stop of its own.
    main.setAttribute("tabindex", "-1");
    main.focus({ preventScroll: true });

    const clear = () => main.removeAttribute("tabindex");
    main.addEventListener("blur", clear, { once: true });
    return () => main.removeEventListener("blur", clear);
  }, [pathname, targetId]);

  return null;
}
