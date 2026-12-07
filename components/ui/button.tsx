import { forwardRef, type ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "destructive" | "ghost" | "outline-danger" | "link";
type Size = "xs" | "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  fullWidth?: boolean;
}

/**
 * The action control.
 *
 * Ledger draws a button as a stamped rectangle, not a pill: 3px corners, a
 * 1px rule, and flat ink. Only the primary variant carries the marine fill;
 * a screen with two filled buttons is a screen where nothing is primary, so
 * the secondary variant is always an outlined control on paper.
 *
 * Named transition properties only — `transition-all` animates layout too and
 * stutters on a low-end Android. A press sinks the control by 1px, which is
 * feedback, not decoration.
 */
const base =
  "inline-flex max-w-full items-center justify-center gap-2 rounded-sm font-semibold text-center leading-snug select-none [&_svg]:shrink-0 transition-[background-color,border-color,color,box-shadow,transform] duration-100 active:translate-y-px disabled:cursor-not-allowed disabled:bg-[var(--paper-100)] disabled:text-[var(--ink-400)] disabled:border-[var(--paper-200)] disabled:shadow-none disabled:active:translate-y-0";

const variants: Record<Variant, string> = {
  primary:
    "bg-primary text-primary-foreground border border-primary hover:bg-primary-hover hover:border-primary-hover active:bg-primary-active active:border-primary-active",
  secondary:
    "bg-surface text-text-primary border border-border-strong hover:bg-surface-muted hover:border-[var(--ink-400)] active:bg-tint-25",
  destructive:
    "bg-[var(--stamp-600)] text-[var(--on-danger)] border border-[var(--stamp-600)] hover:bg-[var(--stamp-700)] hover:border-[var(--stamp-700)] active:bg-[var(--stamp-700)]",
  "outline-danger":
    "bg-surface text-[var(--stamp-700)] border border-[var(--stamp-200)] hover:bg-[var(--stamp-50)] hover:border-[var(--stamp-600)]",
  ghost:
    "bg-transparent text-text-secondary border border-transparent hover:bg-tint-25 hover:text-text-primary active:bg-tint-50",
  link:
    "bg-transparent text-accent-700 border border-transparent underline underline-offset-4 decoration-1 hover:decoration-2 px-0 h-auto",
};

const sizes: Record<Size, string> = {
  xs: "min-h-11 px-3 py-2 text-[13.5px] sm:min-h-7 sm:px-2.5 sm:py-1 sm:text-[12.5px]",
  sm: "min-h-11 px-3.5 py-2 text-[13.5px] sm:min-h-8 sm:px-3 sm:py-1",
  md: "min-h-11 px-4 py-2 text-[14px] sm:min-h-9 sm:px-3.5 sm:py-1.5 sm:text-[13.5px]",
  lg: "min-h-12 px-5 py-2.5 text-[14.5px] sm:min-h-10 sm:py-2",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", fullWidth, className = "", children, ...props },
  ref
) {
  return (
    <button
      ref={ref}
      className={`${base} ${variants[variant]} ${sizes[size]} ${
        fullWidth ? "w-full" : ""
      } ${className}`}
      {...props}
    >
      {children}
    </button>
  );
});
