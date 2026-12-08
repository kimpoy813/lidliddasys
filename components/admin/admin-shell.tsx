"use client";

import Link from "next/link";
import { SignOutButton } from "@/components/ui/sign-out-button";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  CalendarClock,
  UserRound,
  ShieldCheck,
  Tags,
  LayoutDashboard,
  FileText,
  Building2,
  BarChart3,
  FileBarChart,
  Users,
  ScrollText,
  Scale,
  Bell,
  Settings,
  Search,
  ChevronDown,
  Menu,
  X,
  LogOut,
  Phone,
  ChevronsLeft,
  ChevronRight,
} from "lucide-react";
import { BaraActionMark } from "@/components/brand/mark";
import { RouteFocus } from "@/components/ui/route-focus";
import { Tooltip } from "@/components/ui/tooltip";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { useTranslation , LocalizedText} from "@/components/i18n/language-provider";

type Role = "super_admin" | "barangay_admin";

interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

/**
 * The municipal workspace menu.
 *
 * Five groups, in the order a municipal officer works: look at the situation,
 * act on records, produce something for a meeting, administer the system. It
 * used to be one flat list of fourteen links, which on a phone in a drawer is a
 * scroll with no shape to it.
 *
 * Barangay setup moved under Administration rather than sitting beside
 * Complaint Records: adding a barangay is a system decision, not a daily one.
 */
const superAdminNav: NavGroup[] = [
  {
    label: "Overview",
    items: [
      { href: "/admin/municipal", label: "Municipal Overview", icon: LayoutDashboard },
      { href: "/admin/analytics", label: "Data Analytics", icon: BarChart3 },
    ],
  },
  {
    label: "Records",
    items: [
      { href: "/admin/complaints", label: "Complaints", icon: FileText },
      { href: "/admin/hearings", label: "Hearing Calendar", icon: CalendarClock },
      { href: "/admin/residents", label: "Resident Records", icon: UserRound },
    ],
  },
  {
    label: "Reports",
    items: [
      { href: "/admin/reports", label: "Reports", icon: FileBarChart },
      { href: "/admin/audit", label: "Audit Trail", icon: ScrollText },
    ],
  },
  {
    label: "Administration",
    items: [
      { href: "/admin/users", label: "User Management", icon: Users },
      { href: "/admin/barangays", label: "Barangays", icon: Building2 },
      { href: "/admin/permissions", label: "Access Permissions", icon: ShieldCheck },
      { href: "/admin/categories", label: "Categories", icon: Tags },
      { href: "/admin/ordinances", label: "Ordinances", icon: Scale },
      { href: "/admin/settings", label: "Settings", icon: Settings },
    ],
  },
];

/**
 * The barangay workspace menu.
 *
 * Three groups and five links. A barangay administrator does three things:
 * look at their own register, work a case, and print a report. Everything else
 * — permissions, categories, barangay setup — is a municipal decision and does
 * not appear here at all.
 */
