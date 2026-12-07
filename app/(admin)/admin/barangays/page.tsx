import { getSession } from "@/lib/session-server";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { FolderOpen, FilePlus2 } from "lucide-react";
import { PageHeader } from "@/components/ui/card";
import { getBarangays, getComplaints } from "@/lib/repository";
import { AddBarangayButton } from "@/components/admin/add-barangay";
import { RowActionLink, RowActions } from "@/components/admin/row-actions";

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
        title="Participating barangays"
        description="The municipalities that file into this register, and the office accountable for each."
      >
        <AddBarangayButton />
      </PageHeader>

      {/* One ruled register: every barangay, its captain, its load. The three
          cards under it used to repeat the first three rows back as decoration;
          the register itself is what the page is for. */}
      <div className="overflow-hidden border border-border bg-surface">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-border bg-tint-25 px-4 py-2.5">
          <h2 className="text-[13px] font-semibold text-text-primary">Register of barangays</h2>
          <p className="num text-[11.5px] text-text-muted">
            {barangays.length} active · {barangays.reduce((s, b) => s + b.population, 0).toLocaleString()} residents
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th className="w-10 text-right">#</th>
                <th>Barangay</th>
                <th>District</th>
                <th>Barangay captain</th>
                <th>Contact</th>
                <th className="text-right">Population</th>
                <th className="text-right">Records</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {barangays.map((b, i) => {
                const count = complaints.filter((c) => c.barangayId === b.id).length;
                return (
                  <tr key={b.id}>
                    <td className="num text-right text-[11.5px] text-text-faint">
                      {String(i + 1).padStart(2, "0")}
                    </td>
                    <td>
                      <Link
                        href={`/admin/complaints?barangay=${b.id}`}
                        className="font-medium text-text-primary hover:underline"
                      >
                        {b.name}
                      </Link>
                    </td>
                    <td className="text-text-secondary">{b.district}</td>
                    <td className="text-text-secondary">{b.captain}</td>
                    <td className="num text-text-secondary">{b.contact}</td>
                    <td className="num text-right text-text-secondary">
                      {b.population.toLocaleString()}
                    </td>
                    <td className="num text-right font-medium">
                      {count === 0 ? <span className="text-text-faint">0</span> : count}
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
        <div className="border-t border-border px-4 py-2.5">
          <p className="text-[11.5px] text-text-muted">
            A record count of zero means the barangay has joined but nothing has been
            filed under it yet.
          </p>
        </div>
      </div>
    </div>
  );
}