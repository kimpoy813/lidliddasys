import { forwardRef, type ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "destructive" | "ghost" | "outline-danger" | "link";
type Size = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  fullWidth?: boolean;
}

const base =
  "inline-flex items-center justify-center font-medium select-none transition-colors duration-100 disabled:cursor-not-allowed disabled:bg-disabled-bg disabled:text-disabled-text disabled:border-disabled-bg";

const variants: Record<Variant, string> = {
  primary:
    "bg-primary text-primary-foreground border border-primary hover:bg-primary-hover active:bg-primary-active",
  secondary:
    "bg-surface text-text-primary border border-border-strong hover:bg-surface-muted active:bg-[#E9E7E0]",
  destructive: "bg-brand-red text-white border border-brand-red hover:bg-[#782222]",
  "outline-danger":
    "bg-surface text-brand-red border border-brand-red/50 hover:bg-danger-surface hover:border-brand-red",
  ghost:
    "bg-transparent text-text-secondary border border-transparent hover:bg-surface-muted hover:text-text-primary",
  link: "bg-transparent text-brand-blue border border-transparent underline underline-offset-4 decoration-1 hover:decoration-2 px-0",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-3 text-[13px] gap-1.5",
  md: "h-10 px-4 text-[14px] gap-2",
  lg: "h-11 px-5 text-[15px] gap-2",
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
