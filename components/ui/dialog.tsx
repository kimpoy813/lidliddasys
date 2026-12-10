"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";
import { LocalizedText, useTranslation } from "@/components/i18n/language-provider";

const FOCUSABLE =
  "button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])";

/**
 * Accessible dialog (anti-slop R-26, R-32).
 * Closes with Escape, traps focus, restores focus to the trigger.
 *
 * Focus moves into the panel exactly once, when it opens, and lands on the
 * first field rather than on the close control. Earlier the mount effect
 * depended on `onClose`, which callers pass as an inline arrow (`() =>
 * setOpen(false)`) and therefore re-create on every render — so every
 * keystroke re-ran the effect and snapped focus to the first focusable
 * element, the X button. Typing in the form then dismissed the dialog.
 */
export function Dialog({
  open,
  onClose,
  title,
  children,
  size = "md",
  showCloseButton = true,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  showCloseButton?: boolean;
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
  const t = useTranslation();

  // Held in a ref so the effect below can depend on `open` alone. This is what
  // keeps a re-render from re-running the mount step.
  const onCloseRef = useRef(onClose);
  useEffect(() => { onCloseRef.current = onClose; }, [onClose]);

  useEffect(() => {
    if (!open) return;

    triggerRef.current = document.activeElement;
    const panel = panelRef.current;

    // First control a person would reach for: the first field. The panel
    // itself is the fallback (a confirmation dialog has no fields), and the
    // close button is never the landing spot — focusing it puts the next
    // click on "cancel".
    const firstField = panel?.querySelector<HTMLElement>(
      "input:not([type='hidden']), select, textarea"
    );
    (firstField ?? panel)?.focus({ preventScroll: !firstField });

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
      }
      if (event.key === "Tab" && panel) {
        const items = Array.from(
          panel.querySelectorAll<HTMLElement>(FOCUSABLE)
        ).filter((el) => !el.hasAttribute("disabled") && el.offsetParent !== null);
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
      // Give the focus back to whatever opened the dialog, but do not steal it
      // from somewhere the page has deliberately moved it to since.
      const active = document.activeElement;
      const insidePanel = active instanceof Node && panel?.contains(active);
      if (
        (insidePanel || active === document.body) &&
        triggerRef.current instanceof HTMLElement &&
        triggerRef.current.isConnected
      ) {
        triggerRef.current.focus();
      }
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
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
        tabIndex={-1}
        // The panel is a focus target only when a dialog has no fields. Its
        // ring is a replacement, not a removal: a container that can hold
        // focus still has to show where focus is.
        className={`relative flex max-h-[calc(100dvh-1.5rem)] w-full min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-surface shadow-xl focus-visible:ring-[3px] focus-visible:ring-accent-500/20 ${
          size === "lg" ? "max-w-3xl" : "max-w-md"
        }`}
      >
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-border px-5 py-3.5">
          <h2 id={titleId} className="font-heading text-[20px] font-bold text-brand-navy">
            <LocalizedText>{title}</LocalizedText>
          </h2>
          {showCloseButton && (
            <Tooltip label={t("Close dialog")} side="end">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-11 w-11 items-center justify-center rounded-md text-text-secondary hover:bg-[var(--gray-100)] hover:text-brand-navy"
                aria-label={t("Close dialog")}
              >
                <X size={17} aria-hidden="true" />
              </button>
            </Tooltip>
          )}
        </div>
        <div className="min-h-0 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">
          {children}
        </div>
      </div>
    </div>
  );
}
