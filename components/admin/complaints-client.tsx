"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  Download,
  FilePlus2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Printer,
  AlertTriangle,
  CalendarClock,
  ChevronDown,
  Tag,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { FilterBar, type FilterDef } from "@/components/admin/filter-bar";
import { RowActionLink, RowActions } from "@/components/admin/row-actions";
import { StatusBadge } from "@/components/ui/status-badge";
import type { Barangay, Complaint, ComplaintStatus } from "@/lib/types";


const statuses: ComplaintStatus[] = [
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

type SortKey = "trackingNumber" | "title" | "category" | "barangay" | "dateFiled" | "status";
type SortDirection = "asc" | "desc";

const PAGE_SIZE = 8;

export function ComplaintsClientView({
  complaints,
  barangays,
  initialQuery = "",
  initialBarangay = "All",
}: {
  complaints: Complaint[];
  barangays: Barangay[];
  initialQuery?: string;
  /** Pre-applied barangay filter, from the ?barangay= deep link. */
  initialBarangay?: string;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState("All");
  const [status, setStatus] = useState("All");
  const [channel, setChannel] = useState("All");
  const [barangay, setBarangay] = useState(initialBarangay);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [sort, setSort] = useState<{ key: SortKey; direction: SortDirection }>({
    key: "dateFiled",
    direction: "desc",
  });

  const categories = useMemo(
    () => ["All", ...Array.from(new Set(complaints.map((c) => c.category)))],
    [complaints]
  );

  /**
   * The toolbar, built here rather than inline so one entry can be left out.
   * The barangay picker only makes sense when there is more than one barangay
   * to choose between: a barangay administrator's register is already limited
   * to their own, and offering them "All barangays" beside a single option
   * suggests a wider view that the account does not have.
   */
  const filters: FilterDef[] = [
    {
      kind: "search",
      id: "complaints-search",
      label: "Search complaints",
      placeholder: "Search title, tracking number, complainant, or person named",
      value: query,
      onChange: (v) => {
        setQuery(v);
        setPage(1);
      },
    },
    {
      kind: "select",
      id: "complaints-category",
      label: "Filter by category",
      allLabel: "All categories",
      value: category,
      options: categories.filter((c) => c !== "All").map((c) => ({ value: c, label: c })),
      onChange: (v) => {
        setCategory(v);
        setPage(1);
      },
      width: "xl:w-[180px]",
    },
    {
      kind: "select",
      id: "complaints-status",
      label: "Filter by status",
      allLabel: "All statuses",
      value: status,
      options: statuses.map((s) => ({ value: s, label: s })),
      onChange: (v) => {
        setStatus(v);
        setPage(1);
      },
      width: "xl:w-[160px]",
    },
    {
      kind: "select",
      id: "complaints-channel",
      label: "Filter by channel",
      allLabel: "All channels",
      value: channel,
      options: [
        { value: "Online", label: "Online" },
        { value: "Walk-in", label: "Walk-in" },
      ],
      onChange: (v) => {
        setChannel(v);
        setPage(1);
      },
      width: "xl:w-[150px]",
    },
    ...(barangays.length > 1
      ? ([
          {
            kind: "select",
            id: "complaints-barangay",
            label: "Filter by barangay",
            allLabel: "All barangays",
            value: barangay,
            options: barangays.map((b) => ({ value: b.id, label: b.name })),
            onChange: (v: string) => {
              setBarangay(v);
              setPage(1);
            },
            width: "xl:w-[170px]",
          },
        ] as FilterDef[])
      : []),
  ];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rows = complaints.filter((c) => {
      const matchesQuery =
        !q ||
        c.title.toLowerCase().includes(q) ||
        c.trackingNumber.toLowerCase().includes(q) ||
        c.complainantName.toLowerCase().includes(q) ||
        (c.personsInvolved ?? "").toLowerCase().includes(q);
      return (
        matchesQuery &&
        (category === "All" || c.category === category) &&
        (status === "All" || c.status === status) &&
        (channel === "All" || c.channel === channel) &&
        (barangay === "All" || c.barangayId === barangay)
      );
    });

    const value = (c: Complaint): string => {
      switch (sort.key) {
        case "barangay":
          return barangays.find((b) => b.id === c.barangayId)?.name ?? "";
        case "status":
          return c.status;
        default:
          return String(c[sort.key] ?? "");
      }
    };

    return rows.sort((a, b) => {
      const cmp = value(a).localeCompare(value(b), undefined, { numeric: true });
      return sort.direction === "asc" ? cmp : -cmp;
    });
  }, [complaints, barangays, query, category, status, channel, barangay, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const pageIds = pageRows.map((c) => c.id);
  const allOnPageSelected = pageIds.length > 0 && pageIds.every((id) => selected.has(id));

  function toggleRow(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function togglePage() {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allOnPageSelected) pageIds.forEach((id) => next.delete(id));
      else pageIds.forEach((id) => next.add(id));
      return next;
    });
  }

  function resetFilters() {
    setQuery("");
    setCategory("All");
    setStatus("All");
    setChannel("All");
    setBarangay("All");
    setPage(1);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-[24px] font-semibold leading-[1.2] tracking-[-0.021em] text-text-primary">
            Complaints
          </h1>
          <p className="mt-1 max-w-2xl text-[14px] leading-relaxed text-text-muted">
            Review and monitor records from every submission channel.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Link href="/admin/complaints/new">
            <Button variant="secondary" size="sm">
              <FilePlus2 size={15} aria-hidden="true" />
              Record walk-in
            </Button>
          </Link>
          <a href="/api/export/complaints" download>
            <Button variant="secondary" size="sm">
              <Download size={15} aria-hidden="true" />
              Export CSV
            </Button>
          </a>
        </div>
      </div>

      <FilterBar
        noun="records"
        resultCount={filtered.length}
        totalCount={complaints.length}
        onClearAll={resetFilters}
        filters={filters}
      />

      {/* Bulk action bar appears only when rows are selected */}
      {selected.size > 0 && (
        <div
          className="flex flex-wrap items-center gap-3 rounded-lg border border-[var(--accent-200)] bg-accent-50 px-3 py-2 shadow-xs"
          role="region"
          aria-label="Bulk actions"
        >
          <p className="text-[13px] font-semibold text-accent-700">
            <span className="tnum">{selected.size}</span> record
            {selected.size === 1 ? "" : "s"} selected
          </p>
          <div className="flex flex-wrap gap-2">
            <a
              href={`/api/export/complaints?ids=${encodeURIComponent(
                [...selected].join(",")
              )}`}
              download
            >
              <Button size="sm" variant="secondary">
                <Download size={14} aria-hidden="true" />
                Export selected
              </Button>
            </a>
            <Button size="sm" variant="secondary" onClick={() => window.print()}>
              <Printer size={14} aria-hidden="true" />
              Print list
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
              Clear selection
            </Button>
          </div>
        </div>
      )}

      {/*
        Records stack as cards ("tickets") rather than sitting in a table.

        A register is read record by record — "what is this, whose is it, where
        is it, what has been done" — and the four facts that answer that were
        spread across eight columns that a reader had to reassemble row by row.
        As a ticket the tracking number, the status and the complainant are one
        block at the top, the facts that decide who acts next (barangay,
        assignment, deadline-ish filed date) sit underneath, and the actions are
        the last thing in the tab order for that record.

        What a table was good at is kept: every ticket has the same shape, the
        action cluster is in the same corner of every card, and the toolbar's
        sort control below stands in for the column headers.
      */}
      <section aria-label="Complaint records" className="space-y-3">
        {filtered.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="select-page"
                ref={(el) => {
                  if (el) el.indeterminate = selected.size > 0 && !allOnPageSelected;
                }}
                checked={allOnPageSelected}
                onChange={togglePage}
                className="h-4 w-4 cursor-pointer accent-[var(--accent-600)]"
              />
              <label
                htmlFor="select-page"
                className="cursor-pointer text-[12.5px] text-text-secondary"
              >
                Select the records on this page
              </label>
            </div>

            <div className="flex items-center gap-2">
              <label
                htmlFor="complaints-sort"
                className="text-[12.5px] text-text-muted"
              >
                Sort by
              </label>
              {/* A native select, not the shared one: the record toolbar is
                  intentionally a size smaller than a form field, and stacking
                  `h-8` on a control that already sets `h-9` leaves the winner
                  to stylesheet order. */}
              <div className="relative">
                <select
                  id="complaints-sort"
                  value={`${sort.key}:${sort.direction}`}
                  onChange={(e) => {
                    const [key, direction] = e.target.value.split(":") as [
                      SortKey,
                      SortDirection,
                    ];
                    setSort({ key, direction });
                    setPage(1);
                  }}
                  className="h-8 cursor-pointer appearance-none rounded-md border border-border-strong bg-surface pl-2.5 pr-7 text-[12.5px] text-text-primary shadow-xs transition-colors hover:border-[var(--gray-400)] focus:border-accent-500 focus:outline-none focus:ring-[3px] focus:ring-accent-500/15"
                >
                  <option value="dateFiled:desc">Newest filed first</option>
                  <option value="dateFiled:asc">Oldest filed first</option>
                  <option value="status:asc">Status</option>
                  <option value="trackingNumber:asc">Tracking number</option>
                  <option value="title:asc">Complaint title</option>
                  <option value="category:asc">Category</option>
                  {barangays.length > 1 && (
                    <option value="barangay:asc">Barangay</option>
                  )}
                </select>
                <ChevronDown
                  size={13}
                  className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-text-muted"
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>
        )}

        {pageRows.length === 0 ? (
          <div className="rounded-lg border border-border bg-surface px-5 py-16 text-center shadow-xs">
            <Search size={26} className="mx-auto text-text-muted" aria-hidden="true" />
            <p className="mt-3 text-[15px] font-semibold text-text-primary">
              No complaint records found
            </p>
            <p className="mt-1 text-[14px] text-text-secondary">
              Try a different search term, or clear the filters.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-3 text-[14px] font-semibold text-brand-blue underline underline-offset-4"
            >
              Clear all filters
            </button>
          </div>
        ) : (
          pageRows.map((c) => {
            const isSelected = selected.has(c.id);
            const barangayName = barangays.find((b) => b.id === c.barangayId)?.name;
            return (
              <article
                key={c.id}
                className={`overflow-hidden rounded-lg border bg-surface shadow-xs transition-colors ${
                  isSelected
                    ? "border-[var(--accent-300)] ring-1 ring-[var(--accent-200)]"
                    : "border-border"
                }`}
              >
                <div className="flex items-start gap-3 px-4 pt-3.5 pb-3">
                  {/* The box is centred on the ticket's first line, sized in
                      line-height units, so it does not need a pixel nudge. */}
                  <span className="flex h-[1.55em] shrink-0 items-center">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleRow(c.id)}
                      className="h-4 w-4 cursor-pointer accent-[var(--accent-600)]"
                      aria-label={`Select ${c.trackingNumber}`}
                    />
                  </span>

                  <div className="min-w-0 flex-1">
                    {/* Ticket head: who it is, what it is, where it stands. */}
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <Link
                        href={`/admin/complaints/${c.id}`}
                        className="tnum text-[12.5px] font-semibold text-brand-blue hover:underline"
                      >
                        {c.trackingNumber}
                      </Link>
                      <StatusBadge status={c.status} />
                      {c.priority === "Urgent" && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-[#FEF3F2] px-2 py-[2px] text-[11.5px] font-semibold text-brand-red">
                          <AlertTriangle size={11} aria-hidden="true" />
                          Urgent
                        </span>
                      )}
                      {c.channel === "Walk-in" && (
                        <span className="text-[11.5px] text-text-muted">
                          Walk-in
                        </span>
                      )}
                    </div>

                    <h3 className="mt-1.5">
                      <Link
                        href={`/admin/complaints/${c.id}`}
                        className="text-[15.5px] font-semibold leading-snug text-text-primary hover:text-brand-blue hover:underline"
                      >
                        {c.title}
                      </Link>
                    </h3>

                    {/*
                      The facts that decide what to do next. One wrapping row
                      rather than a grid, so a long barangay name reflows
                      instead of truncating in a fixed cell — and it collapses
                      to two lines on a phone without a media query per field.
                    */}
                    <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px]">
                      <div className="flex items-center gap-1.5">
                        <dt className="text-text-muted">Complainant</dt>
                        <dd className="font-medium text-text-secondary">
                          {c.isAnonymous ? "Anonymous" : c.complainantName}
                        </dd>
                      </div>
                      {barangays.length > 1 && (
                        <div className="flex items-center gap-1.5">
                          <dt className="text-text-muted">Barangay</dt>
                          <dd className="text-text-secondary">{barangayName}</dd>
                        </div>
                      )}
                      <div className="flex items-center gap-1.5">
                        <dt className="text-text-muted">Filed</dt>
                        <dd className="tnum text-text-secondary">{c.dateFiled}</dd>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <dt className="text-text-muted">Updated</dt>
                        <dd className="tnum text-text-secondary">{c.updatedAt}</dd>
                      </div>
                    </dl>

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-text-muted">
                      <span className="inline-flex items-center gap-1">
                        <Tag size={11} aria-hidden="true" />
                        {c.category}
                      </span>
                      {c.status === "Hearing Scheduled" && c.hearingAt && (
                        <span className="inline-flex items-center gap-1 text-[var(--steel-600)]">
                          <CalendarClock size={11} aria-hidden="true" />
                          Hearing <span className="tnum">{c.hearingAt}</span>
                        </span>
                      )}
                      {c.personsInvolved && (
                        <span className="inline-flex items-center gap-1">
                          <Users size={11} aria-hidden="true" />
                          {c.personsInvolved.split("\n")[0].slice(0, 42)}
                          {c.personsInvolved.length > 42 ? "…" : ""}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* The action cluster, same corner on every ticket. */}
                  <RowActions>
                    <RowActionLink
                      href={`/admin/complaints/${c.id}`}
                      label={`View ${c.trackingNumber}`}
                      icon={Eye}
                      tone="primary"
                    />
                    <RowActionLink
                      href={`/print/complaint?id=${c.id}`}
                      label={`Print ${c.trackingNumber}`}
                      icon={Printer}
                      download
                    />
                    <RowActionLink
                      href={`/api/export/complaints?ids=${encodeURIComponent(c.id)}`}
                      label={`Export ${c.trackingNumber} as CSV`}
                      icon={Download}
                      download
                    />
                  </RowActions>
                </div>
              </article>
            );
          })
        )}

        {filtered.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-1 py-1">
            <p className="text-[13px] text-text-secondary">
              Showing{" "}
              <span className="tnum font-semibold text-text-primary">
                {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filtered.length)}
              </span>{" "}
              of <span className="tnum">{filtered.length}</span>
            </p>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border text-text-secondary hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Previous page"
              >
                <ChevronLeft size={16} />
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPage(p)}
                  className={`tnum inline-flex h-9 min-w-9 items-center justify-center rounded-md px-2 text-[14px] ${
                    p === currentPage
                      ? "bg-brand-navy font-semibold text-white"
                      : "border border-border text-text-secondary hover:bg-surface-muted"
                  }`}
                  aria-current={p === currentPage ? "page" : undefined}
                >
                  {p}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border text-text-secondary hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Next page"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
