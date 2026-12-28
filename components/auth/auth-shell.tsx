"use client";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { BrandArtwork } from "@/components/brand/artwork";
import { RouteFocus } from "@/components/ui/route-focus";
import { Heading } from "@/components/ui/heading";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { LocalizedText, useTranslation } from "@/components/i18n/language-provider";

type AuthContentWidth = "standard" | "wide";

const contentWidths: Record<AuthContentWidth, string> = {
  standard: "max-w-[492px]",
  wide: "max-w-[692px]",
};

/** Shared photo-led account access shell; authentication remains in its forms. */
export function AuthShell({
  children,
  title,
  subtitle,
  contentWidth = "standard",
}: {
  children: ReactNode;
  /** Omitted only by the route loading skeleton, which draws a placeholder. */
  title?: string;
  subtitle?: string;
  contentWidth?: AuthContentWidth;
}) {
  const t = useTranslation();
  const localizedTitle = title
    ? title.startsWith("Welcome, ")
      ? t("Welcome, {name}", { name: title.slice("Welcome, ".length) })
      : t(title)
    : null;

  return (
    <div className="relative min-h-screen bg-surface lg:grid lg:grid-cols-[46%_54%]">
      <AuthPhotoPanel />

      <div className="absolute right-4 top-4 z-30 lg:right-6 lg:top-6">
        <LanguageSwitcher responsive />
      </div>

      <main
        id="auth-main"
        className="auth-form-surface relative flex min-h-[calc(100dvh-132px)] min-w-0 flex-col bg-surface px-5 pb-10 pt-4 sm:px-8 lg:min-h-screen lg:bg-background lg:px-10 lg:pb-16 lg:pt-20 xl:px-14"
      >
        <RouteFocus targetId="auth-main" />
        <div className={`auth-form-content my-auto mx-auto w-full ${contentWidths[contentWidth]}`}>
          <Link
            href="/"
            className="mb-4 inline-flex min-h-11 items-center gap-1.5 rounded-md text-[13px] font-medium text-text-secondary transition-colors hover:text-brand-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-offset-2 sm:mb-5"
            aria-label={t("Back to home")}
          >
            <ArrowLeft size={15} aria-hidden="true" />
            <LocalizedText>Back to home</LocalizedText>
          </Link>

          <header className="mb-6 border-b border-border-tint pb-5">
            <span className="gold-rule mb-3" aria-hidden="true" />
            {/* Omitted by the route loading skeleton: it draws its own bars and
                must not add a second h1 while the real page streams in. */}
            {localizedTitle && (
              <Heading as="h1" variant="auth">{localizedTitle}</Heading>
            )}
            {subtitle && (
              <p className="mt-2.5 max-w-[52ch] text-[14px] leading-[1.65] text-text-secondary sm:text-[15px]">
                {t(subtitle)}
              </p>
            )}
          </header>
          {children}
        </div>
      </main>
    </div>
  );
}

function AuthPhotoPanel() {
  const t = useTranslation();

  return (
    <aside className="relative isolate h-[132px] overflow-hidden bg-navy-900 lg:sticky lg:top-0 lg:h-screen">
      <div className="absolute inset-0 z-0">
        <div className="relative h-full w-full">
          <Image
            src="/images/auth/lidlidda-aerial-blue.webp"
            alt={t("Aerial view of Lidlidda, Ilocos Sur")}
            fill
            priority
            sizes="(min-width: 1024px) 46vw, 100vw"
            className="object-cover object-[50%_45%]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[linear-gradient(180deg,rgba(10,16,50,0.34)_0%,rgba(10,16,50,0.18)_38%,rgba(10,16,50,0.66)_100%)]"
          />
        </div>
      </div>

      <div className="relative z-10 flex h-full flex-col px-5 py-4 lg:px-10 lg:py-9 xl:px-12">
        <header className="flex items-start">
          <Link href="/" className="inline-flex w-fit" aria-label={t("BaraAction home")}>
            <BrandArtwork
              variant="inverse"
              alt="BaraAction — Community Complaint Management"
              className="w-[184px] max-w-full sm:w-[200px] lg:w-[220px]"
              priority
            />
          </Link>
        </header>

        <section
          className="mt-auto hidden max-w-[560px] pb-8 lg:block"
          aria-labelledby="auth-photo-heading"
        >
          <span className="gold-rule mb-4" aria-hidden="true" />
          <h2
            id="auth-photo-heading"
            className="font-heading text-[clamp(2rem,3.1vw,3.15rem)] font-semibold leading-[1.04] tracking-[-0.04em] text-white"
          >
            <span className="block"><LocalizedText>Your community.</LocalizedText></span>
            <span className="block text-white/95"><LocalizedText>Your concerns matter.</LocalizedText></span>
          </h2>
          <p className="mt-4 text-[12px] font-medium tracking-[0.12em] text-white/85">
            <LocalizedText>Municipality of Lidlidda, Ilocos Sur</LocalizedText>
          </p>
        </section>

        <footer className="relative z-10 mt-auto flex justify-end pb-0.5 lg:absolute lg:bottom-4 lg:right-10 lg:mt-0 xl:right-12">
          <a
            href="/images/auth/ATTRIBUTION.md"
            target="_blank"
            rel="noreferrer"
            className="text-[10px] font-medium text-white/90 underline decoration-white/60 underline-offset-2 drop-shadow-sm transition-colors hover:text-white sm:text-[11px]"
            aria-label={t("Photo credit & rights")}
          >
            <LocalizedText>Photo credit &amp; rights</LocalizedText>
          </a>
        </footer>
      </div>
    </aside>
  );
}
