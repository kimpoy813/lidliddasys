"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Download,
  Eye,
  FilePlus2,
  FileText,
  Printer,
  Rows2,
  Rows3,
  Search,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/card";
import { BrandGraphicIcon } from "@/components/brand/artwork";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select } from "@/components/ui/field";
import { Pagination } from "@/components/ui/pagination";
import { RefreshRecords } from "@/components/ui/refresh-records";
import { RowActionLink, RowActions } from "@/components/admin/row-actions";
import { SegmentedControl } from "@/components/ui/segmented";
import { StatusSummary, type StatusSummaryItem } from "@/components/admin/status-summary";
import { StatusBadge } from "@/components/ui/status-badge";
import type { Barangay, Complaint } from "@/lib/types";
import { LocalizedText, useTranslation } from "@/components/i18n/language-provider";

/**
 * Status values a record can still hold.
 *
 * The four current stages come first; the labels an earlier release stored
 * follow, because an office that has been running this system for a while has
 * records under them and needs to find those records. They are labelled rather
 * than hidden, so nobody filters for "Assigned" expecting it to be today's
 * stage.
 */
const statuses = [
  "Submitted",
  "Under Review",
  "In Progress",
  "Resolved",
  "Assigned",
  "Hearing Scheduled",
  "Closed",
  "Rejected",
  "Reopened",
];
const legacyStatuses = new Set(["Assigned", "Hearing Scheduled", "Closed", "Rejected", "Reopened"]);
const sorts = [
  ["dateFiled:desc", "Newest filed first"],
  ["dateFiled:asc", "Oldest filed first"],
  ["status:asc", "Status"],
  ["trackingNumber:asc", "Tracking number"],
  ["title:asc", "Complaint title"],
  ["category:asc", "Category"],
  ["barangay:asc", "Barangay"],
];
type Filters = { q: string; barangay: string; category: string; status: string; channel: string; sort: string };
type StatusCounts = { Submitted: number; "Under Review": number; "In Progress": number; Resolved: number; Other: number };

const PAGE_SIZE = 8;

const control = "space-y-1 text-[12.5px] font-medium text-text-secondary";

/**
 * The complaint register.
 *
 * Layout, top to bottom: the page header carries the primary action (recording
 * a walk-in) and the bulk exports; a status strip turns the register's own
 * counts into one-click facets; a persistent toolbar holds search and the
 * remaining filters as a plain GET form; then the register itself, in a table
 * on wide screens and as record cards on narrow ones, with numbered pagination
 * under it.
 */
