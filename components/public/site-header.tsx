"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useRef, useCallback } from "react";
import { Menu, X, ArrowUpRight } from "lucide-react";
import { useDismissable } from "@/lib/use-dismissable";
import { BrandLockup } from "@/components/brand/lockup";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { useTranslation , LocalizedText} from "@/components/i18n/language-provider";

const navItems = [
  { href: "/", label: "Home" },
  { href: "/how-to-file", label: "How to file" },
  { href: "/track", label: "Track" },
  { href: "/ordinances", label: "Ordinances" },
  { href: "/about", label: "About" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const t = useTranslation();
  const [open, setOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismissable(open, close, headerRef, triggerRef);

  return (
    <header ref={headerRef} className="sticky top-0 z-40 border-b border-border-tint bg-surface">
      <div className="mx-auto flex min-h-16 max-w-[1200px] items-center gap-4 py-2 px-5 sm:gap-8 sm:px-8">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5"
          aria-label={t("BaraAction, Municipality of Lidlidda — home")}
        >
          <BrandLockup size="sm" showSubtitle={false} showMunicipality />
        </Link>

        <nav className="hidden min-w-0 flex-1 flex-wrap items-center justify-center gap-x-0.5 gap-y-1 lg:flex" aria-label={t("Primary")}>
          {navItems.map((item) => {
            // "/" matches exactly; every other href also lights its children.
            const active =
              pathname === item.href ||
              (item.href !== "/" && pathname.startsWith(item.href + "/"));
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`max-w-[136px] break-words whitespace-normal rounded-md px-2 py-2 text-center text-[12.5px] font-medium leading-tight transition-colors ${
                  active
                    ? "bg-tint-100 text-accent-700"
                    : "text-text-secondary hover:bg-tint-50 hover:text-text-primary"
                }`}
              >
                {t(item.label)}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto hidden items-center gap-2 lg:flex">
          <LanguageSwitcher />
          <Link
            href="/sign-in"
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-[13px] font-medium text-white shadow-xs transition-colors hover:bg-primary-hover"
          >
            {t("Sign in")}
            <ArrowUpRight size={14} aria-hidden="true" />
          </Link>
        </div>

        <LanguageSwitcher responsive className="ml-auto lg:hidden" />

        <button
          ref={triggerRef}
          type="button"
          className="inline-flex h-11 w-11 items-center justify-center rounded-md text-text-secondary transition-colors hover:bg-tint-100 lg:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="mobile-navigation"
          aria-label={open ? t("Close menu") : t("Open menu")}
        >
          {open ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>

      {open && (
        <nav
          id="mobile-navigation"
          className="nav-drop max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain border-t border-border-tint bg-tint-50 px-5 pb-4 lg:hidden"
          aria-label={t("Mobile navigation")}
        >
          <ul className="divide-y divide-border">
            {navItems.map((item) => {
              const active =
                pathname === item.href ||
                (item.href !== "/" && pathname.startsWith(item.href + "/"));
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={close}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-11 min-w-0 items-center border-l-2 py-2 pl-3 pr-2 text-[14px] leading-snug whitespace-normal break-words ${
                      active
                        ? "border-accent-600 font-semibold text-accent-700"
                        : "border-transparent text-text-secondary"
                    }`}
                  >
                    {t(item.label)}
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="mt-3">
            <Link
              href="/sign-in"
              onClick={close}
              className="inline-flex h-11 w-full items-center justify-center rounded-md bg-primary text-[13px] font-medium text-white"
            >
              <LocalizedText>Sign in
            </LocalizedText></Link>
          </div>
        </nav>
      )}
    </header>
  );
}
