import type { HTMLAttributes, ReactNode } from "react";
import Link from "next/link";

/**
 * Surface primitives.
 *
 * A surface here is a sheet with a 1px rule, not a floating card: Ledger has
 * no elevation for content, only for things that genuinely leave the page
 * (a dialog, a menu, a toast). Level 0 = paper ground, 1 = sheet, 2 = popover,
 * 3 = modal.
 */
interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padded?: boolean;
  /** Drops the corner and the shadow, for a surface that sits flush in a grid. */
  flat?: boolean;
}

export function Card({
  padded = true,
  flat = false,
  className = "",
  children,
  ...props
}: CardProps) {
  // Ledger does not float: a record is a ruled box on the page. `flat` is kept
  // for callers that pass it, and no longer changes anything, because nothing
  // here casts a shadow in the first place.
  void flat;
  return (
    <div
      className={`rounded-sm border border-border bg-surface ${
        padded ? "p-4" : ""
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  description,
  action,
  className = "",
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex flex-wrap items-start justify-between gap-3 border-b border-border px-4 py-3 ${className}`}
    >
      <div className="min-w-0">
        <h2 className="text-[14px] font-semibold leading-5 text-text-primary">
          {title}
        </h2>
        {description && (
          <p className="mt-0.5 text-[12.5px] leading-5 text-text-muted">
            {description}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function SectionHeading({
  title,
  description,
  action,
  className = "",
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex flex-wrap items-start justify-between gap-3 ${className}`}>
      <div className="min-w-0">
        <h2 className="text-[15px] font-semibold leading-snug text-text-primary">
          {title}
        </h2>
        {description && (
          <p className="mt-0.5 text-[14px] leading-relaxed text-text-muted">
            {description}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/**
 * Page header for the workspaces.
 *
 * The office's own letterhead: a marine docket number plate on the left, the
 * page title on paper, and a ruled line under both. No tinted hero card — a
 * workspace page is a document, and a document starts at the top.
 */
export function PageHeader({
  title,
  description,
  eyebrow,
  children,
}: {
  title: string;
  description?: string;
  eyebrow?: string;
  children?: ReactNode;
}) {
  return (
    <div className="mb-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          {eyebrow && (
            <p className="section-mark mb-1.5">
              <span className="inline-block h-1.5 w-1.5 bg-[var(--gold-500)]" aria-hidden="true" />
              {eyebrow}
            </p>
          )}
          <h1 className="text-[26px] font-semibold leading-[1.1] tracking-[-0.03em] text-text-primary sm:text-[30px]">
            {title}
          </h1>
          {description && (
            <p className="mt-2 max-w-[62ch] text-[14px] leading-relaxed text-text-secondary">
              {description}
            </p>
          )}
        </div>
        {children && (
          <div className="flex shrink-0 flex-wrap items-center gap-2">{children}</div>
        )}
      </div>
      <div className="double-rule mt-5" aria-hidden="true" />
    </div>
  );
}

/** Inline link in body copy, with the quiet forward affordance. */
export function TextLink({
  href,
  children,
  className = "",
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={`text-[13.5px] font-medium text-accent-700 underline decoration-1 underline-offset-[3px] decoration-[var(--accent-200)] transition-colors hover:decoration-[var(--accent-600)] ${className}`}
    >
      {children}
    </Link>
  );
}
