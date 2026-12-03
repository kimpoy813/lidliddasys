"use client";

import { useId, useMemo, useState } from "react";
import Link from "next/link";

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
        <label htmlFor={inputId} className="sr-only">
          Search services
        </label>
        <input
          id={inputId}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-describedby={hintId}
          placeholder="Search services: drainage, tracking, walk-in"
          autoComplete="off"
          className="h-11 w-full border border-border-strong bg-surface px-3 text-[15px] text-text-primary placeholder:text-text-muted focus:border-brand-navy focus:outline-none focus:ring-1 focus:ring-brand-navy"
        />
        <p id={hintId} className="mt-2 text-[13px] text-text-muted">
          {query.trim()
            ? `${results.length} of ${services.length} services match “${query.trim()}”.`
            : "Search by service or by concern, such as drainage, lighting, or tracking."}
        </p>
      </form>

      <p className="sr-only" role="status" aria-live="polite">
        {results.length} {results.length === 1 ? "service" : "services"} found.
      </p>

      {results.length === 0 ? (
        <div className="mt-6 border-l-2 border-brand-gold bg-accent-weak px-5 py-4">
          <p className="text-[15px] font-semibold text-brand-navy">
            No service matches “{query}”.
          </p>
          <p className="mt-1 text-[14px] text-text-secondary">
            Try a broader term, or read the{" "}
            <Link
              href="/how-to-file#categories"
              className="font-medium text-brand-blue underline decoration-1 underline-offset-2"
            >
              complaint categories
            </Link>{" "}
            and the{" "}
            <Link
              href="/help"
              className="font-medium text-brand-blue underline decoration-1 underline-offset-2"
            >
              help page
            </Link>
            .
          </p>
        </div>
      ) : (
        <ul className="mt-6 border-t border-border">
          {results.map((service) => (
            <li key={service.title} className="border-b border-border">
              <Link
                href={service.href}
                className="group grid gap-x-8 gap-y-1 py-4 sm:grid-cols-[1fr_auto] sm:items-baseline"
              >
                <span className="min-w-0">
                  <span className="flex flex-wrap items-baseline gap-x-3">
                    <span className="text-[15px] font-semibold text-brand-navy underline decoration-1 decoration-transparent underline-offset-4 group-hover:decoration-brand-gold">
                      {service.title}
                    </span>
                    <span className="text-[10.5px] font-semibold uppercase tracking-[0.09em] text-text-muted">
                      {service.group}
                    </span>
                  </span>
                  <span className="mt-1 block text-[13px] leading-relaxed text-text-secondary">
                    {service.description}
                  </span>
                </span>
                <span className="hidden text-[13px] font-medium text-brand-blue group-hover:underline group-hover:decoration-1 group-hover:underline-offset-2 sm:block">
                  {service.action}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
