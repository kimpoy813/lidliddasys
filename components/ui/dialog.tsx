"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";

/**
 * Accessible dialog (anti-slop R-26, R-32).
 * Closes with Escape, traps focus, restores focus to the trigger.
 */
export function Dialog({
  open,
  onClose,
  title,
  children,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  /**
   * "lg" is for a form long enough that it would otherwise run past the
   * bottom of a laptop screen. It widens the panel and lets the body scroll
   * while the title stays put, so the close control is never out of reach.
   */
  size?: "md" | "lg";
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<Element | null>(null);
  // Two dialogs can exist on one page; a fixed id would label the second one
  // with the first one's heading.
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    triggerRef.current = document.activeElement;
    const panel = panelRef.current;
    const focusable = panel?.querySelector<HTMLElement>(
      "button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])"
    );
    focusable?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
      if (event.key === "Tab" && panel) {
        const items = Array.from(
          panel.querySelectorAll<HTMLElement>(
            "button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])"
          )
        ).filter((el) => !el.hasAttribute("disabled"));
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
      if (triggerRef.current instanceof HTMLElement) triggerRef.current.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/45"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`relative flex w-full flex-col rounded-md border border-border bg-surface shadow-md ${
          size === "lg" ? "max-w-3xl max-h-[88vh]" : "max-w-md"
        }`}
      >
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-border px-5 py-3.5">
          <h2 id={titleId} className="font-heading text-[20px] font-bold text-brand-navy">
            {title}
          </h2>
          <Tooltip label="Close dialog" side="end">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-11 w-11 items-center justify-center rounded-md text-text-secondary hover:bg-[#F2F4F7] hover:text-brand-navy"
              aria-label="Close dialog"
            >
              <X size={17} aria-hidden="true" />
            </button>
          </Tooltip>
        </div>
        <div className={size === "lg" ? "min-h-0 overflow-y-auto px-5 py-4" : "px-5 py-4"}>
          {children}
        </div>
      </div>
    </div>
  );
}