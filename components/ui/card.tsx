import type { HTMLAttributes, ReactNode } from "react";
import { LocalizedText } from "@/components/i18n/language-provider";

/**
 * Surface primitives. Elevation separates layers; it never decorates.
 * Level 0 = page ground, 1 = card, 2 = popover, 3 = modal.
 */
interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padded?: boolean;
  /** Adds a hairline ring instead of a shadow, for dense surfaces. */
  flat?: boolean;
}

export function Card({
  padded = true,
  flat = false,
  className = "",
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={`rounded-lg border border-border bg-surface ${
        flat ? "" : "shadow-xs"
      } ${padded ? "p-4" : ""} ${className}`}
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
 * Page header. Sits on the page ground above the working surface.
 */
export function PageHeader({
  title,
  description,
  eyebrow,
  children,
}: {
  title: string;
  description?: ReactNode;
  eyebrow?: string;
  children?: ReactNode;
}) {
  return (
    <div className="rounded-lg border border-border-tint bg-tint-50 px-4 py-5 sm:px-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          {eyebrow && <p className="section-mark mb-1.5"><LocalizedText>{eyebrow}</LocalizedText></p>}
          <span className="accent-rule block" aria-hidden="true" />
          <h1 className="mt-3 text-[23px] font-semibold leading-[1.18] tracking-[-0.022em] text-text-primary">
            <LocalizedText>{title}</LocalizedText>
          </h1>
          {description && (
            <p className="on-tint-secondary mt-1.5 max-w-2xl text-[14px] leading-relaxed text-text-secondary">
              {typeof description === "string" ? <LocalizedText>{description}</LocalizedText> : description}
            </p>
          )}
        </div>
        {children && (
          <div className="flex shrink-0 flex-wrap items-center gap-2">{children}</div>
        )}
      </div>
    </div>
  );
}
