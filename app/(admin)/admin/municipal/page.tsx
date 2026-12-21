import { addDaysToDateOnly, isValidDateOnly, manilaToday } from "@/lib/manila-date";
import { getSession } from "@/lib/session-server";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import {
  Building2,
  FileText,
  Clock3,
  Loader,
  CheckCircle2,
  Download,
  FolderOpen,
  FilePlus2,
  Eye,
  Printer,
  ArrowRight,
} from "lucide-react";
import { PageHeader } from "@/components/ui/card";
import { BrandGraphicIcon } from "@/components/brand/artwork";
import { ButtonLink } from "@/components/ui/button";
import { Stat, StatRow } from "@/components/admin/stat";
import { StatusBadge } from "@/components/ui/status-badge";
import { countByBarangay } from "@/lib/dataset";
import { getBarangays, getComplaints, getUsers } from "@/lib/repository";
import { FirstRunPanel } from "@/components/admin/first-run-panel";
import { OverviewFilters } from "@/components/admin/overview-filters";
import { RowActionLink, RowActions } from "@/components/admin/row-actions";
import { LocalizedText } from "@/components/i18n/language-provider";


export const metadata: Metadata = {
  title: "Municipal Overview | BaraAction",
};

export const dynamic = "force-dynamic";

/**
 * The Manila calendar day the range starts on, or null for "all time".
 * Compared as date-only strings against complaints' dateFiled values, so the
 * boundary day is the same on a UTC server, a Manila server, or anywhere else.
 */
function rangeStart(range: string): string | null {
  if (range === "all") return null;
  const days = Number(range);
  const span = Number.isFinite(days) && days > 0 ? days : 90;
  return addDaysToDateOnly(manilaToday(), -Math.trunc(span));
}

