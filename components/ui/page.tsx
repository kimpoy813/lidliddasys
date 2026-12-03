import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";

/**
 * Shared page furniture. Every public page is composed from these, so the
 * masthead, rhythm, and surface treatment match the homepage exactly.
 */

/** Outer container — matches the homepage max width and gutters. */
export function PageShell({ children }: { children: ReactNode }) {
  return <div className="mx-auto max-w-[1200px] px-5 sm:px-8">{children}</div>;
}

/**
 * Page masthead. A soft accent wash, an eyebrow, a large tight headline, and
 * a supporting line — the same composition as the homepage hero, scaled down.
 */
export function PageIntro({
  eyebrow,
  title,
  description,
  aside,
  children,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  aside?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden border-b border-border bg-surface">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[280px] bg-[radial-gradient(60%_100%_at_50%_0%,var(--accent-50)_0%,transparent_70%)]"
      />
      <PageShell>
        <div className="relative py-12 lg:py-16">
          <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
            <div className="max-w-3xl">
              {eyebrow && <p className="section-mark">{eyebrow}</p>}
              <h1 className="mt-4 max-w-[22ch] text-[36px] font-semibold leading-[1.06] tracking-[-0.03em] text-text-primary sm:text-[46px]">
                {title}
              </h1>
              {description && (
                <p className="mt-4 max-w-[60ch] text-[15.5px] leading-[1.65] text-text-secondary">
                  {description}
                </p>
              )}
            </div>
            {aside && <div className="shrink-0 lg:pb-1">{aside}</div>}
          </div>
          {children}
        </div>
      </PageShell>
    </section>
  );
}

/** Body region below an intro. */
export function PageBody({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`mx-auto max-w-[1200px] px-5 py-12 sm:px-8 lg:py-16 ${className}`}>
      {children}
    </div>
  );
}

/**
 * A working surface: white card, hairline border, whisper of elevation.
 * The default container for any block of content.
 */
export function Panel({
  children,
  className = "",
  padded = true,
}: {
  children: ReactNode;
  className?: string;
  padded?: boolean;
}) {
  return (
    <div
      className={`rounded-lg border border-border bg-surface shadow-xs ${
        padded ? "p-5 sm:p-6" : ""
      } ${className}`}
    >
      {children}
    </div>
  );
}

/** Section heading used inside the body, above a group of panels. */
export function SectionHead({
  eyebrow,
  title,
  description,
  action,
  className = "",
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between ${className}`}
    >
      <div className="max-w-2xl">
        {eyebrow && <p className="section-mark">{eyebrow}</p>}
        <h2 className="mt-2 text-[26px] font-semibold leading-[1.15] tracking-[-0.024em] text-text-primary">
          {title}
        </h2>
        {description && (
          <p className="mt-2 text-[14px] leading-relaxed text-text-secondary">
            {description}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/** Inline link with the product arrow affordance. */
export function ArrowLink({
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
      className={`group inline-flex items-center gap-1.5 text-[13.5px] font-medium text-brand-blue hover:underline ${className}`}
    >
      {children}
      <ArrowRight
        size={14}
        className="transition-transform duration-150 group-hover:translate-x-0.5"
        aria-hidden="true"
      />
    </Link>
  );
}

/** Key/value metadata block. */
export function MetaList({
  items,
  className = "",
}: {
  items: { label: string; value: ReactNode }[];
  className?: string;
}) {
  return (
    <dl className={`meta-list ${className}`}>
      {items.map((item) => (
        <div key={item.label}>
          <dt>{item.label}</dt>
          <dd>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
