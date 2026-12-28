import type { Metadata, Viewport } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "./globals.css";
import { ServiceWorkerProvider } from "@/components/pwa/service-worker-provider";
import { ToastProvider } from "@/components/ui/toast";
import { LanguageProvider } from "@/components/i18n/language-provider";
import { LANGUAGE_COOKIE, isLocale } from "@/lib/i18n";
import { getInterfaceTranslationsEnabled } from "@/lib/system-settings";
import { cookies } from "next/headers";

export const metadata: Metadata = {
  title: {
    default: "BaraAction | Community Complaint Handling System",
    template: "%s",
  },
  description:
    "BaraAction is the community complaint handling system of the Municipality of Lidlidda, Ilocos Sur. File, track, and monitor community complaints.",
  icons: {
    icon: [
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-64.png", sizes: "64x64", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    shortcut: [{ url: "/favicon-64.png", sizes: "64x64", type: "image/png" }],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  applicationName: "BaraAction",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "BaraAction", statusBarStyle: "default" },
  authors: [{ name: "Municipality of Lidlidda" }],
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0E1838",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [cookieStore, translationsEnabled] = await Promise.all([
    cookies(),
    getInterfaceTranslationsEnabled(),
  ]);
  const languageCookie = cookieStore.get(LANGUAGE_COOKIE)?.value;
  const savedChoice = isLocale(languageCookie);
  const initialLocale = translationsEnabled && savedChoice ? languageCookie : "en";
  const hasServerChoice = !translationsEnabled || savedChoice;

  return (
    <html lang={initialLocale}>
      <body>
        <LanguageProvider
          key={`${translationsEnabled}:${initialLocale}:${hasServerChoice}`}
          initialLocale={initialLocale}
          hasServerChoice={hasServerChoice}
          translationsEnabled={translationsEnabled}
        >
          {/* The one toast viewport for the whole application. It lives in
              the root layout (inside the language provider, whose strings
              the viewport localises) so public, auth, admin and resident
              routes share a single instance and a toast fired just before
              client-side navigation between route groups survives the move.
              It used to be mounted separately in the admin and resident
              layouts, which left public/auth routes with no provider at
              all and reset pending toasts on every group crossing. */}
          <ToastProvider>
            <ServiceWorkerProvider>{children}</ServiceWorkerProvider>
          </ToastProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}