export function ComplaintsClientView({
  complaints,
  barangays,
  categories,
  filters,
  total,
  matched,
  page,
  statusCounts,
  hasLegacyAssigned,
}: {
  complaints: Complaint[];
  barangays: Barangay[];
  categories: string[];
  filters: Filters;
  total: number;
  matched: number;
  page: number;
  statusCounts?: StatusCounts;
  hasLegacyAssigned: boolean;
}) {
  const t = useTranslation();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [selectionPage, setSelectionPage] = useState(`${JSON.stringify(filters)}:${page}`);
  const key = `${JSON.stringify(filters)}:${page}`;
  if (selectionPage !== key) {
    setSelectionPage(key);
    setSelected(new Set());
  }
  const [density, setDensity] = useState<"cozy" | "compact">("cozy");
  const pages = Math.max(1, Math.ceil(matched / PAGE_SIZE));

  function pageUrl(p: number) {
    const query = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v && v !== "All") query.set(k, v);
    });
    query.set("page", String(p));
    return `/admin/complaints?${query}`;
  }

  /** The register with one filter replaced — for the status facet tiles. */
  function urlWith(update: Partial<Filters>) {
    const query = new URLSearchParams();
    Object.entries({ ...filters, ...update }).forEach(([k, v]) => {
      if (v && v !== "All") query.set(k, v);
    });
    const search = query.toString();
    return search ? `/admin/complaints?${search}` : "/admin/complaints";
  }

  /** The register without one filter, for the chip that removes it. */
  function urlWithout(filter: keyof Filters) {
    const query = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (k === filter) return;
      if (v && v !== "All") query.set(k, v);
    });
    const search = query.toString();
    return search ? `/admin/complaints?${search}` : "/admin/complaints";
  }

  const allSelected = complaints.length > 0 && complaints.every((c) => selected.has(c.id));
  const activeChips = [
    filters.q ? { key: "q" as const, label: `“${filters.q}”` } : null,
    ...(["barangay", "category", "status", "channel"] as const)
      .filter((k) => filters[k] !== "All")
      .map((k) => ({ key: k, label: filters[k] })),
    filters.sort !== "dateFiled:desc"
      ? { key: "sort" as const, label: sorts.find(([v]) => v === filters.sort)?.[1] ?? filters.sort }
      : null,
  ].filter((chip): chip is { key: keyof Filters; label: string } => chip !== null);
  const activeFilters = activeChips.length;

  const barangayName = (id: string) => barangays.find((b) => b.id === id)?.name ?? "";

  // The status strip mirrors the live counts of the filtered register (each
  // tile counts every record that matches the current search and facets except
  // the status itself), so clicking a tile is a genuine narrowing, not a
  // detour through a chart. Legacy labels collapse into one tile only when
  // they exist in the scoped data.
  const statusTiles: StatusSummaryItem[] = statusCounts
    ? [
        { key: "Submitted", label: "Submitted", count: statusCounts.Submitted, tone: "text-accent-700", href: urlWith({ status: "Submitted" }) },
        { key: "Under Review", label: "Under review", count: statusCounts["Under Review"], tone: "text-accent-700", href: urlWith({ status: "Under Review" }) },
        { key: "In Progress", label: "In progress", count: statusCounts["In Progress"], tone: "text-[var(--warning-700)]", href: urlWith({ status: "In Progress" }) },
        { key: "Resolved", label: "Resolved", count: statusCounts.Resolved, tone: "text-brand-green", href: urlWith({ status: "Resolved" }) },
        ...(statusCounts.Other > 0 || legacyStatuses.has(filters.status)
          ? [{ key: "Other", label: "Earlier labels", count: statusCounts.Other, tone: "text-text-secondary", href: urlWith({ status: "Other" }) }]
          : []),
      ]
    : [];
  const activeStatusTile =
    filters.status !== "All"
      ? statusTiles.find((tile) => tile.key === filters.status)?.key ??
        (legacyStatuses.has(filters.status) ? "Other" : undefined)
      : undefined;

  return (
    <div className="space-y-5">
      <PageHeader
        icon={<BrandGraphicIcon name="case-records" size={28} />}
        title="Complaints"
        description={
          <LocalizedText>Review and monitor records from every submission channel.</LocalizedText>
        }
      >
        <div className="flex flex-wrap gap-2">
          <RefreshRecords />
          <a
            href="/api/export/complaints"
            download
            className="inline-flex min-h-11 items-center gap-2 rounded-md border border-border-strong bg-surface px-3.5 text-[13px] font-semibold transition-colors hover:bg-tint-50"
          >
            <Download size={15} aria-hidden="true" />
            <LocalizedText>Export all CSV</LocalizedText>
          </a>
          <Link
            href="/admin/complaints/new"
            className="inline-flex min-h-11 items-center gap-2 rounded-md bg-accent-600 px-3.5 text-[13px] font-semibold text-[var(--accent-50)] shadow-xs transition-colors hover:bg-accent-700"
          >
            <FilePlus2 size={15} aria-hidden="true" />
            <LocalizedText>Record walk-in</LocalizedText>
          </Link>
        </div>
      </PageHeader>

      {/* Status facets. The register's own counts, clickable: the question a
          supervisor actually asks ("how many are still with us?") is answered
          where the list is, without opening a chart or a filter panel. */}
      {statusTiles.length > 0 && (
        <StatusSummary
          totalLabel="All"
          totalCount={matched}
          totalHref={urlWith({ status: "All" })}
          items={statusTiles}
          activeKey={activeStatusTile}
        />
      )}

      {/* Search and remaining filters, as a persistent toolbar rather than a
          collapsible panel: the controls a reviewer uses on every visit should
          not cost a click to reveal. Still a GET form, so it works without
          JavaScript and a filtered register stays a shareable URL; the selects
          apply on change, because choosing a status and then reaching for a
          separate button was the extra step. */}
      <form
        action="/admin/complaints"
        method="get"
        className="rounded-lg border border-border bg-surface shadow-xs"
        onChange={(event) => {
          // A select change is a complete answer, so it applies at once. The
          // text field waits for Enter or the button: re-submitting on every
          // keystroke would navigate the page out from under the typist.
          const target = event.target as HTMLElement;
          if (target.tagName === "SELECT") event.currentTarget.requestSubmit();
        }}
      >
        <div className="flex flex-col gap-3 border-b border-border-tint p-3 lg:flex-row lg:items-end">
          <label className={`${control} min-w-0 flex-1`}>
            <LocalizedText>Search</LocalizedText>
            <div className="relative">
              <Search
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
                aria-hidden="true"
              />
              <Input
                name="q"
                type="search"
                defaultValue={filters.q}
                placeholder="Title, tracking number, name or person named"
                maxLength={200}
                className="pl-9"
              />
            </div>
          </label>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:flex lg:w-auto">
            <label className={`${control} lg:w-40`}>
              <LocalizedText>Status</LocalizedText>
              <Select name="status" defaultValue={filters.status}>
                <option value="All" data-localize-option="true">
                  All statuses
                </option>
                {statuses
                  .filter((s) => s !== "Assigned" || hasLegacyAssigned || filters.status === "Assigned")
                  .map((s) => (
                    <option value={s} key={s} data-localize-option="true">
                      {legacyStatuses.has(s) ? `${s} (earlier label)` : s}
                    </option>
                  ))}
              </Select>
            </label>
            <label className={`${control} lg:w-44`}>
              <LocalizedText>Category</LocalizedText>
              <Select name="category" defaultValue={filters.category}>
                <option value="All" data-localize-option="true">
                  All categories
                </option>
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </Select>
            </label>
            <label className={`${control} lg:w-36`}>
              <LocalizedText>Channel</LocalizedText>
              <Select name="channel" defaultValue={filters.channel}>
                <option value="All" data-localize-option="true">
                  All channels
                </option>
                <option data-localize-option="true">Online</option>
                <option data-localize-option="true">Walk-in</option>
              </Select>
            </label>
            {barangays.length > 1 && (
              <label className={`${control} lg:w-40`}>
                <LocalizedText>Barangay</LocalizedText>
                <Select name="barangay" defaultValue={filters.barangay}>
                  <option value="All" data-localize-option="true">
                    All barangays
                  </option>
                  {barangays.map((b) => (
                    <option value={b.id} key={b.id}>
                      {b.name}
                    </option>
                  ))}
                </Select>
              </label>
            )}
            <label className={`${control} lg:w-44`}>
              <LocalizedText>Sort by</LocalizedText>
              <Select name="sort" defaultValue={filters.sort}>
                {sorts
                  .filter(([v]) => v !== "barangay:asc" || barangays.length > 1)
                  .map(([v, label]) => (
                    <option value={v} key={v} data-localize-option="true">
                      {label}
                    </option>
                  ))}
              </Select>
            </label>
          </div>
          <div className="flex items-center gap-3 lg:pb-0.5">
            <Button type="submit" size="sm">
              <Search size={14} aria-hidden="true" />
              <LocalizedText>Apply</LocalizedText>
            </Button>
            {activeFilters > 0 && (
              <Link
                href="/admin/complaints"
                className="touch-target-compact inline-flex items-center text-[13px] font-medium text-brand-blue underline underline-offset-4"
              >
                <LocalizedText>Reset</LocalizedText>
              </Link>
            )}
            {/* Live result count: assistive tech hears how many records the
                filters matched without reading the register itself. */}
            <p role="status" className="text-[13px] text-text-secondary">
              <span className="tnum font-semibold text-text-primary">{matched}</span>{" "}
              <LocalizedText>of</LocalizedText> <span className="tnum">{total}</span>{" "}
              <LocalizedText>records</LocalizedText>
            </p>
          </div>
        </div>

        {activeFilters > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 px-3 py-2">
            <span className="text-[12px] font-medium text-text-muted">
              <LocalizedText>Active:</LocalizedText>
            </span>
            {activeChips.map((chip) => (
              <Link
                key={chip.key}
                href={urlWithout(chip.key)}
                className="inline-flex items-center gap-1 rounded-full border border-border bg-tint-50 px-2 py-0.5 text-[11.5px] font-medium text-text-secondary transition-colors hover:border-[var(--danger-200)] hover:text-[var(--danger-700)]"
              >
                {t(chip.label)}
                <X size={11} aria-hidden="true" />
                <span className="sr-only">
                  <LocalizedText>remove this filter</LocalizedText>
                </span>
              </Link>
            ))}
          </div>
        )}
      </form>

      {selected.size > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-accent-200 bg-accent-50 px-3.5 py-2.5">
          <p className="text-[13.5px] text-accent-900">
            <span className="tnum font-semibold">{selected.size}</span>{" "}
            <LocalizedText>selected on this page</LocalizedText>
          </p>
          <a
            href={`/api/export/complaints?ids=${encodeURIComponent([...selected].join(","))}`}
            download
            className="text-[13px] font-semibold text-accent-800 underline underline-offset-4"
          >
            <LocalizedText>Export selected</LocalizedText>
          </a>
          <Button type="button" variant="ghost" size="sm" onClick={() => setSelected(new Set())}>
            <LocalizedText>Clear selection</LocalizedText>
          </Button>
        </div>
      )}

      <section aria-label={t("Complaint records")} className="space-y-3">
        {complaints.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="touch-target-compact inline-flex min-h-10 items-center gap-2 text-[13.5px] text-text-secondary">
              <input
                type="checkbox"
                className="h-4 w-4 accent-[var(--accent-600)]"
                checked={allSelected}
                onChange={() =>
                  setSelected(allSelected ? new Set() : new Set(complaints.map((c) => c.id)))
                }
              />
              <LocalizedText>Select records on this page</LocalizedText>
            </label>
            {/* Row density, for the reviewer comparing a long register. A
                display choice, so it stays on the client and never touches the
                URL that a filtered register shares. */}
            <div className="hidden lg:block">
              <SegmentedControl
                ariaLabel={t("Row density")}
                value={density}
                onChange={setDensity}
                size="sm"
                options={[
                  {
                    value: "cozy",
                    label: <LocalizedText>Comfortable</LocalizedText>,
                    icon: <Rows3 size={14} aria-hidden="true" />,
                  },
                  {
                    value: "compact",
                    label: <LocalizedText>Compact</LocalizedText>,
                    icon: <Rows2 size={14} aria-hidden="true" />,
                  },
                ]}
              />
            </div>
          </div>
        )}

        {complaints.length === 0 ? (
          total === 0 ? (
            <EmptyState
              illustration="case-records"
              title={<LocalizedText>No complaint records yet</LocalizedText>}
              action={
                <Link
                  href="/admin/complaints/new"
                  className="inline-flex min-h-11 items-center text-[13px] font-medium text-brand-blue underline underline-offset-4"
                >
                  <LocalizedText>Record a walk-in complaint</LocalizedText>
                </Link>
              }
            >
              <LocalizedText>New online submissions and walk-in records appear here after they
              are saved.</LocalizedText>
            </EmptyState>
          ) : (
            <div className="border-y border-border bg-surface px-5 py-7" role="status">
              <div className="mx-auto max-w-[440px]">
                <h2 className="text-[15px] font-semibold text-text-primary">
                  {matched === 0 ? (
                    <LocalizedText>No records match these filters</LocalizedText>
                  ) : (
                    <LocalizedText>No records on this page</LocalizedText>
                  )}
                </h2>
                <p className="mt-1 text-[14px] leading-relaxed text-text-secondary">
                  {matched === 0 ? (
                    <LocalizedText>Try a different search or clear the active filters.</LocalizedText>
                  ) : (
                    <LocalizedText>Choose another page to view the matching records.</LocalizedText>
                  )}
                </p>
                <Link
                  href={matched === 0 ? "/admin/complaints" : pageUrl(1)}
                  className="mt-2 inline-flex min-h-11 items-center text-[13px] font-medium text-brand-blue underline underline-offset-4"
                >
                  {matched === 0 ? (
                    <LocalizedText>Clear filters</LocalizedText>
                  ) : (
                    <LocalizedText>View first page</LocalizedText>
                  )}
                </Link>
              </div>
            </div>
          )
        ) : (
          <>
            {/* Wide screens: a table, because these rows are meant to be
                compared — same columns, same reading direction, one place for
                the actions. The record's identity (tracking number, title,
                complainant) reads as one block, so the eye starts there. */}
            <div
              className="hidden overflow-hidden rounded-lg border border-border bg-surface shadow-xs lg:block"
              data-density={density}
            >
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th className="w-10">
                        <span className="sr-only">
                          <LocalizedText>Select</LocalizedText>
                        </span>
                      </th>
                      <th>
                        <LocalizedText>Complaint</LocalizedText>
                      </th>
                      <th>
                        <LocalizedText>Barangay</LocalizedText>
                      </th>
                      <th>
                        <LocalizedText>Filed</LocalizedText>
                      </th>
                      <th>
                        <LocalizedText>Status</LocalizedText>
                      </th>
                      <th className="text-right">
                        <LocalizedText>Actions</LocalizedText>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {complaints.map((c) => (
                      <tr key={c.id}>
                        <td>
                          <label className="touch-target-square-compact inline-flex items-center justify-center">
                            <input
                              type="checkbox"
                              className="h-4 w-4 accent-[var(--accent-600)]"
                              aria-label={t("Select {trackingNumber}", {
                                trackingNumber: c.trackingNumber,
                              })}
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
                          </label>
                        </td>
                        <td>
                          <Link
                            href={`/admin/complaints/${c.id}`}
                            className="tnum text-[12px] font-semibold tracking-tight text-accent-700 hover:underline"
                          >
                            {c.trackingNumber}
                          </Link>
                          <Link
                            href={`/admin/complaints/${c.id}`}
                            className="mt-0.5 block max-w-[42ch] truncate text-[13.5px] font-semibold text-text-primary hover:text-brand-blue hover:underline"
                          >
                            {c.title}
                          </Link>
                          <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[12px] text-text-muted">
                            <span className="max-w-[18ch] truncate">
                              {c.isAnonymous ? <LocalizedText>Anonymous</LocalizedText> : c.complainantName}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1">
                              <FileText size={11} aria-hidden="true" />
                              {c.category}
                            </span>
                          </p>
                        </td>
                        <td className="whitespace-nowrap text-[13px]">{barangayName(c.barangayId)}</td>
                        <td className="tnum whitespace-nowrap text-[13px]">{c.dateFiled}</td>
                        <td>
                          <StatusBadge status={c.status} />
                          <div className="mt-1 flex flex-wrap items-center gap-x-1.5 text-[11.5px] text-text-muted">
                            {c.priority === "Urgent" && (
                              <>
                                <span className="font-medium text-brand-red">
                                  <LocalizedText>Urgent</LocalizedText>
                                </span>
                                <span aria-hidden="true">·</span>
                              </>
                            )}
                            <span>
                              <LocalizedText>{c.channel}</LocalizedText>
                            </span>
                            {c.hearingAt && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="tnum">
                                  <LocalizedText>Hearing </LocalizedText>
                                  {c.hearingAt}
                                </span>
                              </>
                            )}
                          </div>
                        </td>
                        <td className="text-right">
                          <RowActions>
                            <RowActionLink
                              href={`/admin/complaints/${c.id}`}
                              label={t("View {trackingNumber}", { trackingNumber: c.trackingNumber })}
                              icon={Eye}
                              tone="primary"
                              tipSide="end"
                            />
                            <RowActionLink
                              href={`/print/complaint?id=${c.id}`}
                              label={t("Print {trackingNumber}", { trackingNumber: c.trackingNumber })}
                              icon={Printer}
                              download
                              tipSide="end"
                            />
                            <RowActionLink
                              href={`/api/export/complaints?ids=${encodeURIComponent(c.id)}`}
                              label={t("Export {trackingNumber} as CSV", {
                                trackingNumber: c.trackingNumber,
                              })}
                              icon={Download}
                              download
                              tipSide="end"
                            />
                          </RowActions>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Narrow screens: the same record, laid out as a row card —
                status and tracking number up top where the eye lands first,
                then the title, then the who/where/when, then the actions. */}
            <div className="space-y-2.5 lg:hidden">
              {complaints.map((c) => (
                <article
                  key={c.id}
                  className={`rounded-lg border border-border bg-surface p-3.5 shadow-xs ${
                    c.priority === "Urgent" ? "border-l-2 border-l-[var(--danger-500)]" : ""
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/admin/complaints/${c.id}`}
                      className="tnum text-[12px] font-semibold tracking-tight text-accent-700"
                    >
                      {c.trackingNumber}
                    </Link>
                    <StatusBadge status={c.status} />
                    {c.priority === "Urgent" && (
                      <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-brand-red">
                        <AlertTriangle size={11} aria-hidden="true" />
                        <LocalizedText>Urgent</LocalizedText>
                      </span>
                    )}
                    <span className="ml-auto text-[11.5px] text-text-muted">
                      <LocalizedText>{c.channel}</LocalizedText>
                    </span>
                  </div>
                  <h2 className="mt-1.5 text-[14.5px] font-semibold leading-snug">
                    <Link href={`/admin/complaints/${c.id}`} className="hover:text-brand-blue">
                      {c.title}
                    </Link>
                  </h2>
                  <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-[12.5px] text-text-secondary">
                    <span>
                      {c.isAnonymous ? <LocalizedText>Anonymous</LocalizedText> : c.complainantName}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <FileText size={11} aria-hidden="true" />
                      {c.category}
                    </span>
                  </p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[12px] text-text-muted">
                    <span>{barangayName(c.barangayId)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tnum">
                      <LocalizedText>Filed </LocalizedText>
                      {c.dateFiled}
                    </span>
                  </p>
                  {c.hearingAt && (
                    <p className="mt-1 text-[12px] text-text-secondary">
                      <LocalizedText>Hearing </LocalizedText>
                      <span className="tnum">{c.hearingAt}</span>
                    </p>
                  )}
                  <div className="mt-2.5 flex justify-end border-t border-border pt-2">
                    <RowActions>
                      <RowActionLink
                        href={`/admin/complaints/${c.id}`}
                        label={t("View {trackingNumber}", { trackingNumber: c.trackingNumber })}
                        icon={Eye}
                        tone="primary"
                        tipSide="end"
                      />
                      <RowActionLink
                        href={`/print/complaint?id=${c.id}`}
                        label={t("Print {trackingNumber}", { trackingNumber: c.trackingNumber })}
                        icon={Printer}
                        download
                        tipSide="end"
                      />
                      <RowActionLink
                        href={`/api/export/complaints?ids=${encodeURIComponent(c.id)}`}
                        label={t("Export {trackingNumber} as CSV", {
                          trackingNumber: c.trackingNumber,
                        })}
                        icon={Download}
                        download
                        tipSide="end"
                      />
                    </RowActions>
                  </div>
                </article>
              ))}
            </div>

            {matched > 0 && (
              <Pagination
                page={page}
                pages={pages}
                hrefFor={pageUrl}
                from={(page - 1) * PAGE_SIZE + 1}
                to={Math.min(page * PAGE_SIZE, matched)}
                total={matched}
                className="border-t border-border pt-3"
              />
            )}
          </>
        )}
      </section>
    </div>
  );
}
