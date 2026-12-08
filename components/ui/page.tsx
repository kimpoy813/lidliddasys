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
 * Shared public-page hero: a tinted band, accent rule, eyebrow, large headline,
 * and supporting line. Pages may add a right-side illustration and action. The
 * band is the 30% field; the rule is the 10% accent.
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
              <span className="accent-rule block" aria-hidden="true" />
              {eyebrow && <p className="section-mark mt-4"><LocalizedText>{eyebrow}</LocalizedText></p>}
              <h1 id={titleId} className="mt-3 max-w-[22ch] text-[34px] font-semibold leading-[1.06] tracking-[-0.032em] text-text-primary sm:text-[44px]">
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
          <div className="grid grid-cols-[auto_1fr] items-start gap-2.5">
            {point.icon && (
              <span className="flex h-[1.55em] items-center text-accent-600">{point.icon}</span>
            )}
            <div className="min-w-0">
              <h3 className="text-[13.5px] font-semibold leading-snug text-text-primary">
                <LocalizedText>{point.title}</LocalizedText>
              </h3>
              <p className={`mt-1 text-[14px] leading-relaxed ${tint ? "on-tint-muted" : "text-text-muted"}`}>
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
            <LocalizedText>{fact.label}</LocalizedText>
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
