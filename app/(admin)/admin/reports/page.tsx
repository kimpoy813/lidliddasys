import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/card";
import { ButtonLink } from "@/components/ui/button";
import { BrandGraphicIcon } from "@/components/brand/artwork";
import { ReportsPicker } from "@/components/admin/reports-picker";
import { getBarangays } from "@/lib/repository";
import { getSession } from "@/lib/session-server";
import { scopeFor, scopeBarangays } from "@/lib/scope";
import { LocalizedText } from "@/components/i18n/language-provider";


export const metadata: Metadata = {
  title: "Reports | BaraAction",
};

/**
 * The report library.
 *
 * `period` used to be a hand-typed label — "March 2026", "January to March
 * 2026" — printed beside every card whatever the reporting period selected
 * above it, so the library asserted a window it did not honour. The card now
 * states what the report covers; the dates come from the pickers.
 *
 * `municipalOnly` marks the report that only means something to the office
 * holding every barangay: a barangay administrator's copy covers one barangay,
 * so a "compare the barangays" summary is not offered to them at all.
 */
const reports = [
  {
    title: "Municipal Complaint Summary",
    slug: "municipal-summary",
    description:
      "Consolidated complaint statistics, status distribution, and barangay comparison for the selected period.",
    covers: "Consolidated figures for the selected period",
    type: "Municipal",
    municipalOnly: true,
  },
  {
    title: "Barangay Complaint Report",
    slug: "barangay-report",
    description:
      "Detailed complaint records and actions taken for a specific barangay.",
    covers: "Records for the selected barangay and period",
    type: "Barangay",
    municipalOnly: false,
  },
  {
    title: "Complaint Category Analysis",
    slug: "category-analysis",
    description:
      "Descriptive breakdown of complaints by category, channel, and resolution status.",
    covers: "Category and channel breakdown for the selected period",
    type: "Analytical",
    municipalOnly: false,
  },
  {
    title: "Audit Trail Report",
    slug: "audit-trail",
    description:
      "Log of significant system actions performed by authorized users.",
    covers: "Actions recorded in the selected period",
    type: "Compliance",
    municipalOnly: true,
  },
];

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  // A barangay administrator prints their own barangay's report. The picker
  // used to list the full barangay directory and let them choose one, and the print
  // page then quietly ignored the choice and printed their own — the "choice"
  // was decorative and the cards below were municipal-only.
  const [session, allBarangays] = await Promise.all([
    getSession(),
    getBarangays(),
  ]);
  const scope = scopeFor(session);
  const barangays = scopeBarangays(scope, allBarangays);
  const isMunicipal = scope.kind === "municipal";
  const available = isMunicipal
    ? reports
    : reports.filter((r) => !r.municipalOnly);

  return (
    <div className="space-y-5">
      <PageHeader
        icon={<BrandGraphicIcon name="reports" size={28} />}
        title="Reports"
        description={
          isMunicipal ? (
            <LocalizedText>Printable reports drawn from the records of every participating barangay.</LocalizedText>
          ) : (
            <LocalizedText
              message="Printable reports drawn from the records of Barangay {barangay}."
              values={{ barangay: barangays[0]?.name ?? "—" }}
            />
          )
        }
      />

      <ReportsPicker
        reports={available}
        barangays={barangays.map((b) => ({ id: b.id, name: b.name }))}
        lockedBarangayId={scope.barangayId}
      />

      <section className="rounded-lg border border-border bg-surface p-4">
        <h2 className="text-[15px] font-semibold"><LocalizedText>KP compliance</LocalizedText></h2>
        <p className="mt-1 text-[13px] text-text-secondary"><LocalizedText>Quarterly Lidlidda KP figures, barangay breakdown, validation checks, CSV, and print.</LocalizedText></p>
        <ButtonLink href="/admin/reports/kp-compliance" size="sm" className="mt-3"><LocalizedText>Open KP compliance report</LocalizedText></ButtonLink>
      </section>

      <p className="text-[12px] text-text-muted">
        <LocalizedText>Every report carries the municipal seal, the reporting period, and the
        generation date, and prints to A4.
      </LocalizedText></p>
    </div>
  );
}
