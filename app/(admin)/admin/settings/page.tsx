import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/card";
import { Label, Select } from "@/components/ui/field";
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
        title="Account Settings"
        description="Manage your account information, security, and notification preferences."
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

      {/*
        Notification preferences are not stored yet, so this form is presented
        as information rather than a save button that silently discards input.
        The channel is the municipal office's standing arrangement.
      */}
      <section className="rounded-lg border border-border bg-surface shadow-xs">
        <div className="border-b border-border px-5 py-4">
          <h2 className="text-[15px] font-semibold text-text-primary">Notification preferences</h2>
          <p className="mt-0.5 text-[12.5px] text-text-muted">
            How this office is notified about complaint activity.
          </p>
        </div>
        <div className="space-y-4 p-5">
          <div>
            <Label htmlFor="notif-channel">Notification channel</Label>
            <Select id="notif-channel" defaultValue="in-system-email" disabled className="sm:w-[280px]">
              <option value="in-system-email">In-system and email</option>
            </Select>
            <p className="mt-2 text-[12.5px] text-text-muted">
              Notifications are delivered in-system and by email to the office address
              on file. Individual preferences are configured by the DILG municipal office.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}