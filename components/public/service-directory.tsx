"use client";

import { useId, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Search } from "lucide-react";

export interface ServiceItem {
  title: string;
  description: string;
  href: string;
  action: string;
  keywords: string;
  group: "Filing" | "Monitoring" | "Guidance";
}

const services: ServiceItem[] = [
  {
    title: "File a complaint online",
    description:
      "Sign in to the resident portal and submit a complaint with supporting details and evidence.",
    href: "/sign-in",
    action: "Sign in to file",
    keywords: "submit report online resident portal complaint evidence",
    group: "Filing",
  },
  {
    title: "Track an existing complaint",
    description:
      "Enter your BA-YYYY-NNNN tracking number to view the status and the actions taken so far.",
    href: "/track",
    action: "Open the tracker",
    keywords: "track status reference number follow up progress BA",
    group: "Monitoring",
  },
  {
    title: "File at your barangay hall",
    description:
      "Walk-in complaints are accepted during office hours. Bring a valid ID and the details of the incident.",
    href: "/how-to-file#walk-in",
    action: "Read walk-in procedure",
    keywords: "walk in barangay hall in person assistance counter",
    group: "Filing",
  },
  {
    title: "Complaint categories",
    description:
      "See the ten categories used by the municipality, from drainage and lighting to public safety.",
    href: "/how-to-file#categories",
    action: "View categories",
    keywords: "category type drainage waste lighting water safety noise sanitation",
    group: "Guidance",
  },
  {
    title: "What happens after filing",
    description:
      "Follow the four stages: validation, assignment, action, and resolution, and know what to expect.",
    href: "/how-to-file#after-filing",
    action: "See the process",
    keywords: "process timeline validation assignment resolution next steps",
    group: "Guidance",
  },
  {
    title: "Help and support",
    description:
      "Find answers on accounts, tracking numbers, confidentiality, and contacting your barangay office.",
    href: "/help",
    action: "Get help",
    keywords: "help FAQ support contact problem account password lost number",
    group: "Guidance",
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
            : "Search by service or by concern, such as drainage, lighting, or tracking."}
        </p>
      </form>

      {results.length === 0 ? (
        <div className="mt-5 rounded-lg border border-[var(--warning-200)] bg-warning-50 p-4">
          <p className="text-[13px] font-medium text-[var(--warning-700)]">
            No service matches &ldquo;{query}&rdquo;
          </p>
          <p className="mt-1 text-[13px] leading-relaxed text-[var(--warning-700)]/80">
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
                className="group flex h-full flex-col rounded-lg border border-border bg-surface p-4 shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:border-border-strong hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-[14px] font-semibold leading-snug text-text-primary group-hover:text-brand-blue">
                    {service.title}
                  </h3>
                  <ArrowUpRight
                    size={15}
                    className="mt-0.5 shrink-0 text-text-faint transition-colors group-hover:text-brand-blue"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-1.5 flex-1 text-[12.5px] leading-relaxed text-text-muted">
                  {service.description}
                </p>
                <span className="mt-3 inline-flex w-fit items-center rounded-md border border-border bg-[var(--gray-50)] px-1.5 py-0.5 text-[10.5px] font-medium uppercase tracking-[0.04em] text-text-muted">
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
