import Link from "next/link";
import { Search, Home, LifeBuoy } from "lucide-react";
import { MunicipalSeal } from "@/components/brand/seal";

export const metadata = { title: "Page not found | BaraAction" };

const routes = [
  { href: "/", label: "Home" },
  { href: "/how-to-file", label: "How to file a complaint" },
  { href: "/track", label: "Track a complaint" },
  { href: "/help", label: "Help and support" },
  { href: "/privacy", label: "Privacy notice" },
];

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center px-5 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <MunicipalSeal size={32} />
            <span className="flex flex-col leading-none">
              <span className="font-heading text-[15px] font-semibold tracking-[-0.02em] text-text-primary">
                BaraAction
              </span>
              <span className="mt-1 text-[10px] font-medium uppercase tracking-[0.06em] text-text-muted">
                Municipality of Lidlidda
              </span>
            </span>
          </Link>
        </div>
      </header>

      <main className="relative mx-auto w-full max-w-[1200px] flex-1 px-5 py-16 sm:px-8 lg:py-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[240px] bg-[radial-gradient(50%_100%_at_30%_0%,var(--accent-50)_0%,transparent_70%)]"
        />
        <div className="relative max-w-3xl">
          <p className="tnum section-mark">Error 404</p>
          <h1 className="mt-4 max-w-[20ch] text-[36px] font-semibold leading-[1.06] tracking-[-0.03em] text-text-primary sm:text-[46px]">
            We could not find that page
          </h1>
          <p className="mt-4 max-w-[56ch] text-[15.5px] leading-[1.65] text-text-secondary">
            The link may be broken, or the page may have moved. Nothing has
            happened to your complaint records. Choose where you want to go
            below.
          </p>

          <div className="mt-9 grid gap-3 sm:grid-cols-2">
            <Link
              href="/track"
              className="group flex items-start gap-3 rounded-lg border border-border bg-surface p-4 shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:border-border-strong hover:shadow-md"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-accent-50">
                <Search
                  size={15}
                  className="text-accent-700"
                  aria-hidden="true"
                />
              </span>
              <span>
                <span className="block text-[14px] font-semibold text-text-primary group-hover:text-brand-blue">
                  Track a complaint
                </span>
                <span className="mt-0.5 block text-[12.5px] leading-relaxed text-text-muted">
                  Look up a complaint using its BA-YYYY-NNNN number.
                </span>
              </span>
            </Link>
            <Link
              href="/help"
              className="group flex items-start gap-3 rounded-lg border border-border bg-surface p-4 shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:border-border-strong hover:shadow-md"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-accent-50">
                <LifeBuoy
                  size={15}
                  className="text-accent-700"
                  aria-hidden="true"
                />
              </span>
              <span>
                <span className="block text-[14px] font-semibold text-text-primary group-hover:text-brand-blue">
                  Get help
                </span>
                <span className="mt-0.5 block text-[12.5px] leading-relaxed text-text-muted">
                  Find guidance or contact the Municipal Office.
                </span>
              </span>
            </Link>
          </div>

          <div className="mt-10 border-t border-border pt-5">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted">
              All pages
            </h2>
            <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
              {routes.map((route) => (
                <li key={route.href}>
                  <Link
                    href={route.href}
                    className="text-[13px] font-medium text-text-secondary transition-colors hover:text-brand-blue"
                  >
                    {route.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-8">
            <Link
              href="/"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-[13.5px] font-medium text-white shadow-sm transition-colors hover:bg-primary-hover"
            >
              <Home size={15} aria-hidden="true" />
              Go to the homepage
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
