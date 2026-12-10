"use client";

import Link from "next/link";
import { SignOutButton } from "@/components/ui/sign-out-button";
import { useSession } from "@/lib/session";
import { usePathname, useSearchParams } from "next/navigation";
import { useState, useRef, useCallback, useEffect, type ReactNode } from "react";
import { Bell, ChevronDown, LogOut, UserCircle2, FileText, Phone, Menu, X } from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";
import { RouteFocus } from "@/components/ui/route-focus";
import { IconRow } from "@/components/ui/page";
import { ResidentBottomNav } from "@/components/resident/resident-bottom-nav";
import { useDismissable } from "@/lib/use-dismissable";
import { BrandLockup } from "@/components/brand/lockup";
import { BrandArtwork } from "@/components/brand/artwork";
import { isResidentNavItemActive } from "@/lib/navigation";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { useTranslation , LocalizedText} from "@/components/i18n/language-provider";

/**
 * Desktop header links.
 *
 * Three, not five. On a phone the bottom bar already carries the four
 * destinations this portal has, so repeating the same four in a hamburger
 * drawer underneath them made the mobile header a menu that opened onto the
 * menu you could already see. The drawer holds account actions only — the bar
 * reaches the pages, and the drawer holds profile, contact and sign-out actions.
 */
const navItems = [
  { href: "/resident", label: "My complaints", exact: true },
  { href: "/resident/file", label: "File a complaint" },
  { href: "/resident/notifications", label: "Notifications" },
];

