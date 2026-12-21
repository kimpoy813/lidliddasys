import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/ui/card";
import { BrandGraphicIcon } from "@/components/brand/artwork";
import { LocalizedText } from "@/components/i18n/language-provider";
import { KpHolidaysManager } from "@/components/kp/kp-holidays-manager";
import { getSession } from "@/lib/session-server";
import { getBarangays } from "@/lib/repository";
import { getKpHolidays } from "@/lib/kp-repository";

export const metadata: Metadata = { title: "KP Holidays | BaraAction" };
export const dynamic = "force-dynamic";

export default async function KpSettingsPage() {
  const session = await getSession();
  if (!session) redirect("/sign-in?next=/admin/kp/settings");
  if (session.role !== "super_admin") redirect("/admin/kp");
  const [barangays, holidays] = await Promise.all([getBarangays(), getKpHolidays()]);
  return (
    <div className="space-y-5">
      <Link href="/admin/kp" className="touch-target-compact inline-flex items-center gap-1.5 text-[13px] text-text-secondary"><ArrowLeft size={15} aria-hidden="true" /><LocalizedText>Back to KP cases</LocalizedText></Link>
      <PageHeader icon={<BrandGraphicIcon name="case-records" size={28} />} title="KP holidays" description={<LocalizedText>Super-admin configuration for working-day guidance.</LocalizedText>} />
      <KpHolidaysManager holidays={holidays} barangays={barangays.map((barangay) => ({ id: barangay.id, name: barangay.name, active: barangay.active }))} />
    </div>
  );
}
