"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  LANGUAGE_COOKIE,
  LANGUAGE_STORAGE_KEY,
  isLocale,
  translate,
  type Locale,
} from "@/lib/i18n";
import { LanguageChoiceDialog } from "@/components/i18n/language-choice-dialog";

type TranslationValues = Record<string, string | number>;

type LanguageContextValue = {
  locale: Locale;
  translationsEnabled: boolean;
  setLocale: (locale: Locale) => void;
  t: (message: string, values?: TranslationValues) => string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

function writeLanguage(locale: Locale) {
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, locale);
  } catch {
    // The cookie below is the server-readable fallback in restricted browsers.
  }
  document.cookie = `${LANGUAGE_COOKIE}=${locale}; Path=/; Max-Age=31536000; SameSite=Lax`;
  document.documentElement.lang = locale;
}

export function LanguageProvider({
  children,
  initialLocale,
  hasServerChoice,
  translationsEnabled,
}: {
  children: ReactNode;
  initialLocale: Locale;
  hasServerChoice: boolean;
  translationsEnabled: boolean;
}) {
  const [locale, setLocaleState] = useState(initialLocale);
  const [choicePending, setChoicePending] = useState(translationsEnabled && !hasServerChoice);
  const activeLocale = translationsEnabled ? locale : "en";

  const setLocale = useCallback((nextLocale: Locale) => {
    if (!translationsEnabled) return;
    setLocaleState(nextLocale);
    setChoicePending(false);
    writeLanguage(nextLocale);
  }, [translationsEnabled]);

  useEffect(() => {
    if (!translationsEnabled) {
      document.documentElement.lang = "en";
      return;
    }

    if (hasServerChoice) {
      // Keep both stores in sync when possible, without letting stale local
      // storage override the language already selected in the server cookie.
      document.documentElement.lang = initialLocale;
      try {
        window.localStorage.setItem(LANGUAGE_STORAGE_KEY, initialLocale);
      } catch {
        // The cookie remains available.
      }
      return;
    }

    let saved: string | null = null;
    try {
      saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    } catch {
      // The visitor can still choose a language in the first-visit prompt.
    }

    if (isLocale(saved)) {
      // This is a hydration fallback for devices that already have local
      // storage but no readable cookie. Defer the state update until after the
      // effect so the server-rendered language remains hydration-stable.
      const timer = window.setTimeout(() => {
        setLocaleState(saved);
        setChoicePending(false);
        writeLanguage(saved);
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [hasServerChoice, initialLocale, translationsEnabled]);

  const t = useCallback(
    (message: string, values?: TranslationValues) => translate(activeLocale, message, values),
    [activeLocale],
  );
  const context = useMemo(
    () => ({ locale: activeLocale, translationsEnabled, setLocale, t }),
    [activeLocale, translationsEnabled, setLocale, t],
  );

  return (
    <LanguageContext.Provider value={context}>
      {children}
      <LanguageChoiceDialog
        open={translationsEnabled && choicePending}
        initialLocale={initialLocale}
        onChoose={setLocale}
      />
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const value = useContext(LanguageContext);
  if (!value) throw new Error("useLanguage must be used within LanguageProvider");
  return value;
}

export function useTranslation() {
  return useLanguage().t;
}

/**
 * Translate one static interface string. Dynamic complaint and ordinance data
 * must remain untouched and should never be passed through this component.
 */
export function LocalizedText({
  children,
  message,
  values,
  translateValueKeys,
}: {
  children?: string;
  /** Use a source-language template for a string that has interpolation. */
  message?: string;
  values?: TranslationValues;
  /** Interpolation keys whose values are fixed UI enums, never user-entered text. */
  translateValueKeys?: readonly string[];
}) {
  const t = useTranslation();
  const raw = message ?? children ?? "";
  // JSX text can contain indentation and line breaks. React normalizes those
  // before they reach us, but retain a boundary space around a neighboring
  // expression such as a number or link.
  const leadingSpace = /^\s/.test(raw) ? " " : "";
  const trailingSpace = /\s$/.test(raw) ? " " : "";
  const source = raw.trim().replace(/\s+/g, " ");
  if (!source) return raw;
  const translatedValues = values && translateValueKeys?.length
    ? Object.fromEntries(
        Object.entries(values).map(([key, value]) => [
          key,
          translateValueKeys.includes(key) && typeof value === "string" ? t(value) : value,
        ]),
      )
    : values;
  return `${leadingSpace}${t(source, translatedValues)}${trailingSpace}`;
}
