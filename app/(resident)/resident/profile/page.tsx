import type { Metadata } from "next";
import { PasswordForm } from "@/components/ui/password-form";
import { getBarangays, getUserById } from "@/lib/repository";
import { getSession } from "@/lib/session-server";
import { currentResident } from "@/lib/resident-session";
import { ProfileForm } from "./profile-forms";
import { LocalizedText } from "@/components/i18n/language-provider";


export const metadata: Metadata = {
  title: "My Profile | BaraAction",
};

export const dynamic = "force-dynamic";

export default async function ResidentProfilePage() {
  const [barangays, resident, session] = await Promise.all([
    getBarangays(),
    currentResident(),
    getSession(),
  ]);

  // The layout guarantees a resident session, so this loads exactly one row:
  // the account making the request.
  const account =
    (session ? await getUserById(session.userId) : null) ?? {
      id: `usr-${resident.email}`,
      name: resident.name,
      email: resident.email,
      role: "resident" as const,
      barangayId: barangays[0]?.id ?? "",
      createdAt: "",
      active: true,
    };

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div>
        <h1 className="font-heading text-[24px] font-bold tracking-tight text-text-primary">
          <LocalizedText>My Profile
        </LocalizedText></h1>
        <p className="mt-1 text-[14px] text-text-secondary">
          <LocalizedText>Manage your personal information and account preferences.
        </LocalizedText></p>
      </div>

      <ProfileForm user={account} barangays={barangays} />

      <section className="rounded-lg border border-border bg-surface px-5 py-4 shadow-xs">
        <h2 className="text-[15px] font-semibold text-text-primary"><LocalizedText>Complaint updates</LocalizedText></h2>
        <p className="mt-1 text-[14px] text-text-secondary">
          <LocalizedText>BaraAction creates in-system notices for selected events on complaints linked to your account. Check the Notifications page for new notices; email, SMS, and browser push alerts are not sent.
        </LocalizedText></p>
      </section>

      <PasswordForm idPrefix="profile" title="Account security" />
    </div>
  );
}
