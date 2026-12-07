"use client";

import Link from "next/link";
import { SignOutButton } from "@/components/ui/sign-out-button";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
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
  LogOut,
  HelpCircle,
  ChevronsLeft,
  ChevronRight,
} from "lucide-react";
import { MunicipalSeal } from "@/components/brand/seal";
import { RouteFocus } from "@/components/ui/route-focus";
import { Tooltip } from "@/components/ui/tooltip";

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

const superAdminNav: NavGroup[] = [
  {
    label: "Overview",
    items: [
      { href: "/admin/municipal", label: "Municipal Overview", icon: LayoutDashboard },
      { href: "/admin/analytics", label: "Data Analytics", icon: BarChart3 },
    ],
  },
  {
    label: "Complaint Records",
    items: [
      { href: "/admin/complaints", label: "Complaint Management", icon: FileText },
      { href: "/admin/barangays", label: "Participating Barangays", icon: Building2 },
      { href: "/admin/ordinances", label: "Ordinances", icon: Scale },
    ],
  },
  {
    label: "Reports and Monitoring",
    items: [
      { href: "/admin/reports", label: "Reports", icon: FileBarChart },
      { href: "/admin/audit", label: "Audit Trail", icon: ScrollText },
    ],
  },
  {
    label: "Administration",
    items: [
      { href: "/admin/users", label: "User Management", icon: Users },
      { href: "/admin/notifications", label: "Notifications", icon: Bell },
      { href: "/admin/settings", label: "System Settings", icon: Settings },
    ],
  },
];

