"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { IconRow } from "@/components/ui/page";
import { LocalizedText, useTranslation } from "@/components/i18n/language-provider";

/**
 * Toasts — short, self-clearing confirmations of an action the person just
 * took.
 *
 * Why this exists: the admin tables confirmed saves and repeals with a line of
 * green text placed *above* the table. It was below the fold on a long
 * directory, it never went away, and the next action overwrote it, so the
 * person who clicked "Repeal" at row nine often saw nothing at all. A toast
 * appears where the eye already is and leaves on its own.
 *
 * Conventions this follows, from antislop.md and DESIGN.md:
 *
 * - It is a surface step with a hairline and one shadow. A toast is a floating
 *   panel, which is the one place elevation is the correct answer; it is not
 *   given a gradient, a glow or a coloured wash.
 * - It does not move on hover and carries no looping animation. It slides in
 *   once and stops.
 * - Text is sentence case, 13px body inside, never tracked capitals.
 * - Errors are announced assertively (`role="alert"`); everything else
 *   politely, so a screen reader user is not interrupted by "Saved".
 *
 * Accessibility detail that is easy to get wrong: the live region is rendered
 * *permanently* and empty. Announcing a toast that is also being inserted at
 * the same moment is unreliable — some screen readers miss the first one
 * because the region did not exist when the change happened.
 */

export type ToastTone = "success" | "error" | "info";

export interface ToastOptions {
  /** A second line of detail. Keep it to one sentence. */
  description?: string;
  /** Milliseconds before it leaves on its own. Errors default to longer. */
  duration?: number;
}

interface ToastRecord extends ToastOptions {
  id: number;
  title: string;
  tone: ToastTone;
}

interface ToastApi {
  success: (title: string, options?: ToastOptions) => void;
  error: (title: string, options?: ToastOptions) => void;
  info: (title: string, options?: ToastOptions) => void;
  dismiss: (id: number) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

/** How many toasts stay on screen before the oldest is dropped. */
const MAX_VISIBLE = 3;

const toneStyles: Record<
  ToastTone,
  { icon: typeof CheckCircle2; color: string; accent: string }
> = {
  success: {
    icon: CheckCircle2,
    color: "var(--success-700)",
    accent: "var(--success-600)",
  },
  error: {
    icon: AlertCircle,
    color: "var(--danger-700)",
    accent: "var(--danger-600)",
  },
  // Info is the second blue, not a tint of the action blue. "You can press
  // this" and "here is something to know" are different messages, and reusing
  // one colour for both is what made every notice look like a button.
  info: {
    icon: Info,
    color: "var(--info-700)",
    accent: "var(--info-600)",
  },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastRecord[]>([]);
  const nextId = useRef(1);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    const timer = timers.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.current.delete(id);
    }
  }, []);

  const push = useCallback(
    (tone: ToastTone, title: string, options: ToastOptions = {}) => {
      const id = nextId.current++;
      // An error is worth reading twice, so it stays longer than a "Saved".
      const duration = options.duration ?? (tone === "error" ? 7000 : 4500);
      setToasts((prev) => {
        const next = [...prev, { id, title, tone, ...options }];
        return next.length > MAX_VISIBLE ? next.slice(next.length - MAX_VISIBLE) : next;
      });
      const timer = setTimeout(() => dismiss(id), duration);
      timers.current.set(id, timer);
    },
    [dismiss]
  );

  // Nothing may outlive the provider: a timer firing after unmount sets state
  // on a component that is gone.
  useEffect(() => {
    const pending = timers.current;
    return () => {
      for (const timer of pending.values()) clearTimeout(timer);
      pending.clear();
    };
  }, []);

  const api = useMemo<ToastApi>(
    () => ({
      success: (title, options) => push("success", title, options),
      error: (title, options) => push("error", title, options),
      info: (title, options) => push("info", title, options),
      dismiss,
    }),
    [push, dismiss]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <ToastViewport toasts={toasts} onDismiss={dismiss} />
    </ToastContext.Provider>
  );
}

/** The hook every caller uses. Throws if the provider is missing, which is a
 *  wiring mistake rather than something to paper over at runtime. */
export function useToast(): ToastApi {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used inside <ToastProvider>.");
  }
  return context;
}

function ToastViewport({
  toasts,
  onDismiss,
}: {
  toasts: ToastRecord[];
  onDismiss: (id: number) => void;
}) {
  const t = useTranslation();
  return (
    /*
     * `aria-live` lives here, not on each toast, and the region is always in the
     * DOM: a live region that is inserted together with its text is routinely
     * missed. `aria-atomic="false"` keeps a screen reader from re-reading the
     * whole stack when one entry leaves.
     */
    <div
      role="region"
      aria-label={t("Notifications")}
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex flex-col items-center gap-2 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:inset-x-auto sm:right-0 sm:items-end sm:p-5"
    >
      {toasts.map((toast) => (
        <ToastCard key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

function ToastCard({
  toast,
  onDismiss,
}: {
  toast: ToastRecord;
  onDismiss: (id: number) => void;
}) {
  const { icon: Icon, color, accent } = toneStyles[toast.tone];
  const t = useTranslation();
  return (
    <div
      // Only errors interrupt. "Saved" is not worth cutting off a screen reader.
      role={toast.tone === "error" ? "alert" : "status"}
      className="toast-in pointer-events-auto flex w-full max-w-[380px] items-start gap-2.5 rounded-lg border border-border bg-surface px-3.5 py-3 shadow-lg"
    >
      {/*
        The icon is aligned to the first line by line-height (the IconRow
        primitive), not by a pixel nudge: a nudge looks right until the title
        wraps, which every long ordinance number makes it do.
      */}
      <IconRow
        className="flex-1"
        icon={<Icon size={16} style={{ color: accent }} aria-hidden="true" />}
      >
        <p className="text-[13.5px] font-medium leading-snug" style={{ color }}>
          <LocalizedText>{toast.title}</LocalizedText>
        </p>
        {toast.description && (
          <p className="mt-1 text-[13px] leading-snug text-text-secondary">
            <LocalizedText>{toast.description}</LocalizedText>
          </p>
        )}
      </IconRow>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label={t("Dismiss notification")}
        className="-mr-1 inline-flex h-10 w-10 shrink-0 items-center sm:h-7 sm:w-7 justify-center rounded text-text-faint transition-colors hover:bg-[var(--gray-100)] hover:text-text-secondary"
      >
        <X size={13} aria-hidden="true" />
      </button>
    </div>
  );
}
