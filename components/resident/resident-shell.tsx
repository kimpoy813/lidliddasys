"use client";

import Link from "next/link";
import { SignOutButton } from "@/components/ui/sign-out-button";
import { useSession } from "@/lib/session";
import { usePathname } from "next/navigation";
import { useState, useRef, useCallback, type ReactNode } from "react";
import { Bell, ChevronDown, LogOut, UserCircle2, Menu, X, FileText, HelpCircle } from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";
import { RouteFocus } from "@/components/ui/route-focus";
import { useDismissable } from "@/lib/use-dismissable";
import { BrandLockup } from "@/components/brand/lockup";

const navItems = [
  { href: "/resident", label: "My Complaints" },
  { href: "/resident/file", label: "File a Complaint" },
  { href: "/resident/notifications", label: "Notifications" },
  { href: "/track", label: "Track Complaint" },
  { href: "/help", label: "Help" },
];

/** First letters of the first and last name parts, for the avatar disc. */
function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0][0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1][0] ?? "") : "";
  return (first + last).toUpperCase();
}

export function ResidentShell({ children, unreadNotifications = 0 }: { children: ReactNode; unreadNotifications?: number }) {
  const session = useSession();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const userRef = useRef<HTMLDivElement>(null);
  const userTriggerRef = useRef<HTMLButtonElement>(null);
  const closeUser = useCallback(() => setUserOpen(false), []);
  // Escape closes the account menu, and so does clicking anywhere else. Before
  // this, the only way out was to re-click the trigger.
  useDismissable(userOpen, closeUser, userRef, userTriggerRef);

  return (
    <div className="min-h-screen bg-background">
      <a href="#resident-main" className="skip-link">
        Skip to main content
      </a>
      <header ref={headerRef} className="sticky top-0 z-40 border-b border-border-strong bg-surface/95 backdrop-blur-sm">
        <span className="block h-[2px] w-full bg-[var(--gold-500)]" aria-hidden="true" />
        <div className="mx-auto max-w-[1120px] px-4 sm:px-8">
          <div className="flex h-16 items-center justify-between gap-2 sm:gap-4">
            <Link href="/resident" aria-label="BaraAction resident home" className="min-w-0">
              <BrandLockup size="sm" showSubtitle={false} showMunicipality />
            </Link>

            <nav className="hidden items-center gap-1 lg:flex" aria-label="Resident navigation">
              {navItems.map((item) => {
                const active = pathname === item.href;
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

            <div className="flex items-center gap-2">
              <Tooltip label={unreadNotifications ? `Notifications, ${unreadNotifications} unread` : "Notifications"} side="bottom-end">
                <Link href="/resident/notifications" className="relative inline-flex h-11 w-11 items-center justify-center rounded-sm border border-border text-text-secondary hover:bg-tint-25" aria-label={unreadNotifications ? `Notifications, ${unreadNotifications} unread` : "Notifications"}>
                  <Bell size={16} aria-hidden="true" />
                  {unreadNotifications > 0 && <span className="absolute right-1 top-1 h-2 w-2 bg-[var(--stamp-600)]" aria-hidden="true" />}
                </Link>
              </Tooltip>
              <div ref={userRef} className="relative hidden sm:block">
                <button
                  ref={userTriggerRef}
                  type="button"
                  onClick={() => setUserOpen((v) => !v)}
                  className="flex items-center gap-2 rounded-sm border border-border px-2.5 py-1.5 hover:bg-tint-25"
                  aria-expanded={userOpen}
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-sm border border-border-strong bg-tint-25 font-mono text-[10px] font-semibold text-accent-700">
                    {initials(session.name)}
                  </span>
                  <span className="max-w-[140px] truncate text-[12.5px] font-medium text-text-primary">
                    {session.name}
                  </span>
                  <ChevronDown size={13} className="text-text-faint" aria-hidden="true" />
                </button>
                {userOpen && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={closeUser} aria-hidden="true" />
                    <div className="absolute right-0 z-20 mt-1.5 w-52 overflow-hidden rounded-sm border border-border bg-surface py-1">
                      <div className="px-3 py-2 border-b border-border">
                        <p className="text-[12.5px] font-medium text-text-primary">{session.name}</p>
                        <p className="truncate text-[11px] text-text-muted">{session.email}</p>
                      </div>
                      <Link href="/resident/profile" className="flex items-center gap-2 px-3 py-2 text-[12.5px] text-text-secondary hover:bg-tint-50">
                        <UserCircle2 size={14} aria-hidden="true" /> My profile
                      </Link>
                      <Link href="/help" className="flex items-center gap-2 px-3 py-2 text-[12.5px] text-text-secondary hover:bg-tint-50">
                        <HelpCircle size={14} aria-hidden="true" /> Help and support
                      </Link>
                      <SignOutButton className="mt-1 flex w-full items-center gap-2 border-t border-border px-3 py-2 text-left text-[12.5px] text-text-secondary hover:bg-tint-50 pt-2">
                        <LogOut size={14} aria-hidden="true" /> Sign out
                      </SignOutButton>
                    </div>
                  </>
                )}
              </div>
              <Tooltip label={menuOpen ? "Close menu" : "Open menu"} side="bottom-end">
                <button
                  type="button"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-sm text-text-secondary hover:bg-tint-50 lg:hidden"
                  onClick={() => setMenuOpen((v) => !v)}
                  aria-expanded={menuOpen}
                  aria-label={menuOpen ? "Close menu" : "Open menu"}
                >
                  {menuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
                </button>
              </Tooltip>
            </div>
          </div>
        </div>
        {menuOpen && (
          <nav className="nav-drop max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain space-y-0.5 border-t border-border bg-surface px-4 py-2 lg:hidden" aria-label="Mobile resident navigation">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className={`flex min-h-11 items-center rounded-sm px-2 py-2 text-[14px] ${
                  pathname === item.href
                    ? "border-l-2 border-[var(--stamp-600)] bg-tint-25 pl-3 font-semibold text-text-primary"
                    : "text-text-secondary"
                }`}
              >
                {item.label}
              </Link>
            ))}
            <Link href="/install" onClick={() => setMenuOpen(false)} className="flex min-h-11 items-center rounded-sm px-2 text-[14px] text-text-secondary hover:bg-tint-25">Install BaraAction</Link>
            <SignOutButton className="mt-2 flex w-full items-center gap-2 border-t border-border px-3 py-2.5 pt-3 text-left text-[14px] text-text-secondary">
              <LogOut size={16} aria-hidden="true" /> Sign out
            </SignOutButton>
          </nav>
        )}
      </header>

      <main id="resident-main" className="mx-auto max-w-[1120px] px-5 py-7 sm:px-8 sm:py-8">
        <RouteFocus targetId="resident-main" />
        {children}
      </main>

      <footer className="on-field mt-10 bg-field text-[var(--paper-50)]">
        <span className="block h-[2px] w-full bg-[var(--gold-500)]" aria-hidden="true" />
        <div className="mx-auto flex max-w-[1120px] flex-col gap-1.5 px-5 py-5 text-[12.5px] text-[var(--paper-200)] sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>BaraAction · Municipality of Lidlidda, Ilocos Sur</p>
          <p className="flex items-center gap-1.5">
            <FileText size={13} aria-hidden="true" />
            For assistance, call{" "}
            <a
              href="tel:+63776330100"
              className="num text-[var(--paper-50)] underline decoration-[var(--accent-300)] underline-offset-2 transition-colors hover:decoration-[var(--paper-50)]"
            >
              (077) 633-0100
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}