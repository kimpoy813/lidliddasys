import { getSession } from "@/lib/session-server";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { Download, ScrollText } from "lucide-react";
import { PageHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AuditClientView } from "@/components/admin/audit-client";
import { getAuditTrail } from "@/lib/repository";
import { LocalizedText } from "@/components/i18n/language-provider";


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
        icon={<ScrollText size={26} aria-hidden="true" />}
        title="Audit Trail"
        description="Selected administrative actions recorded by BaraAction. This log is not a complete history of every action."
      >
        <a href="/api/export/audit" download>
          <Button variant="secondary">
            <Download size={15} aria-hidden="true" />
            <LocalizedText>Export Log
          </LocalizedText></Button>
        </a>
      </PageHeader>

      <AuditClientView entries={auditTrail} />
    </div>
  );
}