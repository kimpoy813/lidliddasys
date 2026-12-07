"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, FileText, PlusCircle, Bell, UserRound } from "lucide-react";

/**
 * The resident bottom navigation (spec §12).
 *
 * Five destinations, reachable with a thumb: Home, My Complaints, File,
 * Notifications, Profile. On a phone this bar IS the menu — there is no
 * hamburger drawer competing with it (see resident-shell) — and the spec asks
 * for it by name.
 *
 * Rules this follows:
 *  - icons are 22px line icons from the same set as the rest of the product,
 *    never emoji;
 *  - the active item is marked by a filled navy label plus a top rule, not by a
 *    coloured pill that would turn the bar into five buttons;
 *  - it is a landmark (`<nav>`) with an accessible name, and the current page
 *    carries `aria-current` so a screen reader announces position;
 *  - `pb-[env(safe-area-inset-bottom)]` keeps it above the iOS home indicator;
 *  - the main element gets matching bottom padding (see resident-shell), so the
 *    bar never covers the last line of a page.
 */

const items = [
  { href: "/resident", label: "Home", icon: Home, exact: true },
  { href: "/resident", label: "My Complaints", icon: FileText, exact: true, match: "/resident" },
  { href: "/resident/file", label: "File", icon: PlusCircle },
  { href: "/resident/notifications", label: "Notifications", icon: Bell },
  { href: "/resident/profile", label: "Profile", icon: UserRound },
];

export function ResidentBottomNav({ unreadNotifications = 0 }: { unreadNotifications?: number }) {
  const pathname = usePathname();

  // "Home" and "My Complaints" are the same destination (the resident
  // dashboard lists the complaints). Showing both is what the spec asks for, so
  // Home is marked active on the dashboard and My Complaints is marked active
  // on a complaint's own page — the two labels then read as what they are: the
  // overview and the list within it.
  const active = (href: string, exact?: boolean) => {
    if (href === "/resident") return pathname === "/resident";
    if (href === "/resident/file") return pathname.startsWith("/resident/file");
    if (href === "/resident/notifications") return pathname.startsWith("/resident/notifications");
    if (href === "/resident/profile") return pathname.startsWith("/resident/profile");
    return exact ? pathname === href : pathname.startsWith(href);
  };

  return (
    <nav
      aria-label="Resident quick navigation"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul className="mx-auto flex max-w-[1120px] items-stretch">
        {items.map((item) => {
          const Icon = item.icon;
          // "My Complaints" is highlighted when a resident is inside a specific
          // complaint, where Home would otherwise be the only lit item.
          const isActive =
            item.label === "My Complaints"
              ? pathname.startsWith("/resident/complaints")
              : active(item.href, item.exact);
          return (
            <li key={item.label} className="flex-1">
              <Link
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`relative flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11.5px] ${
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
                  {item.label === "Notifications" && unreadNotifications > 0 && (
                    <span
                      aria-hidden="true"
                      className="absolute -right-1 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger-600 px-1 text-[10px] font-semibold leading-none text-white"
                    >
                      {unreadNotifications > 9 ? "9+" : unreadNotifications}
                    </span>
                  )}
                </span>
                <span className="leading-none">{item.label}</span>
                {item.label === "Notifications" && unreadNotifications > 0 && (
                  <span className="sr-only">{unreadNotifications} unread</span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
