"use client";

import { useId, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Search } from "lucide-react";
import { BrandGraphicIcon, type BrandGraphicIconName } from "@/components/brand/artwork";
import { LocalizedText, useTranslation } from "@/components/i18n/language-provider";


export interface ServiceItem {
  title: string;
  description: string;
  href: string;
  action: string;
  keywords: string;
  group: "Filing" | "Monitoring" | "Guidance";
  icon: BrandGraphicIconName;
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
    icon: "file-complaint",
  },
  {
    title: "Track an existing complaint",
    description:
      "Enter a tracking number for a limited public summary. New complaints have public tracking enabled by default; older records retain their existing setting.",
    href: "/track",
    action: "Open the tracker",
    keywords: "track status reference number follow up progress BA",
    group: "Monitoring",
    icon: "track-complaint",
  },
  {
    title: "File at your barangay hall",
    description:
      "A barangay administrator can record a walk-in complaint and provide an acknowledgment.",
    href: "/how-to-file#walk-in",
    action: "Read walk-in procedure",
    keywords: "walk in barangay hall in person assistance counter",
    group: "Filing",
    icon: "case-records",
  },
  {
    title: "Complaint categories",
    description: "Browse the categories used when a complaint is filed.",
    href: "/how-to-file#categories",
    action: "View categories",
    keywords: "category type drainage waste lighting water safety noise sanitation",
    group: "Guidance",
    icon: "verification",
  },
  {
    title: "What happens after filing",
    description:
      "Read about the status stages and the information shown in tracking.",
    href: "/how-to-file#after-filing",
    action: "See the process",
    keywords: "process timeline validation assignment resolution next steps",
    group: "Guidance",
    icon: "hearings",
  },
  {
    title: "Ordinances and penalties",
    description: "Check municipal and barangay ordinance information.",
    href: "/ordinances",
    action: "Open the directory",
    keywords: "ordinance penalty fine sanction law barangay municipal violation",
    group: "Guidance",
    icon: "ordinances",
  },
];

export function ServiceDirectory() {
  const t = useTranslation();
  const [query, setQuery] = useState("");
  const inputId = useId();
  const hintId = useId();

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return services;
    return services.filter((service) =>
      `${t(service.title)} ${t(service.description)} ${service.keywords} ${t(service.group)}`
        .toLowerCase()
        .includes(q)
    );
  }, [query, t]);

  return (
    <div>
      <form role="search" onSubmit={(event) => event.preventDefault()}>
        <div className="relative">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-faint"
            aria-hidden="true"
          />
          <label htmlFor={inputId} className="sr-only">
            <LocalizedText>Search services
          </LocalizedText></label>
          <input
            id={inputId}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-describedby={hintId}
            placeholder={t("Search services: drainage, tracking, walk-in")}
            autoComplete="off"
            className="form-control-size form-control-text w-full rounded-md border border-border-strong bg-surface pl-9 pr-3 text-text-primary transition-[color,box-shadow,border-color] placeholder:text-text-faint hover:border-[var(--gray-400)] focus:border-accent-500 focus:outline-none focus:ring-[3px] focus:ring-accent-500/15"
          />
        </div>
        <p id={hintId} className="mt-1.5 text-[12.5px] text-text-muted" aria-live="polite">
          {query.trim()
            ? t("Found {count} of {total} services matching “{query}”.", {
                count: results.length,
                total: services.length,
                query: query.trim(),
              })
            : t("Search by task or concern: filing, tracking, drainage, lighting.")}
        </p>
      </form>

      {results.length === 0 ? (
        <div className="mt-5 border-y border-border bg-surface px-4 py-5" role="status">
          <h2 className="text-[14px] font-semibold text-text-primary">
            <LocalizedText>No matching services
          </LocalizedText></h2>
          <p className="mt-1 text-[14px] leading-relaxed text-text-secondary">
            <LocalizedText>Nothing matched “</LocalizedText>{query.trim()}<LocalizedText>”. Try a different word or clear the search.
          </LocalizedText></p>
          <button
            type="button"
            onClick={() => setQuery("")}
            className="mt-2 inline-flex min-h-11 items-center text-[13px] font-medium text-brand-blue underline underline-offset-4 hover:text-primary-hover"
          >
            <LocalizedText>Clear search
          </LocalizedText></button>
        </div>
      ) : (
        <ul className="mt-5 divide-y divide-border border-y border-border">
          {results.map((service) => (
            <li key={service.title}>
              <Link
                href={service.href}
                className="group grid min-h-[84px] grid-cols-[24px_minmax(0,1fr)] gap-x-3 gap-y-1 py-4 transition-colors hover:bg-tint-25 sm:grid-cols-[28px_minmax(0,1fr)_auto] sm:items-center sm:gap-x-4 sm:gap-y-0 sm:px-3"
              >
                <BrandGraphicIcon name={service.icon} size={24} className="row-span-2 sm:row-span-1" />
                <span className="min-w-0">
                  <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span className="text-[15px] font-semibold leading-snug text-text-primary group-hover:text-brand-blue">
                      {t(service.title)}
                    </span>
                    <span className="text-[12.5px] text-text-muted">{t(service.group)}</span>
                  </span>
                  <span className="mt-1 block text-[14px] leading-relaxed text-text-secondary">
                    {t(service.description)}
                  </span>
                </span>
                <span className="inline-flex min-h-11 items-center gap-1.5 text-[13px] font-medium text-brand-blue sm:justify-self-end">
                  {t(service.action)}
                  <ArrowUpRight size={14} aria-hidden="true" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
