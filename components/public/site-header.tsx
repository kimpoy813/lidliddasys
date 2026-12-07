"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useRef, useCallback } from "react";
import { Menu, X, ArrowUpRight } from "lucide-react";
import { useDismissable } from "@/lib/use-dismissable";
import { MunicipalSeal } from "@/components/brand/seal";
import { BaraActionMark } from "@/components/brand/mark";

const navItems = [
  { href: "/", label: "Home" },
  { href: "/how-to-file", label: "How to file" },
  { href: "/track", label: "Track" },
  { href: "/ordinances", label: "Ordinances" },
  { href: "/about", label: "About" },
  { href: "/help", label: "Help" },
  { href: "/install", label: "Install app" },
];

/**
 * Public header.
 *
 * A stationery masthead: the seal and the municipal line on the left, the
 * docket of links across, one action at the right. The ground is the sheet,
 * separated from the page by a 1px rule and a 2px gold hairline — the same
 * mark the footer closes with, so the sheet is bracketed at both ends.
 *
 * The wordmark is not the only route home: "Home" is named in the nav, and it
 * is the only item that matches exactly, so it does not light up everywhere.
 */
export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismissable(open, close, headerRef, triggerRef);

  const isActive = (href: string) =>
    pathname === href || (href !== "/" && pathname.startsWith(href + "/"));

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-40 border-b border-border-strong bg-surface/95 backdrop-blur-sm"
    >
      <span className="block h-[2px] w-full bg-[var(--gold-500)]" aria-hidden="true" />
      <div className="mx-auto flex h-16 max-w-[1180px] items-center gap-7 px-5 sm:px-8">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-3"
          aria-label="BaraAction, Municipality of Lidlidda — home"
        >
          {/* The system's own mark, then the municipality's seal: BaraAction is
              identifiable as an app, and Lidlidda is still credited. */}
          <BaraActionMark size={34} priority />
          <MunicipalSeal size={30} priority />
          <span className="flex flex-col leading-none">
            <span className="font-heading text-[16.5px] font-semibold tracking-[-0.02em] text-text-primary">
              BaraAction
            </span>
            <span className="mt-1 font-mono text-[9.5px] tracking-[0.03em] text-text-muted">
              Lidlidda, Ilocos Sur
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Primary">
          {navItems.map((item) => {
            // "/" matches exactly; every other href also lights its children.
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`relative rounded-sm px-2.5 py-1.5 text-[13.5px] font-medium transition-colors ${
                  active
                    ? "text-text-primary"
                    : "text-text-secondary hover:bg-tint-25 hover:text-text-primary"
                }`}
              >
                {active && (
                  <span
                    className="absolute inset-x-2.5 -bottom-px h-[2px] bg-[var(--stamp-600)]"
                    aria-hidden="true"
                  />
                )}
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto hidden items-center gap-2 lg:flex">
          {/* A second "Track" control waits until the nav is wide enough: the
              link in the nav is the same destination. */}
          <Link
            href="/track"
            className="hidden h-9 items-center rounded-sm border border-border-strong bg-surface px-3 text-[13.5px] font-medium text-text-primary transition-colors hover:border-[var(--ink-400)] hover:bg-tint-25 xl:inline-flex"
          >
            Find a complaint
          </Link>
          <Link
            href="/sign-in"
            className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-primary bg-primary px-3.5 text-[13.5px] font-semibold text-primary-foreground transition-colors hover:border-primary-hover hover:bg-primary-hover"
          >
            Sign in
            <ArrowUpRight size={14} strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </div>

        <button
          ref={triggerRef}
          type="button"
          className="ml-auto inline-flex h-11 w-11 items-center justify-center rounded-sm text-text-secondary transition-colors hover:bg-tint-25 lg:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="mobile-navigation"
          aria-label={open ? "Close menu" : "Open menu"}
        >
          {open ? <X size={20} strokeWidth={1.75} /> : <Menu size={20} strokeWidth={1.75} />}
        </button>
      </div>

      {open && (
        <nav
          id="mobile-navigation"
          className="nav-drop max-h-[calc(100dvh-4.5rem)] overflow-y-auto overscroll-contain border-t border-border bg-tint-25 px-5 pb-5 pt-1 lg:hidden"
          aria-label="Mobile"
        >
          <ul className="divide-y divide-border border-b border-border">
            {navItems.map((item) => {
              const active = isActive(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={close}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-11 items-center justify-between gap-3 text-[14px] ${
                      active ? "font-semibold text-text-primary" : "text-text-secondary"
                    }`}
                  >
                    {item.label}
                    {active && (
                      <span className="h-1.5 w-1.5 bg-[var(--stamp-600)]" aria-hidden="true" />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Link
              href="/track"
              onClick={close}
              className="inline-flex h-11 items-center justify-center rounded-sm border border-border-strong bg-surface text-[13.5px] font-semibold text-text-primary"
            >
              Track
            </Link>
            <Link
              href="/sign-in"
              onClick={close}
              className="inline-flex h-11 items-center justify-center rounded-sm border border-primary bg-primary text-[13.5px] font-semibold text-primary-foreground"
            >
              Sign in
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
