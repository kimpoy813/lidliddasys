"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  Download,
  FilePlus2,
  MoreHorizontal,
  ChevronLeft,
  ChevronRight,
  Eye,
  UserPlus,
  RefreshCw,
  Printer,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { StatusBadge } from "@/components/ui/status-badge";
import { complaints, barangays } from "@/lib/data";
import type { ComplaintStatus } from "@/lib/types";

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

const PAGE_SIZE = 8;

export default function ComplaintManagementPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [status, setStatus] = useState("All");
  const [channel, setChannel] = useState("All");
  const [barangay, setBarangay] = useState("All");
  const [page, setPage] = useState(1);
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  const categories = useMemo(
    () => ["All", ...Array.from(new Set(complaints.map((c) => c.category)))],
    []
  );

  const filtered = useMemo(() => {
    return complaints.filter((c) => {
      const matchesQuery =
        !query ||
        c.title.toLowerCase().includes(query.toLowerCase()) ||
        c.trackingNumber.toLowerCase().includes(query.toLowerCase());
      const matchesCategory = category === "All" || c.category === category;
      const matchesStatus = status === "All" || c.status === status;
      const matchesChannel = channel === "All" || c.channel === channel;
      const matchesBarangay = barangay === "All" || c.barangayId === barangay;
      return matchesQuery && matchesCategory && matchesStatus && matchesChannel && matchesBarangay;
    });
  }, [query, category, status, channel, barangay]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const hasFilters = query || category !== "All" || status !== "All" || channel !== "All" || barangay !== "All";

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
          <h1 className="font-heading text-[26px] font-bold tracking-tight text-text-primary leading-tight">
            Complaint Management
          </h1>
          <p className="mt-1 text-[14px] text-text-secondary max-w-2xl">
            Review, assign, and monitor complaint records from all submission
            channels.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <Link href="/admin/complaints/new">
            <Button variant="secondary">
              <FilePlus2 size={15} aria-hidden="true" />
              Record Walk-in Complaint
            </Button>
          </Link>
          <a href="/api/export/complaints" download>
            <Button variant="secondary">
              <Download size={15} aria-hidden="true" />
              Export Records
            </Button>
          </a>
        </div>
      </div>

      {/* Filter toolbar: compact, not card-per-filter */}
      <div className="bg-surface border border-border rounded-sm p-3.5">
        <div className="flex flex-col xl:flex-row gap-2.5">
          <div className="relative flex-1 min-w-[220px]">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" aria-hidden="true" />
            <Input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search by title or tracking number"
              aria-label="Search complaints"
              className="pl-9 h-9"
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 xl:flex">
            <Select
              aria-label="Filter by category"
              value={category}
              onChange={(e) => { setCategory(e.target.value); setPage(1); }}
              className="h-9 text-[14px] xl:w-[170px]"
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
              onChange={(e) => { setStatus(e.target.value); setPage(1); }}
              className="h-9 text-[14px] xl:w-[150px]"
            >
              <option value="All">All statuses</option>
              {statuses.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </Select>
            <Select
              aria-label="Filter by channel"
              value={channel}
              onChange={(e) => { setChannel(e.target.value); setPage(1); }}
              className="h-9 text-[14px] xl:w-[140px]"
            >
              <option value="All">All channels</option>
              <option value="Online">Online</option>
              <option value="Walk-in">Walk-in</option>
            </Select>
            <Select
              aria-label="Filter by barangay"
              value={barangay}
              onChange={(e) => { setBarangay(e.target.value); setPage(1); }}
              className="h-9 text-[14px] xl:w-[160px]"
            >
              <option value="All">All barangays</option>
              {barangays.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </Select>
          </div>
        </div>
        {hasFilters && (
          <div className="mt-2.5 flex items-center gap-2 text-[13px] text-text-muted">
            <span>
              Showing <span className="tnum font-medium text-text-secondary">{filtered.length}</span> of{" "}
              <span className="tnum">{complaints.length}</span> records
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-brand-blue hover:underline"
            >
              <X size={12} aria-hidden="true" />
              Clear filters
            </button>
          </div>
        )}
      </div>

      {/* Data table */}
      <div className="bg-surface border border-border rounded-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead className="sticky top-0">
              <tr>
                <th>Tracking Number</th>
                <th>Complaint Title</th>
                <th>Category</th>
                <th>Channel</th>
                <th>Barangay</th>
                <th>Date Filed</th>
                <th>Assigned Personnel</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-14 text-center">
                    <Search size={24} className="mx-auto text-text-muted" aria-hidden="true" />
                    <p className="mt-3 text-[14px] font-medium text-text-primary">
                      No complaint records found
                    </p>
                    <p className="mt-1 text-[13.5px] text-text-muted">
                      Adjust your search or filters to find the records you need.
                    </p>
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="mt-3 text-[13.5px] font-medium text-brand-blue hover:underline"
                    >
                      Clear all filters
                    </button>
                  </td>
                </tr>
              ) : (
                pageRows.map((c) => (
                  <tr key={c.id}>
                    <td className="tnum font-medium text-brand-blue whitespace-nowrap">
                      <Link href={`/admin/complaints/${c.id}`} className="hover:underline">
                        {c.trackingNumber}
                      </Link>
                    </td>
                    <td className="max-w-[240px]">
                      <span className="block truncate" title={c.title}>{c.title}</span>
                    </td>
                    <td className="text-text-secondary whitespace-nowrap">{c.category}</td>
                    <td className="text-text-secondary">{c.channel}</td>
                    <td className="text-text-secondary">
                      {barangays.find((b) => b.id === c.barangayId)?.name}
                    </td>
                    <td className="tnum text-text-secondary whitespace-nowrap">{c.dateFiled}</td>
                    <td className="text-text-secondary">
                      {c.assignedTo ?? <span className="text-text-muted">Unassigned</span>}
                    </td>
                    <td>
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="text-right">
                      <div className="relative inline-block">
                        <button
                          type="button"
                          onClick={() => setOpenMenu(openMenu === c.id ? null : c.id)}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-md text-text-muted hover:bg-[#F0F2F5] hover:text-text-secondary"
                          aria-label={`Actions for ${c.trackingNumber}`}
                          aria-expanded={openMenu === c.id}
                        >
                          <MoreHorizontal size={17} />
                        </button>
                        {openMenu === c.id && (
                          <>
                            <div
                              className="fixed inset-0 z-10"
                              onClick={() => setOpenMenu(null)}
                              aria-hidden="true"
                            />
                            <div className="absolute right-0 z-20 mt-1 w-48 rounded-md border border-border bg-surface py-1 shadow-md text-left">
                              <Link
                                href={`/admin/complaints/${c.id}`}
                                className="flex items-center gap-2 px-3 py-2 text-[13.5px] text-text-secondary hover:bg-[#F5F6F8]"
                              >
                                <Eye size={14} aria-hidden="true" /> View details
                              </Link>
                              <Link
                                href={`/admin/complaints/${c.id}`}
                                className="flex items-center gap-2 px-3 py-2 text-[13.5px] text-text-secondary hover:bg-[#F5F6F8]"
                              >
                                <UserPlus size={14} aria-hidden="true" /> Assign personnel
                              </Link>
                              <Link
                                href={`/admin/complaints/${c.id}`}
                                className="flex items-center gap-2 px-3 py-2 text-[13.5px] text-text-secondary hover:bg-[#F5F6F8]"
                              >
                                <RefreshCw size={14} aria-hidden="true" /> Update status
                              </Link>
                              <Link
                                href={`/print/complaint?id=${c.id}`}
                                className="flex items-center gap-2 px-3 py-2 text-[13.5px] text-text-secondary hover:bg-[#F5F6F8] border-t border-border mt-1 pt-2"
                              >
                                <Printer size={14} aria-hidden="true" /> Print record
                              </Link>
                            </div>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {filtered.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-t border-border">
            <p className="text-[13px] text-text-muted">
              Showing{" "}
              <span className="tnum font-medium text-text-secondary">
                {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filtered.length)}
              </span>{" "}
              of <span className="tnum">{filtered.length}</span> records
            </p>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border text-text-secondary hover:bg-[#F8F9FB] disabled:opacity-40 disabled:cursor-not-allowed"
                aria-label="Previous page"
              >
                <ChevronLeft size={16} />
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPage(p)}
                  className={`tnum inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-[13.5px] ${
                    p === currentPage
                      ? "bg-primary text-white font-medium"
                      : "border border-border text-text-secondary hover:bg-[#F8F9FB]"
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
                className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border text-text-secondary hover:bg-[#F8F9FB] disabled:opacity-40 disabled:cursor-not-allowed"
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