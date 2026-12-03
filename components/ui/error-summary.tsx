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
      className="border-l-4 border-brand-red bg-[#FDEBEC] px-5 py-4"
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle
          size={20}
          className="mt-0.5 shrink-0 text-brand-red"
          aria-hidden="true"
        />
        <div>
          <h2
            id="error-summary-title"
            className="font-heading text-[19px] font-bold text-[#7C1D24]"
          >
            {title}
          </h2>
          <ul className="mt-2 space-y-1">
            {errors.map((error) => (
              <li key={error.field}>
                <a
                  href={error.href}
                  className="text-[15px] font-medium text-[#7C1D24] underline decoration-1 underline-offset-4 hover:decoration-2"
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
