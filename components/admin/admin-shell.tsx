"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  LayoutDashboard,
  FileText,
  Building2,
  BarChart3,
  FileBarChart,
  Users,
  ScrollText,
  Bell,
  Settings,
  Search,
  ChevronDown,
  Menu,
  LogOut,
  UserCircle2,
  HelpCircle,
  ChevronsLeft,
  ChevronRight,
} from "lucide-react";
import { MunicipalSeal } from "@/components/brand/seal";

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
}: {
  children: ReactNode;
  role?: Role;
  workspace?: string;
  userName?: string;
  userRoleLabel?: string;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const nav = role === "super_admin" ? superAdminNav : barangayNav;

  const sidebar = (
    <div className="flex h-full flex-col border-r border-border bg-surface">
      {/* Seal + identity */}
      <div className="border-b border-border px-4 py-4">
        <Link
          href={role === "super_admin" ? "/admin/municipal" : "/admin/barangay"}
          className="flex items-center gap-2.5"
        >
          <MunicipalSeal size={36} />
          {!collapsed && (
            <div className="min-w-0 leading-tight">
              <div className="font-heading text-[17px] font-semibold text-brand-navy">
                BaraAction
              </div>
              <div className="mt-0.5 text-[10.5px] uppercase leading-[1.4] tracking-[0.07em] text-text-muted">
                Lidlidda, Ilocos Sur
              </div>
            </div>
          )}
        </Link>
      </div>

      {!collapsed && (
        <div className="border-b border-border px-4 py-3">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-text-muted">
            Workspace
          </p>
          <p className="mt-1 text-[12.5px] font-medium leading-snug text-text-primary">
            {workspace}
          </p>
          <p className="mt-0.5 text-[11px] text-text-secondary">{userRoleLabel}</p>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-2.5 py-4" aria-label="Administrative navigation">
        {nav.map((group) => (
          <div key={group.label}>
            {!collapsed && (
              <p className="mb-1 px-2 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-text-muted">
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
                      onClick={() => setMobileOpen(false)}
                      title={collapsed ? item.label : undefined}
                      className={`relative flex min-h-9 items-center gap-2.5 px-2 py-[7px] text-[13px] transition-colors duration-100 ${
                        active
                          ? "bg-surface-muted font-semibold text-brand-navy"
                          : "text-text-secondary hover:bg-surface-muted/70 hover:text-text-primary"
                      } ${collapsed ? "justify-center" : ""}`}
                    >
                      {active && (
                        <span
                          className="absolute bottom-1 left-0 top-1 w-[2px] bg-brand-navy"
                          aria-hidden="true"
                        />
                      )}
                      <item.icon
                        size={16}
                        strokeWidth={active ? 2 : 1.6}
                        className={`shrink-0 ${active ? "text-brand-navy" : "text-text-muted"}`}
                        aria-hidden="true"
                      />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Account controls */}
      <div className="border-t border-border p-2.5">
        <button
          type="button"
          onClick={() => setUserMenuOpen((v) => !v)}
          className={`flex w-full items-center gap-2.5 px-2 py-2 text-left transition-colors hover:bg-surface-muted ${collapsed ? "justify-center" : ""}`}
        >
          <UserCircle2 size={24} className="shrink-0 text-text-muted" strokeWidth={1.5} aria-hidden="true" />
          {!collapsed && (
            <>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-medium text-text-primary">
                  {userName}
                </span>
                <span className="block truncate text-[11px] text-text-muted">
                  {userRoleLabel}
                </span>
              </span>
              <ChevronDown size={14} className="shrink-0 text-text-muted" aria-hidden="true" />
            </>
          )}
        </button>
        {userMenuOpen && !collapsed && (
          <div className="mt-1 border border-border bg-surface py-1">
            <Link href="/admin/settings" className="flex items-center gap-2 px-3 py-2 text-[13px] text-text-secondary hover:bg-surface-muted hover:text-text-primary">
              <Settings size={14} aria-hidden="true" /> Account settings
            </Link>
            <Link href="/help" className="flex items-center gap-2 px-3 py-2 text-[13px] text-text-secondary hover:bg-surface-muted hover:text-text-primary">
              <HelpCircle size={14} aria-hidden="true" /> Help and support
            </Link>
            <Link href="/sign-in" className="mt-1 flex items-center gap-2 border-t border-border px-3 pb-1 pt-2.5 text-[13px] text-text-secondary hover:bg-surface-muted hover:text-text-primary">
              <LogOut size={14} aria-hidden="true" /> Sign out
            </Link>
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
        className="fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-border bg-surface transition-[width] duration-150 lg:flex"
        style={{ width: collapsed ? 72 : "var(--sidebar-width)" }}
      >
        {sidebar}
      </aside>

      {/* Mobile sidebar */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-black/45"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="absolute inset-y-0 left-0 w-[252px] border-r border-border bg-surface">
            {sidebar}
          </aside>
        </div>
      )}

      <div className={`transition-[padding] duration-150 ${collapsed ? "lg:pl-[72px]" : "lg:pl-[248px]"}`}>
          {/* Top bar */}
          <header className="sticky top-0 z-30 flex h-[60px] items-center gap-3 border-b border-border bg-surface px-4 sm:px-6">
            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center border border-border text-text-secondary lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={18} />
            </button>
            <button
              type="button"
              className="hidden h-9 w-9 items-center justify-center text-text-muted hover:bg-surface-muted hover:text-text-secondary lg:inline-flex"
              onClick={() => setCollapsed((v) => !v)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              <ChevronsLeft size={17} className={`transition-transform ${collapsed ? "rotate-180" : ""}`} />
            </button>

            <nav className="hidden min-w-0 items-center gap-1.5 text-[12.5px] text-text-muted md:flex" aria-label="Breadcrumb">
              <span className="truncate">{workspace}</span>
              <ChevronRight size={13} className="shrink-0" aria-hidden="true" />
              <span className="truncate font-medium text-text-primary">
                {nav.flatMap((g) => g.items).find((i) => pathname === i.href || pathname.startsWith(i.href + "/"))?.label ?? "Workspace"}
              </span>
            </nav>

            <div className="ml-auto flex items-center gap-2">
              <div className="hidden md:block relative">
                <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted" aria-hidden="true" />
                <input
                  type="search"
                  placeholder="Search tracking number or title"
                  aria-label="Search complaints"
                  className="h-9 w-[230px] border border-border bg-surface-muted pl-8 pr-3 text-[12.5px] text-text-primary placeholder:text-text-muted focus:border-brand-navy focus:bg-surface focus:outline-none focus:ring-1 focus:ring-brand-navy xl:w-[270px]"
                />
              </div>
              <Link
                href="/admin/notifications"
                className="relative inline-flex h-9 w-9 items-center justify-center border border-border text-text-secondary hover:bg-surface-muted"
                aria-label="Notifications"
              >
                <Bell size={16} aria-hidden="true" />
                <span
                  className="absolute right-1.5 top-1.5 h-1.5 w-1.5 bg-brand-red"
                  aria-hidden="true"
                />
              </Link>
              <div className="ml-1 hidden items-center gap-2 border-l border-border pl-3 sm:flex">
                <div className="leading-tight">
                  <p className="max-w-[150px] truncate text-[12.5px] font-medium text-text-primary">
                    {userName}
                  </p>
                  <p className="text-[10.5px] uppercase tracking-[0.05em] text-text-muted">
                    {userRoleLabel}
                  </p>
                </div>
              </div>
            </div>
          </header>

          <main id="admin-main" className="px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
            {children}
          </main>
      </div>
    </div>
  );
}