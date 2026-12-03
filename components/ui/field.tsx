import type {
  InputHTMLAttributes,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
  ReactNode,
} from "react";

const baseInput =
  "w-full border border-border-strong bg-surface px-3 text-[16px] text-text-primary placeholder:text-text-muted transition-colors duration-100 hover:border-[#8F8D83] focus:border-brand-navy focus:outline-none focus:ring-1 focus:ring-brand-navy disabled:bg-disabled-bg disabled:text-disabled-text";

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
      className={`mb-1.5 block text-[13px] font-semibold text-text-primary ${className}`}
    >
      {children}
      {required && (
        <span className="ml-1 text-[11px] font-normal text-text-muted">(required)</span>
      )}
      {optional && (
        <span className="ml-1.5 font-normal text-text-muted text-[12.5px]">(optional)</span>
      )}
    </label>
  );
}

export function FieldHint({ children }: { children: ReactNode }) {
  return <p className="mt-1.5 text-[12.5px] leading-relaxed text-text-secondary">{children}</p>;
}

export function FieldError({ children }: { children: ReactNode }) {
  return (
    <p className="mt-1.5 flex items-center gap-1 text-[12.5px] font-medium text-brand-red" role="alert">
      {children}
    </p>
  );
}

export function Input({ className = "", ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`${baseInput} h-10 ${className}`} {...props} />;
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
        className={`${baseInput} h-10 cursor-pointer appearance-none pr-10 ${className}`}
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
        className="mt-0.5 h-[18px] w-[18px] cursor-pointer border-border-strong accent-[#14213D]"
        {...props}
      />
      <span>
        <span className="block text-[14px] leading-relaxed text-text-primary">{label}</span>
        {description && (
          <span className="mt-0.5 block text-[12.5px] text-text-secondary">{description}</span>
        )}
      </span>
    </label>
  );
}