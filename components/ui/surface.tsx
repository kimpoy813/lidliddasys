import type { HTMLAttributes, ReactNode } from "react";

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
