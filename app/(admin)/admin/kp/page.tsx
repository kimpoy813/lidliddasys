import { EmptyState } from "@/components/ui/empty-state";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ArrowRight, CalendarClock, Users } from "lucide-react";
import { PageHeader } from "@/components/ui/card";
import { BrandGraphicIcon } from "@/components/brand/artwork";
import { ButtonLink } from "@/components/ui/button";
import { LocalizedText } from "@/components/i18n/language-provider";
import { getSession } from "@/lib/session-server";
import { getBarangays, getComplaints } from "@/lib/repository";
import { getKpCases } from "@/lib/kp-repository";
import { scopeFor, scopeComplaints } from "@/lib/scope";

export const metadata: Metadata = { title: "KP Cases | BaraAction" };
export const dynamic = "force-dynamic";

export default async function KpCasesPage() {
  const session = await getSession();
  if (!session) redirect("/sign-in?next=/admin/kp");
  if (session.role === "resident") redirect("/resident");
  const scope = scopeFor(session);
  const barangayId = scope.kind === "barangay" ? scope.barangayId ?? "" : undefined;
  const [cases, complaints, barangays] = await Promise.all([
    getKpCases(barangayId),
    getComplaints(barangayId !== undefined ? { barangayId } : {}),
    getBarangays(),
  ]);
  const visibleComplaints = scopeComplaints(scope, complaints);
  const complaintById = new Map(visibleComplaints.map((complaint) => [complaint.id, complaint]));
  const visibleCases = cases.filter((item) => complaintById.has(item.complaintId));

  return (
    <div className="space-y-5">
      <PageHeader
        icon={<BrandGraphicIcon name="case-records" size={28} />}
        title="KP cases"
        description={<LocalizedText>Katarungang Pambarangay cases within your authorized barangay scope.</LocalizedText>}
      >
        <div className="flex flex-wrap gap-2">
          <ButtonLink href="/admin/kp/lupon" variant="secondary" size="sm"><Users size={15} aria-hidden="true" /><LocalizedText>Lupon roster</LocalizedText></ButtonLink>
          {session.role === "super_admin" && <ButtonLink href="/admin/kp/settings" variant="secondary" size="sm"><CalendarClock size={15} aria-hidden="true" /><LocalizedText>KP holidays</LocalizedText></ButtonLink>}
        </div>
      </PageHeader>

      {visibleCases.length === 0 ? (
        <EmptyState
          illustration="case-records"
          title={<LocalizedText>No KP cases in this view</LocalizedText>}
          action={<ButtonLink href="/admin/complaints" variant="secondary" size="sm"><LocalizedText>Open the complaint register</LocalizedText></ButtonLink>}
        >
          <LocalizedText>Open a covered complaint from its case record to begin.</LocalizedText>
        </EmptyState>
      ) : (
        <div className="overflow-hidden surface-panel">
          <ul className="divide-y divide-border">
            {visibleCases.map((item) => {
              const complaint = complaintById.get(item.complaintId);
              const barangay = barangays.find((entry) => entry.id === item.barangayId);
              return (
                <li key={item.id} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="tnum text-[13px] font-semibold text-brand-blue">{item.barangayCaseNo}</span>
                      <span className="rounded-full bg-tint-100 px-2.5 py-0.5 text-[12px] font-semibold text-text-secondary">{item.stage}</span>
                      <span className="rounded-full bg-tint-100 px-2.5 py-0.5 text-[12px] font-semibold text-text-secondary">{item.outcome}</span>
                    </div>
                    <p className="mt-1.5 text-[14px] font-medium text-text-primary">{complaint?.title ?? item.natureFor}</p>
                    <p className="mt-1 text-[12.5px] text-text-secondary"><LocalizedText>Barangay</LocalizedText> {barangay?.name ?? item.barangayId} · <LocalizedText>Filed</LocalizedText> <span className="tnum">{item.filedDate}</span></p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    {complaint && <ButtonLink href={`/admin/complaints/${complaint.id}`} variant="ghost" size="sm"><LocalizedText>Complaint</LocalizedText></ButtonLink>}
                    <ButtonLink href={`/admin/kp/${item.id}`} variant="secondary" size="sm"><LocalizedText>Open case</LocalizedText><ArrowRight size={14} aria-hidden="true" /></ButtonLink>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
