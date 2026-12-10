"use client";

import { Children, cloneElement, forwardRef, isValidElement, type ReactNode, type Ref } from "react";
import type {
  InputHTMLAttributes,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { LocalizedText, useTranslation } from "@/components/i18n/language-provider";


const baseInput =
  "form-control-text min-w-0 w-full rounded-md border border-border-strong bg-surface px-3 text-text-primary transition-[color,box-shadow,border-color] duration-100 placeholder:text-text-faint hover:border-[var(--gray-400)] focus:border-accent-500 focus:outline-none focus:ring-[3px] focus:ring-accent-500/15 disabled:cursor-not-allowed disabled:bg-[var(--gray-50)] disabled:text-disabled-text aria-[invalid=true]:border-brand-red aria-[invalid=true]:ring-[3px] aria-[invalid=true]:ring-[var(--danger-600)]/10";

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
  const t = useTranslation();
  return (
    <label
      htmlFor={htmlFor}
      className={`mb-1.5 block text-[13px] font-medium leading-5 text-text-primary ${className}`}
    >
      {typeof children === "string" ? t(children) : children}
      {required && <span className="ml-0.5 text-brand-red"><LocalizedText>*</LocalizedText></span>}
      {optional && (
        <span className="ml-1.5 text-[12.5px] font-normal text-text-muted">
          <LocalizedText>Optional
        </LocalizedText></span>
      )}
    </label>
  );
}

export function FieldHint({ children }: { children: ReactNode }) {
  const t = useTranslation();
  return <p className="mt-1.5 text-[12.5px] leading-5 text-text-muted">{typeof children === "string" ? t(children) : children}</p>;
}

export function FieldError({ children }: { children: ReactNode }) {
  const t = useTranslation();
  return (
    <p
      className="mt-1.5 flex items-center gap-1.5 text-[12.5px] font-medium leading-5 text-brand-red"
      role="alert"
    >
      {typeof children === "string" ? t(children) : children}
    </p>
  );
}

/**
 * `ref` is passed through: a dialog moves focus to the first field by querying
 * the panel, but a page that needs to select or scroll a specific input (the
 * one-time invitation link, for instance) should not have to reach for
 * `document.getElementById`.
 */
export const Input = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement>
>(function Input({ className = "", placeholder, title, "aria-label": ariaLabel, ...props }, ref: Ref<HTMLInputElement>) {
  const t = useTranslation();
  return (
    <input
      ref={ref}
      className={`${baseInput} form-control-size ${className}`}
      {...props}
      placeholder={typeof placeholder === "string" ? t(placeholder) : placeholder}
      title={typeof title === "string" ? t(title) : title}
      aria-label={typeof ariaLabel === "string" ? t(ariaLabel) : ariaLabel}
    />
  );
});

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement>
>(function Textarea({ className = "", placeholder, title, "aria-label": ariaLabel, ...props }, ref: Ref<HTMLTextAreaElement>) {
  const t = useTranslation();
  return (
    <textarea
      ref={ref}
      className={`${baseInput} py-2.5 min-h-[110px] resize-y ${className}`}
      {...props}
      placeholder={typeof placeholder === "string" ? t(placeholder) : placeholder}
      title={typeof title === "string" ? t(title) : title}
      aria-label={typeof ariaLabel === "string" ? t(ariaLabel) : ariaLabel}
    />
  );
});

export const Select = forwardRef<
  HTMLSelectElement,
  SelectHTMLAttributes<HTMLSelectElement>
>(function Select({ className = "", children, title, "aria-label": ariaLabel, ...props }, ref: Ref<HTMLSelectElement>) {
  const t = useTranslation();
  const localizedChildren = Children.map(children, (child) => {
    if (
      !isValidElement<{
        children?: ReactNode;
        value?: string | number;
        "data-localize-option"?: string;
      }>(child) ||
      child.type !== "option"
    ) return child;
    const optionProps = child.props;
    if (optionProps["data-localize-option"] !== "true" || typeof optionProps.children !== "string") {
      return child;
    }
    // Keep the source value stable when an option omits `value`; otherwise its
    // translated label would be submitted as a filter or stored as an enum.
    return cloneElement(
      child,
      { value: optionProps.value ?? optionProps.children },
      t(optionProps.children),
    );
  });

  return (
    <div className="relative">
      <select
        ref={ref}
        className={`${baseInput} form-control-size cursor-pointer appearance-none pr-9 ${className}`}
        {...props}
        title={typeof title === "string" ? t(title) : title}
        aria-label={typeof ariaLabel === "string" ? t(ariaLabel) : ariaLabel}
      >
        {localizedChildren}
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
  title,
  "aria-label": ariaLabel,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: ReactNode; description?: string }) {
  const t = useTranslation();
  return (
    <label htmlFor={id} className="touch-target-compact flex cursor-pointer items-start gap-2.5">
      <input
        id={id}
        type="checkbox"
        // The checkbox is a control, not an icon beside text: `self-start` keeps
        // it on the first line without a fixed pixel nudge that breaks when the
        // label wraps to three lines.
        className="h-5 w-5 shrink-0 cursor-pointer self-start sm:h-4 sm:w-4 rounded-[4px] border-border-strong accent-[var(--accent-600)]"
        {...props}
        title={typeof title === "string" ? t(title) : title}
        aria-label={typeof ariaLabel === "string" ? t(ariaLabel) : ariaLabel}
      />
      <span>
        <span className="block text-[13px] leading-5 text-text-primary">{typeof label === "string" ? t(label) : label}</span>
        {description && (
          <span className="mt-0.5 block text-[12.5px] leading-5 text-text-muted">
            {t(description)}
          </span>
        )}
      </span>
    </label>
  );
}