"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useRef, useCallback } from "react";
import { Menu, X, ArrowUpRight } from "lucide-react";
import { useDismissable } from "@/lib/use-dismissable";
import { MunicipalSeal } from "@/components/brand/seal";

const navItems = [
  { href: "/", label: "Home" },
  { href: "/how-to-file", label: "How to file" },
  { href: "/track", label: "Track" },
  { href: "/ordinances", label: "Ordinances" },
  { href: "/about", label: "About" },
  { href: "/help", label: "Help" },
  { href: "/install", label: "Install app" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismissable(open, close, headerRef, triggerRef);

  return (
    <header ref={headerRef} className="sticky top-0 z-40 border-b border-border-tint bg-surface/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-8 px-5 sm:px-8">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5"
          aria-label="BaraAction, Municipality of Lidlidda — home"
        >
          <MunicipalSeal size={34} priority />
          <span className="flex flex-col leading-none">
            <span className="font-heading text-[16px] font-semibold tracking-[-0.02em] text-text-primary">
              BaraAction
            </span>
            <span className="mt-1 text-[11.5px] font-medium text-text-muted">
              Municipality of Lidlidda
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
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
                className={`rounded-md px-2.5 py-1.5 text-[13px] font-medium transition-colors ${
                  active
                    ? "bg-tint-100 text-accent-700"
                    : "text-text-secondary hover:bg-tint-50 hover:text-text-primary"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto hidden items-center gap-2 lg:flex">
          {/* A sixth nav item leaves no room for this beside the links at the
              medium breakpoint; "Track" in the nav is the same destination, so
              the duplicate button waits until there is space for it. */}
          <Link
            href="/track"
            className="hidden h-9 items-center rounded-md border border-border-strong bg-surface px-3 text-[13px] font-medium text-text-primary shadow-xs transition-colors hover:bg-tint-50 lg:inline-flex"
          >
            Find a complaint
          </Link>
          <Link
            href="/sign-in"
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-[13px] font-medium text-white shadow-xs transition-colors hover:bg-primary-hover"
          >
            Sign in
            <ArrowUpRight size={14} aria-hidden="true" />
          </Link>
        </div>

        <button
          ref={triggerRef}
          type="button"
          className="ml-auto inline-flex h-11 w-11 items-center justify-center rounded-md text-text-secondary transition-colors hover:bg-tint-100 lg:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="mobile-navigation"
          aria-label={open ? "Close menu" : "Open menu"}
        >
          {open ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>

      {open && (
        <nav
          id="mobile-navigation"
          className="nav-drop max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain border-t border-border-tint bg-tint-50 px-5 pb-4 lg:hidden"
          aria-label="Mobile"
        >
          <ul className="divide-y divide-border">
            {navItems.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={close}
                  aria-current={
                    pathname === item.href ||
                    (item.href !== "/" && pathname.startsWith(item.href + "/"))
                      ? "page"
                      : undefined
                  }
                  className={`flex min-h-11 items-center text-[14px] ${
                    pathname === item.href ||
                    (item.href !== "/" && pathname.startsWith(item.href + "/"))
                      ? "font-semibold text-accent-700"
                      : "text-text-secondary"
                  }`}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Link
              href="/track"
              onClick={close}
              className="inline-flex h-11 items-center justify-center rounded-md border border-border-strong bg-surface text-[13px] font-medium text-text-primary"
            >
              Track
            </Link>
            <Link
              href="/sign-in"
              onClick={close}
              className="inline-flex h-11 items-center justify-center rounded-md bg-primary text-[13px] font-medium text-white"
            >
              Sign in
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