export default async function MunicipalOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; barangay?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  if (session.role !== "super_admin") redirect("/admin/barangay");
  const params = await searchParams;
  const range = params.range === "all" ? "all" : params.range ?? "90";
  const barangayFilter = params.barangay ?? "all";

  const [allComplaints, barangays, users] = await Promise.all([
    getComplaints(),
    getBarangays(),
    getUsers(),
  ]);

  // One filter pass, then every figure below is derived from the result. The
  // header controls and the numbers can therefore never disagree.
  const start = rangeStart(range);
  const complaints = allComplaints.filter((c) => {
    if (barangayFilter !== "all" && c.barangayId !== barangayFilter) return false;
    if (!start) return true;
    return isValidDateOnly(c.dateFiled) && c.dateFiled >= start;
  });
  const total = complaints.length;
  const pending = complaints.filter((c) =>
    ["Submitted", "Under Review", "Reopened"].includes(c.status)
  ).length;
  const inProgress = complaints.filter((c) =>
    c.status === "In Progress"
  ).length;
  const resolved = complaints.filter((c) => c.status === "Resolved").length;
  const barangayRows = countByBarangay(complaints, barangays);
  // A brand-new deployment has nothing to chart. Showing six zeroes over two
  // blank tables reads as a broken page, so the empty case gets a checklist
  // instead and the analytics return on the first real record.
  const isEmptyRegister = allComplaints.length === 0;
  const staffCount = users.filter((u) => u.role !== "resident").length;
  return (
    <div className="space-y-6">
      <PageHeader
        icon={<BrandGraphicIcon name="reports" size={28} />}
        title="Municipal Overview"
        description="Monitor complaint handling activities across participating barangays."
      >
        <OverviewFilters
          barangays={barangays.map((b) => ({ id: b.id, name: b.name }))}
          range={range}
          barangay={barangayFilter}
        />
        <ButtonLink href="/admin/reports" variant="secondary" size="regular">
          <Download size={15} aria-hidden="true" />
          <LocalizedText>Export Report</LocalizedText>
        </ButtonLink>
      </PageHeader>

      {isEmptyRegister && (
        <FirstRunPanel hasBarangays={barangays.length > 0} staffCount={staffCount} />
      )}

      {/* A filter that matches nothing is not an empty register: say so, and
          offer the way out, instead of showing six zeroes and blank charts. */}
      {!isEmptyRegister && complaints.length === 0 && (
        <section className="rounded-lg border border-border-tint bg-tint-25 px-5 py-8 text-center">
          <p className="text-[13.5px] font-medium text-text-primary">
            <LocalizedText>Nothing filed in this view
          </LocalizedText></p>
          <p className="mx-auto mt-1 max-w-[52ch] text-[14px] leading-relaxed text-text-muted">
            <LocalizedText>No complaint matches the current date range and barangay. The
            register itself is not empty.
          </LocalizedText></p>
          <Link
            href="/admin/municipal?range=all"
            className="mt-2.5 inline-flex text-[13px] font-medium text-brand-blue hover:underline"
          >
            <LocalizedText>Clear the filters
          </LocalizedText></Link>
        </section>
      )}

      {complaints.length > 0 && (
        /* Five figures and nothing else. This used to carry six charts as well,
           which made the overview a second copy of Data Analytics: a person
           opening the workspace to answer "how much came in this month" had to
           scroll past a donut, an ageing chart, a per-barangay bar chart and a
           category chart to reach the register. The charts live on
           /admin/analytics, which is linked in the header below. */
        <StatRow>
          <Stat label="Barangays" value={barangays.length} detail="Participating" icon={Building2} accent="navy" />
          <Stat label="Total Complaints" value={total} detail="Current period" icon={FileText} accent="blue" />
          <Stat label="Pending" value={pending} detail="Awaiting review" icon={Clock3} accent="gold" />
          <Stat label="In Progress" value={inProgress} detail="Being acted on" icon={Loader} accent="blue" />
          <Stat label="Resolved" value={resolved} detail="Completed" icon={CheckCircle2} accent="green" />
        </StatRow>
      )}

      {complaints.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-y border-border-tint py-2">
          <p className="text-[14px] text-text-muted">
            <LocalizedText>Figures cover the selected period. Charts and breakdowns are in Analytics.
          </LocalizedText></p>
          <Link
            href="/admin/analytics"
            className="touch-target-compact inline-flex min-h-9 items-center gap-1.5 text-[13.5px] font-medium text-brand-blue hover:underline"
          >
            <LocalizedText>Open Data Analytics
            </LocalizedText><ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      )}

      {/* Barangay monitoring table: central element */}
      <section className="overflow-hidden rounded-lg border border-border bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-border">
          <div>
            <h2 className="text-[15px] font-semibold text-text-primary">
              <LocalizedText>Barangay monitoring
            </LocalizedText></h2>
            <p className="mt-0.5 text-[13px] text-text-muted">
              <LocalizedText>Complaint handling summary by participating barangay
            </LocalizedText></p>
          </div>
          <Link
            href="/admin/barangays"
            className="touch-target-compact inline-flex items-center gap-1 text-[13px] font-medium text-brand-blue hover:underline"
          >
            <LocalizedText>Manage barangays
          </LocalizedText></Link>
        </div>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th><LocalizedText>Barangay</LocalizedText></th>
                <th className="text-right"><LocalizedText>Total</LocalizedText></th>
                <th className="text-right"><LocalizedText>Pending</LocalizedText></th>
                <th className="text-right"><LocalizedText>In Progress</LocalizedText></th>
                <th className="text-right"><LocalizedText>Resolved</LocalizedText></th>
                <th className="text-right"><LocalizedText>Closed</LocalizedText></th>
                <th><LocalizedText>Latest Activity</LocalizedText></th>
                <th className="text-right"><LocalizedText>Actions</LocalizedText></th>
              </tr>
            </thead>
            <tbody>
              {barangayRows.map((row) => (
                <tr key={row.barangay}>
                  <td className="font-medium">{row.barangay}</td>
                  <td className="tnum text-right">{row.total}</td>
                  <td className="tnum text-right text-text-secondary">{row.pending}</td>
                  <td className="tnum text-right text-text-secondary">{row.inProgress}</td>
                  <td className="tnum text-right text-text-secondary">{row.resolved}</td>
                  <td className="tnum text-right text-text-secondary">{row.closed}</td>
                  <td className="tnum text-text-secondary">{row.latest}</td>
                  <td className="text-right">
                    <RowActions>
                      <RowActionLink
                        href={`/admin/complaints?barangay=${row.barangayId}`}
                        label={`View complaint records for ${row.barangay}`}
                        icon={FolderOpen}
                        tone="primary"
                      />
                      <RowActionLink
                        href={`/admin/complaints/new?barangay=${row.barangayId}`}
                        label={`Encode a walk-in complaint for ${row.barangay}`}
                        icon={FilePlus2}
                      />
                    </RowActions>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="overflow-hidden rounded-lg border border-border bg-surface">
        <div className="px-4 py-3 border-b border-border">
          <h2 className="text-[15px] font-semibold text-text-primary">
            <LocalizedText>Recent complaint records
          </LocalizedText></h2>
        </div>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th><LocalizedText>Tracking Number</LocalizedText></th>
                <th><LocalizedText>Complaint</LocalizedText></th>
                <th><LocalizedText>Barangay</LocalizedText></th>
                <th><LocalizedText>Date Filed</LocalizedText></th>
                <th><LocalizedText>Status</LocalizedText></th>
                <th className="text-right"><LocalizedText>Actions</LocalizedText></th>
              </tr>
            </thead>
            <tbody>
              {complaints.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center">
                    <p className="text-[13px] font-medium text-text-secondary">
                      <LocalizedText>No complaint records yet
                    </LocalizedText></p>
                    <p className="mx-auto mt-1 max-w-[46ch] text-[12.5px] leading-relaxed text-text-muted">
                      <LocalizedText>Records appear here in the order they are filed — online by
                      residents, or encoded at the hall.
                    </LocalizedText></p>
                    <Link
                      href="/admin/complaints/new"
                      className="mt-2.5 inline-flex items-center gap-1 text-[13px] font-medium text-brand-blue hover:underline"
                    >
                      <LocalizedText>Encode the first filing
                      </LocalizedText><span aria-hidden="true">→</span>
                    </Link>
                  </td>
                </tr>
              )}
              {complaints.slice(0, 6).map((c) => (
                <tr key={c.id}>
                  <td className="tnum font-medium text-brand-blue">
                    <Link href={`/admin/complaints/${c.id}`} className="hover:underline">
                      {c.trackingNumber}
                    </Link>
                  </td>
                  <td className="max-w-[320px] truncate">{c.title}</td>
                  <td className="text-text-secondary">
                    {barangays.find((b) => b.id === c.barangayId)?.name}
                  </td>
                  <td className="tnum text-text-secondary">{c.dateFiled}</td>
                  <td>
                    <StatusBadge status={c.status} />
                  </td>
                  <td className="text-right">
                    <RowActions>
                      <RowActionLink
                        href={`/admin/complaints/${c.id}`}
                        label={`Open ${c.trackingNumber}`}
                        icon={Eye}
                        tone="primary"
                      />
                      <RowActionLink
                        href={`/print/complaint?id=${c.id}`}
                        label={`Print ${c.trackingNumber}`}
                        icon={Printer}
                        download
                      />
                    </RowActions>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}