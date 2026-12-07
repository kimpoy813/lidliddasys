import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/card";
import { PasswordForm } from "@/components/ui/password-form";
import { getSession } from "@/lib/session-server";
import { AdminProfileForm } from "./profile-form";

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

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        eyebrow="Your account"
        title="Settings"
        description="The details staff see beside your name in the audit trail, and the password you sign in with."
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
          Sign in to view and change your account details.
        </p>
      )}

      <PasswordForm idPrefix="settings" title="Change password" />

      <section className="border border-border bg-surface">
        <h2 className="border-b border-border bg-tint-25 px-4 py-2.5 text-[13px] font-semibold text-text-primary">
          Notifications
        </h2>
        <p className="px-4 py-3.5 text-[13px] leading-relaxed text-text-secondary">
          Complaint updates arrive in the notification list inside this workspace. Email
          notifications are not sent, and there are no delivery preferences to set.
        </p>
      </section>
    </div>
  );
}