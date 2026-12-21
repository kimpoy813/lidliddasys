import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/ui/card";
import { BrandGraphicIcon } from "@/components/brand/artwork";
import { LocalizedText } from "@/components/i18n/language-provider";
import { LuponRosterManager } from "@/components/kp/lupon-roster-manager";
import { getSession } from "@/lib/session-server";
import { getBarangays } from "@/lib/repository";
import { getKpCases, getLuponMembers } from "@/lib/kp-repository";
import { isAllowed } from "@/lib/config";
import { scopeFor } from "@/lib/scope";

export const metadata: Metadata = { title: "Lupon Roster | BaraAction" };
export const dynamic = "force-dynamic";

export default async function LuponPage({ searchParams }: { searchParams: Promise<{ barangayId?: string }> }) {
  const params = await searchParams;
  const session = await getSession();
  if (!session) redirect("/sign-in?next=/admin/kp/lupon");
  if (session.role === "resident") redirect("/resident");
  const scope = scopeFor(session);
  const [allBarangays, canManage] = await Promise.all([getBarangays(), isAllowed(session.role, "manage_lupon")]);
  const requested = scope.kind === "barangay" ? scope.barangayId ?? "" : params.barangayId ?? "";
  const barangayId = allBarangays.some((barangay) => barangay.id === requested)
    ? requested
    : scope.kind === "barangay"
      ? scope.barangayId ?? ""
      : allBarangays[0]?.id ?? "";
  const [members, cases] = await Promise.all([getLuponMembers(barangayId || undefined), getKpCases(barangayId || undefined)]);
  const barangay = allBarangays.find((entry) => entry.id === barangayId);

  return (
    <div className="space-y-5">
      <Link href="/admin/kp" className="touch-target-compact inline-flex items-center gap-1.5 text-[13px] text-text-secondary"><ArrowLeft size={15} aria-hidden="true" /><LocalizedText>Back to KP cases</LocalizedText></Link>
      <PageHeader icon={<BrandGraphicIcon name="case-records" size={28} />} title="Lupon roster and Pangkat" description={<LocalizedText message="Roster data and case selections for {barangay}." values={{ barangay: barangay?.name ?? "the selected barangay" }} />} />
      {session.role === "super_admin" && (
        <form action="/admin/kp/lupon" className="flex flex-wrap items-end gap-3 rounded-lg border border-border bg-surface p-4">
          <div><label htmlFor="roster-barangay" className="mb-1.5 block text-[13px] font-medium"><LocalizedText>Barangay</LocalizedText></label><select id="roster-barangay" name="barangayId" defaultValue={barangayId} className="form-control-size form-control-text rounded-md border border-border-strong bg-surface px-3">{allBarangays.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}</select></div>
          <button type="submit" className="touch-target-compact rounded-md border border-border-strong px-3 py-2 text-[13px] font-medium"><LocalizedText>View roster</LocalizedText></button>
        </form>
      )}
      <LuponRosterManager members={members} cases={cases} canManage={canManage} barangayId={barangayId} />
    </div>
  );
}
