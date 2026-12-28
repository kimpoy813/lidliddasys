import { forwardRef, type ButtonHTMLAttributes, type ComponentPropsWithoutRef } from "react";
import Link from "next/link";

type Variant = "primary" | "secondary" | "destructive" | "ghost" | "outline-danger" | "link";
export type ButtonSize = "hero" | "regular" | "dense" | "xs" | "sm" | "md" | "lg";

type ButtonStyleOptions = {
  variant: Variant;
  size: ButtonSize;
  fullWidth?: boolean;
  className?: string;
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

type ButtonLinkProps = Omit<ComponentPropsWithoutRef<typeof Link>, "className"> & {
  variant?: Variant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
  /** Disabled links remain a single anchor and are removed from tab order. */
  disabled?: boolean;
};

const base =
  // Named properties only: `transition-all` also animates width, height and
  // layout, which stutter on a low-end Android. A press is a 1px sink — the
  // control acknowledges the finger without bouncing away from it.
  "inline-flex max-w-full items-center justify-center gap-2 rounded-md border font-semibold text-center leading-snug select-none [&_svg]:shrink-0 transition-[background-color,border-color,color,box-shadow,transform] duration-100 active:translate-y-px disabled:cursor-not-allowed disabled:bg-[var(--gray-100)] disabled:text-[var(--gray-400)] disabled:border-[var(--gray-200)] disabled:shadow-none disabled:active:translate-y-0 aria-[disabled=true]:cursor-not-allowed aria-[disabled=true]:pointer-events-none";

const variants: Record<Variant, string> = {
  primary:
    "bg-primary text-white border-primary shadow-sm hover:bg-primary-hover active:bg-primary-active active:shadow-none",
  secondary:
    "bg-surface text-text-primary border-border-strong shadow-xs hover:bg-[var(--gray-50)] active:bg-[var(--gray-100)]",
  destructive:
    "bg-brand-red text-white border-brand-red hover:bg-[var(--danger-700)] active:bg-danger-700",
  "outline-danger":
    "bg-surface text-brand-red border-danger-200 hover:bg-danger-50 hover:border-brand-red",
  ghost:
    "bg-transparent text-text-secondary border-transparent hover:bg-[var(--gray-100)] hover:text-text-primary active:bg-[var(--gray-200)]",
  link: "bg-transparent text-brand-blue border-transparent underline underline-offset-4 decoration-1 hover:decoration-2",
};

const sizes: Record<ButtonSize, string> = {
  hero: "button-size-hero",
  regular: "button-size-regular",
  dense: "button-size-dense",
  xs: "button-size-xs",
  sm: "button-size-sm",
  md: "button-size-md",
  lg: "button-size-lg",
};

/** One class generator keeps mutation buttons and navigation links in lockstep. */
export function buttonClassName({
  variant,
  size,
  fullWidth,
  className = "",
}: ButtonStyleOptions): string {
  const heroSecondary =
    size === "hero" && variant === "secondary"
      ? "bg-transparent text-text-primary border-border-strong hover:bg-[var(--gray-100)] active:bg-[var(--gray-100)]"
      : variants[variant];
  const sizing = variant === "link" ? "button-size-link" : sizes[size];
  return `${base} ${heroSecondary} ${sizing} ${fullWidth ? "w-full" : ""} ${className}`.trim();
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", fullWidth, className = "", children, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      className={buttonClassName({ variant, size, fullWidth, className })}
      {...props}
    >
      {children}
    </button>
  );
});

export const ButtonLink = forwardRef<HTMLAnchorElement, ButtonLinkProps>(function ButtonLink(
  {
    variant = "primary",
    size = "md",
    fullWidth,
    className = "",
    disabled = false,
    tabIndex,
    children,
    ["aria-disabled"]: ariaDisabledProp,
    download,
    prefetch,
    ...props
  },
  ref,
) {
  const isDisabled =
    disabled || ariaDisabledProp === true || ariaDisabledProp === "true";
  return (
    <Link
      ref={ref}
      className={buttonClassName({ variant, size, fullWidth, className })}
      aria-disabled={isDisabled || undefined}
      tabIndex={isDisabled ? -1 : tabIndex}
      download={download}
      prefetch={isDisabled || download ? false : prefetch}
      {...props}
    >
      {children}
    </Link>
  );
});
