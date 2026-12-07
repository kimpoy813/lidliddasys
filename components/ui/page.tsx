import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";

/**
 * Shared page furniture.
 *
 * Every public page is composed from these, so the masthead, the rhythm and
 * the ruled surfaces match the homepage exactly. The language is a printed
 * municipal record: a plate at the top, ruled fields in the body, numbered
 * dockets instead of icon discs, and one gold hairline as the brand mark.
 */

/** Outer container — the one public measure. */
export function PageShell({ children }: { children: ReactNode }) {
  return <div className="mx-auto max-w-[1180px] px-5 sm:px-8">{children}</div>;
}

/**
 * Page masthead.
 *
 * The institutional plate: a navy field, the municipal line in mono above the
 * headline, and the page's own title set in paper. The gold hairline sits
 * under the eyebrow as the one mark of identity. A masthead is the top of a
 * document, so it is full-bleed and ends on a 2px rule rather than a fade.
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
    <section className="plate relative overflow-hidden border-b-2 border-[var(--gold-500)]">
      <PageShell>
        <div className="relative py-12 lg:py-16">
          <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
            <div className="max-w-3xl">
              {eyebrow && (
                <p className="flex items-center gap-2.5 font-mono text-[11.5px] font-medium tracking-[0.02em] text-[var(--accent-200)]">
                  <span className="inline-block h-1.5 w-1.5 bg-[var(--gold-500)]" aria-hidden="true" />
                  {eyebrow}
                </p>
              )}
              <h1 className="mt-4 max-w-[24ch] text-[34px] font-semibold leading-[1.04] tracking-[-0.034em] text-[var(--paper-50)] sm:text-[46px]">
                {title}
              </h1>
              {description && (
                <p className="mt-4 max-w-[58ch] text-[15px] leading-[1.65] text-[var(--paper-200)]">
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
    <div className={`mx-auto max-w-[1180px] px-5 py-12 sm:px-8 lg:py-16 ${className}`}>
      {children}
    </div>
  );
}

/**
 * A working surface: a sheet with a 1px rule and a 2px top rule in marine.
 * The default container for any block of content. `tint` gives the ruled
 * ledger field instead of the white sheet.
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
  /** "soft" and "strong" are the 30% ruled field. "none" is a plain sheet. */
  tint?: "none" | "soft" | "strong";
}) {
  const surface =
    tint === "soft"
      ? "panel-tint"
      : tint === "strong"
        ? "panel-tint-strong"
        : "rounded-sm border border-border border-t-2 border-t-[var(--accent-600)] bg-surface";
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
        {eyebrow && (
          <p className="section-mark">
            <span className="inline-block h-1.5 w-1.5 bg-[var(--gold-500)]" aria-hidden="true" />
            {eyebrow}
          </p>
        )}
        <h2 className="mt-2 text-[26px] font-semibold leading-[1.12] tracking-[-0.026em] text-text-primary sm:text-[30px]">
          {title}
        </h2>
        {description && (
          <p className="mt-2.5 max-w-[60ch] text-[14.5px] leading-relaxed text-text-secondary">
            {description}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/**
 * Icon beside two lines of text.
 *
 * A flexbox alignment class cannot centre an icon against a stacked label.
 * The grid puts both children on one baseline row with the icon area
 * reserving its line height, so they stay centred together at any size.
 */
export function IconRow({
  icon,
  children,
  className = "",
}: {
  icon: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`grid grid-cols-[auto_1fr] items-start gap-2.5 ${className}`}>
      <span className="flex h-[1.55em] items-center text-[var(--accent-600)]">{icon}</span>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/**
 * A bullet, step number, or check disc aligned to the first line of its text.
 * The wrapper is exactly one line tall and centres the marker inside it.
 */
export function Marker({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span className={`flex h-[1.55em] shrink-0 items-center ${className}`}>
      {children}
    </span>
  );
}

/**
 * A numbered step. The numeral sits in a ruled square, the way a form numbers
 * its fields. This replaces the decorative icon disc: the number is
 * information (the order), so it earns the mark.
 */
export function StepNumber({ n, className = "" }: { n: number | string; className?: string }) {
  return (
    <span className={`docket-no ${className}`} aria-hidden="true">
      {String(n).padStart(2, "0")}
    </span>
  );
}

/**
 * A short, skimmable summary block. Each is a claim with a single supporting
 * line, set on a ruled sheet rather than a floating card.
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
    <ul className={`grid gap-0 border border-border ${className}`}>
      {points.map((point, i) => (
        <li
          key={point.title}
          className={`grid grid-cols-[auto_1fr] items-start gap-3.5 px-4 py-3.5 ${
            i > 0 ? "border-t border-border" : ""
          } ${tint ? "bg-tint-25" : "bg-surface"}`}
        >
          {point.icon ? (
            <span className="flex h-[1.55em] items-center text-[var(--accent-600)]">
              {point.icon}
            </span>
          ) : (
            <span className="mt-[3px] flex h-[1.55em] w-4 items-center">
              <span className="h-1.5 w-1.5 bg-[var(--gold-500)]" aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0">
            <h3 className="text-[13.5px] font-semibold leading-snug text-text-primary">
              {point.title}
            </h3>
            <p className={`mt-1 text-[13.5px] leading-relaxed ${tint ? "on-tint-muted" : "text-text-secondary"}`}>
              {point.body}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}

/**
 * A quiet facts strip: label above value, separated by hairlines. The value is
 * set in mono because it is a figure. A docket, in other words.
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
      className={`grid grid-cols-2 border border-border sm:grid-cols-4 ${className}`}
    >
      {facts.map((fact, i) => (
        <div
          key={fact.label}
          className={`px-4 py-3.5 ${tint ? "bg-tint-25" : "bg-surface"} ${
            i % 2 === 1 ? "border-l border-border" : ""
          } ${i > 1 ? "border-t border-border sm:border-t-0 sm:border-l" : ""} ${
            i === 1 ? "sm:border-l" : ""
          }`}
        >
          <dt className="font-mono text-[10.5px] tracking-[0.03em] text-text-muted">
            {fact.label}
          </dt>
          <dd className="docket-figure mt-1.5 text-[20px] text-text-primary">{fact.value}</dd>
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
      className={`group inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-accent-700 hover:underline ${className}`}
    >
      {children}
      <ArrowRight
        size={14}
        strokeWidth={2}
        className="nudge-arrow"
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
