"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Bell, ChevronDown, LogOut, UserCircle2, Menu, X, FileText, HelpCircle } from "lucide-react";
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
      <div className="h-[3px] bg-brand-gold" aria-hidden="true" />
      <header className="bg-surface border-b border-border">
        <div className="mx-auto max-w-[1080px] px-4 sm:px-6">
          <div className="flex h-[68px] items-center justify-between gap-4">
            <Link href="/resident" aria-label="BaraAction resident home">
              <BrandLockup size="sm" showMunicipality />
            </Link>

            <nav className="hidden md:flex items-center gap-1" aria-label="Resident navigation">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3 py-2 text-[13px] rounded-md transition-colors ${
                    pathname === item.href
                      ? "text-brand-blue font-semibold bg-surface-muted"
                      : "text-text-secondary hover:text-text-primary hover:bg-[#F5F6F8]"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <div className="flex items-center gap-2">
              <button
                type="button"
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-md border border-border text-text-secondary hover:bg-[#F8F9FB]"
                aria-label="Notifications"
              >
                <Bell size={17} aria-hidden="true" />
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-brand-red" aria-hidden="true" />
              </button>
              <div className="relative hidden sm:block">
                <button
                  type="button"
                  onClick={() => setUserOpen((v) => !v)}
                  className="flex items-center gap-2 rounded-md border border-border px-2.5 py-1.5 hover:bg-[#F8F9FB]"
                  aria-expanded={userOpen}
                >
                  <UserCircle2 size={23} className="text-text-muted" strokeWidth={1.5} aria-hidden="true" />
                  <span className="text-[12.5px] font-medium text-text-primary">
                    Juan Dela Cruz
                  </span>
                  <ChevronDown size={14} className="text-text-muted" aria-hidden="true" />
                </button>
                {userOpen && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setUserOpen(false)} aria-hidden="true" />
                    <div className="absolute right-0 z-20 mt-1.5 w-52 rounded-md border border-border bg-surface py-1 shadow-md">
                      <div className="px-3 py-2 border-b border-border">
                        <p className="text-[12.5px] font-medium text-text-primary">Juan Dela Cruz</p>
                        <p className="text-[11.5px] text-text-muted">Resident · Poblacion</p>
                      </div>
                      <Link href="/resident/profile" className="flex items-center gap-2 px-3 py-2 text-[12.5px] text-text-secondary hover:bg-[#F5F6F8]">
                        <UserCircle2 size={14} aria-hidden="true" /> My profile
                      </Link>
                      <Link href="/help" className="flex items-center gap-2 px-3 py-2 text-[12.5px] text-text-secondary hover:bg-[#F5F6F8]">
                        <HelpCircle size={14} aria-hidden="true" /> Help and support
                      </Link>
                      <Link href="/sign-in" className="flex items-center gap-2 px-3 py-2 text-[12.5px] text-text-secondary hover:bg-[#F5F6F8] border-t border-border mt-1 pt-2">
                        <LogOut size={14} aria-hidden="true" /> Sign out
                      </Link>
                    </div>
                  </>
                )}
              </div>
              <button
                type="button"
                className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-md border border-border text-text-secondary"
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
          <nav className="md:hidden border-t border-border bg-surface px-4 py-3 space-y-1" aria-label="Mobile resident navigation">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className={`block px-3 py-2.5 rounded-md text-[14px] ${
                  pathname === item.href
                    ? "bg-surface-muted text-brand-blue font-semibold"
                    : "text-text-secondary hover:bg-[#F5F6F8]"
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

      <main id="resident-main" className="mx-auto max-w-[1080px] px-4 sm:px-6 py-6 sm:py-8">
        <DemoNotice className="mb-5" />
        {children}
      </main>

      <footer className="border-t border-border bg-surface mt-8">
        <div className="mx-auto max-w-[1080px] px-4 sm:px-6 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[12px] text-text-muted">
          <p>BaraAction · Municipality of Lidlidda, Ilocos Sur</p>
          <p className="flex items-center gap-1.5">
            <FileText size={13} aria-hidden="true" />
            For assistance, call (077) 633-0100
          </p>
        </div>
      </footer>
    </div>
  );
}