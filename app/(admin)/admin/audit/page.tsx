import type { Metadata } from "next";
import { Download, Search } from "lucide-react";
import { PageHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { getAuditTrail } from "@/lib/repository";

export const metadata: Metadata = {
  title: "Audit Trail | BaraAction",
};

export const dynamic = "force-dynamic";

export default async function AuditTrailPage() {
  const auditTrail = await getAuditTrail();

  return (
    <div className="space-y-5">
      <PageHeader
        title="Audit Trail"
        description="Record of significant actions performed by authorized users within the system."
      >
        <a href="/api/export/audit" download>
          <Button variant="secondary">
            <Download size={15} aria-hidden="true" />
            Export Log
          </Button>
        </a>
      </PageHeader>

      <div className="rounded-lg border border-border bg-surface shadow-xs p-3.5">
        <div className="flex flex-col md:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" aria-hidden="true" />
            <Input
              type="search"
              placeholder="Search by user, action, or target record"
              aria-label="Search audit trail"
              className="pl-9 h-9"
            />
          </div>
          <Select aria-label="Filter by role" className="h-9 text-[14px] md:w-[190px]">
            <option>All roles</option>
            <option>Super Administrator</option>
            <option>Barangay Administrator</option>
            <option>Resident</option>
            <option>Personnel</option>
          </Select>
          <Select aria-label="Filter by action" className="h-9 text-[14px] md:w-[180px]">
            <option>All actions</option>
            <option>Sign in</option>
            <option>File complaint</option>
            <option>Update status</option>
            <option>Assign personnel</option>
            <option>Export report</option>
          </Select>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-xs">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>User</th>
                <th>Role</th>
                <th>Action</th>
                <th>Target Record</th>
                <th>IP Address</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {auditTrail.map((entry) => (
                <tr key={entry.id}>
                  <td className="tnum text-text-secondary whitespace-nowrap">
                    {entry.timestamp}
                  </td>
                  <td className="font-medium whitespace-nowrap">{entry.actor}</td>
                  <td className="text-text-secondary whitespace-nowrap">{entry.role}</td>
                  <td className="whitespace-nowrap">{entry.action}</td>
                  <td className="text-brand-blue font-medium whitespace-nowrap">
                    {entry.target}
                  </td>
                  <td className="tnum text-text-muted">{entry.ipAddress}</td>
                  <td className="text-text-secondary max-w-[240px]">
                    <span className="block truncate" title={entry.details}>
                      {entry.details}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-5 py-3.5 border-t border-border">
          <p className="text-[13px] text-text-muted">
            Showing <span className="tnum">{auditTrail.length}</span> most recent entries.
            Audit records are retained in accordance with records management
            policies.
          </p>
        </div>
      </div>
    </div>
  );
}