"use client";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { BrandArtwork } from "@/components/brand/artwork";
import { BrandLockup } from "@/components/brand/lockup";
import { RouteFocus } from "@/components/ui/route-focus";
import { Heading } from "@/components/ui/heading";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { Building2, Users } from "lucide-react";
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
            <Heading as="h1" variant="auth">{localizedTitle}</Heading>
            {subtitle && (
              <p className="mt-2.5 max-w-[48ch] text-[14px] leading-[1.65] text-text-secondary sm:text-[15px]">
                {t(subtitle)}
              </p>
            )}
          </header>
          {children}
        </div>
      </main>

      <AuthOverview />
    </div>
  );
}

/** Brand-led context panel shared by the account-access pages. */
function AuthOverview() {
  const t = useTranslation();

  return (
    <aside className="relative isolate hidden min-h-screen overflow-hidden bg-navy-900 px-8 py-8 lg:order-1 lg:flex lg:flex-col lg:justify-between xl:px-14 xl:py-12">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -right-32 -top-32 h-[440px] w-[440px] rounded-full border border-white/[0.06]" />
        <div className="absolute -right-16 -top-16 h-[310px] w-[310px] rounded-full border border-white/[0.07]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_18%_12%,rgba(61,99,180,0.34),transparent_54%)]" />
      </div>

      <header className="relative z-10 flex items-center">
        <Link href="/" className="inline-flex w-fit" aria-label={t("BaraAction home")}>
          <BrandArtwork
            variant="inverse"
            alt="BaraAction — Community Complaint Management"
            className="w-[224px] max-w-full"
            priority
          />
        </Link>
      </header>

      <section
        className="relative z-10 mx-auto my-10 w-full max-w-[560px]"
        aria-labelledby="account-access-heading"
      >
        <span className="gold-rule mb-4" aria-hidden="true" />
        <h2
          id="account-access-heading"
          className="font-heading text-[28px] font-semibold leading-tight tracking-[-0.025em] text-white sm:text-[32px]"
        >
          <LocalizedText>Account access</LocalizedText>
        </h2>

        <div className="mt-6 overflow-hidden rounded-2xl border border-white/15 bg-white p-3 shadow-[0_24px_60px_-30px_rgba(0,0,0,0.65)]">
          <Image
            src="/images/brand/login-illustration.png"
            alt=""
            aria-hidden="true"
            width={960}
            height={640}
            sizes="(min-width: 1024px) 45vw, 100vw"
            className="h-[176px] w-full object-contain sm:h-[216px]"
            priority
          />
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-white/10 bg-white/[0.06] p-3.5 sm:p-4">
            <dt className="flex items-center gap-2.5 text-[13px] font-semibold text-white">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white/85">
                <Users size={16} aria-hidden="true" />
              </span>
              <LocalizedText>Residents</LocalizedText>
            </dt>
            <dd className="mt-2 text-[12px] leading-[1.55] text-white/70">
              <LocalizedText>Open complaints linked to your account.</LocalizedText>
            </dd>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.06] p-3.5 sm:p-4">
            <dt className="flex items-center gap-2.5 text-[13px] font-semibold text-white">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white/85">
                <Building2 size={16} aria-hidden="true" />
              </span>
              <LocalizedText>Staff</LocalizedText>
            </dt>
            <dd className="mt-2 text-[12px] leading-[1.55] text-white/70">
              <LocalizedText>Access follows your staff role and barangay scope.</LocalizedText>
            </dd>
          </div>
        </dl>
      </section>

      <footer className="relative z-10 border-t border-white/15 pt-4">
        <p className="text-[12px] font-medium tracking-[0.01em] text-white/70">
          <LocalizedText>Municipality of Lidlidda, Ilocos Sur</LocalizedText>
        </p>
      </footer>
    </aside>
  );
}
