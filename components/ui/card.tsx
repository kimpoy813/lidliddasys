import type { HTMLAttributes, ReactNode } from "react";

/**
 * A bordered panel. Panels are flat: a hairline border on a white ground,
 * no radius and no shadow. Elevation is not part of this design language.
 */
interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padded?: boolean;
}

export function Card({ padded = true, className = "", children, ...props }: CardProps) {
  return (
    <div
      className={`bg-surface border border-border ${padded ? "p-5" : ""} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

/** Panel header: a title, an optional note, and an optional action. */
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
    <div className={`flex items-start justify-between gap-4 ${className}`}>
      <div className="min-w-0">
        <h2 className="text-[17px] font-semibold leading-snug text-brand-navy">{title}</h2>
        {description && (
          <p className="mt-1 text-[13px] leading-relaxed text-text-secondary">{description}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/**
 * Page header. Sits on the page ground rather than inside a panel, so the
 * record below it reads as the start of the document.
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
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="section-mark mb-2.5">{eyebrow}</p>}
        <h1 className="text-[26px] font-semibold leading-[1.15] tracking-tight text-brand-navy">
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 max-w-2xl text-[14px] leading-relaxed text-text-secondary">
            {description}
          </p>
        )}
      </div>
      {children && (
        <div className="flex shrink-0 flex-wrap items-center gap-2">{children}</div>
      )}
    </div>
  );
}
