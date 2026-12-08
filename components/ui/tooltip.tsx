"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "@/components/i18n/language-provider";

/** The control retains its accessible name; the visual hint is decorative. */
export function Tooltip({ label, side = "top", children }: {
  label: string;
  side?: "top" | "end" | "bottom" | "bottom-start" | "bottom-end";
  children: React.ReactNode;
}) {
  const t = useTranslation();
  const translatedLabel = t(label);
  const anchor = useRef<HTMLSpanElement>(null);
  const bubble = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null);

  const show = useCallback(() => {
    // Only one hint can be visible, even if a control remains keyboard-focused
    // while the pointer moves over another control.
    window.dispatchEvent(new CustomEvent("bara-tooltip-open", { detail: anchor.current }));
    setPosition(null);
    setOpen(true);
  }, []);

  useEffect(() => {
    function onOther(event: Event) {
      if ((event as CustomEvent).detail !== anchor.current) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("bara-tooltip-open", onOther);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("bara-tooltip-open", onOther);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    function place() {
      const target = anchor.current?.getBoundingClientRect();
      const hint = bubble.current?.getBoundingClientRect();
      if (!target || !hint) return;
      const margin = 8, gap = 8;
      if (target.bottom <= 0 || target.top >= window.innerHeight || target.right <= 0 || target.left >= window.innerWidth) {
        setOpen(false);
        return;
      }
      const alignEnd = side === "end" || side === "bottom-end";
      const alignStart = side === "bottom-start";
      const desiredLeft = alignEnd ? target.right - hint.width : alignStart ? target.left : target.left + (target.width - hint.width) / 2;
      const left = Math.max(margin, Math.min(desiredLeft, window.innerWidth - hint.width - margin));
      const above = target.top - hint.height - gap;
      const below = target.bottom + gap;
      const preferBelow = side.startsWith("bottom");
      const top = preferBelow
        ? (below + hint.height <= window.innerHeight - margin || above < margin ? below : above)
        : (above >= margin || below + hint.height > window.innerHeight - margin ? above : below);
      setPosition({ left, top: Math.max(margin, Math.min(top, window.innerHeight - hint.height - margin)) });
    }
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => { window.removeEventListener("resize", place); window.removeEventListener("scroll", place, true); };
  }, [open, side, translatedLabel]);

  return <span ref={anchor} className="tip"
    onPointerEnter={(event) => { if (event.pointerType !== "touch") show(); }}
    onPointerLeave={() => { if (!anchor.current?.querySelector(":focus-visible")) setOpen(false); }}
    onFocus={(event) => { if (event.target instanceof HTMLElement && event.target.matches(":focus-visible")) show(); }}
    onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
    {children}
    {open && createPortal(<span ref={bubble} className="tip-floating" aria-hidden="true"
      style={{ left: position?.left ?? 0, top: position?.top ?? 0, visibility: position ? "visible" : "hidden" }}>{translatedLabel}</span>, document.body)}
  </span>;
}
