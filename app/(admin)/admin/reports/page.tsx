import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/card";
import { ReportsPicker } from "@/components/admin/reports-picker";
import { getBarangays } from "@/lib/repository";

export const metadata: Metadata = {
  title: "Reports | BaraAction",
};

const reports = [
  {
    title: "Municipal Complaint Summary",
    slug: "municipal-summary",
    description:
      "Consolidated complaint statistics, status distribution, and barangay comparison for the selected period.",
    period: "March 2026",
    type: "Municipal",
  },
  {
    title: "Barangay Complaint Report",
    slug: "barangay-report",
    description:
      "Detailed complaint records and actions taken for a specific barangay.",
    period: "March 2026",
    type: "Barangay",
  },
  {
    title: "Complaint Category Analysis",
    slug: "category-analysis",
    description:
      "Descriptive breakdown of complaints by category, channel, and resolution status.",
    period: "January to March 2026",
    type: "Analytical",
  },
  {
    title: "Personnel Assignment Report",
    slug: "personnel-assignment",
    description:
      "Summary of complaint assignments and documented actions by personnel.",
    period: "March 2026",
    type: "Administrative",
  },
  {
    title: "Audit Trail Report",
    slug: "audit-trail",
    description:
      "Log of significant system actions performed by authorized users.",
    period: "1 to 15 March 2026",
    type: "Compliance",
  },
];

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const barangays = await getBarangays();

  return (
    <div className="space-y-5">
      <PageHeader
        title="Reports"
        description="Printable reports drawn from the records you are authorized to view."
      />

      <ReportsPicker reports={reports} barangays={barangays} />

      <p className="text-[12px] text-text-muted">
        Every report carries the municipal seal, the reporting period, and the
        generation date, and prints to A4.
      </p>
    </div>
  );
}
