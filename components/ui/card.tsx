import type { HTMLAttributes, ReactNode } from "react";
import { LocalizedText } from "@/components/i18n/language-provider";
import { Heading } from "@/components/ui/heading";

/**
 * Surface primitives. Content groups stay grounded; only deliberately chosen
 * primary work areas receive the shared low-elevation surface treatment.
 */
interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padded?: boolean;
}

export function Card({
  padded = true,
  className = "",
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={`surface-panel ${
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
        <Heading as="h2" variant="panel-compact">
          {title}
        </Heading>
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
        <Heading as="h2" variant="panel">
          {title}
        </Heading>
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
  /** Accepted for call-site compatibility; headers are type-only for consistency. */
  icon?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="pb-1">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          {eyebrow && (
            <p className="mb-2 inline-flex rounded-full bg-accent-100 px-2.5 py-0.5 text-[12px] font-semibold text-accent-800">
              <LocalizedText>{eyebrow}</LocalizedText>
            </p>
          )}
          <Heading as="h1" variant="workspace">
            <LocalizedText>{title}</LocalizedText>
          </Heading>
          {description && (
            <p className="mt-1.5 max-w-2xl text-[14px] leading-relaxed text-text-secondary sm:text-[15px]">
              {typeof description === "string" ? <LocalizedText>{description}</LocalizedText> : description}
            </p>
          )}
        </div>
        {children && (
          <div className="flex shrink-0 flex-wrap items-center gap-2">{children}</div>
        )}
      </div>
    </header>
  );
}
