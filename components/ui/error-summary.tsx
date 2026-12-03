"use client";

import { useEffect, useRef } from "react";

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
      className="border border-[#DDBFBD] border-l-[3px] border-l-brand-red bg-danger-surface px-4 py-3.5"
    >
      <h2
        id="error-summary-title"
        className="text-[15px] font-semibold text-[#7C1D24]"
      >
        {title}
      </h2>
      <ul className="mt-1.5 space-y-0.5">
        {errors.map((error) => (
          <li key={error.field}>
            <a
              href={error.href}
              className="text-[13px] text-[#7C1D24] underline decoration-1 underline-offset-2 hover:decoration-2"
            >
              {error.message}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
