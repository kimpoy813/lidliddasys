"use client";

import { useEffect, useRef } from "react";
import { AlertCircle } from "lucide-react";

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
      className="rounded-sm border border-[var(--danger-200)] bg-danger-50 px-3.5 py-3"
    >
      <div className="flex items-start gap-2.5">
        <span className="flex h-[1.35em] shrink-0 items-center text-[var(--stamp-600)]">
          <AlertCircle size={20} aria-hidden="true" />
        </span>
        <div>
          <h2
            id="error-summary-title"
            className="font-heading text-[17px] font-semibold text-[var(--stamp-700)]"
          >
            {title}
          </h2>
          <ul className="mt-2 space-y-1">
            {errors.map((error) => (
              <li key={error.field}>
                <a
                  href={error.href}
                  className="text-[15px] font-medium text-[var(--stamp-700)] underline decoration-1 underline-offset-4 hover:decoration-2"
                >
                  {error.message}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
