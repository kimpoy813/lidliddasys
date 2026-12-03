"use client";

import { useId, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";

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
      <form role="search" onSubmit={(e) => e.preventDefault()} className="max-w-xl">
        <label
          htmlFor={inputId}
          className="block font-heading text-[15px] font-bold text-brand-navy"
        >
          Search services
        </label>
        <div className="relative mt-2">
          <Search
            size={18}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted"
            aria-hidden="true"
          />
          <input
            id={inputId}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-describedby={hintId}
            placeholder="Try: track, drainage, walk-in"
            autoComplete="off"
            className="h-12 w-full border-2 border-border bg-surface pl-11 pr-4 text-[16px] text-text-primary placeholder:text-text-muted focus:border-brand-navy focus:outline-none focus:ring-2 focus:ring-focus-ring/40"
          />
        </div>
        <p id={hintId} className="mt-2 text-[14px] text-text-secondary">
          Search by service or by concern, such as drainage, lighting, or
          tracking.
        </p>
      </form>

      <p className="sr-only" role="status" aria-live="polite">
        {results.length} {results.length === 1 ? "service" : "services"} found.
      </p>

      {results.length === 0 ? (
        <div className="mt-8 border-l-4 border-brand-gold bg-surface px-5 py-5">
          <p className="font-heading text-[17px] font-bold text-brand-navy">
            No service matches “{query}”.
          </p>
          <p className="mt-1 text-[15px] text-text-secondary">
            Try a broader term, or read the list of complaint categories and the
            help page.
          </p>
          <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
            <Link
              href="/how-to-file#categories"
              className="text-[15px] font-semibold text-brand-blue underline underline-offset-4"
            >
              Complaint categories
            </Link>
            <Link
              href="/help"
              className="text-[15px] font-semibold text-brand-blue underline underline-offset-4"
            >
              Help and support
            </Link>
          </div>
        </div>
      ) : (
        <ul className="mt-8 grid gap-x-10 gap-y-0 border-t-2 border-brand-navy sm:grid-cols-2">
          {results.map((service) => (
            <li key={service.title} className="border-b border-border">
              <Link
                href={service.href}
                className="group flex h-full flex-col py-5 transition-colors hover:bg-surface-muted/60"
              >
                <span className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.1em] text-text-muted">
                  {service.group}
                </span>
                <span className="mt-1.5 font-heading text-[19px] font-bold leading-snug text-brand-navy group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4">
                  {service.title}
                </span>
                <span className="mt-1.5 text-[15px] leading-relaxed text-text-secondary">
                  {service.description}
                </span>
                <span className="mt-3 inline-flex items-center gap-1.5 text-[15px] font-semibold text-brand-blue">
                  {service.action}
                  <ArrowRight
                    size={15}
                    className="transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
