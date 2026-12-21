import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/ui/card";
import { BrandGraphicIcon } from "@/components/brand/artwork";
import { LocalizedText } from "@/components/i18n/language-provider";
import { ReferralPanel } from "@/components/kp/referral-panel";
import { getSession } from "@/lib/session-server";
import { getComplaintById } from "@/lib/repository";
import { getKpHolidays, getReferralsForComplaint } from "@/lib/kp-repository";
import { isAllowed } from "@/lib/config";
import { referralClientTypeForChannel } from "@/lib/referrals";

export const metadata: Metadata = { title: "New Referral | BaraAction" };
export const dynamic = "force-dynamic";

export default async function NewReferralPage({ searchParams }: { searchParams: Promise<{ complaintId?: string }> }) {
  const { complaintId = "" } = await searchParams;
  const session = await getSession();
  if (!session) redirect(`/sign-in?next=/admin/referrals/new?complaintId=${encodeURIComponent(complaintId)}`);
  if (session.role === "resident") redirect("/resident");
  const complaint = await getComplaintById(complaintId);
  if (!complaint || (session.role === "barangay_admin" && session.barangayId !== complaint.barangayId)) notFound();
  const [referrals, holidays, canManage] = await Promise.all([
    getReferralsForComplaint(complaint.id), getKpHolidays(complaint.barangayId), isAllowed(session.role, "manage_referrals"),
  ]);
  return <div className="space-y-5">
    <Link href={`/admin/complaints/${complaint.id}`} className="touch-target-compact inline-flex items-center gap-1.5 text-[13px] text-text-secondary"><ArrowLeft size={15} aria-hidden="true" /><LocalizedText>Back to complaint</LocalizedText></Link>
    <PageHeader icon={<BrandGraphicIcon name="case-records" size={28} />} title="Record a referral" description={<LocalizedText message="Structured referral and follow-up record for {trackingNumber}." values={{ trackingNumber: complaint.trackingNumber }} />} />
    <ReferralPanel complaintId={complaint.id} trackingNumber={complaint.trackingNumber} initialReferrals={referrals} holidays={holidays} canManage={canManage} defaultClientType={referralClientTypeForChannel(complaint.channel)} />
  </div>;
}
