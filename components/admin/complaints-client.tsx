"use client";

import { RefreshRecords } from "@/components/ui/refresh-records";
import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, ChevronDown, Download, Eye, FilePlus2, Printer, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/card";
import { BrandGraphicIcon } from "@/components/brand/artwork";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select } from "@/components/ui/field";
import { RowActionLink, RowActions } from "@/components/admin/row-actions";
import { StatusBadge } from "@/components/ui/status-badge";
import type { Barangay, Complaint } from "@/lib/types";
import { LocalizedText, useTranslation } from "@/components/i18n/language-provider";


const statuses = ["Submitted", "Under Review", "Assigned", "Hearing Scheduled", "In Progress", "Resolved", "Closed", "Rejected", "Reopened"];
const sorts = [["dateFiled:desc", "Newest filed first"], ["dateFiled:asc", "Oldest filed first"], ["status:asc", "Status"], ["trackingNumber:asc", "Tracking number"], ["title:asc", "Complaint title"], ["category:asc", "Category"], ["barangay:asc", "Barangay"]];
type Filters = { q: string; barangay: string; category: string; status: string; channel: string; sort: string };

export function ComplaintsClientView({ complaints, barangays, categories, filters, total, matched, page, hasLegacyAssigned, notice }: {
  complaints: Complaint[]; barangays: Barangay[]; categories: string[]; filters: Filters; total: number; matched: number; page: number; hasLegacyAssigned: boolean;
  /** One-off confirmation shown above the list, e.g. after a deletion. */
  notice?: string;
}) {
  const t = useTranslation();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [selectionPage, setSelectionPage] = useState(`${JSON.stringify(filters)}:${page}`);
  const key = `${JSON.stringify(filters)}:${page}`;
  if (selectionPage !== key) { setSelectionPage(key); setSelected(new Set()); }
  const pages = Math.max(1, Math.ceil(matched / 8));
  function pageUrl(p: number) {
    const query = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => { if (v && v !== "All") query.set(k, v); });
    query.set("page", String(p));
    return `/admin/complaints?${query}`;
  }
  const allSelected = complaints.length > 0 && complaints.every(c => selected.has(c.id));
  const control = "space-y-1 text-[13px] font-medium text-text-secondary";
  const activeFilters = [filters.q, ...[filters.barangay, filters.category, filters.status, filters.channel].filter(v => v !== "All"), filters.sort !== "dateFiled:desc" ? filters.sort : ""].filter(Boolean).length;
  return <div className="space-y-5">
    {notice && (
      <p
        role="status"
        className="flex items-center gap-2 rounded-md border border-[var(--success-200)] bg-[var(--success-50)] px-3.5 py-2.5 text-[14px] text-text-primary"
      >
        <CheckCircle2 size={16} className="shrink-0 text-brand-green" aria-hidden="true" />
        <LocalizedText>{notice}</LocalizedText>
      </p>
    )}
    <PageHeader
      icon={<BrandGraphicIcon name="case-records" size={28} />}
      title="Complaints"
      description={<LocalizedText>Review and monitor records from every submission channel.</LocalizedText>}
    >
      <div className="flex flex-wrap gap-2">
        <RefreshRecords />
        <Link href="/admin/complaints/new" className="inline-flex min-h-11 items-center gap-2 rounded-md border border-border-strong bg-surface px-3.5 text-[13px] font-semibold transition-colors hover:bg-tint-50">
          <FilePlus2 size={15} /><LocalizedText>Record walk-in</LocalizedText>
        </Link>
        <a href="/api/export/complaints" download className="inline-flex min-h-11 items-center gap-2 rounded-md border border-border-strong bg-surface px-3.5 text-[13px] font-semibold transition-colors hover:bg-tint-50">
          <Download size={15} /><LocalizedText>Export all CSV</LocalizedText>
        </a>
      </div>
    </PageHeader>
    <details open className="group rounded-lg border border-border-tint bg-tint-50">
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2.5 px-4 py-3 text-[14px] font-semibold text-text-primary [&::-webkit-details-marker]:hidden">
        <SlidersHorizontal size={16} className="text-brand-blue" aria-hidden="true" />
        <LocalizedText>Search, filter &amp; sort
        </LocalizedText>{activeFilters > 0 && <span className="rounded-full bg-accent-100 px-2 py-0.5 text-[12px] text-accent-700">{activeFilters} <LocalizedText>active</LocalizedText></span>}
        <ChevronDown size={16} className="ml-auto text-text-muted transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
    <form action="/admin/complaints" method="get" className="border-t border-border-tint p-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className={control}><LocalizedText>Search</LocalizedText><Input name="q" type="search" defaultValue={filters.q} placeholder="Title, tracking number, name or person named" maxLength={200} /></label>
        <label className={control}><LocalizedText>Category</LocalizedText><Select name="category" defaultValue={filters.category}><option value="All" data-localize-option="true">All categories</option>{categories.map(c => <option key={c}>{c}</option>)}</Select></label>
        <label className={control}><LocalizedText>Status</LocalizedText><Select name="status" defaultValue={filters.status}><option value="All" data-localize-option="true">All statuses</option>{statuses.filter(c => c !== "Assigned" || hasLegacyAssigned || filters.status === "Assigned").map(c => <option value={c} key={c} data-localize-option="true">{c === "Assigned" ? "Assigned (legacy)" : c}</option>)}</Select></label>
        <label className={control}><LocalizedText>Channel</LocalizedText><Select name="channel" defaultValue={filters.channel}><option value="All" data-localize-option="true">All channels</option><option data-localize-option="true">Online</option><option data-localize-option="true">Walk-in</option></Select></label>
        {barangays.length > 1 && <label className={control}><LocalizedText>Barangay</LocalizedText><Select name="barangay" defaultValue={filters.barangay}><option value="All" data-localize-option="true">All barangays</option>{barangays.map(b => <option value={b.id} key={b.id}>{b.name}</option>)}</Select></label>}
        <label className={control}><LocalizedText>Sort by</LocalizedText><Select name="sort" defaultValue={filters.sort}>{sorts.filter(s => s[0] !== "barangay:asc" || barangays.length > 1).map(([v, label]) => <option value={v} key={v} data-localize-option="true">{label}</option>)}</Select></label>
      </div><div className="mt-4 flex flex-wrap items-center gap-3"><Button type="submit"><LocalizedText>Apply filters</LocalizedText></Button><Link href="/admin/complaints" className="touch-target-compact inline-flex items-center text-[14px] font-medium text-brand-blue underline"><LocalizedText>Clear filters</LocalizedText></Link><p role="status" className="text-[14px] text-text-secondary">{matched} <LocalizedText>of </LocalizedText>{total} <LocalizedText>records</LocalizedText></p></div>
    </form>
    </details>
    {selected.size > 0 && <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-surface p-3"><p>{selected.size} <LocalizedText>selected on this page</LocalizedText></p><a href={`/api/export/complaints?ids=${encodeURIComponent([...selected].join(","))}`} download className="text-brand-blue underline"><LocalizedText>Export selected</LocalizedText></a><Button type="button" variant="ghost" onClick={() => setSelected(new Set())}><LocalizedText>Clear selection</LocalizedText></Button></div>}
    <section aria-label={t("Complaint records")} className="space-y-3">
      {complaints.length > 0 && <label className="touch-target-compact inline-flex min-h-10 items-center gap-2 text-[14px]"><input type="checkbox" className="h-5 w-5" checked={allSelected} onChange={() => setSelected(allSelected ? new Set() : new Set(complaints.map(c => c.id)))} /> <LocalizedText>Select records on this page</LocalizedText></label>}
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
            <LocalizedText>New online submissions and walk-in records appear here after they are saved.</LocalizedText>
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
      ) : complaints.map(c => <article key={c.id} className="rounded-lg border border-border bg-surface p-4"><div className="flex flex-wrap items-start gap-3"><label className="touch-target-square-compact inline-flex shrink-0 items-start justify-center"><input className="mt-1 h-5 w-5 shrink-0" type="checkbox" aria-label={t("Select {trackingNumber}", { trackingNumber: c.trackingNumber })} checked={selected.has(c.id)} onChange={() => setSelected(prev => { const next = new Set(prev); if (next.has(c.id)) next.delete(c.id); else next.add(c.id); return next; })} /></label><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><Link href={`/admin/complaints/verify?next=${encodeURIComponent(`/admin/complaints/${c.id}`)}`} className="break-all text-[13px] font-semibold text-brand-blue underline">{c.trackingNumber}</Link><StatusBadge status={c.status} />{c.priority === "Urgent" && <span className="text-brand-red"><LocalizedText>Urgent</LocalizedText></span>}{c.channel === "Walk-in" && <span><LocalizedText>Walk-in</LocalizedText></span>}</div><h2 className="mt-2 text-[16px] font-semibold"><Link href={`/admin/complaints/verify?next=${encodeURIComponent(`/admin/complaints/${c.id}`)}`} className="hover:underline">{c.title}</Link></h2><p className="mt-2 break-words text-[13px] text-text-secondary">{c.isAnonymous ? <LocalizedText>Anonymous</LocalizedText> : c.complainantName} <LocalizedText>· </LocalizedText>{barangays.find(b => b.id === c.barangayId)?.name} <LocalizedText>· Filed </LocalizedText>{c.dateFiled} <LocalizedText>· </LocalizedText>{c.category}</p>{c.hearingAt && <p className="mt-1 text-[13px]"><LocalizedText>Hearing </LocalizedText>{c.hearingAt}</p>}</div><div className="ml-8 w-full sm:ml-0 sm:w-auto"><RowActions><RowActionLink href={`/admin/complaints/verify?next=${encodeURIComponent(`/admin/complaints/${c.id}`)}`} label={t("View {trackingNumber}", { trackingNumber: c.trackingNumber })} icon={Eye} tone="primary" tipSide="end" /><RowActionLink href={`/print/complaint?id=${c.id}`} label={t("Print {trackingNumber}", { trackingNumber: c.trackingNumber })} icon={Printer} download tipSide="end" /><RowActionLink href={`/api/export/complaints?ids=${encodeURIComponent(c.id)}`} label={t("Export {trackingNumber} as CSV", { trackingNumber: c.trackingNumber })} icon={Download} download tipSide="end" /></RowActions></div></div></article>)}
      {matched > 0 && <nav aria-label={t("Complaint pages")} className="flex flex-wrap items-center justify-between gap-3 pt-2"><p className="text-[14px]"><LocalizedText>Showing </LocalizedText>{(page - 1) * 8 + 1}<LocalizedText>–</LocalizedText>{Math.min(page * 8, matched)} <LocalizedText>of </LocalizedText>{matched}</p><div className="flex items-center gap-3">{page > 1 ? <Link className="touch-target-compact inline-flex min-h-10 items-center text-brand-blue underline" href={pageUrl(page - 1)}><LocalizedText>Previous</LocalizedText></Link> : <span className="text-text-muted"><LocalizedText>Previous</LocalizedText></span>}<span><LocalizedText>Page </LocalizedText>{page} <LocalizedText>of </LocalizedText>{pages}</span>{page < pages ? <Link className="touch-target-compact inline-flex min-h-10 items-center text-brand-blue underline" href={pageUrl(page + 1)}><LocalizedText>Next</LocalizedText></Link> : <span className="text-text-muted"><LocalizedText>Next</LocalizedText></span>}</div></nav>}
    </section>
  </div>;
}
