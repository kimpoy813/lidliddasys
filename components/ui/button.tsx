import { forwardRef, type ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "destructive" | "ghost" | "outline-danger";
type Size = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  fullWidth?: boolean;
}

const variants: Record<Variant, string> = {
  primary:
    "bg-primary text-white border border-primary hover:bg-primary-hover active:bg-primary-active disabled:bg-disabled-bg disabled:text-disabled-text disabled:border-disabled-bg",
  secondary:
    "bg-surface text-text-primary border border-border hover:bg-[#F8F9FB] hover:border-[#C6CED9] active:bg-[#F0F2F5] disabled:bg-disabled-bg disabled:text-disabled-text",
  destructive:
    "bg-brand-red text-white border border-brand-red hover:bg-[#9C1E27] active:bg-[#861A22] disabled:bg-disabled-bg disabled:text-disabled-text disabled:border-disabled-bg",
  "outline-danger":
    "bg-surface text-brand-red border border-brand-red/40 hover:bg-[#FDEBEC] hover:border-brand-red active:bg-[#FBD7DA]",
  ghost:
    "bg-transparent text-text-secondary border border-transparent hover:bg-[#F0F2F5] hover:text-text-primary active:bg-[#E8EBEF]",
};

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-[13px] gap-1.5",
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
      className={`inline-flex items-center justify-center font-medium rounded-md transition-colors duration-150 cursor-pointer disabled:cursor-not-allowed select-none ${variants[variant]} ${
        sizes[size]
      } ${fullWidth ? "w-full" : ""} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
});