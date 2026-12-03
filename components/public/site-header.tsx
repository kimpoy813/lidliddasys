"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { MunicipalSeal } from "@/components/brand/seal";

const navItems = [
  { href: "/how-to-file", label: "How to file" },
  { href: "/track", label: "Track a complaint" },
  { href: "/about", label: "About" },
  { href: "/help", label: "Help" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="border-b border-border bg-surface">
      {/* Masthead */}
      <div className="mx-auto flex max-w-[1180px] items-end justify-between gap-6 px-5 py-4 sm:px-8 lg:py-5">
        <Link
          href="/"
          className="flex items-start gap-3.5"
          aria-label="BaraAction, Municipality of Lidlidda — home"
        >
          <MunicipalSeal size={54} priority className="mt-0.5" />
          <span className="block">
            <span className="block font-heading text-[22px] font-semibold leading-none tracking-tight text-brand-navy">
              BaraAction
            </span>
            <span className="mt-1.5 block max-w-[30ch] text-[11px] uppercase leading-[1.5] tracking-[0.09em] text-text-secondary">
              Municipality of Lidlidda, Ilocos Sur
            </span>
          </span>
        </Link>

        <div className="hidden items-center gap-5 md:flex">
          <Link
            href="/track"
            className="text-[13px] font-medium text-text-secondary underline decoration-1 underline-offset-4 hover:text-brand-navy hover:decoration-brand-gold"
          >
            Check a tracking number
          </Link>
          <span className="h-4 w-px bg-border" aria-hidden="true" />
          <Link
            href="/sign-in"
            className="inline-flex h-9 items-center border border-brand-navy px-3.5 text-[13px] font-medium text-brand-navy transition-colors hover:bg-brand-navy hover:text-white"
          >
            Sign in
          </Link>
        </div>

        <button
          type="button"
          className="inline-flex h-11 w-11 items-center justify-center border border-border text-text-secondary md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="mobile-navigation"
          aria-label={open ? "Close menu" : "Open menu"}
        >
          {open ? <X size={19} /> : <Menu size={19} />}
        </button>
      </div>

      {/* Primary navigation — a rule, not a bar of chips */}
      <nav className="hidden border-t border-border md:block" aria-label="Primary">
        <div className="mx-auto flex max-w-[1180px] items-stretch px-5 sm:px-8">
          {navItems.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`relative -mb-px flex h-11 items-center border-b-2 px-4 text-[13px] transition-colors first:pl-0 ${
                  active
                    ? "border-brand-navy font-semibold text-brand-navy"
                    : "border-transparent text-text-secondary hover:text-brand-navy"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>

      {open && (
        <nav
          id="mobile-navigation"
          className="border-t border-border bg-surface px-5 pb-4 md:hidden"
          aria-label="Mobile"
        >
          <ul className="divide-y divide-border">
            {navItems.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  aria-current={pathname === item.href ? "page" : undefined}
                  className={`flex min-h-11 items-center py-2 text-[14px] ${
                    pathname === item.href
                      ? "font-semibold text-brand-navy"
                      : "text-text-secondary"
                  }`}
                >
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link
                href="/sign-in"
                onClick={() => setOpen(false)}
                className="flex min-h-11 items-center py-2 text-[14px] font-semibold text-brand-navy"
              >
                Sign in
              </Link>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
