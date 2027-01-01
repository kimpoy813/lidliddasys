import type { HTMLAttributes, ReactNode } from "react";
import { LocalizedText } from "@/components/i18n/language-provider";
import { Heading } from "@/components/ui/heading";

export type NoticeTone = "info" | "success" | "warning" | "danger" | "neutral";

const noticeStyles: Record<NoticeTone, string> = {
  info: "border-info-200 bg-info-50",
  success: "border-success-200 bg-success-50",
  warning: "border-warning-200 bg-warning-50",
  danger: "border-danger-200 bg-danger-50",
  neutral: "border-border bg-[var(--gray-50)]",
};

/** A contained, white working surface. */
export function PanelSurface({
  children,
  variant = "plain",
  className = "",
  ...props
}: HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
  variant?: "plain" | "soft" | "strong";
}) {
  const style =
    variant === "soft" ? "panel-tint" : variant === "strong" ? "panel-tint-strong" : "surface-panel";
  return (
    <div className={`${style} ${className}`} {...props}>
      {children}
    </div>
  );
}

/** A square, ruled band that stays in the document flow. */
export function RuledBand({
  children,
  className = "",
  ...props
}: HTMLAttributes<HTMLElement> & { children: ReactNode }) {
  return (
    <section className={`surface-ruled-band ${className}`} {...props}>
      {children}
    </section>
  );
}

/** A compact semantic inset notice; text tone remains the caller's decision. */
export function InsetNotice({
  tone,
  children,
  className = "",
  ...props
}: HTMLAttributes<HTMLDivElement> & { tone: NoticeTone; children: ReactNode }) {
  return (
    <div className={`surface-inset-notice ${noticeStyles[tone]} ${className}`} {...props}>
      {children}
    </div>
  );
}

/** Compact record summary header with status and tracking ID supplied by caller. */
export function RecordHeader({
  children,
  className = "",
  ...props
}: HTMLAttributes<HTMLElement> & { children: ReactNode }) {
  return (
    <header className={`surface-record-header ${className}`} {...props}>
      {children}
    </header>
  );
}

/**
 * One block of a case file.
 *
 * The resident and staff case pages used to each carry a private version of
 * this block, and they had drifted: one applied its padding to the section, the
 * other to the wrapper, so the two halves of the same record put their headings
 * and rules at different left edges. This is the single definition, with the
 * gutter on the section — the element that also draws the divider when it sits
 * in a `divide-y` card.
 */
export function RecordSection({
  title,
  description,
  action,
  children,
  className = "",
  headingId,
  tabIndex,
}: {
  title: string;
  description?: string;
  /** One quiet control that belongs to the block: an edit link, a filter. */
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  /**
   * Anchor target for deep links (the confirmation screen sends people to
   * `#supporting-evidence`). The section takes the id and the heading takes a
   * derived one, so a link scrolls to the block while the accessible name stays
   * attached to its heading.
   */
  headingId?: string;
  tabIndex?: number;
}) {
  return (
    <section
      id={headingId}
      className={`scroll-mt-20 px-5 py-5 sm:px-6 ${className}`}
      aria-labelledby={headingId ? `${headingId}-heading` : undefined}
      tabIndex={tabIndex}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div className="min-w-0">
          <Heading as="h2" variant="panel" id={headingId ? `${headingId}-heading` : undefined}>
            <LocalizedText>{title}</LocalizedText>
          </Heading>
          {description && (
            <p className="mt-1 text-[14px] leading-relaxed text-text-muted">
              <LocalizedText>{description}</LocalizedText>
            </p>
          )}
        </div>
        {action && <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:shrink-0 sm:justify-end">{action}</div>}
      </div>
      <div className="mt-3.5">{children}</div>
    </section>
  );
}

/**
 * A sidebar block on a case page: heading band, then content.
 *
 * The detail pages stacked headings straight onto the card's top-left corner,
 * so a column of three cards read as three unrelated paragraphs. The band gives
 * every card the same first line, which is what makes the column scannable.
 */
export function RecordCard({
  title,
  children,
  className = "",
  action,
}: {
  title: string;
  children: ReactNode;
  className?: string;
  action?: ReactNode;
}) {
  return (
    <section
      className={`surface-panel overflow-hidden ${className}`}
    >
      <div className="flex flex-col gap-2 border-b border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
        <Heading as="h2" variant="panel-compact">
          <LocalizedText>{title}</LocalizedText>
        </Heading>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      <div className="px-5 py-4">{children}</div>
    </section>
  );
}

/**
 * A compact label/value row for a narrow column.
 *
 * The sidebar cards used to spell out their own spacing for every pair, so the
 * six facts of one card did not line up with the three of the next. Same grid,
 * same rule, one definition.
 */
export function RecordFactRow({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: ReactNode;
  mono?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-[var(--gray-100)] py-2 last:border-b-0">
      <dt className="text-[12.5px] leading-5 text-text-muted">
        <LocalizedText>{label}</LocalizedText>
      </dt>
      <dd
        className={`min-w-0 max-w-[62%] text-right text-[13px] font-medium leading-5 text-text-primary [overflow-wrap:anywhere] ${
          mono ? "tnum" : ""
        }`}
      >
        {value}
      </dd>
    </div>
  );
}

/**
 * One labelled fact in a record.
 *
 * A definition pair, not a tile: a case file is read as a list of facts, and
 * four bordered squares to hold four short values adds chrome without adding
 * hierarchy.
 */
export function RecordField({
  label,
  value,
  mono = false,
  className = "",
}: {
  label: string;
  value: ReactNode;
  /** Tabular figures for dates, tracking numbers and counters. */
  mono?: boolean;
  className?: string;
}) {
  return (
    <div className={`min-w-0 ${className}`}>
      <dt className="text-[12.5px] font-medium leading-snug text-text-muted">
        <LocalizedText>{label}</LocalizedText>
      </dt>
      <dd
        className={`mt-1 text-[14px] leading-relaxed text-text-primary [overflow-wrap:anywhere] ${
          mono ? "tnum" : ""
        }`}
      >
        {value}
      </dd>
    </div>
  );
}
