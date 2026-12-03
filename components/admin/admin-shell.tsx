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
    <div className="flex h-full flex-col bg-brand-navy text-white">
      {/* Seal + identity */}
      <div className="px-4 pt-5 pb-4 border-b border-white/10">
        <Link href={role === "super_admin" ? "/admin/municipal" : "/admin/barangay"} className="flex items-center gap-3">
          <MunicipalSeal size={40} />
          {!collapsed && (
            <div className="leading-tight min-w-0">
              <div className="font-heading text-[18px] font-bold">BaraAction</div>
              <div className="text-[10.5px] text-white/55 truncate">
                Community Complaint Handling System
              </div>
            </div>
          )}
        </Link>
      </div>

      {!collapsed && (
        <div className="px-4 py-3.5 border-b border-white/10">
          <p className="text-[10px] font-semibold uppercase tracking-[0.09em] text-white/40">
            Current workspace
          </p>
          <p className="mt-1 text-[13px] font-medium leading-snug">{workspace}</p>
          <p className="mt-0.5 text-[11.5px] text-brand-gold/90">{userRoleLabel}</p>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Administrative navigation">
        {nav.map((group) => (
          <div key={group.label}>
            {!collapsed && (
              <p className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.09em] text-white/35">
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
                      className={`relative flex min-h-10 items-center gap-2.5 rounded-sm px-2.5 py-2 text-[14px] transition-colors duration-150 ${
                        active
                          ? "bg-nav-selected text-white font-medium"
                          : "text-white/70 hover:bg-white/[0.06] hover:text-white"
                      } ${collapsed ? "justify-center" : ""}`}
                    >
                      {active && (
                        <span
                          className="absolute bottom-1.5 left-0 top-1.5 w-[3px] bg-brand-gold"
                          aria-hidden="true"
                        />
                      )}
                      <item.icon size={17} strokeWidth={1.75} className="shrink-0" aria-hidden="true" />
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
      <div className="border-t border-white/10 p-3">
        <button
          type="button"
          onClick={() => setUserMenuOpen((v) => !v)}
          className={`w-full flex items-center gap-2.5 rounded-sm px-2 py-2 text-left hover:bg-white/[0.06] transition-colors ${collapsed ? "justify-center" : ""}`}
        >
          <UserCircle2 size={26} className="text-white/70 shrink-0" strokeWidth={1.5} aria-hidden="true" />
          {!collapsed && (
            <>
              <span className="min-w-0 flex-1">
                <span className="block text-[13.5px] font-medium truncate">{userName}</span>
                <span className="block text-[11px] text-white/45 truncate">{userRoleLabel}</span>
              </span>
              <ChevronDown size={15} className="text-white/45 shrink-0" aria-hidden="true" />
            </>
          )}
        </button>
        {userMenuOpen && !collapsed && (
          <div className="mt-1.5 rounded-sm border border-white/10 bg-[#16205C] py-1">
            <Link href="/admin/settings" className="flex items-center gap-2 px-3 py-2 text-[13.5px] text-white/75 hover:bg-white/[0.06]">
              <Settings size={14} aria-hidden="true" /> Account settings
            </Link>
            <Link href="/help" className="flex items-center gap-2 px-3 py-2 text-[13.5px] text-white/75 hover:bg-white/[0.06]">
              <HelpCircle size={14} aria-hidden="true" /> Help and support
            </Link>
            <Link href="/sign-in" className="flex items-center gap-2 px-3 py-2 text-[13.5px] text-white/75 hover:bg-white/[0.06] border-t border-white/10 mt-1 pt-2">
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
        className="hidden lg:flex fixed inset-y-0 left-0 z-40 flex-col border-r border-white/10 transition-[width] duration-150"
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
          <aside className="absolute inset-y-0 left-0 w-[248px] shadow-md">{sidebar}</aside>
        </div>
      )}

      <div className={`transition-[padding] duration-150 ${collapsed ? "lg:pl-[72px]" : "lg:pl-[248px]"}`}>
          {/* Top bar */}
          <header className="sticky top-0 z-30 h-16 bg-surface border-b border-border flex items-center gap-3 px-4 sm:px-6">
            <button
              type="button"
              className="lg:hidden inline-flex h-11 w-11 items-center justify-center rounded-sm border border-border text-text-secondary"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={18} />
            </button>
            <button
              type="button"
              className="hidden lg:inline-flex h-9 w-9 items-center justify-center rounded-sm text-text-muted hover:bg-[#F0F2F5] hover:text-text-secondary"
              onClick={() => setCollapsed((v) => !v)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              <ChevronsLeft size={17} className={`transition-transform ${collapsed ? "rotate-180" : ""}`} />
            </button>

            <nav className="hidden md:flex items-center gap-1.5 text-[13.5px] text-text-muted min-w-0" aria-label="Breadcrumb">
              <span className="truncate">{workspace}</span>
              <ChevronRight size={13} className="shrink-0" aria-hidden="true" />
              <span className="text-text-secondary font-medium truncate">
                {nav.flatMap((g) => g.items).find((i) => pathname === i.href || pathname.startsWith(i.href + "/"))?.label ?? "Workspace"}
              </span>
            </nav>

            <div className="ml-auto flex items-center gap-2">
              <div className="hidden md:block relative">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" aria-hidden="true" />
                <input
                  type="search"
                  placeholder="Search tracking number or title"
                  aria-label="Search complaints"
                  className="h-9 w-[240px] xl:w-[280px] rounded-sm border border-border bg-[#F8F9FB] pl-9 pr-3 text-[13px] placeholder:text-text-muted focus:bg-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-focus-ring/30"
                />
              </div>
              <Link
                href="/admin/notifications"
                className="relative inline-flex h-11 w-11 items-center justify-center rounded-sm border border-border text-text-secondary hover:bg-[#F8F9FB]"
                aria-label="Notifications"
              >
                <Bell size={17} aria-hidden="true" />
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-brand-red" aria-hidden="true" />
              </Link>
              <div className="hidden sm:flex items-center gap-2 pl-2 ml-1 border-l border-border">
                <UserCircle2 size={26} className="text-text-muted" strokeWidth={1.5} aria-hidden="true" />
                <div className="leading-tight">
                  <p className="text-[13.5px] font-medium text-text-primary max-w-[140px] truncate">
                    {userName}
                  </p>
                  <p className="text-[11px] text-text-muted">{userRoleLabel}</p>
                </div>
              </div>
            </div>
          </header>

          <main id="admin-main" className="p-4 sm:p-6 lg:p-8">
            {children}
          </main>
      </div>
    </div>
  );
}