import { forwardRef, type ReactNode, type Ref } from "react";
import type {
  InputHTMLAttributes,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";

/**
 * Form fields.
 *
 * A field on a paper form is a ruled box, not a floating pill. The control is
 * 3px cornered, sits on the sheet with a 1px rule, and darkens its rule on
 * hover. Focus is a 2px marine ring, which clears 3:1 on every paper step.
 */
const baseInput =
  "min-w-0 w-full rounded-sm border border-border-strong bg-surface px-3 text-[16px] sm:text-[14px] text-text-primary transition-[color,box-shadow,border-color] duration-100 placeholder:text-text-faint hover:border-[var(--ink-400)] focus:border-accent-600 focus:outline-none focus:ring-[3px] focus:ring-[var(--accent-500)]/18 disabled:cursor-not-allowed disabled:bg-[var(--paper-50)] disabled:text-disabled-text aria-[invalid=true]:border-[var(--stamp-600)] aria-[invalid=true]:ring-[3px] aria-[invalid=true]:ring-[var(--stamp-200)]";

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
      className={`mb-1.5 block text-[12.5px] font-semibold leading-5 text-text-primary ${className}`}
    >
      {children}
      {required && (
        <span className="ml-0.5 text-[var(--stamp-600)]" aria-hidden="true">
          *
        </span>
      )}
      {optional && (
        <span className="ml-1.5 text-[11.5px] font-normal text-text-muted">
          Optional
        </span>
      )}
    </label>
  );
}

export function FieldHint({ children }: { children: ReactNode }) {
  return <p className="mt-1.5 text-[12px] leading-5 text-text-muted">{children}</p>;
}

export function FieldError({ children }: { children: ReactNode }) {
  return (
    <p
      className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium leading-5 text-[var(--stamp-700)]"
      role="alert"
    >
      {children}
    </p>
  );
}

export const Input = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement>
>(function Input({ className = "", ...props }, ref: Ref<HTMLInputElement>) {
  return <input ref={ref} className={`${baseInput} h-11 sm:h-9 ${className}`} {...props} />;
});

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement>
>(function Textarea({ className = "", ...props }, ref: Ref<HTMLTextAreaElement>) {
  return (
    <textarea
      ref={ref}
      className={`${baseInput} py-2.5 min-h-[110px] resize-y ${className}`}
      {...props}
    />
  );
});

export const Select = forwardRef<
  HTMLSelectElement,
  SelectHTMLAttributes<HTMLSelectElement>
>(function Select({ className = "", children, ...props }, ref: Ref<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select
        ref={ref}
        className={`${baseInput} h-11 sm:h-9 cursor-pointer appearance-none pr-9 ${className}`}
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
});

export function Checkbox({
  label,
  description,
  id,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: ReactNode; description?: string }) {
  return (
    <label htmlFor={id} className="grid cursor-pointer grid-cols-[auto_1fr] items-start gap-2.5">
      <input
        id={id}
        type="checkbox"
        className="h-5 w-5 shrink-0 cursor-pointer rounded-[2px] border-border-strong accent-[var(--accent-600)] sm:h-4 sm:w-4"
        {...props}
      />
      <span className="min-w-0">
        <span className="block text-[13.5px] leading-5 text-text-primary">{label}</span>
        {description && (
          <span className="mt-0.5 block text-[12px] leading-5 text-text-muted">
            {description}
          </span>
        )}
      </span>
    </label>
  );
}