const barangayNav: NavGroup[] = [
  {
    label: "Workspace",
    items: [
      { href: "/admin/barangay", label: "Barangay Overview", icon: LayoutDashboard },
      { href: "/admin/complaints", label: "Complaint Records", icon: FileText },
      { href: "/admin/hearings", label: "Hearing Calendar", icon: CalendarClock },
    ],
  },
  {
    label: "Reports",
    items: [
      { href: "/admin/reports", label: "Barangay Reports", icon: FileBarChart },
      { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
    ],
  },
  {
    label: "Account",
    items: [
      { href: "/admin/notifications", label: "Notifications", icon: Bell },
      { href: "/admin/settings", label: "Settings", icon: Settings },
    ],
  },
];

export function AdminShell({
  children,
  role = "super_admin",
  workspace = "DILG Municipal Office",
  userName = "DILG Municipal Office",
  userRoleLabel = "Super Administrator",
  unreadNotifications = 0,
}: {
  children: ReactNode;
  role?: Role;
  workspace?: string;
  userName?: string;
  userRoleLabel?: string;
  /**
   * Unread notification count, evaluated on the server. The bell used to carry
   * an unconditional red dot, so it was lit on a deployment with nothing to
   * report and told the reader nothing. It now renders only when this is > 0.
   */
  unreadNotifications?: number;
}) {
  const pathname = usePathname();
  const t = useTranslation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const router = useRouter();
  const searchRef = useRef<HTMLInputElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);

  // Escape closes the mobile drawer, and the page behind it must not scroll.
  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    drawerRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [mobileOpen]);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const nav = role === "super_admin" ? superAdminNav : barangayNav;

  const sidebar = (isCollapsed: boolean) => (
    <div className="flex h-full flex-col bg-primary text-white">
      {/* On the blue field the global accent ring is only 1.54:1, so keyboard
          focus in the sidebar is drawn in white instead. */}
      <style>{`
        .admin-sidebar a:focus-visible,
        .admin-sidebar button:focus-visible {
          outline: 2px solid #FFFFFF;
          outline-offset: 2px;
        }
      `}</style>
      {/* BaraAction product identity */}
      <div className="flex h-16 shrink-0 items-center border-b border-white/20 px-4">
        <Link
          href={role === "super_admin" ? "/admin/municipal" : "/admin/barangay"}
          className="flex items-center gap-2.5"
          aria-label={
            role === "super_admin"
              ? "BaraAction municipal overview"
              : "BaraAction barangay overview"
          }
        >
          <BaraActionMark size={32} variant="inverse" />
          {!isCollapsed && (
            <div className="min-w-0 leading-none">
              <div className="font-heading text-[15px] font-semibold tracking-[-0.02em] text-white">
                <LocalizedText>BaraAction
              </LocalizedText></div>
              <div className="mt-1 truncate text-[11.5px] font-medium text-white/80">
                <LocalizedText>Lidlidda, Ilocos Sur
              </LocalizedText></div>
            </div>
          )}
        </Link>
      </div>

      {!isCollapsed && (
        <div className="mx-2.5 mt-2.5 rounded-md border border-white/20 bg-white/10 px-2.5 py-2">
          <p className="text-[11.5px] font-medium text-white/90">
            {t("Workspace")}
          </p>
          <p className="mt-0.5 truncate text-[12.5px] font-medium leading-snug text-white">
            {workspace}
          </p>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-2.5 py-3" aria-label={t("Administrative navigation")}>
        {nav.map((group) => (
          <div key={group.label}>
            {!isCollapsed && (
              <p className="mb-1 break-words px-2 text-[11.5px] font-medium leading-snug text-white/80">
                {t(group.label)}
              </p>
            )}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = pathname === item.href || pathname.startsWith(item.href + "/");
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setMobileOpen(false)}
                      title={isCollapsed ? t(item.label) : undefined}
                      className={`flex min-h-9 items-start gap-2.5 rounded-md px-2 py-2 text-[13px] leading-snug transition-colors duration-100 ${
                        active
                          ? "bg-surface font-semibold text-accent-700 shadow-xs ring-1 ring-border-tint"
                          : "font-medium text-white/85 hover:bg-white/10 hover:text-white"
                      } ${isCollapsed ? "justify-center" : ""}`}
                    >
                      <item.icon
                        size={16}
                        strokeWidth={active ? 2 : 1.75}
                        className={`mt-0.5 shrink-0 ${active ? "text-accent-600" : "text-white/80"}`}
                        aria-hidden="true"
                      />
                      {!isCollapsed && (
                        <span className="min-w-0 flex-1 whitespace-normal break-words leading-snug">
                          {t(item.label)}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Account controls */}
      <div className="border-t border-white/20 p-2.5">
        <button
          type="button"
          onClick={() => {
            if (isCollapsed) setCollapsed(false);
            else setUserMenuOpen((v) => !v);
          }}
          aria-label={isCollapsed ? t("Expand sidebar to open account menu") : t("Account menu")}
          aria-expanded={!isCollapsed && userMenuOpen}
          className={`flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-white/10 ${isCollapsed ? "justify-center" : ""}`}
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface text-[11px] font-semibold text-accent-700">
            {userName.slice(0, 2).toUpperCase()}
          </span>
          {!isCollapsed && (
            <>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12.5px] font-medium text-white">
                  {userName}
                </span>
                <span className="block truncate text-[11px] text-white/80">
                  {t(userRoleLabel)}
                </span>
              </span>
              <ChevronDown size={14} className="shrink-0 text-white/80" aria-hidden="true" />
            </>
          )}
        </button>
        {userMenuOpen && !isCollapsed && (
          <div className="mt-1 overflow-hidden rounded-md border border-border bg-surface py-1 text-text-primary shadow-lg">
            <Link href="/admin/settings" className="flex items-center gap-2 px-2.5 py-1.5 text-[12.5px] text-text-secondary hover:bg-[var(--gray-100)]">
              <Settings size={13} aria-hidden="true" /> {t("Account settings")}
            </Link>
            <a href="tel:+63776330100" className="flex min-h-10 items-start gap-2 px-2.5 py-2 text-[12.5px] leading-snug text-text-secondary hover:bg-[var(--gray-100)]">
              <Phone size={13} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span className="min-w-0 break-words">{t("Contact the Municipal Office")}</span>
            </a>
            <SignOutButton className="mt-1 flex w-full items-center gap-2 border-t border-border px-2.5 pb-1 pt-2 text-left text-[12.5px] text-text-secondary hover:bg-[var(--gray-100)]">
              <LogOut size={14} aria-hidden="true" /> {t("Sign out")}
            </SignOutButton>
          </div>
        )}
      </div>
    </div>
  );

  /**
   * The phone menu.
   *
   * Deliberately not the desktop sidebar. Reusing `sidebar()` here drew a
   * collapse toggle, a collapsed-width layout, a workspace card and a nested
   * account submenu into a 280px drawer on a 390px screen — every affordance
   * sized for a mouse, none of it reachable by thumb.
   *
   * This version is the menu and nothing else: where you are, the links, a way
   * out. Groups are labelled because a flat list of fourteen rows is a scroll
   * with no shape; nothing here is hidden behind a second tap.
   */
  const mobileNav = (
    <div className="flex h-full flex-col bg-primary text-white">
      <style>{`
        #admin-mobile-nav a:focus-visible,
        #admin-mobile-nav button:focus-visible {
          outline: 2px solid #FFFFFF;
          outline-offset: 2px;
        }
      `}</style>

      <div className="flex h-14 shrink-0 items-center gap-2.5 border-b border-white/20 pl-4 pr-2">
        <BaraActionMark size={26} variant="inverse" />
        <div className="min-w-0 flex-1 leading-none">
          <p className="font-heading text-[14px] font-semibold tracking-[-0.02em] text-white">
            <LocalizedText>BaraAction
          </LocalizedText></p>
          <p className="mt-1 truncate text-[11.5px] font-medium text-white/80">
            {workspace}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-white/90 hover:bg-white/10"
          aria-label={t("Close navigation menu")}
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <nav
        className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-2.5 py-3"
        aria-label={t("Administrative navigation")}
      >
        {nav.map((group) => (
          <div key={group.label}>
            <p className="mb-1 break-words px-2 text-[11.5px] font-medium leading-snug text-white/70">
              {t(group.label)}
            </p>
            <ul>
              {group.items.map((item) => {
                const active =
                  pathname === item.href || pathname.startsWith(item.href + "/");
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setMobileOpen(false)}
                      className={`flex min-h-11 items-start gap-3 rounded-md px-2.5 py-2 text-[14px] leading-snug transition-colors ${
                        active
                          ? "bg-surface font-semibold text-accent-700"
                          : "font-medium text-white/85 hover:bg-white/10"
                      }`}
                    >
                      <item.icon
                        size={17}
                        strokeWidth={active ? 2 : 1.75}
                        className={`mt-0.5 shrink-0 ${active ? "text-accent-600" : "text-white/80"}`}
                        aria-hidden="true"
                      />
                      <span className="min-w-0 flex-1 whitespace-normal break-words leading-snug">
                        {t(item.label)}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-white/20 px-2.5 py-2">
        <div className="flex items-center gap-2.5 px-1.5 py-1.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface text-[11px] font-semibold text-accent-700">
            {userName.slice(0, 2).toUpperCase()}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[13px] font-medium text-white">
              {userName}
            </span>
            <span className="block truncate text-[11.5px] text-white/80">
              {t(userRoleLabel)}
            </span>
          </span>
        </div>
        <SignOutButton className="mt-1 flex min-h-11 w-full items-center gap-3 rounded-md px-2.5 text-left text-[14px] font-medium text-white/85 hover:bg-white/10">
          <LogOut size={17} aria-hidden="true" /> {t("Sign out")}
        </SignOutButton>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <a href="#admin-main" className="skip-link">
        <LocalizedText>Skip to main content
      </LocalizedText></a>

      {/* Desktop sidebar */}
      <aside
        className="admin-sidebar fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-accent-700 bg-primary text-white transition-[width] duration-150 lg:flex"
        style={{ width: collapsed ? 72 : "var(--sidebar-width)" }}
      >
        {sidebar(collapsed)}
      </aside>

      {/* Mobile sidebar */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-black/45"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside
            ref={drawerRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            id="admin-mobile-nav"
            aria-label={t("Navigation menu")}
            className="admin-sidebar drawer-in absolute inset-y-0 left-0 w-[min(300px,84vw)] border-r border-accent-700 bg-primary text-white shadow-xl outline-none"
          >
            {mobileNav}
          </aside>
        </div>
      )}

      <div className={`transition-[padding] duration-150 ${collapsed ? "lg:pl-[72px]" : "lg:pl-[248px]"}`}>
          {/* Top bar */}
          <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border-tint bg-surface px-4 sm:px-6">
            <Tooltip label={t("Open navigation menu")} side="bottom-start">
              <button
                type="button"
                className="inline-flex h-11 w-11 items-center justify-center rounded-md text-text-secondary hover:bg-[var(--gray-100)] lg:hidden"
                onClick={() => setMobileOpen(true)}
                aria-label={t("Open navigation menu")}
                aria-expanded={mobileOpen}
                aria-controls="admin-mobile-nav"
              >
                <Menu size={18} aria-hidden="true" />
              </button>
            </Tooltip>
            <Tooltip label={collapsed ? t("Expand sidebar") : t("Collapse sidebar")} side="bottom-start">
              <button
                type="button"
                className="hidden h-8 w-8 items-center justify-center rounded-md text-text-muted hover:bg-[var(--gray-100)] hover:text-text-secondary lg:inline-flex"
                onClick={() => setCollapsed((v) => !v)}
                aria-label={collapsed ? t("Expand sidebar") : t("Collapse sidebar")}
              >
                <ChevronsLeft size={17} aria-hidden="true" className={`transition-transform ${collapsed ? "rotate-180" : ""}`} />
              </button>
            </Tooltip>

            <div className="flex min-w-0 items-center gap-2 md:hidden">
              <BaraActionMark size={22} />
              <p className="min-w-0 max-w-[42vw] break-words text-[13px] font-semibold leading-tight text-brand-navy">
                {t(nav.flatMap((g) => g.items).find((i) => pathname === i.href || pathname.startsWith(i.href + "/"))?.label ?? "Workspace")}
              </p>
            </div>
            <nav className="hidden min-w-0 items-center gap-1.5 text-[12.5px] text-text-muted md:flex" aria-label={t("Breadcrumb")}>
              <span className="truncate">{workspace}</span>
              <ChevronRight size={13} className="shrink-0" aria-hidden="true" />
              <span className="max-w-[220px] break-words font-medium leading-tight text-text-primary">
                {t(nav.flatMap((g) => g.items).find((i) => pathname === i.href || pathname.startsWith(i.href + "/"))?.label ?? "Workspace")}
              </span>
            </nav>

            <div className="ml-auto flex items-center gap-2">
              <LanguageSwitcher />
              {/* A search box that does nothing is worse than no search box: it
                  teaches people the system is broken. This one carries the
                  query to the complaints list, which already knows how to
                  filter by tracking number, title, complainant, or a person
                  named in the complaint. */}
              <form
                role="search"
                className="relative hidden md:block"
                onSubmit={(e) => {
                  e.preventDefault();
                  const value = searchRef.current?.value.trim() ?? "";
                  router.push(
                    value
                      ? `/admin/complaints?q=${encodeURIComponent(value)}`
                      : "/admin/complaints"
                  );
                }}
              >
                <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-text-faint" aria-hidden="true" />
                <input
                  ref={searchRef}
                  type="search"
                  placeholder={t("Search tracking number or title")}
                  aria-label={t("Search complaints")}
                  className="h-9 w-[230px] rounded-md border border-border-strong bg-surface pl-8 pr-3 text-[12.5px] shadow-xs placeholder:text-text-faint focus:border-accent-500 focus:outline-none focus:ring-[3px] focus:ring-accent-500/15 xl:w-[270px]"
                />
              </form>
              <Tooltip
                label={
                  unreadNotifications > 0
                    ? `${t("Notifications")}, ${unreadNotifications} ${t("unread")}`
                    : t("Notifications")
                }
                side="bottom-end"
              >
              <Link
                href="/admin/notifications"
                className="relative inline-flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center rounded-md border border-border text-text-secondary hover:bg-[#F9FAFB]"
                aria-label={
                  unreadNotifications > 0
                    ? `${t("Notifications")}, ${unreadNotifications} ${t("unread")}`
                    : t("Notifications")
                }
              >
                <Bell size={16} aria-hidden="true" />
                {unreadNotifications > 0 && (
                  <span
                    className="absolute right-1 top-1 h-3.5 min-w-3.5 rounded-full bg-brand-red px-0.5 text-center text-[9.5px] font-semibold leading-3.5 text-white ring-2 ring-white"
                    aria-hidden="true"
                  >
                    {unreadNotifications > 9 ? "9+" : unreadNotifications}
                  </span>
                )}
              </Link>
              </Tooltip>
              <div className="ml-1 hidden items-center gap-2 border-l border-border pl-3 sm:flex">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent-100 text-[11px] font-semibold text-accent-700">
                  {userName.slice(0, 2).toUpperCase()}
                </span>
                <div className="leading-tight">
                  <p className="max-w-[150px] truncate text-[12.5px] font-medium text-text-primary">
                    {userName}
                  </p>
                  <p className="text-[10.5px] text-text-muted">{t(userRoleLabel)}</p>
                </div>
              </div>
            </div>
          </header>

          <main id="admin-main" className="px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
          <RouteFocus targetId="admin-main" />
            {children}
          </main>
      </div>
    </div>
  );
}