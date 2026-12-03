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
      <div className="border-b border-border bg-surface">
        <div className="mx-auto flex h-16 max-w-[900px] items-center px-5">
          <Link href="/" className="flex items-center gap-2.5">
            <MunicipalSeal size={34} />
            <span className="font-heading text-[18px] font-semibold text-brand-navy">
              BaraAction
            </span>
          </Link>
        </div>
      </div>

      <main className="mx-auto w-full max-w-[900px] flex-1 px-5 py-14">
        <p className="tnum text-[13px] font-bold uppercase tracking-[0.12em] text-brand-blue">
          Error 404
        </p>
        <h1 className="mt-3 max-w-[24ch] text-[32px] font-semibold leading-[1.1] tracking-[-0.018em] text-brand-navy">
          We could not find that page
        </h1>
        <p className="mt-3 max-w-xl text-[16px] leading-relaxed text-text-secondary">
          The link may be broken, or the page may have moved. Nothing has happened
          to your complaint records. Choose where you want to go below.
        </p>

        <div className="mt-8 grid gap-3 border-t-2 border-brand-navy pt-6 sm:grid-cols-2">
          <Link
            href="/track"
            className="group flex items-start gap-3 border border-border bg-surface px-5 py-4 hover:border-brand-navy hover:bg-surface-muted"
          >
            <Search
              size={20}
              className="mt-0.5 shrink-0 text-brand-navy"
              aria-hidden="true"
            />
            <span>
              <span className="block font-heading text-[16px] font-semibold text-brand-navy">
                Track a complaint
              </span>
              <span className="mt-0.5 block text-[14px] text-text-secondary">
                Look up a complaint using its BA-YYYY-NNNN number.
              </span>
            </span>
          </Link>
          <Link
            href="/help"
            className="group flex items-start gap-3 border border-border bg-surface px-5 py-4 hover:border-brand-navy hover:bg-surface-muted"
          >
            <LifeBuoy
              size={20}
              className="mt-0.5 shrink-0 text-brand-navy"
              aria-hidden="true"
            />
            <span>
              <span className="block font-heading text-[16px] font-semibold text-brand-navy">
                Get help
              </span>
              <span className="mt-0.5 block text-[14px] text-text-secondary">
                Find guidance or contact the Municipal Office.
              </span>
            </span>
          </Link>
        </div>

        <div className="mt-8">
          <h2 className="text-[13px] font-semibold uppercase tracking-[0.1em] text-text-secondary">
            All pages
          </h2>
          <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
            {routes.map((route) => (
              <li key={route.href}>
                <Link
                  href={route.href}
                  className="inline-flex min-h-9 items-center text-[15px] font-medium text-brand-blue underline underline-offset-4 hover:text-primary-hover"
                >
                  {route.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-10 border-t border-border pt-6">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2 bg-primary px-5 text-[15px] font-semibold text-white hover:bg-primary-hover"
          >
            <Home size={16} aria-hidden="true" />
            Go to the homepage
          </Link>
        </div>
      </main>
    </div>
  );
}
