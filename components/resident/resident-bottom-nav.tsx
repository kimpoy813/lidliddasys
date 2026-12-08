"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FileText, PlusCircle, Bell, UserRound } from "lucide-react";
import { useTranslation } from "@/components/i18n/language-provider";

/**
 * The resident bottom navigation (spec §12).
 *
 * Four destinations, reachable with a thumb: My Complaints, File, Alerts,
 * Profile. The dashboard IS My Complaints, so there is no separate "Home" tab
 * (see the note below the list).
 *
 * On a phone this bar IS the menu — there is no hamburger drawer competing with
 * it (see resident-shell) — and the spec asks for it by name.
 *
 * Rules this follows:
 *  - icons are 22px line icons from the same set as the rest of the product,
 *    never emoji;
 *  - labels use the shortest clear wording; translated labels may wrap within
 *    their own button rather than clipping or forcing the bar wider. The full
 *    destination name stays available to assistive technology;
 *  - the active item is marked by a filled navy label plus a top rule, not by a
 *    coloured pill that would turn the bar into five buttons;
 *  - it is a landmark (`<nav>`) with an accessible name, and the current page
 *    carries `aria-current` so a screen reader announces position;
 *  - `pb-[env(safe-area-inset-bottom)]` keeps it above the iOS home indicator;
 *  - the main element gets matching bottom padding (see resident-shell), so the
 *    bar never covers the last line of a page.
 */

/**
 * One entry per destination.
 *
 * This list used to carry both "Home" and "My Complaints", pointing at the same
 * `/resident` page — two tabs that did the same thing, which is why nothing on
 * the bar distinguished them. The dashboard is titled "My complaints" and lists
 * exactly the complaints this resident filed, so there is no homepage to go
 * back to: the list IS the home. Removing the duplicate gives the remaining
 * four destinations more room, so longer translated labels can wrap within
 * their own button instead of crowding their neighbours.
 */
const items = [
  {
    href: "/resident",
    label: "Complaints",
    accessibleName: "My Complaints",
    icon: FileText,
    exact: true,
  },
  { href: "/resident/file", label: "File", accessibleName: "File a complaint", icon: PlusCircle },
  { href: "/resident/notifications", label: "Alerts", accessibleName: "Notifications", icon: Bell },
  { href: "/resident/profile", label: "Profile", accessibleName: "My Profile", icon: UserRound },
];

export function ResidentBottomNav({ unreadNotifications = 0 }: { unreadNotifications?: number }) {
  const pathname = usePathname();
  const t = useTranslation();

  /**
   * Whether an entry is the current page.
   *
   * My Complaints covers the dashboard and a single complaint's page, because
   * opening a record is still being inside the list rather than a new place in
   * the product.
   */
  const isCurrent = (href: string, exact?: boolean) => {
    if (href === "/resident") {
      return pathname === "/resident" || pathname.startsWith("/resident/complaints");
    }
    return exact ? pathname === href : pathname.startsWith(href + "/") || pathname === href;
  };

  return (
    <nav
      aria-label={t("Resident quick navigation")}
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul className="mx-auto flex max-w-[1120px] items-stretch">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = isCurrent(item.href, item.exact);
          return (
            <li key={item.label} className="min-w-0 flex-1">
              <Link
                href={item.href}
                aria-label={t(item.accessibleName)}
                aria-current={isActive ? "page" : undefined}
                className={`relative flex min-h-[60px] min-w-0 flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] ${
                  isActive
                    ? "font-semibold text-navy-800"
                    : "font-medium text-text-secondary hover:bg-tint-25"
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-3 top-0 h-0.5 bg-accent-600"
                  />
                )}
                <span className="relative">
                  <Icon size={22} strokeWidth={isActive ? 2.2 : 1.8} aria-hidden="true" />
                  {item.label === "Alerts" && unreadNotifications > 0 && (
                    <span
                      aria-hidden="true"
                      className="absolute -right-1 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger-600 px-1 text-[10px] font-semibold leading-none text-white"
                    >
                      {unreadNotifications > 9 ? "9+" : unreadNotifications}
                    </span>
                  )}
                </span>
                <span className="max-w-full break-words text-center leading-tight">{t(item.label)}</span>
                {item.label === "Alerts" && unreadNotifications > 0 && (
                  <span className="sr-only">{unreadNotifications} {t("unread")}</span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
