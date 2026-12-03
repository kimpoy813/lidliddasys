import type { Metadata } from "next";
import { Checkbox, Input, Label } from "@/components/ui/field";
import { SettingsSection } from "@/components/ui/settings-form";
import { getBarangays, getUsers } from "@/lib/repository";
import { currentResident } from "@/lib/resident-session";
import { ProfileForm } from "./profile-forms";

export const metadata: Metadata = {
  title: "My Profile | BaraAction",
};

export const dynamic = "force-dynamic";

export default async function ResidentProfilePage() {
  const [barangays, users, resident] = await Promise.all([
    getBarangays(),
    getUsers(),
    currentResident(),
  ]);

  const account =
    users.find((u) => u.email.toLowerCase() === resident.email.toLowerCase()) ?? {
      id: "usr-resident-demo",
      name: resident.name,
      email: resident.email,
      role: "resident" as const,
      barangayId: "brgy-poblacion",
      createdAt: "2026-01-01",
      active: true,
    };

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div>
        <h1 className="font-heading text-[24px] font-bold tracking-tight text-text-primary">
          My Profile
        </h1>
        <p className="mt-1 text-[14px] text-text-secondary">
          Manage your personal information and account preferences.
        </p>
      </div>

      <ProfileForm user={account} barangays={barangays} />

      <SettingsSection
        title="Notification preferences"
        saveLabel="Save Preferences"
        confirmation="Notification preferences saved."
      >
        <div className="space-y-4">
          <Checkbox
            id="resident-notif-status"
            defaultChecked
            label="Complaint status updates"
            description="Receive notifications when your complaint status changes."
          />
          <Checkbox
            id="resident-notif-resolution"
            defaultChecked
            label="Resolution notifications"
            description="Receive a notification when your complaint is marked resolved."
          />
          <Checkbox
            id="resident-notif-advisory"
            label="System advisories"
            description="Receive maintenance and system update announcements."
          />
        </div>
      </SettingsSection>

      <SettingsSection
        title="Account security"
        saveLabel="Update Password"
        confirmation="Password change is not available in this demonstration build."
      >
        <div className="space-y-4">
          <div>
            <Label htmlFor="profile-current-password">Current password</Label>
            <Input
              id="profile-current-password"
              type="password"
              autoComplete="current-password"
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="profile-new-password">New password</Label>
              <Input
                id="profile-new-password"
                type="password"
                autoComplete="new-password"
              />
            </div>
            <div>
              <Label htmlFor="profile-confirm-password">Confirm new password</Label>
              <Input
                id="profile-confirm-password"
                type="password"
                autoComplete="new-password"
              />
            </div>
          </div>
        </div>
      </SettingsSection>
    </div>
  );
}
