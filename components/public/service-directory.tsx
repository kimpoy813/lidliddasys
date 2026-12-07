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
    description:
      "Enter your tracking number to see its status.",
    href: "/track",
    action: "Open the tracker",
    keywords: "track status reference number follow up progress BA",
    group: "Monitoring",
    icon: Radar,
  },
  {
    title: "File at your barangay hall",
    description:
      "Accepted at the hall during office hours. Bring an ID.",
    href: "/how-to-file#walk-in",
    action: "Read walk-in procedure",
    keywords: "walk in barangay hall in person assistance counter",
    group: "Filing",
    icon: Building2,
  },
  {
    title: "Complaint categories",
    description:
      "The ten categories the municipality uses.",
    href: "/how-to-file#categories",
    action: "View categories",
    keywords: "category type drainage waste lighting water safety noise sanitation",
    group: "Guidance",
    icon: Tags,
  },
  {
    title: "What happens after filing",
    description:
      "The four stages, and what each one means.",
    href: "/how-to-file#after-filing",
    action: "See the process",
    keywords: "process timeline validation assignment resolution next steps",
    group: "Guidance",
    icon: GitBranch,
  },
  {
    title: "Ordinances and penalties",
    description:
      "What your barangay requires, and what a violation carries.",
    href: "/ordinances",
    action: "Open the directory",
    keywords: "ordinance penalty fine sanction law barangay municipal violation",
    group: "Guidance",
    icon: Scale,
  },
  {
    title: "Help and support",
    description:
      "Accounts, tracking numbers, confidentiality, and who to call.",
    href: "/help",
    action: "Get help",
    keywords: "help FAQ support contact problem account password lost number",
    group: "Guidance",
    icon: LifeBuoy,
  },
];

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
    <div>
      <form role="search" onSubmit={(e) => e.preventDefault()}>
        <div className="relative">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-faint"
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
            className="h-10 w-full rounded-md border border-border-strong bg-surface pl-9 pr-3 text-[13px] text-text-primary shadow-xs transition-[color,box-shadow,border-color] placeholder:text-text-faint hover:border-[var(--gray-400)] focus:border-accent-500 focus:outline-none focus:ring-[3px] focus:ring-accent-500/15"
          />
          <label htmlFor={inputId} className="sr-only">
            Search services
          </label>
        </div>
        <p id={hintId} className="mt-1.5 text-[12.5px] text-text-muted" aria-live="polite">
          {query.trim()
            ? `${results.length} of ${services.length} services match "${query.trim()}"`
            : "Search by service or concern: drainage, lighting, tracking."}
        </p>
      </form>

      {results.length === 0 ? (
        <div className="mt-5 rounded-lg border border-[var(--warning-200)] bg-warning-50 p-4">
          <p className="text-[13px] font-medium text-[var(--warning-700)]">
            No service matches &ldquo;{query}&rdquo;
          </p>
          <p className="mt-1 text-[14px] leading-relaxed text-[var(--warning-700)]/80">
            Try a broader term, or read the{" "}
            <Link
              href="/how-to-file#categories"
              className="font-medium underline underline-offset-2"
            >
              complaint categories
            </Link>{" "}
            and the{" "}
            <Link
              href="/help"
              className="font-medium underline underline-offset-2"
            >
              help page
            </Link>
            .
          </p>
        </div>
      ) : (
        <ul className="mt-5 grid gap-3 sm:grid-cols-2">
          {results.map((service) => (
            <li key={service.title}>
              <Link
                href={service.href}
                className="group flex h-full flex-col rounded-lg border border-border bg-surface p-4 shadow-xs transition-[border-color,box-shadow] duration-150 hover:border-tint-300 hover:shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <span
                      className="mt-px flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-tint-100 text-accent-700 transition-colors duration-150 group-hover:bg-accent-50"
                      aria-hidden="true"
                    >
                      <service.icon size={14} strokeWidth={1.75} />
                    </span>
                    <h3 className="text-[14px] font-semibold leading-snug text-text-primary group-hover:text-brand-blue">
                      {service.title}
                    </h3>
                  </div>
                  <ArrowUpRight
                    size={15}
                    className="shrink-0 text-text-faint transition-colors group-hover:text-brand-blue"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-1.5 flex-1 text-[14px] leading-relaxed text-text-muted">
                  {service.description}
                </p>
                <span className="mt-3 inline-flex w-fit items-center rounded-md bg-tint-100 px-1.5 py-0.5 text-[11.5px] font-medium text-accent-700">
                  {service.group}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
