"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Bell, ChevronDown, LogOut, UserCircle2, Menu, X, HelpCircle } from "lucide-react";
import { BrandLockup } from "@/components/brand/lockup";
import { DemoNotice } from "@/components/ui/demo-notice";

const navItems = [
  { href: "/resident", label: "My Complaints" },
  { href: "/resident/file", label: "File a Complaint" },
  { href: "/track", label: "Track Complaint" },
  { href: "/help", label: "Help" },
];

export function ResidentShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <a href="#resident-main" className="skip-link">
        Skip to main content
      </a>
      <header className="border-b border-border bg-surface">
        <div className="mx-auto max-w-[1080px] px-5 sm:px-8">
          <div className="flex h-[64px] items-center justify-between gap-4">
            <Link href="/resident" aria-label="BaraAction resident home">
              <BrandLockup size="sm" showMunicipality />
            </Link>

            <nav
              className="hidden h-full items-stretch md:flex"
              aria-label="Resident navigation"
            >
              {navItems.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`-mb-px flex items-center border-b-2 px-4 text-[13px] transition-colors ${
                      active
                        ? "border-brand-navy font-semibold text-brand-navy"
                        : "border-transparent text-text-secondary hover:text-brand-navy"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="flex items-center gap-2">
              <button
                type="button"
                className="relative inline-flex h-9 w-9 items-center justify-center border border-border text-text-secondary hover:bg-surface-muted"
                aria-label="Notifications"
              >
                <Bell size={16} aria-hidden="true" />
                <span
                  className="absolute right-1.5 top-1.5 h-1.5 w-1.5 bg-brand-red"
                  aria-hidden="true"
                />
              </button>
              <div className="relative hidden sm:block">
                <button
                  type="button"
                  onClick={() => setUserOpen((v) => !v)}
                  className="flex items-center gap-2 border border-border px-2.5 py-1.5 hover:bg-surface-muted"
                  aria-expanded={userOpen}
                >
                  <UserCircle2 size={21} className="text-text-muted" strokeWidth={1.5} aria-hidden="true" />
                  <span className="text-[12.5px] font-medium text-text-primary">
                    Juan Dela Cruz
                  </span>
                  <ChevronDown size={13} className="text-text-muted" aria-hidden="true" />
                </button>
                {userOpen && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setUserOpen(false)} aria-hidden="true" />
                    <div className="absolute right-0 z-20 mt-1 w-52 border border-border bg-surface py-1">
                      <div className="px-3 py-2 border-b border-border">
                        <p className="text-[12.5px] font-medium text-text-primary">Juan Dela Cruz</p>
                        <p className="text-[11px] text-text-muted">Resident · Poblacion</p>
                      </div>
                      <Link href="/resident/profile" className="flex items-center gap-2 px-3 py-2 text-[12.5px] text-text-secondary hover:bg-surface-muted">
                        <UserCircle2 size={14} aria-hidden="true" /> My profile
                      </Link>
                      <Link href="/help" className="flex items-center gap-2 px-3 py-2 text-[12.5px] text-text-secondary hover:bg-surface-muted">
                        <HelpCircle size={14} aria-hidden="true" /> Help and support
                      </Link>
                      <Link href="/sign-in" className="flex items-center gap-2 px-3 py-2 text-[12.5px] text-text-secondary hover:bg-surface-muted border-t border-border mt-1 pt-2">
                        <LogOut size={14} aria-hidden="true" /> Sign out
                      </Link>
                    </div>
                  </>
                )}
              </div>
              <button
                type="button"
                className="inline-flex h-10 w-10 items-center justify-center border border-border text-text-secondary md:hidden"
                onClick={() => setMenuOpen((v) => !v)}
                aria-expanded={menuOpen}
                aria-label={menuOpen ? "Close menu" : "Open menu"}
              >
                {menuOpen ? <X size={18} /> : <Menu size={18} />}
              </button>
            </div>
          </div>
        </div>
        {menuOpen && (
          <nav className="space-y-0.5 border-t border-border bg-surface px-4 py-2 md:hidden" aria-label="Mobile resident navigation">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className={`block px-2 py-2.5 text-[14px] ${
                  pathname === item.href
                    ? "font-semibold text-brand-navy"
                    : "text-text-secondary"
                }`}
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/sign-in"
              className="flex items-center gap-2 px-3 py-2.5 text-[14px] text-text-secondary border-t border-border mt-2 pt-3"
            >
              <LogOut size={16} aria-hidden="true" /> Sign out
            </Link>
          </nav>
        )}
      </header>

      <main id="resident-main" className="mx-auto max-w-[1080px] px-5 py-6 sm:px-8 sm:py-8">
        <DemoNotice className="mb-6" />
        {children}
      </main>

      <footer className="mt-10 border-t border-border bg-surface">
        <div className="mx-auto flex max-w-[1080px] flex-col gap-1.5 px-5 py-5 text-[12.5px] text-text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>BaraAction · Municipality of Lidlidda, Ilocos Sur</p>
          <p>
            For assistance, call{" "}
            <a
              href="tel:+63776330100"
              className="tnum underline decoration-1 underline-offset-2 hover:text-brand-navy"
            >
              (077) 633-0100
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}