import { forwardRef, type ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "destructive" | "ghost" | "outline-danger" | "link";
type Size = "xs" | "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  fullWidth?: boolean;
}

const base =
  "inline-flex items-center justify-center gap-2 rounded-md font-medium whitespace-nowrap select-none transition-all duration-100 disabled:cursor-not-allowed disabled:bg-[var(--gray-100)] disabled:text-[var(--gray-400)] disabled:border-[var(--gray-200)] disabled:shadow-none";

const variants: Record<Variant, string> = {
  primary:
    "bg-primary text-white border border-primary shadow-xs hover:bg-primary-hover hover:shadow-sm active:bg-primary-active active:shadow-none",
  secondary:
    "bg-surface text-text-primary border border-border-strong shadow-xs hover:bg-[var(--gray-50)] active:bg-[var(--gray-100)]",
  destructive:
    "bg-brand-red text-white border border-brand-red shadow-xs hover:bg-[var(--danger-700)] active:bg-[#7A1A14]",
  "outline-danger":
    "bg-surface text-brand-red border border-[var(--danger-200)] shadow-xs hover:bg-danger-50 hover:border-brand-red",
  ghost:
    "bg-transparent text-text-secondary border border-transparent hover:bg-[var(--gray-100)] hover:text-text-primary active:bg-[var(--gray-200)]",
  link: "bg-transparent text-brand-blue border border-transparent underline underline-offset-4 decoration-1 hover:decoration-2 px-0 h-auto",
};

const sizes: Record<Size, string> = {
  xs: "h-7 px-2.5 text-[12.5px]",
  sm: "h-8 px-3 text-[13px]",
  md: "h-9 px-3.5 text-[13px]",
  lg: "h-10 px-4 text-[14px]",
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
