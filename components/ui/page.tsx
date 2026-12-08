import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { LocalizedText } from "@/components/i18n/language-provider";

/**
 * Shared page furniture. Every public page is composed from these, so the
 * masthead, rhythm, and surface treatment match the homepage exactly.
 */

/** Outer container — matches the homepage max width and gutters. */
export function PageShell({ children }: { children: ReactNode }) {
  return <div className="mx-auto max-w-[1200px] px-5 sm:px-8">{children}</div>;
}

/**
 * Shared public-page introduction: a restrained tinted band, optional eyebrow,
 * page headline, supporting line, and optional illustration or action. The home
 * page has its own task-first Civic Ledger composition.
 */
export function PageIntro({
  eyebrow,
  title,
  titleId,
  description,
  aside,
  artwork,
  children,
}: {
  eyebrow?: string;
  title: ReactNode;
  titleId?: string;
  description?: ReactNode;
  aside?: ReactNode;
  artwork?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden border-b border-border-tint bg-tint-50">
      <PageShell>
        <div className="relative py-12 lg:py-16">
          <div
            className={`grid gap-8 ${
              artwork
                ? "lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.82fr)] lg:items-center"
                : "lg:grid-cols-[1fr_auto] lg:items-end"
            }`}
          >
            <div className="max-w-3xl">
              {eyebrow && <p className="section-mark"><LocalizedText>{eyebrow}</LocalizedText></p>}
              <h1 id={titleId} className={`${eyebrow ? "mt-3" : ""} max-w-[22ch] text-[36px] font-semibold leading-[1.06] tracking-[-0.032em] text-text-primary sm:text-[44px] lg:text-[48px]`}>
                {typeof title === "string" ? <LocalizedText>{title}</LocalizedText> : title}
              </h1>
              {description && (
                <p className="on-tint-secondary mt-3 max-w-[58ch] text-[15px] leading-[1.6] text-text-secondary">
                  {typeof description === "string" ? <LocalizedText>{description}</LocalizedText> : description}
                </p>
              )}
            </div>
            {(artwork || aside) && (
              <div className={`flex shrink-0 flex-col gap-4 ${artwork ? "w-full items-start" : "lg:pb-1"}`}>
                {artwork && <div className="w-full max-w-[360px]">{artwork}</div>}
                {aside && <div className={artwork ? "w-full max-w-[360px]" : ""}>{aside}</div>}
              </div>
            )}
          </div>
          {children && <div className={artwork ? "mt-7" : ""}>{children}</div>}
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
 * A working surface: white content group with a hairline border and no shadow.
 * Use it only when the content benefits from a distinct bounded task area.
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
        : "rounded-lg border border-border bg-surface";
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
        {eyebrow && <p className="section-mark"><LocalizedText>{eyebrow}</LocalizedText></p>}
        <h2 className="mt-2 text-[26px] font-semibold leading-[1.15] tracking-[-0.024em] text-text-primary">
          {typeof title === "string" ? <LocalizedText>{title}</LocalizedText> : title}
        </h2>
        {description && (
          <p className="mt-2 text-[14px] leading-relaxed text-text-secondary">
            {typeof description === "string" ? <LocalizedText>{description}</LocalizedText> : description}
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
 * A flexbox alignment class cannot centre an icon against a stacked label — the
 * row would need the icon's centre to land on the label's first line. These rows
 * used to approximate that with a hardcoded `mt-0.5`, which drifts as soon as a
 * font size or line-height changes. The grid puts both children on one baseline
 * row with the icon area reserving its width, so they stay centred together.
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
      <span className="flex h-[1.55em] items-center text-text-faint">{icon}</span>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/**
 * A bullet, step number, or check disc aligned to the first line of its text.
 *
 * These used to be given a fixed `mt-1`/`mt-0.5` to fake alignment, which only
 * holds for one font size. The wrapper is exactly one line tall and centres the
 * marker inside it, so the marker's centre is the first line's centre at any
 * size.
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
    <ul
      className={`divide-y border-y ${
        tint ? "divide-border-tint border-border-tint" : "divide-border border-border"
      } ${className}`}
    >
      {points.map((point) => (
        <li key={point.title} className="py-3.5">
          <div className="flex items-start gap-3">
            {point.icon && <Marker className="text-accent-600">{point.icon}</Marker>}
            <div className="min-w-0">
              <h3 className="text-[14px] font-semibold leading-snug text-text-primary">
                <LocalizedText>{point.title}</LocalizedText>
              </h3>
              <p className={`mt-1 text-[14px] leading-relaxed ${tint ? "on-tint-muted" : "text-text-secondary"}`}>
                <LocalizedText>{point.body}</LocalizedText>
              </p>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

/**
 * A ruled metadata list: label and value share each row, with numeric values
 * using tabular figures. Replaces decorative metric tiles.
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
      className={`divide-y border-y ${
        tint ? "divide-border-tint border-border-tint" : "divide-border border-border"
      } ${className}`}
    >
      {facts.map((fact) => (
        <div
          key={fact.label}
          className="grid grid-cols-[minmax(100px,0.8fr)_minmax(0,1.2fr)] items-baseline gap-3 py-3 sm:grid-cols-[180px_1fr] sm:gap-5"
        >
          <dt className={`text-[13px] font-medium ${tint ? "on-tint-muted" : "text-text-muted"}`}>
            <LocalizedText>{fact.label}</LocalizedText>
          </dt>
          <dd className="tnum min-w-0 text-right text-[14px] font-medium text-text-primary [overflow-wrap:anywhere] sm:text-left">
            {fact.value}
          </dd>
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
      className={`inline-flex items-center gap-1.5 text-[13.5px] font-medium text-brand-blue hover:underline ${className}`}
    >
      {children}
      <ArrowRight size={14} aria-hidden="true" />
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
