import type { Metadata } from "next";
import { Settings } from "lucide-react";
import { PageHeader } from "@/components/ui/card";
import { PasswordForm } from "@/components/ui/password-form";
import { getSession } from "@/lib/session-server";
import { AdminProfileForm } from "./profile-form";
import { InterfaceTranslationSettings } from "@/components/admin/interface-translation-settings";
import { getInterfaceTranslationsEnabled } from "@/lib/system-settings";
import { LocalizedText } from "@/components/i18n/language-provider";


export const metadata: Metadata = {
  title: "Settings | BaraAction",
};

export const dynamic = "force-dynamic";

const ROLE_LABEL: Record<string, string> = {
  super_admin: "Super Administrator",
  barangay_admin: "Barangay Administrator",
  resident: "Resident",
};

export default async function SettingsPage() {
  // Only the signed-in administrator may edit these details, so read the
  // session rather than assuming "the first super admin" is the operator.
  const session = await getSession();
  const translationsEnabled = session?.role === "super_admin"
    ? await getInterfaceTranslationsEnabled()
    : undefined;

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        icon={<Settings size={26} aria-hidden="true" />}
        title="Account Settings"
        description="Manage your account information and security."
      />

      {session ? (
        <AdminProfileForm
          id={session.userId}
          name={session.name}
          email={session.email}
          roleLabel={ROLE_LABEL[session.role] ?? "Administrator"}
        />
      ) : (
        <p className="text-[13.5px] text-text-secondary">
          <LocalizedText>Sign in to view and change your account details.
        </LocalizedText></p>
      )}

      <PasswordForm idPrefix="settings" title="Change password" />

      {translationsEnabled !== undefined && (
        <InterfaceTranslationSettings initialEnabled={translationsEnabled} />
      )}

      <section className="rounded-lg border border-border bg-surface p-5">
        <h2 className="text-[15px] font-semibold text-text-primary"><LocalizedText>Notifications</LocalizedText></h2>
        <p className="mt-1 text-[14px] text-text-secondary"><LocalizedText>Selected complaint events create in-system notices. Email, SMS, browser push delivery, and notification preferences are not implemented.</LocalizedText></p>
      </section>
    </div>
  );
}