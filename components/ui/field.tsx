import type {
  InputHTMLAttributes,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
  ReactNode,
} from "react";

const baseInput =
  "w-full rounded-sm border-2 border-border bg-surface px-3 text-[16px] text-text-primary placeholder:text-text-muted transition-colors duration-150 hover:border-[#9AA6B5] focus:border-brand-navy focus:outline-none focus:ring-2 focus:ring-focus-ring/40 focus:ring-offset-1 disabled:bg-disabled-bg disabled:text-disabled-text";

export function Label({
  children,
  htmlFor,
  required,
  optional,
  className = "",
}: {
  children: ReactNode;
  htmlFor?: string;
  required?: boolean;
  optional?: boolean;
  className?: string;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className={`block text-[15px] font-semibold text-text-primary mb-1.5 ${className}`}
    >
      {children}
      {required && <span className="text-brand-red ml-0.5">*</span>}
      {optional && (
        <span className="ml-1.5 font-normal text-text-muted text-[12px]">(optional)</span>
      )}
    </label>
  );
}

export function FieldHint({ children }: { children: ReactNode }) {
  return <p className="mt-1.5 text-[14px] text-text-secondary">{children}</p>;
}

export function FieldError({ children }: { children: ReactNode }) {
  return (
    <p className="mt-1.5 text-[14px] font-medium text-brand-red flex items-center gap-1" role="alert">
      {children}
    </p>
  );
}

export function Input({ className = "", ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`${baseInput} h-11 ${className}`} {...props} />;
}

export function Textarea({
  className = "",
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={`${baseInput} py-2.5 min-h-[110px] resize-y ${className}`} {...props} />;
}

export function Select({
  className = "",
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select
        className={`${baseInput} h-11 appearance-none pr-10 cursor-pointer ${className}`}
        {...props}
      >
        {children}
      </select>
      <svg
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-text-muted"
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden="true"
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </div>
  );
}

export function Checkbox({
  label,
  description,
  id,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: ReactNode; description?: string }) {
  return (
    <label htmlFor={id} className="flex items-start gap-2.5 cursor-pointer">
      <input
        id={id}
        type="checkbox"
        className="mt-0.5 h-5 w-5 rounded-sm border-border text-primary accent-[#2346A0] cursor-pointer"
        {...props}
      />
      <span>
        <span className="block text-[15px] text-text-primary">{label}</span>
        {description && (
          <span className="block text-[14px] text-text-secondary mt-0.5">{description}</span>
        )}
      </span>
    </label>
  );
}