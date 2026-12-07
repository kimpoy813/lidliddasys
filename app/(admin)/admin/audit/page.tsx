import { getSession } from "@/lib/session-server";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { Download } from "lucide-react";
import { PageHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AuditClientView } from "@/components/admin/audit-client";
import { getAuditTrail } from "@/lib/repository";

export const metadata: Metadata = {
  title: "Audit Trail | BaraAction",
};

export const dynamic = "force-dynamic";

export default async function AuditTrailPage() {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  if (session.role !== "super_admin") redirect("/admin/barangay");
  const auditTrail = await getAuditTrail();

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Accountability"
        title="Audit trail"
        description="Every sign-in, status change, account edit and export, in the order it happened. Entries are written once and never rewritten."
      >
        <a href="/api/export/audit" download>
          <Button variant="secondary">
            <Download size={15} aria-hidden="true" />
            Export Log
          </Button>
        </a>
      </PageHeader>

      <AuditClientView entries={auditTrail} />
    </div>
  );
}