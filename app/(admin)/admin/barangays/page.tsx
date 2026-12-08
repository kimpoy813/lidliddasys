import { getSession } from "@/lib/session-server";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { Building2, Users, Phone, MapPin, CheckCircle2, FolderOpen, FilePlus2 } from "lucide-react";
import { PageHeader } from "@/components/ui/card";
import { IconRow } from "@/components/ui/page";
import { getBarangays, getComplaints } from "@/lib/repository";
import { AddBarangayButton } from "@/components/admin/add-barangay";
import { RowActionLink, RowActions } from "@/components/admin/row-actions";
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

  return (
    <div className="space-y-5">
      <PageHeader
        title="Participating Barangays"
        description="Manage barangays participating in the centralized complaint handling system."
      >
        <AddBarangayButton />
      </PageHeader>

      <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-xs">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th><LocalizedText>Barangay</LocalizedText></th>
                <th><LocalizedText>District</LocalizedText></th>
                <th><LocalizedText>Barangay Captain</LocalizedText></th>
                <th><LocalizedText>Contact</LocalizedText></th>
                <th className="text-right"><LocalizedText>Population</LocalizedText></th>
                <th className="text-right"><LocalizedText>Complaints</LocalizedText></th>
                <th><LocalizedText>Status</LocalizedText></th>
                <th className="text-right"><LocalizedText>Actions</LocalizedText></th>
              </tr>
            </thead>
            <tbody>
              {barangays.map((b) => {
                const count = complaints.filter((c) => c.barangayId === b.id).length;
                return (
                  <tr key={b.id}>
                    <td>
                      <div className="flex items-center gap-2.5">
                        <Building2 size={16} className="text-text-muted shrink-0" aria-hidden="true" />
                        <span className="font-medium">{b.name}</span>
                      </div>
                    </td>
                    <td className="text-text-secondary">{b.district}</td>
                    <td className="text-text-secondary">{b.captain}</td>
                    <td className="tnum text-text-secondary">{b.contact}</td>
                    <td className="tnum text-right text-text-secondary">
                      {b.population.toLocaleString()}
                    </td>
                    <td className="tnum text-right font-medium">{count}</td>
                    <td>
                      <span className="inline-flex items-center gap-1.5 text-[13px] text-brand-green">
                        <CheckCircle2 size={14} aria-hidden="true" />
                        <LocalizedText>Active
                      </LocalizedText></span>
                    </td>
                    <td className="text-right">
                      <RowActions>
                        <RowActionLink
                          href={`/admin/complaints?barangay=${b.id}`}
                          label={`View complaint records for ${b.name}`}
                          icon={FolderOpen}
                          tone="primary"
                        />
                        <RowActionLink
                          href={`/admin/complaints/new?barangay=${b.id}`}
                          label={`Encode a walk-in complaint for ${b.name}`}
                          icon={FilePlus2}
                        />
                      </RowActions>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="px-5 py-3.5 border-t border-border">
          <p className="text-[13px] text-text-muted">
            <span className="tnum font-medium text-text-secondary">{barangays.length}</span> <LocalizedText>participating
            barangays · Total population:</LocalizedText>{" "}
            <span className="tnum">{barangays.reduce((s, b) => s + b.population, 0).toLocaleString()}</span>
          </p>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-5">
        {barangays.slice(0, 3).map((b) => (
          <div key={b.id} className="rounded-lg border border-border-tint bg-tint-50 p-5">
            <h2 className="text-[15px] font-semibold text-text-primary"><LocalizedText>Barangay </LocalizedText>{b.name}</h2>
            <dl className="mt-3 space-y-2.5 text-[13px]">
              <div>
                <dt className="sr-only"><LocalizedText>Address</LocalizedText></dt>
                <dd>
                  <IconRow icon={<MapPin size={14} aria-hidden="true" className="text-text-muted" />}>
                    <span className="on-tint-secondary text-text-secondary">{b.address}</span>
                  </IconRow>
                </dd>
              </div>
              <div>
                <dt className="sr-only"><LocalizedText>Barangay captain</LocalizedText></dt>
                <dd>
                  <IconRow icon={<Users size={14} aria-hidden="true" className="text-text-muted" />}>
                    <span className="on-tint-secondary text-text-secondary">{b.captain}</span>
                  </IconRow>
                </dd>
              </div>
              <div>
                <dt className="sr-only"><LocalizedText>Contact number</LocalizedText></dt>
                <dd>
                  <IconRow icon={<Phone size={14} aria-hidden="true" className="text-text-muted" />}>
                    <span className="on-tint-secondary tnum text-text-secondary">{b.contact}</span>
                  </IconRow>
                </dd>
              </div>
            </dl>
            <Link
              href="/admin/complaints"
              className="mt-4 inline-flex items-center gap-1 text-[13px] font-medium text-brand-blue hover:underline"
            >
              <LocalizedText>View complaint records
            </LocalizedText></Link>
          </div>
        ))}
      </div>
    </div>
  );
}