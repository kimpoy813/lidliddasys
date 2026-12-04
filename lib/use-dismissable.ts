"use client";

import { useEffect, type RefObject } from "react";

/**
 * Close an open menu on Escape or on a click outside it.
 *
 * Every menu in the system (public header, resident nav, resident account
 * dropdown, admin drawer) had its own half of this behaviour: some closed on a
 * backdrop click, none closed on Escape, and the account dropdown did not close
 * when you clicked elsewhere on the page. One hook keeps them consistent.
 *
 * It also restores focus to the trigger when the menu closes, so keyboard users
 * are not dropped back at the top of the document.
 */
export function useDismissable(
  open: boolean,
  onClose: () => void,
  ref: RefObject<HTMLElement | null>,
  triggerRef?: RefObject<HTMLElement | null>
) {
  useEffect(() => {
    if (!open) return;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        triggerRef?.current?.focus();
      }
    };

    const onPointer = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (target && ref.current && !ref.current.contains(target)) {
        onClose();
      }
    };

    document.addEventListener("keydown", onKey);
    // `pointerdown` beats `click` here: it fires before focus moves, so the
    // menu closes without the click being swallowed by the panel.
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open, onClose, ref, triggerRef]);
}

/**
 * Lock body scroll while a full-height panel (the admin drawer) is open, and
 * restore whatever the page had before.
 */
export function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [active]);
}
