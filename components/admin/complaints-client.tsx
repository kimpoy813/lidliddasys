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
  X,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Printer,
  CheckSquare,
  Square,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { StatusBadge } from "@/components/ui/status-badge";
import type { Barangay, Complaint, ComplaintStatus } from "@/lib/types";


const statuses: ComplaintStatus[] = [
  "Submitted",
  "Under Review",
  "Assigned",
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
}: {
  complaints: Complaint[];
  barangays: Barangay[];
  initialQuery?: string;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState("All");
  const [status, setStatus] = useState("All");
  const [channel, setChannel] = useState("All");
  const [barangay, setBarangay] = useState("All");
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

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rows = complaints.filter((c) => {
      const matchesQuery =
        !q ||
        c.title.toLowerCase().includes(q) ||
        c.trackingNumber.toLowerCase().includes(q) ||
        c.complainantName.toLowerCase().includes(q) ||
        (c.assignedTo ?? "").toLowerCase().includes(q);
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
  const hasFilters =
    query || category !== "All" || status !== "All" || channel !== "All" || barangay !== "All";

  const pageIds = pageRows.map((c) => c.id);
  const allOnPageSelected = pageIds.length > 0 && pageIds.every((id) => selected.has(id));

  function toggleSort(key: SortKey) {
    setSort((prev) =>
      prev.key === key
        ? { key, direction: prev.direction === "asc" ? "desc" : "asc" }
        : { key, direction: "asc" }
    );
  }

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

  function SortHeader({
    column,
    children,
    className = "",
  }: {
    column: SortKey;
    children: React.ReactNode;
    className?: string;
  }) {
    const active = sort.key === column;
    const Icon = !active ? ArrowUpDown : sort.direction === "asc" ? ArrowUp : ArrowDown;
    return (
      <th
        className={className}
        aria-sort={active ? (sort.direction === "asc" ? "ascending" : "descending") : "none"}
      >
        <button
          type="button"
          onClick={() => toggleSort(column)}
          className={`inline-flex items-center gap-1 text-left transition-colors hover:text-text-primary ${
            active ? "font-semibold text-text-primary" : "text-text-muted"
          }`}
        >
          {children}
          <Icon
            size={12}
            className={active ? "text-accent-500" : "text-text-faint"}
            aria-hidden="true"
          />
        </button>
      </th>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-[24px] font-semibold leading-[1.2] tracking-[-0.021em] text-text-primary">
            Complaints
          </h1>
          <p className="mt-1 max-w-2xl text-[14px] leading-relaxed text-text-muted">
            Review, assign, and monitor records from every submission channel.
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

      {/* Filters */}
      <div className="rounded-lg border border-border bg-surface p-3 shadow-xs">
        <div className="flex flex-col gap-3 xl:flex-row">
          <div className="relative min-w-[220px] flex-1">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search title, tracking number, complainant, or personnel"
              aria-label="Search complaints"
              className="h-11 pl-10"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 xl:flex">
            <Select
              aria-label="Filter by category"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              className="h-11 text-[14px] xl:w-[170px]"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c === "All" ? "All categories" : c}
                </option>
              ))}
            </Select>
            <Select
              aria-label="Filter by status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="h-11 text-[14px] xl:w-[150px]"
            >
              <option value="All">All statuses</option>
              {statuses.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
            <Select
              aria-label="Filter by channel"
              value={channel}
              onChange={(e) => {
                setChannel(e.target.value);
                setPage(1);
              }}
              className="h-11 text-[14px] xl:w-[140px]"
            >
              <option value="All">All channels</option>
              <option value="Online">Online</option>
              <option value="Walk-in">Walk-in</option>
            </Select>
            <Select
              aria-label="Filter by barangay"
              value={barangay}
              onChange={(e) => {
                setBarangay(e.target.value);
                setPage(1);
              }}
              className="h-11 text-[14px] xl:w-[160px]"
            >
              <option value="All">All barangays</option>
              {barangays.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5">
          <p className="text-[13px] text-text-secondary" role="status" aria-live="polite">
            <span className="tnum font-semibold text-text-primary">{filtered.length}</span> of{" "}
            <span className="tnum">{complaints.length}</span> records
            {hasFilters ? " match the current filters" : ""}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand-blue hover:underline"
            >
              <X size={13} aria-hidden="true" />
              Clear filters
            </button>
          )}
        </div>
      </div>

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

      {/* Table */}
      <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-xs">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th className="w-12">
                  <button
                    type="button"
                    onClick={togglePage}
                    className="inline-flex items-center gap-2"
                    aria-label={
                      allOnPageSelected
                        ? "Deselect all rows on this page"
                        : "Select all rows on this page"
                    }
                  >
                    {allOnPageSelected ? (
                      <CheckSquare size={17} className="text-brand-navy" aria-hidden="true" />
                    ) : (
                      <Square size={17} className="text-text-muted" aria-hidden="true" />
                    )}
                  </button>
                </th>
                <SortHeader column="trackingNumber">Tracking no.</SortHeader>
                <SortHeader column="title">Complaint</SortHeader>
                <SortHeader column="category">Category</SortHeader>
                <th>Channel</th>
                <SortHeader column="barangay">Barangay</SortHeader>
                <SortHeader column="dateFiled">Filed</SortHeader>
                <th>Assigned to</th>
                <SortHeader column="status">Status</SortHeader>
                <th className="text-right">View</th>
              </tr>
            </thead>
            <tbody>
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-16 text-center">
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
                  </td>
                </tr>
              ) : (
                pageRows.map((c) => {
                  const isSelected = selected.has(c.id);
                  return (
                    <tr key={c.id} className={isSelected ? "bg-surface-muted" : undefined}>
                      <td>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleRow(c.id)}
                          className="h-4.5 w-4.5 cursor-pointer accent-[#2551B8]"
                          aria-label={`Select ${c.trackingNumber}`}
                        />
                      </td>
                      <td className="whitespace-nowrap font-semibold text-brand-blue">
                        <Link href={`/admin/complaints/${c.id}`} className="hover:underline">
                          {c.trackingNumber}
                        </Link>
                      </td>
                      <td className="max-w-[280px]">
                        <Link
                          href={`/admin/complaints/${c.id}`}
                          className="block truncate font-medium text-text-primary hover:underline"
                          title={c.title}
                        >
                          {c.title}
                        </Link>
                        <span className="text-[13px] text-text-muted">
                          {c.complainantName}
                        </span>
                      </td>
                      <td className="whitespace-nowrap text-text-secondary">{c.category}</td>
                      <td className="text-text-secondary">{c.channel}</td>
                      <td className="text-text-secondary">
                        {barangays.find((b) => b.id === c.barangayId)?.name}
                      </td>
                      <td className="tnum whitespace-nowrap text-text-secondary">
                        {c.dateFiled}
                      </td>
                      <td className="text-text-secondary">
                        {c.assignedTo ?? <span className="text-text-muted">Unassigned</span>}
                      </td>
                      <td>
                        <StatusBadge status={c.status} />
                      </td>
                      <td className="text-right">
                        <Link
                          href={`/admin/complaints/${c.id}`}
                          className="inline-flex h-9 w-9 items-center justify-center text-text-secondary hover:bg-surface-muted hover:text-brand-navy"
                          aria-label={`View ${c.trackingNumber}`}
                        >
                          <Eye size={17} aria-hidden="true" />
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {filtered.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-3.5">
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
                className="inline-flex h-9 w-9 items-center justify-center border border-border text-text-secondary hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Previous page"
              >
                <ChevronLeft size={16} />
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPage(p)}
                  className={`tnum inline-flex h-9 min-w-9 items-center justify-center px-2 text-[14px] ${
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
                className="inline-flex h-9 w-9 items-center justify-center border border-border text-text-secondary hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Next page"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
