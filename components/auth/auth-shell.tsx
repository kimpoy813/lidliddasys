"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { BrandLockup } from "@/components/brand/lockup";
import { RouteFocus } from "@/components/ui/route-focus";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { useTranslation , LocalizedText} from "@/components/i18n/language-provider";

/** Account access shell, with the form as the only primary task. */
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
    <div className="grid min-h-screen bg-surface lg:grid-cols-2">
      <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-border bg-tint-50 px-12 py-12 lg:flex">
        <div>
          <Link href="/" className="inline-flex items-center" aria-label={t("BaraAction home")}>
            <BrandLockup size="sm" showSubtitle={false} showMunicipality />
          </Link>
          <span className="mt-14 block h-[3px] w-8 bg-accent-600" aria-hidden="true" />
          <h1 className="mt-5 max-w-[20ch] text-[36px] font-semibold leading-[1.08] tracking-[-0.028em] text-text-primary">
            {localizedTitle}
          </h1>
          {subtitle && (
            <p className="mt-4 max-w-[44ch] text-[14px] leading-[1.7] text-text-secondary">
              {t(subtitle)}
            </p>
          )}
        </div>

        <section className="max-w-[48ch]" aria-labelledby="account-access-heading">
          <h2 id="account-access-heading" className="text-[13px] font-semibold text-text-primary">
            <LocalizedText>Account access
          </LocalizedText></h2>
          <dl className="mt-2 divide-y divide-border-tint border-y border-border-tint">
            <div className="grid gap-1 py-3 sm:grid-cols-[92px_1fr] sm:gap-3">
              <dt className="text-[13px] font-medium text-text-primary"><LocalizedText>Residents</LocalizedText></dt>
              <dd className="text-[13px] leading-relaxed text-text-secondary">
                <LocalizedText>Open complaints linked to your account after verifying the tracking number.
              </LocalizedText></dd>
            </div>
            <div className="grid gap-1 py-3 sm:grid-cols-[92px_1fr] sm:gap-3">
              <dt className="text-[13px] font-medium text-text-primary"><LocalizedText>Staff</LocalizedText></dt>
              <dd className="text-[13px] leading-relaxed text-text-secondary">
                <LocalizedText>Access is limited by your role and barangay scope; individual case details also require verification.
              </LocalizedText></dd>
            </div>
          </dl>
        </section>

        <p className="text-[11px] text-text-muted"><LocalizedText>Municipality of Lidlidda, Ilocos Sur</LocalizedText></p>
      </aside>

      <main
        id="auth-main"
        className="relative flex flex-col items-center justify-center px-5 py-10 sm:px-10"
      >
        <RouteFocus targetId="auth-main" />
        <div className="absolute right-5 top-5 z-10">
          <LanguageSwitcher responsive />
        </div>
        <div className="w-full max-w-[400px]">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <BrandLockup size="sm" showSubtitle={false} showMunicipality />
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
