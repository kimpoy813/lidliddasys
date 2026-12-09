"use client";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { BrandArtwork } from "@/components/brand/artwork";
import { BrandLockup } from "@/components/brand/lockup";
import { RouteFocus } from "@/components/ui/route-focus";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { useTranslation, LocalizedText } from "@/components/i18n/language-provider";

/** Account access shell with one visible page heading and the form as the task. */
export function AuthShell({
  children,
  title,
  subtitle,
}: {
  children: ReactNode;
  title: string;
  subtitle?: string;
}) {
  const t = useTranslation();
  const localizedTitle = title.startsWith("Welcome, ")
    ? t("Welcome, {name}", { name: title.slice("Welcome, ".length) })
    : t(title);

  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-2">
      <main
        id="auth-main"
        className="relative flex min-h-screen flex-col justify-center bg-surface px-5 py-12 sm:px-10 lg:order-2 lg:border-l lg:border-border"
      >
        <RouteFocus targetId="auth-main" />
        <div className="absolute right-5 top-5 z-10">
          <LanguageSwitcher responsive />
        </div>
        <div className="mx-auto w-full max-w-[400px]">
          <Link
            href="/"
            className="mb-8 inline-flex items-center lg:hidden"
            aria-label={t("BaraAction home")}
          >
            <BrandLockup size="sm" showMunicipality />
          </Link>

          <header className="mb-6 border-b border-border-tint pb-5">
            <span className="gold-rule mb-3" aria-hidden="true" />
            <h1 className="font-heading text-[28px] font-semibold leading-[1.18] tracking-[-0.028em] text-navy-800 sm:text-[32px]">
              {localizedTitle}
            </h1>
            {subtitle && (
              <p className="mt-2.5 max-w-[48ch] text-[14px] leading-[1.65] text-text-secondary sm:text-[15px]">
                {t(subtitle)}
              </p>
            )}
          </header>
          {children}
        </div>
      </main>

      <aside className="hidden flex-col justify-between gap-8 bg-tint-50 px-10 py-10 lg:order-1 lg:flex xl:px-14 xl:py-12">
        <Link href="/" className="inline-flex w-fit" aria-label={t("BaraAction home")}>
          <BrandArtwork
            variant="horizontal"
            alt="BaraAction — Community Complaint Management"
            className="w-[236px] max-w-full"
            priority
          />
        </Link>

        <Image
          src="/images/brand/login-illustration.png"
          alt=""
          aria-hidden="true"
          width={960}
          height={640}
          className="mx-auto max-h-[230px] w-full max-w-[440px] object-contain"
          priority
        />

        <section className="max-w-[520px]" aria-labelledby="account-access-heading">
          <h2 id="account-access-heading" className="text-[15px] font-semibold text-text-primary">
            <LocalizedText>Account access</LocalizedText>
          </h2>
          <dl className="mt-2 divide-y divide-border-tint border-y border-border-tint">
            <div className="grid gap-1 py-3 sm:grid-cols-[92px_1fr] sm:gap-3">
              <dt className="text-[13px] font-medium text-text-primary">
                <LocalizedText>Residents</LocalizedText>
              </dt>
              <dd className="text-[13px] leading-relaxed text-text-secondary">
                <LocalizedText>Open complaints linked to your account after verifying the tracking number.</LocalizedText>
              </dd>
            </div>
            <div className="grid gap-1 py-3 sm:grid-cols-[92px_1fr] sm:gap-3">
              <dt className="text-[13px] font-medium text-text-primary">
                <LocalizedText>Staff</LocalizedText>
              </dt>
              <dd className="text-[13px] leading-relaxed text-text-secondary">
                <LocalizedText>Access is limited by your role and barangay scope; individual case details also require verification.</LocalizedText>
              </dd>
            </div>
          </dl>
          <p className="mt-5 text-[12px] text-text-muted">
            <LocalizedText>Municipality of Lidlidda, Ilocos Sur</LocalizedText>
          </p>
        </section>
      </aside>
    </div>
  );
}
