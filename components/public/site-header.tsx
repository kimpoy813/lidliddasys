"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X, Search } from "lucide-react";
import { BrandLockup } from "@/components/brand/lockup";

const navItems = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/how-to-file", label: "How to File" },
  { href: "/track", label: "Track Complaint" },
  { href: "/help", label: "Help and Support" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="bg-surface">
      {/* Institutional identification strip */}
      <div className="bg-brand-navy text-white">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 h-8 flex items-center justify-between text-[11.5px]">
          <span className="text-white/80">
            Municipality of Lidlidda, Ilocos Sur
          </span>
          <span className="hidden sm:inline text-white/60">
            Under the supervision of the DILG Municipal Office
          </span>
        </div>
      </div>
      <div className="h-[3px] bg-brand-gold" aria-hidden="true" />

      <div className="border-b border-border">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <div className="flex h-[72px] items-center justify-between gap-6">
            <Link href="/" className="shrink-0" aria-label="BaraAction home">
              <BrandLockup size="md" showMunicipality />
            </Link>

            <nav className="hidden lg:flex items-center gap-1" aria-label="Primary navigation">
              {navItems.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`px-3 py-2 text-[13.5px] rounded-md transition-colors duration-150 ${
                      active
                        ? "text-brand-blue font-semibold bg-surface-muted"
                        : "text-text-secondary hover:text-text-primary hover:bg-[#F5F6F8]"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="hidden lg:flex items-center gap-2">
              <Link
                href="/track"
                className="inline-flex items-center gap-1.5 h-9 px-3 text-[13px] text-text-secondary border border-border rounded-md hover:bg-[#F8F9FB] transition-colors"
              >
                <Search size={15} aria-hidden="true" />
                Track
              </Link>
              <Link
                href="/sign-in"
                className="inline-flex items-center h-9 px-4 text-[13px] font-medium text-white bg-primary rounded-md hover:bg-primary-hover transition-colors"
              >
                Sign In
              </Link>
            </div>

            <button
              type="button"
              className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-md border border-border text-text-secondary"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-label={open ? "Close navigation menu" : "Open navigation menu"}
            >
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </div>

      {open && (
        <nav
          className="lg:hidden border-b border-border bg-surface px-4 py-3 space-y-1"
          aria-label="Mobile navigation"
        >
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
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
            onClick={() => setOpen(false)}
            className="block px-3 py-2.5 mt-2 rounded-md text-[14px] font-medium text-white bg-primary text-center"
          >
            Sign In
          </Link>
        </nav>
      )}
    </header>
  );
}