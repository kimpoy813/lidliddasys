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
 * Page masthead. A tinted band, an accent rule, an eyebrow, a large tight
 * headline, and one supporting line. The band is the 30% field; the rule is
 * the 10% accent. Nothing else competes with the headline.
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
    <section className="relative overflow-hidden border-b border-border-tint bg-tint-50">
      <PageShell>
        <div className="relative py-12 lg:py-16">
          <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
            <div className="max-w-3xl">
              <span className="accent-rule block" aria-hidden="true" />
              {eyebrow && <p className="section-mark mt-4">{eyebrow}</p>}
              <h1 className="mt-3 max-w-[22ch] text-[34px] font-semibold leading-[1.06] tracking-[-0.032em] text-text-primary sm:text-[44px]">
                {title}
              </h1>
              {description && (
                <p className="on-tint-secondary mt-3 max-w-[58ch] text-[15px] leading-[1.6] text-text-secondary">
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
  tint = "none",
}: {
  children: ReactNode;
  className?: string;
  padded?: boolean;
  /** "soft" and "strong" are the 30% field. "none" is a plain white card. */
  tint?: "none" | "soft" | "strong";
}) {
  const surface =
    tint === "soft"
      ? "panel-tint"
      : tint === "strong"
        ? "panel-tint-strong"
        : "rounded-lg border border-border bg-surface shadow-xs";
  return (
    <div className={`${surface} ${padded ? "p-5 sm:p-6" : ""} ${className}`}>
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

/**
 * A short, skimmable summary block. Three or four of these replace a wall of
 * prose: each one is a claim with a single supporting line.
 */
export function PointList({
  points,
  className = "",
  tint = false,
}: {
  points: { title: string; body: string; icon?: ReactNode }[];
  className?: string;
  tint?: boolean;
}) {
  return (
    <ul className={`grid gap-3 sm:grid-cols-2 ${className}`}>
      {points.map((point) => (
        <li
          key={point.title}
          className={`rounded-lg p-4 ${
            tint
              ? "border border-border-tint bg-tint-50"
              : "border border-border bg-surface shadow-xs"
          }`}
        >
          <div className="flex items-start gap-2.5">
            {point.icon && (
              <span className="mt-0.5 shrink-0 text-accent-600">{point.icon}</span>
            )}
            <div>
              <h3 className="text-[13.5px] font-semibold leading-snug text-text-primary">
                {point.title}
              </h3>
              <p className={`mt-1 text-[13px] leading-relaxed ${tint ? "on-tint-muted" : "text-text-muted"}`}>
                {point.body}
              </p>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

/**
 * A quiet facts strip: label above value, separated by rules. Replaces a
 * paragraph that lists numbers in a sentence.
 */
export function FactStrip({
  facts,
  className = "",
  tint = false,
}: {
  facts: { label: string; value: ReactNode }[];
  className?: string;
  tint?: boolean;
}) {
  return (
    <dl
      className={`grid grid-cols-2 gap-px overflow-hidden rounded-lg sm:grid-cols-4 ${
        tint ? "bg-border-tint" : "bg-border"
      } ${className}`}
    >
      {facts.map((fact) => (
        <div key={fact.label} className={`px-4 py-3.5 ${tint ? "bg-tint-50" : "bg-surface"}`}>
          <dt className={`text-[11px] font-medium leading-tight ${tint ? "on-tint-muted" : "text-text-muted"}`}>
            {fact.label}
          </dt>
          <dd className="figure mt-1.5 text-[20px] text-text-primary">{fact.value}</dd>
        </div>
      ))}
    </dl>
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
