"use client";

import { useId, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Search,
  FilePlus2,
  Radar,
  Building2,
  Tags,
  GitBranch,
  Scale,
  LifeBuoy,
  type LucideIcon,
} from "lucide-react";

export interface ServiceItem {
  title: string;
  description: string;
  href: string;
  action: string;
  keywords: string;
  group: "Filing" | "Monitoring" | "Guidance";
  icon: LucideIcon;
}

const services: ServiceItem[] = [
  {
    title: "File a complaint online",
    description:
      "Sign in and submit the details. Add evidence after filing or bring it to your barangay office.",
    href: "/sign-in",
    action: "Sign in to file",
    keywords: "submit report online resident portal complaint evidence",
    group: "Filing",
    icon: FilePlus2,
  },
  {
    title: "Track an existing complaint",
    description: "Enter your tracking number to see its status.",
    href: "/track",
    action: "Open the tracker",
    keywords: "track status reference number follow up progress BA",
    group: "Monitoring",
    icon: Radar,
  },
  {
    title: "File at your barangay hall",
    description: "Accepted at the hall during office hours. Bring an ID.",
    href: "/how-to-file#walk-in",
    action: "Read walk-in procedure",
    keywords: "walk in barangay hall in person assistance counter",
    group: "Filing",
    icon: Building2,
  },
  {
    title: "Complaint categories",
    description: "The ten categories the municipality uses.",
    href: "/how-to-file#categories",
    action: "View categories",
    keywords: "category type drainage waste lighting water safety noise sanitation",
    group: "Guidance",
    icon: Tags,
  },
  {
    title: "What happens after filing",
    description: "The four stages, and what each one means.",
    href: "/how-to-file#after-filing",
    action: "See the process",
    keywords: "process timeline validation assignment resolution next steps",
    group: "Guidance",
    icon: GitBranch,
  },
  {
    title: "Ordinances and penalties",
    description: "What your barangay requires, and what a violation carries.",
    href: "/ordinances",
    action: "Open the directory",
    keywords: "ordinance penalty fine sanction law barangay municipal violation",
    group: "Guidance",
    icon: Scale,
  },
  {
    title: "Help and support",
    description: "Accounts, tracking numbers, confidentiality, and who to call.",
    href: "/help",
    action: "Get help",
    keywords: "help FAQ support contact problem account password lost number",
    group: "Guidance",
    icon: LifeBuoy,
  },
];

/**
 * The service directory.
 *
 * Ledger draws this as an index: a framed search that filters a numbered list,
 * and each row is a ruled line — number, name, one-line description, and the
 * affordance. A grid of icon cards is the SaaS reflex; a directory is what a
 * municipal office publishes.
 */
export function ServiceDirectory() {
  const [query, setQuery] = useState("");
  const inputId = useId();
  const hintId = useId();

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return services;
    return services.filter((s) =>
      `${s.title} ${s.description} ${s.keywords} ${s.group}`
        .toLowerCase()
        .includes(q)
    );
  }, [query]);

  return (
    <div className="mt-8">
      <form role="search" onSubmit={(e) => e.preventDefault()}>
        <div className="relative border border-border-strong bg-surface focus-within:border-accent-600 focus-within:ring-[3px] focus-within:ring-[var(--accent-500)]/18">
          <Search
            size={17}
            strokeWidth={1.75}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted"
            aria-hidden="true"
          />
          <input
            id={inputId}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-describedby={hintId}
            placeholder="Search services: drainage, tracking, walk-in"
            autoComplete="off"
            className="h-12 w-full bg-transparent pl-11 pr-3 text-[15px] text-text-primary outline-none placeholder:text-text-faint"
          />
          <label htmlFor={inputId} className="sr-only">
            Search services
          </label>
        </div>
        <p
          id={hintId}
          className="mt-2 font-mono text-[11px] tracking-[0.01em] text-text-muted"
          aria-live="polite"
        >
          {query.trim()
            ? `${results.length} of ${services.length} services match “${query.trim()}”`
            : "Search by service or concern: drainage, lighting, tracking"}
        </p>
      </form>

      {results.length === 0 ? (
        <div className="mt-6 border border-[var(--warning-200)] bg-[var(--warning-50)] p-4">
          <p className="text-[13.5px] font-semibold text-[var(--warning-700)]">
            No service matches “{query}”
          </p>
          <p className="mt-1 text-[13.5px] leading-relaxed text-[var(--warning-700)]">
            Try a broader term, or read the{" "}
            <Link
              href="/how-to-file#categories"
              className="font-medium underline underline-offset-2"
            >
              complaint categories
            </Link>{" "}
            and the{" "}
            <Link href="/help" className="font-medium underline underline-offset-2">
              help page
            </Link>
            .
          </p>
        </div>
      ) : (
        <ol className="mt-6 border border-border bg-surface">
          {results.map((service, i) => (
            <li key={service.title} className={i > 0 ? "border-t border-border" : ""}>
              <Link
                href={service.href}
                className="group grid grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-1 px-4 py-3.5 transition-colors hover:bg-tint-25 sm:px-5"
              >
                <span className="docket-no" aria-hidden="true">
                  {String(services.indexOf(service) + 1).padStart(2, "0")}
                </span>
                <span className="min-w-0">
                  <span className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                    <span className="text-[14.5px] font-semibold text-text-primary group-hover:text-accent-700">
                      {service.title}
                    </span>
                    <span className="font-mono text-[10px] tracking-[0.04em] text-text-muted">
                      {service.group}
                    </span>
                  </span>
                  <span className="mt-0.5 block text-[13.5px] leading-relaxed text-text-secondary">
                    {service.description}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-1.5 text-[12.5px] font-semibold text-accent-700">
                  <span className="hidden sm:inline">{service.action}</span>
                  <ArrowUpRight
                    size={15}
                    strokeWidth={1.75}
                    className="shrink-0 text-text-muted transition-colors group-hover:text-accent-700"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
