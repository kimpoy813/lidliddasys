"use client";

import { useEffect, useRef } from "react";
import { AlertCircle } from "lucide-react";
import { LocalizedText } from "@/components/i18n/language-provider";

export interface SummaryError {
  field: string;
  message: string;
  href: string;
}

/**
 * GOV.UK error-summary pattern.
 * A failed submission shows a single, focusable summary at the top of the
 * form that links to each invalid field, in addition to inline messages.
 */
export function ErrorSummary({
  errors,
  title = "There is a problem",
}: {
  errors: SummaryError[];
  title?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (errors.length > 0) {
      ref.current?.focus();
    }
  }, [errors]);

  if (errors.length === 0) return null;

  return (
    <div
      ref={ref}
      tabIndex={-1}
      role="alert"
      aria-labelledby="error-summary-title"
      className="rounded-md border border-[var(--danger-200)] bg-danger-50 px-3.5 py-3"
    >
      <div className="flex items-start gap-2.5">
        <span className="flex h-[1.35em] shrink-0 items-center text-brand-red">
          <AlertCircle size={20} aria-hidden="true" />
        </span>
        <div>
          <h2
            id="error-summary-title"
            className="font-heading text-[18px] font-bold text-[var(--danger-700)]"
          >
            <LocalizedText>{title}</LocalizedText>
          </h2>
          <ul className="mt-2 space-y-1">
            {errors.map((error) => (
              <li key={error.field}>
                <a
                  href={error.href}
                  className="text-[15px] font-medium text-[var(--danger-700)] underline decoration-1 underline-offset-4 hover:decoration-2"
                >
                  <LocalizedText>{error.message}</LocalizedText>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
