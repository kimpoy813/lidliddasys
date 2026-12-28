import { getSession } from "@/lib/session-server";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { Building2, CheckCircle2, CircleOff, FilePlus2, FolderOpen, MapPin, Phone } from "lucide-react";
import { PageHeader } from "@/components/ui/card";
import { IconRow } from "@/components/ui/page";
import { getBarangays, getComplaints } from "@/lib/repository";
import { AddBarangayButton } from "@/components/admin/add-barangay";
import { EditBarangayButton } from "@/components/admin/edit-barangay";
import { DeleteBarangayButton } from "@/components/admin/delete-barangay";
import { ToggleBarangayStatusButton } from "@/components/admin/toggle-barangay-status";
import { isRetiredBarangayId } from "@/lib/retired-barangays";
import { RowActionLink, RowActions } from "@/components/admin/row-actions";
import { Stat, StatRow } from "@/components/admin/stat";
import { LocalizedText } from "@/components/i18n/language-provider";

export const metadata: Metadata = {
  title: "Participating Barangays | BaraAction",
};

export const dynamic = "force-dynamic";

export default async function BarangaysPage() {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  if (session.role !== "super_admin") redirect("/admin/barangay");

  const [barangays, complaints] = await Promise.all([
    getBarangays(),
    getComplaints(),
  ]);
  const complaintCounts = new Map<string, number>();
  for (const complaint of complaints) {
    complaintCounts.set(
      complaint.barangayId,
      (complaintCounts.get(complaint.barangayId) ?? 0) + 1
    );
  }

  // Directory figures as one strip: how much of the municipality is wired in,
  // and how many records the directory points at.
  const activeCount = barangays.filter((barangay) => barangay.active).length;
  const unassignedRecords = complaints.filter(
    (complaint) => !barangays.some((barangay) => barangay.id === complaint.barangayId)
  ).length;

  return (
    <div className="space-y-5">
      <PageHeader
        icon={<Building2 size={26} aria-hidden="true" />}
        title="Participating Barangays"
        description="Manage the barangay directory used for complaint assignment and walk-in intake."
      >
        <AddBarangayButton />
      </PageHeader>

      <StatRow columns={5}>
        <Stat label="Barangays" value={barangays.length} detail="In the directory" accent="navy" />
        <Stat label="Active" value={activeCount} detail="Available for intake" accent="green" />
        <Stat label="Inactive" value={barangays.length - activeCount} detail="Not open for new filings" accent="red" />
        <Stat label="Complaint records" value={complaints.length} detail="Across the directory" accent="blue" />
        {unassignedRecords > 0 && (
          <Stat label="Unassigned records" value={unassignedRecords} detail="Barangay no longer listed" accent="gold" />
        )}
      </StatRow>

      <section className="overflow-hidden rounded-lg border border-border bg-surface shadow-xs" aria-labelledby="barangay-directory-heading">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
          <div>
            <h2 id="barangay-directory-heading" className="text-[15px] font-semibold text-text-primary">
              <LocalizedText>Barangay directory
            </LocalizedText></h2>
            <p className="mt-0.5 text-[13px] text-text-muted">
              <LocalizedText>Office contact details and complaint-record links
            </LocalizedText></p>
          </div>
          <p className="tnum text-[12.5px] text-text-muted" aria-live="polite">
            {barangays.filter((barangay) => barangay.active).length} <LocalizedText>active barangays</LocalizedText>
          </p>
        </div>

        {barangays.length === 0 ? (
          <div className="px-5 py-10 text-center" role="status">
            <Building2 size={22} className="mx-auto text-text-faint" aria-hidden="true" />
            <p className="mt-2 text-[14px] font-semibold text-text-primary">
              <LocalizedText>No barangays in the directory
            </LocalizedText></p>
            <p className="mt-1 text-[14px] text-text-secondary">
              <LocalizedText>Add a barangay to make it available for complaint records.
            </LocalizedText></p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <caption className="sr-only"><LocalizedText>Barangay directory, contact details and complaint record counts</LocalizedText></caption>
              <thead>
                <tr>
                  <th><LocalizedText>Barangay</LocalizedText></th>
                  <th><LocalizedText>Office and contact</LocalizedText></th>
                  <th className="text-right"><LocalizedText>Complaint records</LocalizedText></th>
                  <th><LocalizedText>Status</LocalizedText></th>
                  <th className="text-right"><LocalizedText>Actions</LocalizedText></th>
                </tr>
              </thead>
              <tbody>
                {barangays.map((barangay) => {
                  const count = complaintCounts.get(barangay.id) ?? 0;
                  const phone = barangay.contact.replace(/[^\d+]/g, "");
                  return (
                    <tr key={barangay.id}>
                      <td>
                        <IconRow icon={<Building2 size={16} className="text-text-muted" aria-hidden="true" />}>
                          <div className="min-w-0">
                            <p className="font-medium text-text-primary">{barangay.name}</p>
                            <p className="mt-0.5 text-[12.5px] text-text-muted">
                              <LocalizedText>District </LocalizedText>{barangay.district}
                            </p>
                          </div>
                        </IconRow>
                      </td>
                      <td>
                        <p className="text-[13px] font-medium text-text-primary">{barangay.captain}</p>
                        <IconRow
                          icon={<MapPin size={13} className="text-text-faint" aria-hidden="true" />}
                          className="mt-0.5 gap-1.5 text-[12.5px] text-text-secondary"
                        >
                          <span>{barangay.address}</span>
                        </IconRow>
                        {phone ? (
                          <a
                            href={`tel:${phone}`}
                            className="mt-0.5 touch-target-compact inline-flex min-h-9 items-center gap-1.5 text-[12.5px] text-brand-blue underline underline-offset-2"
                          >
                            <Phone size={12} aria-hidden="true" />
                            <span className="tnum">{barangay.contact}</span>
                          </a>
                        ) : (
                          <span className="mt-0.5 inline-flex min-h-9 items-center gap-1.5 text-[12.5px] text-text-muted">
                            <Phone size={12} aria-hidden="true" />
                            <span>{barangay.contact}</span>
                          </span>
                        )}
                      </td>
                      <td className="tnum text-right font-medium">{count}</td>
                      <td>
                        {barangay.active ? (
                          <span className="inline-flex items-center gap-1.5 text-[13px] text-brand-green">
                            <CheckCircle2 size={14} aria-hidden="true" />
                            <LocalizedText>Active</LocalizedText>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-[13px] text-text-muted">
                            <CircleOff size={14} aria-hidden="true" />
                            <LocalizedText>Inactive</LocalizedText>
                          </span>
                        )}
                      </td>
                      <td className="text-right">
                        <RowActions>
                          <EditBarangayButton barangay={barangay} />
                          <ToggleBarangayStatusButton barangay={barangay} />
                          {!barangay.active && isRetiredBarangayId(barangay.id) ? (
                            <DeleteBarangayButton barangay={barangay} />
                          ) : null}
                          <RowActionLink
                            href={`/admin/complaints?barangay=${encodeURIComponent(barangay.id)}`}
                            label={`View complaint records for ${barangay.name}`}
                            icon={FolderOpen}
                            tone="primary"
                          />
                          {barangay.active ? (
                            <RowActionLink
                              href={`/admin/complaints/new?barangay=${encodeURIComponent(barangay.id)}`}
                              label={`Record a walk-in complaint for ${barangay.name}`}
                              icon={FilePlus2}
                            />
                          ) : null}
                        </RowActions>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="border-t border-border px-4 py-3">
          <p className="text-[12.5px] text-text-muted">
            <LocalizedText>Complaint totals are derived from saved records.
            Use the status action to make a barangay active or inactive. Inactive rows are not
            available for new filings. A super administrator can permanently delete an inactive
            retired row after confirmation.</LocalizedText>
          </p>
        </div>
      </section>
    </div>
  );
}