/** Account destinations shown in the phone drawer and desktop menu. */
const accountItems = [
  { href: "/resident/profile", label: "My Profile", icon: UserCircle2 },
  { href: "tel:+63776330100", label: "Contact the Municipal Office", icon: Phone },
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
  const searchParams = useSearchParams();
  const t = useTranslation();
  const [userOpen, setUserOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const userRef = useRef<HTMLDivElement>(null);
  const userTriggerRef = useRef<HTMLButtonElement>(null);
  const mobileRef = useRef<HTMLDivElement>(null);
  const mobileTriggerRef = useRef<HTMLButtonElement>(null);
  const closeUser = useCallback(() => setUserOpen(false), []);
  const closeMobile = useCallback(() => setMobileOpen(false), []);
  // Escape closes the account menu, and so does clicking anywhere else. Before
  // this, the only way out was to re-click the trigger.
  useDismissable(userOpen, closeUser, userRef, userTriggerRef);
  useDismissable(mobileOpen, closeMobile, mobileRef, mobileTriggerRef);

  // A drawer over the page must also stop the page behind it scrolling, or a
  // swipe on the drawer drags the content underneath.
  useEffect(() => {
    if (!mobileOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [mobileOpen]);

  return (
    <div className="min-h-screen bg-background">
      <a href="#resident-main" className="skip-link">
        <LocalizedText>Skip to main content
      </LocalizedText></a>
      <header ref={headerRef} className="sticky top-0 z-40 border-b border-border-tint bg-surface">
        <div className="layout-resident">
          <div className="flex min-h-16 items-center justify-between gap-2 py-2 sm:gap-4">
            <Link href="/resident" aria-label={t("BaraAction resident home")} className="min-w-0">
              <BrandLockup size="sm" showMunicipality />
            </Link>

            <nav className="hidden min-w-0 flex-1 flex-wrap items-center justify-center gap-x-0.5 gap-y-1 lg:flex" aria-label={t("Resident navigation")}>
              {navItems.map((item) => {
                const active = isResidentNavItemActive(pathname, item.href, searchParams.get("next"));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`touch-target-compact max-w-[136px] break-words whitespace-normal rounded-md px-2 py-2 text-center text-[12.5px] font-medium leading-tight transition-colors ${
                      active
                        ? "nav-current"
                        : "text-text-secondary hover:bg-tint-50 hover:text-text-primary"
                    }`}
                  >
                    {t(item.label)}
                  </Link>
                );
              })}
            </nav>

            <div className="flex items-center gap-2">
              <LanguageSwitcher responsive />
              <Tooltip label={unreadNotifications ? `${t("Notifications")}, ${unreadNotifications} ${t("unread")}` : t("Notifications")} side="bottom-end">
                <Link href="/resident/notifications" className="relative inline-flex h-11 w-11 items-center justify-center rounded-md border border-border text-text-secondary hover:bg-[var(--gray-50)]" aria-label={unreadNotifications ? `${t("Notifications")}, ${unreadNotifications} ${t("unread")}` : t("Notifications")}>
                  <Bell size={16} aria-hidden="true" />
                  {unreadNotifications > 0 && <span className="absolute right-0 top-0 h-2.5 w-2.5 rounded-full bg-brand-red" aria-hidden="true" />}
                </Link>
              </Tooltip>
              <Tooltip label={t("Account")} side="bottom-end">
                <button
                  ref={mobileTriggerRef}
                  type="button"
                  onClick={() => setMobileOpen(true)}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-border text-text-secondary hover:bg-[var(--gray-50)] focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-offset-2 sm:hidden"
                  aria-label={t("Account and settings")}
                  aria-expanded={mobileOpen}
                  aria-controls="resident-mobile-account"
                >
                  <Menu size={17} aria-hidden="true" />
                </button>
              </Tooltip>
              <div ref={userRef} className="relative hidden sm:block">
                <button
                  ref={userTriggerRef}
                  type="button"
                  onClick={() => setUserOpen((v) => !v)}
                  className="touch-target-compact flex items-center gap-2 rounded-md border border-border px-2.5 py-1.5 hover:bg-[var(--gray-50)]"
                  aria-expanded={userOpen}
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-100 text-[10.5px] font-semibold text-accent-700">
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
                    <div className="absolute right-0 z-20 mt-1.5 w-52 overflow-hidden rounded-md border border-border bg-surface py-1 shadow-lg">
                      <div className="px-3 py-2 border-b border-border">
                        <p className="text-[12.5px] font-medium text-text-primary">{session.name}</p>
                        <p className="truncate text-[11px] text-text-muted">{session.email}</p>
                      </div>
                      <Link href="/resident/profile" className="block min-h-11 px-3 py-2 text-[12.5px] leading-snug text-text-secondary hover:bg-[var(--gray-100)]">
                        <IconRow icon={<UserCircle2 size={14} aria-hidden="true" />} className="gap-2">
                          <span className="min-w-0 break-words">{t("My Profile")}</span>
                        </IconRow>
                      </Link>
                      <a href="tel:+63776330100" className="block min-h-11 px-3 py-2 text-[12.5px] leading-snug text-text-secondary hover:bg-[var(--gray-100)]">
                        <IconRow icon={<Phone size={14} aria-hidden="true" />} className="gap-2">
                          <span className="min-w-0 break-words">{t("Contact the Municipal Office")}</span>
                        </IconRow>
                      </a>
                      <SignOutButton className="mt-1 flex w-full items-center gap-2 border-t border-border px-3 py-2 text-left text-[12.5px] text-text-secondary hover:bg-[var(--gray-100)] pt-2">
                        <LogOut size={14} aria-hidden="true" /> {t("Sign out")}
                      </SignOutButton>
                    </div>
                  </>
                )}
              </div>

            </div>
          </div>
        </div>

        {/* Phone drawer. Below 640px the account dropdown is not rendered, so
            this is the only place for profile, contact and sign-out actions.
            It is a sheet from the bottom of the viewport rather than a side
            drawer: the controls that opened it are at the top, and a sheet
            puts the account actions within thumb reach. */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 sm:hidden">
            <div
              className="absolute inset-0 bg-black/45"
              onClick={closeMobile}
              aria-hidden="true"
            />
            <div
              ref={mobileRef}
              tabIndex={-1}
              role="dialog"
              aria-modal="true"
              id="resident-mobile-account"
              aria-label={t("Account menu")}
              className="sheet-up absolute inset-x-0 bottom-0 rounded-t-xl border-t border-border bg-surface pb-[max(1rem,env(safe-area-inset-bottom))] shadow-xl outline-none"
            >
              <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-100 text-[12px] font-semibold text-accent-700">
                    {initials(session.name)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-semibold text-text-primary">{session.name}</p>
                    <p className="truncate text-[11.5px] text-text-muted">{session.email}</p>
                  </div>
                </div>
                <Tooltip label={t("Close menu")} side="bottom-end">
                  <button
                    type="button"
                    onClick={closeMobile}
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-text-secondary hover:bg-[var(--gray-100)] focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-offset-1"
                    aria-label={t("Close account menu")}
                  >
                    <X size={18} aria-hidden="true" />
                  </button>
                </Tooltip>
              </div>

              <nav aria-label={t("Account")} className="px-2 py-1.5">
                {accountItems.map((item) => {
                  const Icon = item.icon;
                  const className = "block min-h-[48px] rounded-md px-3 py-3 text-[13.5px] font-medium leading-snug text-text-secondary hover:bg-[var(--gray-100)]";
                  const content = (
                    <IconRow icon={<Icon size={17} aria-hidden="true" />} className="gap-3">
                      <span className="min-w-0 break-words">{t(item.label)}</span>
                    </IconRow>
                  );
                  return item.href.startsWith("tel:") ? (
                    <a key={item.href} href={item.href} onClick={closeMobile} className={className}>{content}</a>
                  ) : (
                    <Link key={item.href} href={item.href} onClick={closeMobile} className={className}>{content}</Link>
                  );
                })}
              </nav>

              <div className="border-t border-border px-2 pt-1.5">
                <SignOutButton className="flex min-h-[48px] w-full items-center gap-3 rounded-md px-3 text-left text-[13.5px] font-medium text-text-secondary hover:bg-[var(--gray-100)]">
                  <LogOut size={17} aria-hidden="true" /> {t("Sign out")}
                </SignOutButton>
              </div>
            </div>
          </div>
        )}

      </header>

      {/* The bottom padding on a phone clears the fixed bottom navigation, so
          the last row of a list is never hidden behind it. */}
      <main
        id="resident-main"
        className="layout-resident py-6 pb-[calc(72px+env(safe-area-inset-bottom))] sm:py-7 lg:pb-7"
      >
        <RouteFocus targetId="resident-main" />
        {children}
      </main>

      <footer className="mb-[calc(56px+env(safe-area-inset-bottom))] mt-8 bg-primary text-white lg:mb-0">
        <div className="layout-resident flex flex-col gap-1.5 py-5 text-[12.5px] text-white/80 sm:flex-row sm:items-center sm:justify-between">
          {/* The seal above is the municipality's; this mark is the
              software's. They are different things and both belong here. */}
          <BrandArtwork
            variant="inverse"
            alt="BaraAction — Community Complaint Management"
            className="w-[176px] max-w-full"
          />
          <p className="flex items-center gap-1.5">
            <FileText size={13} aria-hidden="true" />
            <LocalizedText>For assistance, call</LocalizedText>{" "}
            <a
              href="tel:+63776330100"
              className="tnum text-white/90 underline decoration-white/40 underline-offset-2 transition-colors hover:text-white hover:decoration-white"
            >
              <LocalizedText>(077) 633-0100
            </LocalizedText></a>
          </p>
        </div>
      </footer>
      <ResidentBottomNav unreadNotifications={unreadNotifications} />
    </div>
  );
}