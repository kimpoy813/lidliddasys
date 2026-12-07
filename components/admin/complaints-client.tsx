"use client";

import { RefreshRecords } from "@/components/ui/refresh-records";
import { useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  Download,
  Eye,
  FilePlus2,
  Printer,
  SlidersHorizontal,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { RowActionLink, RowActions } from "@/components/admin/row-actions";
import { StatusBadge } from "@/components/ui/status-badge";
import type { Barangay, Complaint } from "@/lib/types";

const statuses = [
  "Submitted",
  "Under Review",
  "Assigned",
  "Hearing Scheduled",
  "In Progress",
  "Resolved",
  "Closed",
  "Rejected",
  "Reopened",
];
const sorts: [string, string][] = [
  ["dateFiled:desc", "Newest filed first"],
  ["dateFiled:asc", "Oldest filed first"],
  ["status:asc", "Status"],
  ["trackingNumber:asc", "Tracking number"],
  ["title:asc", "Complaint title"],
  ["category:asc", "Category"],
  ["barangay:asc", "Barangay"],
];
type Filters = {
  q: string;
  barangay: string;
  category: string;
  status: string;
  channel: string;
  sort: string;
};

/**
 * The complaint register.
 *
 * Ledger draws a register as a stack of index tickets, not a table: the
 * tracking number, status and title are one block (the identifying face of the
 * record), the deciding facts are one wrapping line beneath it, and the action
 * cluster sits in the same corner of every ticket. A register is read record by
 * record, not column against column, so this is the one place the table is
 * wrong.
 *
 * The section keeps its `aria-label` because the register gate and the
 * pagination gate both read it as the register's landmark.
 */
export function ComplaintsClientView({
  complaints,
  barangays,
  categories,
  filters,
  total,
  matched,
  page,
  hasLegacyAssigned,
}: {
  complaints: Complaint[];
  barangays: Barangay[];
  categories: string[];
  filters: Filters;
  total: number;
  matched: number;
  page: number;
  hasLegacyAssigned: boolean;
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [selectionPage, setSelectionPage] = useState(`${JSON.stringify(filters)}:${page}`);
  const key = `${JSON.stringify(filters)}:${page}`;
  if (selectionPage !== key) {
    setSelectionPage(key);
    setSelected(new Set());
  }
  const pages = Math.max(1, Math.ceil(matched / 8));

  function pageUrl(p: number) {
    const query = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v && v !== "All") query.set(k, v);
    });
    query.set("page", String(p));
    return `/admin/complaints?${query}`;
  }

  const allSelected = complaints.length > 0 && complaints.every((c) => selected.has(c.id));
  const control = "space-y-1.5 text-[12.5px] font-semibold text-text-secondary";
  const activeFilters = [
    filters.q,
    ...[filters.barangay, filters.category, filters.status, filters.channel].filter(
      (v) => v !== "All"
    ),
    filters.sort !== "dateFiled:desc" ? filters.sort : "",
  ].filter(Boolean).length;

  return (
    <div className="space-y-5">
      {/* Letterhead */}
      <div>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="section-mark">
              <span className="inline-block h-1.5 w-1.5 bg-[var(--gold-500)]" aria-hidden="true" />
              Register
            </p>
            <h1 className="mt-2 text-[26px] font-semibold leading-[1.1] tracking-[-0.03em] text-text-primary">
              Complaints
            </h1>
            <p className="mt-1.5 text-[13.5px] text-text-secondary">
              Review and monitor records from every submission channel.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <RefreshRecords />
            <Link
              href="/admin/complaints/new"
              className="inline-flex min-h-11 items-center gap-2 rounded-sm border border-border-strong bg-surface px-3.5 text-[13.5px] font-semibold text-text-primary transition-colors hover:bg-tint-25 sm:min-h-9"
            >
              <FilePlus2 size={15} strokeWidth={1.75} aria-hidden="true" />
              Record walk-in
            </Link>
            <a
              href="/api/export/complaints"
              download
              className="inline-flex min-h-11 items-center gap-2 rounded-sm border border-border-strong bg-surface px-3.5 text-[13.5px] font-semibold text-text-primary transition-colors hover:bg-tint-25 sm:min-h-9"
            >
              <Download size={15} strokeWidth={1.75} aria-hidden="true" />
              Export all CSV
            </a>
          </div>
        </div>
        <div className="double-rule mt-5" aria-hidden="true" />
      </div>

      {/* Filters — a ruled drawer, not a card */}
      <details className="group border border-border bg-surface">
        <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2.5 border-b border-transparent px-4 py-3 text-[13.5px] font-semibold text-text-primary group-open:border-border [&::-webkit-details-marker]:hidden">
          <SlidersHorizontal size={16} strokeWidth={1.75} className="text-[var(--accent-600)]" aria-hidden="true" />
          Search, filter and sort
          {activeFilters > 0 && (
            <span className="rounded-sm bg-[var(--stamp-50)] px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-[var(--stamp-700)]">
              {activeFilters} active
            </span>
          )}
          <ChevronDown
            size={16}
            strokeWidth={1.75}
            className="ml-auto text-text-muted transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>
        <form action="/admin/complaints" method="get" className="border-t border-border bg-tint-25 p-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className={control}>
              Search
              <Input
                type="search"
                name="q"
                defaultValue={filters.q}
                placeholder="Tracking number, title, or a name"
              />
            </label>
            <label className={control}>
              Category
              <Select name="category" defaultValue={filters.category}>
                <option value="All">All categories</option>
                {categories.map((c) => (
                  <option value={c} key={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </label>
            <label className={control}>
              Status
              <Select name="status" defaultValue={filters.status}>
                <option value="All">All statuses</option>
                {statuses.map((s) => (
                  <option value={s} key={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </label>
            <label className={control}>
              Channel
              <Select name="channel" defaultValue={filters.channel}>
                <option value="All">All channels</option>
                <option value="Online">Online</option>
                <option value="Walk-in">Walk-in</option>
              </Select>
            </label>
            {barangays.length > 1 && (
              <label className={control}>
                Barangay
                <Select name="barangay" defaultValue={filters.barangay}>
                  <option value="All">All barangays</option>
                  {barangays.map((b) => (
                    <option value={b.id} key={b.id}>
                      {b.name}
                    </option>
                  ))}
                </Select>
              </label>
            )}
            <label className={control}>
              Sort by
              <Select name="sort" defaultValue={filters.sort}>
                {sorts
                  .filter(([v]) => v !== "barangay:asc" || barangays.length > 1)
                  .map(([v, label]) => (
                    <option value={v} key={v}>
                      {label}
                    </option>
                  ))}
              </Select>
            </label>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button type="submit">Apply filters</Button>
            <Link
              href="/admin/complaints"
              className="text-[13.5px] font-semibold text-accent-700 underline underline-offset-2"
            >
              Clear filters
            </Link>
            <p role="status" className="num text-[12px] text-text-secondary">
              {matched} of {total} records
            </p>
          </div>
        </form>
      </details>

      {hasLegacyAssigned && (
        <p className="border border-[var(--warning-200)] bg-[var(--warning-50)] px-3.5 py-2.5 text-[13px] leading-relaxed text-[var(--warning-700)]">
          Some records still carry the retired “Assigned” status. They read as
          “Assigned (legacy)” until the next status update moves them on.
        </p>
      )}

      {/* Bulk selection */}
      {selected.size > 0 && (
        <div className="flex flex-wrap items-center gap-3 border border-[var(--accent-300)] bg-[var(--accent-50)] p-3">
          <p className="num text-[12.5px] font-semibold text-[var(--accent-800)]">
            {selected.size} selected on this page
          </p>
          <a
            href={`/api/export/complaints?ids=${encodeURIComponent([...selected].join(","))}`}
            download
            className="text-[13px] font-semibold text-accent-700 underline underline-offset-2"
          >
            Export selected
          </a>
          <Button type="button" variant="ghost" size="sm" onClick={() => setSelected(new Set())}>
            Clear selection
          </Button>
        </div>
      )}

      <section aria-label="Complaint records" className="space-y-2.5">
        {complaints.length > 0 && (
          <label className="inline-flex min-h-10 items-center gap-2 text-[12.5px] text-text-secondary">
            <input
              type="checkbox"
              className="h-5 w-5 rounded-[2px] accent-[var(--accent-600)] sm:h-4 sm:w-4"
              checked={allSelected}
              onChange={() =>
                setSelected(allSelected ? new Set() : new Set(complaints.map((c) => c.id)))
              }
            />
            Select records on this page
          </label>
        )}

        {complaints.length === 0 ? (
          <div className="border border-border bg-tint-25 px-6 py-14 text-center">
            <p className="text-[15px] font-semibold text-text-primary">
              No complaint records found
            </p>
            <p className="mx-auto mt-1 max-w-sm text-[13.5px] leading-relaxed text-text-secondary">
              Try different filters, or clear them to see the whole register.
            </p>
            <Link href="/admin/complaints" className="mt-5 inline-block">
              <Button>Clear all filters</Button>
            </Link>
          </div>
        ) : (
          complaints.map((c, i) => {
            const barangay = barangays.find((b) => b.id === c.barangayId)?.name;
            return (
              <article
                key={c.id}
                className={`border bg-surface transition-colors hover:border-border-strong ${
                  selected.has(c.id) ? "border-[var(--accent-500)]" : "border-border"
                }`}
              >
                <div className="flex items-start gap-3 px-3.5 py-3">
                  <span className="num hidden h-5 w-7 shrink-0 items-center text-[11px] text-text-faint sm:flex">
                    {String((page - 1) * 8 + i + 1).padStart(3, "0")}
                  </span>
                  <input
                    className="h-5 w-5 shrink-0 rounded-[2px] accent-[var(--accent-600)] sm:h-4 sm:w-4"
                    type="checkbox"
                    aria-label={`Select ${c.trackingNumber}`}
                    checked={selected.has(c.id)}
                    onChange={() =>
                      setSelected((prev) => {
                        const next = new Set(prev);
                        if (next.has(c.id)) next.delete(c.id);
                        else next.add(c.id);
                        return next;
                      })
                    }
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <Link
                        href={`/admin/complaints/${c.id}`}
                        className="ref break-all text-[13px] font-semibold text-accent-700 underline underline-offset-2"
                      >
                        {c.trackingNumber}
                      </Link>
                      <StatusBadge status={c.status} />
                      {c.priority === "Urgent" && (
                        <span className="stamp-mark">Urgent</span>
                      )}
                      {c.channel === "Walk-in" && (
                        <span className="font-mono text-[10px] tracking-[0.04em] text-text-muted">
                          walk-in
                        </span>
                      )}
                    </div>
                    <h2 className="mt-1.5 text-[15px] font-semibold leading-snug">
                      <Link href={`/admin/complaints/${c.id}`} className="hover:underline">
                        {c.title}
                      </Link>
                    </h2>
                    <p className="mt-1 break-words text-[13px] leading-relaxed text-text-secondary">
                      {c.isAnonymous ? "Anonymous" : c.complainantName}
                      <span className="mx-1.5 text-text-faint" aria-hidden="true">
                        ·
                      </span>
                      {barangay}
                      <span className="mx-1.5 text-text-faint" aria-hidden="true">
                        ·
                      </span>
                      <span className="num">Filed {c.dateFiled}</span>
                      <span className="mx-1.5 text-text-faint" aria-hidden="true">
                        ·
                      </span>
                      {c.category}
                    </p>
                    {c.status === "Hearing Scheduled" && c.hearingAt && (
                      <p className="mt-1 font-mono text-[11px] tracking-[0.01em] text-[var(--steel-600)]">
                        Hearing {c.hearingAt}
                        {c.hearingWhere ? ` · ${c.hearingWhere}` : ""}
                      </p>
                    )}
                  </div>
                  <div className="shrink-0 pl-1">
                    <RowActions>
                      <RowActionLink
                        href={`/admin/complaints/${c.id}`}
                        label={`View ${c.trackingNumber}`}
                        icon={Eye}
                        tone="primary"
                        tipSide="end"
                      />
                      <RowActionLink
                        href={`/print/complaint?id=${c.id}`}
                        label={`Print ${c.trackingNumber}`}
                        icon={Printer}
                        download
                        tipSide="end"
                      />
                      <RowActionLink
                        href={`/api/export/complaints?ids=${encodeURIComponent(c.id)}`}
                        label={`Export ${c.trackingNumber} as CSV`}
                        icon={Download}
                        download
                        tipSide="end"
                      />
                    </RowActions>
                  </div>
                </div>
              </article>
            );
          })
        )}

        {matched > 0 && (
          <nav
            aria-label="Complaint pages"
            className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3.5"
          >
            <p className="num text-[12px] text-text-secondary">
              Showing {(page - 1) * 8 + 1}–{Math.min(page * 8, matched)} of {matched}
            </p>
            <div className="flex items-center gap-3 text-[12.5px]">
              {page > 1 ? (
                <Link
                  className="inline-flex min-h-10 items-center font-semibold text-accent-700 underline underline-offset-2"
                  href={pageUrl(page - 1)}
                >
                  Previous
                </Link>
              ) : (
                <span className="text-text-faint">Previous</span>
              )}
              <span className="num text-text-secondary">
                Page {page} of {pages}
              </span>
              {page < pages ? (
                <Link
                  className="inline-flex min-h-10 items-center font-semibold text-accent-700 underline underline-offset-2"
                  href={pageUrl(page + 1)}
                >
                  Next
                </Link>
              ) : (
                <span className="text-text-faint">Next</span>
              )}
            </div>
          </nav>
        )}
      </section>
    </div>
  );
}
