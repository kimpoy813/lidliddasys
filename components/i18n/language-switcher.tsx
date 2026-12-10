"use client";

import { useCallback, useRef, useState } from "react";
import { Check, ChevronDown, Languages } from "lucide-react";
import { useDismissable } from "@/lib/use-dismissable";
import { LOCALES, type Locale } from "@/lib/i18n";
import { useLanguage, useTranslation } from "@/components/i18n/language-provider";

const names: Record<Locale, string> = {
  en: "English",
  tl: "Tagalog",
  ilo: "Iloko",
};

export function LanguageSwitcher({
  className = "",
  responsive = false,
}: {
  className?: string;
  /** Keep the button compact on phones, while showing the selected code on wider screens. */
  responsive?: boolean;
}) {
  const { locale, setLocale, translationsEnabled } = useLanguage();
  const t = useTranslation();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismissable(open, close, rootRef, triggerRef);

  if (!translationsEnabled) return null;

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="touch-target-square-compact inline-flex h-10 items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 text-[12.5px] font-medium text-text-secondary transition-colors hover:bg-tint-25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-offset-2"
        aria-label={`${t("Change language")}: ${names[locale]}`}
        aria-expanded={open}
        aria-haspopup="true"
        aria-controls="language-switcher-options"
        title={t("Change language")}
      >
        <Languages size={15} aria-hidden="true" />
        <span className={responsive ? "hidden sm:inline" : undefined}>{locale.toUpperCase()}</span>
        <ChevronDown size={13} aria-hidden="true" className={responsive ? "hidden sm:block" : undefined} />
      </button>
      {open && (
        <div
          id="language-switcher-options"
          role="group"
          aria-label={t("Language")}
          className="absolute right-0 z-50 mt-1.5 w-48 rounded-md border border-border bg-surface p-1.5 shadow-lg"
        >
          <p className="px-2.5 py-2 text-[11px] font-medium text-text-muted">
            {t("Choose your language")}
          </p>
          {LOCALES.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => {
                setLocale(option);
                close();
              }}
              aria-pressed={locale === option}
              lang={option}
              className="touch-target-compact flex min-h-10 w-full items-center justify-between rounded px-2.5 text-left text-[13px] text-text-primary hover:bg-tint-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
            >
              {names[option]}
              {locale === option && <Check size={14} aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
