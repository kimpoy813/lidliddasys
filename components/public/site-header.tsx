"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X, ArrowUpRight } from "lucide-react";
import { MunicipalSeal } from "@/components/brand/seal";

const navItems = [
  { href: "/", label: "Home" },
  { href: "/how-to-file", label: "How to File" },
  { href: "/track", label: "Track a Complaint" },
  { href: "/about", label: "About" },
  { href: "/help", label: "Help and Support" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header>
      {/* Government identification bar */}
      <div className="bg-brand-navy text-white">
        <div className="mx-auto flex h-10 max-w-[1240px] items-center justify-between gap-4 px-4 text-[13px] sm:px-6">
          <p className="text-white/85">
            Republic of the Philippines
            <span className="mx-2 text-white/35" aria-hidden="true">
              /
            </span>
            <span className="font-medium text-white">
              Municipality of Lidlidda, Ilocos Sur
            </span>
          </p>
          <p className="hidden text-white/70 md:block">
            Supervised by the DILG Municipal Office
          </p>
        </div>
      </div>

      {/* Masthead */}
      <div className="border-b border-border bg-surface">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
          <div className="flex items-center justify-between gap-6 py-4">
            <Link
              href="/"
              className="flex items-center gap-3.5"
              aria-label="BaraAction home"
            >
              <MunicipalSeal size={52} priority />
              <span className="block leading-tight">
                <span className="block font-heading text-[26px] font-bold tracking-tight text-brand-navy">
                  BaraAction
                </span>
                <span className="mt-0.5 block text-[12.5px] text-text-secondary">
                  Community Complaint Handling System
                </span>
              </span>
            </Link>

            <div className="hidden items-center gap-3 md:flex">
              <Link
                href="/track"
                className="inline-flex h-10 items-center text-[14px] font-semibold text-brand-blue underline decoration-2 underline-offset-[6px] hover:text-primary-hover hover:decoration-brand-gold"
              >
                Track a complaint
              </Link>
              <Link
                href="/sign-in"
                className="inline-flex h-10 items-center gap-1.5 bg-primary px-4 text-[14px] font-semibold text-white transition-colors hover:bg-primary-hover"
              >
                Sign in
                <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            </div>

            <button
              type="button"
              className="inline-flex h-11 w-11 items-center justify-center border border-border text-text-secondary md:hidden"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="mobile-navigation"
              aria-label={open ? "Close navigation menu" : "Open navigation menu"}
            >
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Primary service navigation */}
        <nav
          className="hidden border-t border-border md:block"
          aria-label="Primary navigation"
        >
          <div className="mx-auto flex max-w-[1240px] items-stretch gap-1 px-4 sm:px-6">
            {navItems.map((item) => {
              const active =
                pathname === item.href ||
                (item.href !== "/" && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative flex h-12 items-center px-3 text-[14.5px] font-medium transition-colors sm:px-4 ${
                    active
                      ? "text-brand-navy"
                      : "text-text-secondary hover:text-brand-navy"
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      className="absolute inset-x-2 bottom-0 h-[3px] bg-brand-navy sm:inset-x-3"
                      aria-hidden="true"
                    />
                  )}
                </Link>
              );
            })}
            <span className="my-3 ml-auto hidden h-6 w-px bg-border lg:block" aria-hidden="true" />
            <Link
              href="/privacy"
              className="my-3 ml-2 hidden h-6 items-center px-2 text-[13px] text-text-muted hover:text-brand-navy lg:flex"
            >
              Privacy notice
            </Link>
          </div>
        </nav>
      </div>

      {open && (
        <nav
          id="mobile-navigation"
          className="border-b border-border bg-surface px-4 py-4 md:hidden"
          aria-label="Mobile navigation"
        >
          <ul className="divide-y divide-border">
            {navItems.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  aria-current={pathname === item.href ? "page" : undefined}
                  className={`flex min-h-11 items-center py-2.5 text-[15.5px] ${
                    pathname === item.href
                      ? "font-semibold text-brand-navy"
                      : "text-text-secondary"
                  }`}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Link
              href="/track"
              onClick={() => setOpen(false)}
              className="inline-flex h-11 items-center justify-center border border-brand-navy px-3 text-[14px] font-semibold text-brand-navy"
            >
              Track
            </Link>
            <Link
              href="/sign-in"
              onClick={() => setOpen(false)}
              className="inline-flex h-11 items-center justify-center bg-primary px-3 text-[14px] font-semibold text-white"
            >
              Sign in
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