const barangayNav: NavGroup[] = [
  {
    label: "Workspace",
    items: [
      { href: "/admin/barangay", label: "Barangay Overview", icon: LayoutDashboard },
      { href: "/admin/complaints", label: "Complaint Records", icon: FileText },
    ],
  },
  {
    label: "Reports",
    items: [
      { href: "/admin/reports", label: "Barangay Reports", icon: FileBarChart },
      { href: "/admin/analytics", label: "Descriptive Analytics", icon: BarChart3 },
    ],
  },
  {
    label: "Account",
    items: [
      { href: "/admin/notifications", label: "Notifications", icon: Bell },
      { href: "/admin/settings", label: "Account Settings", icon: Settings },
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
    <div className="flex h-full flex-col bg-field text-[var(--paper-50)]">
      {/* On the blue field the global accent ring is only 1.54:1, so keyboard
          focus in the sidebar is drawn in white instead. */}
      <style>{`
        .admin-sidebar a:focus-visible,
        .admin-sidebar button:focus-visible {
          outline: 2px solid var(--paper-50);
          outline-offset: 2px;
        }
      `}</style>
      {/* Seal + identity */}
      <div className="flex h-16 shrink-0 items-center border-b border-field-line px-4">
        <Link
          href={role === "super_admin" ? "/admin/municipal" : "/admin/barangay"}
          className="flex items-center gap-2.5"
        >
          <MunicipalSeal size={32} />
          {!isCollapsed && (
            <div className="min-w-0 leading-none">
              <div className="font-heading text-[15px] font-semibold tracking-[-0.015em] text-[var(--paper-50)]">
                BaraAction
              </div>
              <div className="mt-1 truncate font-mono text-[10px] tracking-[0.02em] text-[var(--accent-200)]">
                Lidlidda, Ilocos Sur
              </div>
            </div>
          )}
        </Link>
      </div>

      {!isCollapsed && (
        <div className="mx-2.5 mt-2.5 rounded-sm border border-field-line bg-field-inset px-2.5 py-2">
          <p className="font-mono text-[9.5px] tracking-[0.06em] text-[var(--accent-200)]">
            Workspace
          </p>
          <p className="mt-1 truncate text-[12.5px] font-semibold leading-snug text-[var(--paper-50)]">
            {workspace}
          </p>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-2.5 py-3" aria-label="Administrative navigation">
        {nav.map((group) => (
          <div key={group.label}>
            {!isCollapsed && (
              <p className="mb-1.5 px-2 font-mono text-[9.5px] tracking-[0.06em] text-[var(--accent-200)]">
                {group.label}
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
                      title={isCollapsed ? item.label : undefined}
                      className={`relative flex min-h-8 items-center gap-2.5 rounded-sm px-2 py-[6px] text-[13.5px] transition-colors duration-100 ${
                        active
                          ? "bg-field-inset font-semibold text-[var(--paper-50)]"
                          : "font-medium text-[var(--paper-200)] hover:bg-field-hover hover:text-[var(--paper-50)]"
                      } ${isCollapsed ? "justify-center" : ""}`}
                    >
                      {active && (
                        <span
                          className="absolute inset-y-1 left-0 w-[2px] bg-[var(--gold-500)]"
                          aria-hidden="true"
                        />
                      )}
                      <item.icon
                        size={16}
                        strokeWidth={active ? 2 : 1.75}
                        className={`shrink-0 ${active ? "text-[var(--gold-400)]" : "text-[var(--accent-200)]"}`}
                        aria-hidden="true"
                      />
                      {!isCollapsed && <span className="truncate">{item.label}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Account controls */}
      <div className="border-t border-field-line p-2.5">
        <button
          type="button"
          onClick={() => {
            if (isCollapsed) setCollapsed(false);
            else setUserMenuOpen((v) => !v);
          }}
          aria-label={isCollapsed ? "Expand sidebar to open account menu" : "Account menu"}
          aria-expanded={!isCollapsed && userMenuOpen}
          className={`flex w-full items-center gap-2.5 rounded-sm px-2 py-1.5 text-left transition-colors hover:bg-field-hover ${isCollapsed ? "justify-center" : ""}`}
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-sm border border-field-line bg-field-inset font-mono text-[10px] font-semibold text-[var(--paper-50)]">
            {userName.slice(0, 2).toUpperCase()}
          </span>
          {!isCollapsed && (
            <>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12.5px] font-semibold text-[var(--paper-50)]">
                  {userName}
                </span>
                <span className="block truncate font-mono text-[9.5px] text-[var(--accent-200)]">
                  {userRoleLabel}
                </span>
              </span>
              <ChevronDown size={14} className="shrink-0 text-[var(--accent-200)]" aria-hidden="true" />
            </>
          )}
        </button>
        {userMenuOpen && !isCollapsed && (
          <div className="mt-1 overflow-hidden rounded-sm border border-border bg-surface py-1 text-text-primary">
            <Link href="/admin/settings" className="flex items-center gap-2 px-2.5 py-1.5 text-[12.5px] text-text-secondary hover:bg-tint-25">
              <Settings size={13} aria-hidden="true" /> Account settings
            </Link>
            <Link href="/help" className="flex items-center gap-2 px-2.5 py-1.5 text-[12.5px] text-text-secondary hover:bg-tint-25">
              <HelpCircle size={13} aria-hidden="true" /> Help and support
            </Link>
            <SignOutButton className="mt-1 flex w-full items-center gap-2 border-t border-border px-2.5 pb-1 pt-2 text-left text-[12.5px] text-text-secondary hover:bg-tint-25">
              <LogOut size={14} aria-hidden="true" /> Sign out
            </SignOutButton>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <a href="#admin-main" className="skip-link">
        Skip to main content
      </a>

      {/* Desktop sidebar */}
      <aside
        className="admin-sidebar fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-field-line bg-field text-[var(--paper-50)] transition-[width] duration-150 lg:flex"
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
            aria-label="Navigation menu"
            className="admin-sidebar drawer-in absolute inset-y-0 left-0 w-[min(280px,85vw)] border-r border-field-line bg-field text-[var(--paper-50)] shadow-xl outline-none"
          >
            {sidebar(false)}
          </aside>
        </div>
      )}

      <div className={`transition-[padding] duration-150 ${collapsed ? "lg:pl-[72px]" : "lg:pl-[248px]"}`}>
          {/* Top bar */}
          <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border-strong bg-surface/95 px-4 backdrop-blur-sm sm:px-6">
            <Tooltip label="Open navigation menu" side="bottom-start">
              <button
                type="button"
                className="inline-flex h-11 w-11 items-center justify-center rounded-sm text-text-secondary hover:bg-tint-25 lg:hidden"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation menu"
                aria-expanded={mobileOpen}
                aria-controls="admin-mobile-nav"
              >
                <Menu size={18} aria-hidden="true" />
              </button>
            </Tooltip>
            <Tooltip label={collapsed ? "Expand sidebar" : "Collapse sidebar"} side="bottom-start">
              <button
                type="button"
                className="hidden h-8 w-8 items-center justify-center rounded-sm border border-transparent text-text-muted hover:border-border hover:bg-tint-25 hover:text-text-primary lg:inline-flex"
                onClick={() => setCollapsed((v) => !v)}
                aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              >
                <ChevronsLeft size={17} aria-hidden="true" className={`transition-transform ${collapsed ? "rotate-180" : ""}`} />
              </button>
            </Tooltip>

            <p className="min-w-0 truncate text-[14px] font-semibold text-text-primary md:hidden">
              {nav.flatMap((g) => g.items).find((i) => pathname === i.href || pathname.startsWith(i.href + "/"))?.label ?? "Workspace"}
            </p>
            <nav className="hidden min-w-0 items-center gap-1.5 text-[12.5px] text-text-muted md:flex" aria-label="Breadcrumb">
              <span className="truncate">{workspace}</span>
              <ChevronRight size={13} className="shrink-0" aria-hidden="true" />
              <span className="truncate font-medium text-text-primary">
                {nav.flatMap((g) => g.items).find((i) => pathname === i.href || pathname.startsWith(i.href + "/"))?.label ?? "Workspace"}
              </span>
            </nav>

            <div className="ml-auto flex items-center gap-2">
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
                  placeholder="Search tracking number or title"
                  aria-label="Search complaints"
                  className="h-9 w-[230px] rounded-sm border border-border-strong bg-surface pl-8 pr-3 text-[12.5px] placeholder:text-text-faint focus:border-accent-600 focus:outline-none focus:ring-[3px] focus:ring-[var(--accent-500)]/18 xl:w-[270px]"
                />
              </form>
              <Tooltip
                label={
                  unreadNotifications > 0
                    ? `Notifications, ${unreadNotifications} unread`
                    : "Notifications"
                }
                side="bottom-end"
              >
              <Link
                href="/admin/notifications"
                className="relative inline-flex h-11 w-11 items-center justify-center rounded-sm border border-border text-text-secondary transition-colors hover:border-border-strong hover:bg-tint-25 sm:h-9 sm:w-9"
                aria-label={
                  unreadNotifications > 0
                    ? `Notifications, ${unreadNotifications} unread`
                    : "Notifications"
                }
              >
                <Bell size={16} aria-hidden="true" />
                {unreadNotifications > 0 && (
                  <span
                    className="absolute right-0.5 top-0.5 min-w-4 rounded-sm bg-[var(--stamp-600)] px-1 text-center font-mono text-[9.5px] font-semibold leading-4 text-[var(--paper-25)]"
                    aria-hidden="true"
                  >
                    {unreadNotifications > 9 ? "9+" : unreadNotifications}
                  </span>
                )}
              </Link>
              </Tooltip>
              <div className="ml-1 hidden items-center gap-2 border-l border-border pl-3 sm:flex">
                <span className="flex h-7 w-7 items-center justify-center rounded-sm border border-border-strong bg-tint-25 font-mono text-[10px] font-semibold text-accent-700">
                  {userName.slice(0, 2).toUpperCase()}
                </span>
                <div className="leading-tight">
                  <p className="max-w-[150px] truncate text-[12.5px] font-medium text-text-primary">
                    {userName}
                  </p>
                  <p className="text-[10.5px] text-text-muted">{userRoleLabel}</p>
                </div>
              </div>
            </div>
          </header>

          <main id="admin-main" className="px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
          <RouteFocus targetId="admin-main" />
            {children}
          </main>
      </div>
    </div>
  );
}