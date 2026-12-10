import type { HTMLAttributes } from "react";

export type HeadingVariant =
  | "public-secondary"
  | "workspace"
  | "record"
  | "auth"
  | "section"
  | "section-editorial"
  | "section-compact"
  | "panel"
  | "panel-compact"
  | "subsection";

type HeadingLevel = "h1" | "h2" | "h3" | "h4";

const variants: Record<HeadingVariant, string> = {
  // Secondary public pages share one responsive type role; the task-first home
  // hero intentionally keeps its separate, already-approved CSS composition.
  "public-secondary":
    "font-heading text-[36px] font-semibold leading-[1.06] tracking-[-0.032em] text-text-primary sm:text-[44px] lg:text-[48px]",
  workspace:
    "font-heading text-[28px] font-semibold leading-[1.2] tracking-[-0.028em] text-navy-800 sm:text-[32px]",
  record:
    "min-w-0 font-heading text-[20px] font-bold leading-snug tracking-tight text-navy-800",
  auth:
    "font-heading text-[28px] font-semibold leading-[1.18] tracking-[-0.028em] text-navy-800 sm:text-[32px]",
  section:
    "font-heading text-[26px] font-semibold leading-[1.15] tracking-[-0.024em] text-text-primary",
  "section-editorial":
    "font-heading text-[26px] font-semibold leading-[1.2] tracking-[-0.026em] text-text-primary",
  "section-compact":
    "font-heading text-[22px] font-semibold leading-[1.2] tracking-[-0.02em] text-text-primary sm:text-[24px]",
  panel: "font-heading text-[15px] font-semibold leading-snug text-text-primary",
  "panel-compact": "font-heading text-[14px] font-semibold leading-5 text-text-primary",
  subsection: "font-heading text-[19px] font-semibold leading-snug tracking-[-0.018em] text-text-primary",
};

/**
 * A style contract, not a semantic shortcut: callers still choose the correct
 * heading level for the document outline and keep dynamic record data untouched.
 */
export function Heading({
  as: Tag = "h2",
  variant,
  className = "",
  ...props
}: HTMLAttributes<HTMLHeadingElement> & {
  as?: HeadingLevel;
  variant: HeadingVariant;
}) {
  return <Tag className={`${variants[variant]} ${className}`} {...props} />;
}
