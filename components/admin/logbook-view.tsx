"use client";

import { useMemo, useState } from "react";
import { Printer, Download, Search, ScrollText } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Input, Select, Label } from "@/components/ui/field";
import { LogbookStatusBadge } from "@/components/admin/logbook-status-badge";
import { Pagination } from "@/components/ui/pagination";
import { LocalizedText, useTranslation } from "@/components/i18n/language-provider";
import { csvRow } from "@/lib/csv";
import type { LogbookDisposition, LogbookEntry } from "@/lib/logbook";

const ALL = "All";

type SortKey = "dateReceived:desc" | "dateReceived:asc" | "referenceNumber:asc" | "status:asc" | "category:asc";

export function LogbookView({
  entries,
  barangayName,
  isMunicipal,
}: {
  entries: LogbookEntry[];
  barangayName: string | null;
  isMunicipal: boolean;
}) {
  const t = useTranslation();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(ALL);
  const [status, setStatus] = useState<LogbookDisposition | typeof ALL>(ALL);
  const [sort, setSort] = useState<SortKey>("dateReceived:desc");
  const [page, setPage] = useState(1);
  const LOG_PAGE_SIZE = 15;

  const categories = useMemo(
    () => Array.from(new Set(entries.map((e) => e.category))).sort(),
    [entries]
  );
  const statuses = useMemo(
    () => Array.from(new Set(entries.map((e) => e.finalStatus))) as LogbookDisposition[],
    [entries]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = entries.filter((e) => {
      if (category !== ALL && e.category !== category) return false;
      if (status !== ALL && e.finalStatus !== status) return false;
      if (q) {
        const hay = `${e.referenceNumber} ${e.complainantName} ${e.respondentName} ${e.natureOfComplaint} ${e.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    list.sort((a, b) => {
      switch (sort) {
        case "dateReceived:asc":
          return a.dateReceived.localeCompare(b.dateReceived) || a.referenceNumber.localeCompare(b.referenceNumber);
        case "referenceNumber:asc":
          return a.referenceNumber.localeCompare(b.referenceNumber);
        case "status:asc":
          return a.finalStatus.localeCompare(b.finalStatus);
        case "category:asc":
          return a.category.localeCompare(b.category) || a.dateReceived.localeCompare(b.dateReceived);
        case "dateReceived:desc":
        default:
          return b.dateReceived.localeCompare(a.dateReceived) || a.referenceNumber.localeCompare(b.referenceNumber);
      }
    });
    return list;
  }, [entries, query, category, status, sort]);

  // Page the table: a year of entries is hundreds of rows, and a render of
  // all of them is slow and unscannable. A filter change re-aims the list.
  const logPages = Math.max(1, Math.ceil(filtered.length / LOG_PAGE_SIZE));
  const safeLogPage = Math.min(page, logPages);
  const logRows = filtered.slice((safeLogPage - 1) * LOG_PAGE_SIZE, safeLogPage * LOG_PAGE_SIZE);

  function exportCsv() {
    const rows = [
      csvRow([
        "Reference No.",
        "Date Received",
        "Complainant",
        "Respondent",
        "Nature of Complaint",
        "Category",
        "Date of Hearing",
        "Hearings",
        "Proceedings",
        "Disposition / Settlement",
        "Final Status",
        "Date Resolved/Disposed",
        "Remarks",
        ...(isMunicipal ? ["Barangay"] : []),
      ]),
      ...filtered.map((e) =>
        csvRow([
          e.referenceNumber,
          e.dateReceived,
          e.complainantName,
          e.respondentName,
          e.natureOfComplaint,
          e.category,
          e.dateOfHearing ?? "",
          e.hearingCount,
          e.proceedings,
          e.dispositionDetail,
          e.finalStatus,
          e.dateResolved ?? "",
          e.remarks,
          ...(isMunicipal ? [e.barangayName ?? ""] : []),
        ])
      ),
    ];
    const body = `\uFEFF${rows.join("\r\n")}\r\n`;
    const blob = new Blob([body], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `complaint-logbook-${barangayName ? barangayName.replace(/\s+/g, "-").toLowerCase() : "all"}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-border-tint bg-tint-50 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
          <div className="flex-1">
            <Label htmlFor="logbook-search"><LocalizedText>Search</LocalizedText></Label>
            <div className="relative">
              <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-text-faint" aria-hidden="true" />
              <Input
                id="logbook-search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("Reference, complainant, respondent, or keyword")}
                className="pl-8"
              />
            </div>
          </div>
          <div className="w-full lg:w-48">
            <Label htmlFor="logbook-category"><LocalizedText>Category</LocalizedText></Label>
            <Select id="logbook-category" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value={ALL} data-localize-option="true">All</option>
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </Select>
          </div>
          <div className="w-full lg:w-64">
            <Label htmlFor="logbook-status"><LocalizedText>Status</LocalizedText></Label>
            <Select id="logbook-status" value={status} onChange={(e) => setStatus(e.target.value as LogbookDisposition | typeof ALL)}>
              <option value={ALL} data-localize-option="true">All</option>
              {statuses.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </Select>
          </div>
          <div className="w-full lg:w-52">
            <Label htmlFor="logbook-sort"><LocalizedText>Sort by</LocalizedText></Label>
            <Select id="logbook-sort" value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
              <option value="dateReceived:desc" data-localize-option="true">Newest received</option>
              <option value="dateReceived:asc" data-localize-option="true">Oldest received</option>
              <option value="referenceNumber:asc" data-localize-option="true">Reference number</option>
              <option value="status:asc" data-localize-option="true">Status</option>
              <option value="category:asc" data-localize-option="true">Category</option>
            </Select>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-text-secondary">
          <LocalizedText message={"Showing {count} of {total} logbook entr(y/ies)"} values={{ count: filtered.length, total: entries.length }} />
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={exportCsv}>
            <Download size={15} aria-hidden="true" /> <LocalizedText>Export CSV</LocalizedText>
          </Button>
          <ButtonLink href={`/print/logbook?barangay=${encodeURIComponent(barangayName ?? "")}`} variant="secondary" size="sm">
            <Printer size={15} aria-hidden="true" /> <LocalizedText>Print / PDF</LocalizedText>
          </ButtonLink>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border-strong bg-surface p-10 text-center">
          <ScrollText size={28} className="mx-auto text-text-faint" aria-hidden="true" />
          <p className="mt-3 text-[14px] font-medium text-text-primary"><LocalizedText>No logbook entries match your filters</LocalizedText></p>
          <p className="mt-1 text-[13px] text-text-muted"><LocalizedText>Every submitted complaint appears here once a record exists for it.</LocalizedText></p>
        </div>
      ) : (
        <div className="max-h-[640px] overflow-auto rounded-lg border border-border bg-surface shadow-xs">
          <table className="data-table min-w-[920px]">
            <thead className="sticky top-0">
              <tr>
                <th>Ref. No.</th>
                <th>Date Received</th>
                <th>Complainant</th>
                <th>Respondent</th>
                <th>Nature</th>
                <th>Hearing</th>
                <th>Proceedings</th>
                <th>Disposition</th>
                <th>Status</th>
                <th>Resolved</th>
                {isMunicipal && <th>Barangay</th>}
              </tr>
            </thead>
            <tbody>
              {logRows.map((e) => (
                <tr key={e.id}>
                  <td className="tnum whitespace-nowrap font-medium text-text-primary">{e.referenceNumber}</td>
                  <td className="tnum whitespace-nowrap text-text-secondary">{e.dateReceived}</td>
                  <td className="text-text-primary">{e.complainantName}</td>
                  <td className="text-text-primary">{e.respondentName}</td>
                  <td>
                    <div className="font-medium text-text-primary">{e.natureOfComplaint}</div>
                    <div className="text-[12px] text-text-muted">{e.category}</div>
                  </td>
                  <td className="whitespace-nowrap text-text-secondary">
                    {e.dateOfHearing ?? "—"}
                    {e.hearingCount > 0 && <div className="text-[12px] text-text-muted">{e.hearingCount} session(s)</div>}
                  </td>
                  <td className="max-w-[260px] text-text-secondary">{e.proceedings}</td>
                  <td className="max-w-[240px] text-text-secondary">{e.dispositionDetail}</td>
                  <td><LogbookStatusBadge status={e.finalStatus} /></td>
                  <td className="whitespace-nowrap text-text-secondary">{e.dateResolved ?? "—"}</td>
                  {isMunicipal && <td className="whitespace-nowrap text-text-secondary">{e.barangayName ?? "—"}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {filtered.length > 0 && (
        <Pagination
          page={safeLogPage}
          pages={logPages}
          onNavigate={setPage}
          from={(safeLogPage - 1) * LOG_PAGE_SIZE + 1}
          to={Math.min(safeLogPage * LOG_PAGE_SIZE, filtered.length)}
          total={filtered.length}
        />
      )}
    </div>
  );
}
