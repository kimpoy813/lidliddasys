import type { HTMLAttributes, ReactNode } from "react";
import { LocalizedText } from "@/components/i18n/language-provider";

/**
 * Surface primitives. Hairline borders define content groups; elevation is
 * reserved for overlays such as popovers and dialogs.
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
      className={`rounded-lg border border-border bg-surface ${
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
 * Page header. Sits on the page ground above the working surface.
 */
export function PageHeader({
  title,
  description,
  eyebrow,
  icon,
  children,
}: {
  title: string;
  description?: ReactNode;
  eyebrow?: string;
  /** Optional original service artwork for pages with a clear task identity. */
  icon?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="border-b border-border-tint pb-5 sm:pb-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          {icon && <span className="shrink-0">{icon}</span>}
          <div className="min-w-0">
            {eyebrow && <p className="section-mark mb-2"><LocalizedText>{eyebrow}</LocalizedText></p>}
            <h1 className={`${eyebrow ? "mt-2" : ""} font-heading text-[28px] font-semibold leading-[1.2] tracking-[-0.028em] text-text-primary sm:text-[32px]`}>
              <LocalizedText>{title}</LocalizedText>
            </h1>
            {description && (
              <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-text-secondary sm:text-[15px]">
                {typeof description === "string" ? <LocalizedText>{description}</LocalizedText> : description}
              </p>
            )}
          </div>
        </div>
        {children && (
          <div className="flex shrink-0 flex-wrap items-center gap-2">{children}</div>
        )}
      </div>
    </header>
  );
}
