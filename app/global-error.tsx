"use client";

import { useEffect, useState } from "react";
import {
  isLocale,
  LANGUAGE_COOKIE,
  LANGUAGE_STORAGE_KEY,
  translate,
  type Locale,
} from "@/lib/i18n";

function storedLocale(): Locale {
  const cookieLocale = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${LANGUAGE_COOKIE}=`))
    ?.slice(LANGUAGE_COOKIE.length + 1);
  if (isLocale(cookieLocale)) return cookieLocale;

  try {
    const storageLocale = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (isLocale(storageLocale)) return storageLocale;
  } catch {
    // The browser may restrict localStorage; English remains available.
  }
  return "en";
}

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [locale, setLocale] = useState<Locale>("en");

  useEffect(() => {
    console.error("Root layout error:", error);
    const saved = storedLocale();
    const timer = window.setTimeout(() => {
      setLocale(saved);
      document.documentElement.lang = saved;
    }, 0);
    return () => window.clearTimeout(timer);
  }, [error]);

  function changeLocale(nextLocale: Locale) {
    setLocale(nextLocale);
    document.documentElement.lang = nextLocale;
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, nextLocale);
    } catch {
      // Keep the cookie even when localStorage is restricted.
    }
    document.cookie = `${LANGUAGE_COOKIE}=${nextLocale}; Path=/; Max-Age=31536000; SameSite=Lax`;
  }

  return (
    <html lang={locale}>
      <body
        style={{
          fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
          background: "#F7F9FC",
          color: "#101828",
          margin: 0,
          display: "flex",
          minHeight: "100vh",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px",
        }}
      >
        <div
          style={{
            maxWidth: 440,
            width: "100%",
            background: "#FFFFFF",
            border: "1px solid #E4E7EC",
            borderRadius: 12,
            padding: "24px 28px 32px",
            textAlign: "center",
          }}
        >
          <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 16 }}>
            <label style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: 12 }}>
              <span>{translate(locale, "Language")}</span>
              <select
                value={locale}
                onChange={(event) => changeLocale(event.target.value as Locale)}
                aria-label={translate(locale, "Change language")}
                style={{ minHeight: 36, border: "1px solid #D0D5DD", borderRadius: 6, padding: "0 8px", background: "#FFFFFF" }}
              >
                <option value="en">English</option>
                <option value="tl">Tagalog</option>
                <option value="ilo">Iloko</option>
              </select>
            </label>
          </div>
          <h1 style={{ fontSize: 20, margin: 0, letterSpacing: "-0.02em" }}>
            {translate(locale, "BaraAction could not start")}
          </h1>
          <p
            style={{
              fontSize: 14,
              lineHeight: 1.6,
              color: "#475467",
              margin: "10px 0 0",
            }}
          >
            {translate(locale, "The page failed before it could load. Your complaint records are held on the server and are not affected. Please try again.")}
          </p>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              marginTop: 20,
              height: 40,
              padding: "0 18px",
              borderRadius: 8,
              border: "none",
              background: "var(--accent-600)",
              color: "#FFFFFF",
              fontSize: 14,
              fontWeight: 500,
              cursor: "pointer",
            }}
          >
            {translate(locale, "Try again")}
          </button>
          {error.digest && (
            <p style={{ fontSize: 11.5, color: "#98A2B3", marginTop: 24 }}>
              {translate(locale, "Reference:")} {error.digest}
            </p>
          )}
        </div>
      </body>
    </html>
  );
}
