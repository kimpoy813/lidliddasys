import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/card";
import { Input, Label, Select, Checkbox } from "@/components/ui/field";
import { SettingsSection } from "@/components/ui/settings-form";

export const metadata: Metadata = {
  title: "Settings | BaraAction",
};

export default function SettingsPage() {
  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        title="Account Settings"
        description="Manage your account information, security, and notification preferences."
      />

      <SettingsSection title="Profile information" saveLabel="Save Changes" confirmation="Profile saved for this session.">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="settings-name">Full name</Label>
              <Input id="settings-name" defaultValue="DILG Municipal Office" />
            </div>
            <div>
              <Label htmlFor="settings-email">Email address</Label>
              <Input id="settings-email" type="email" defaultValue="admin@lidlidda.gov.ph" />
            </div>
            <div>
              <Label htmlFor="settings-contact">Contact number</Label>
              <Input id="settings-contact" defaultValue="(077) 633-0100" className="tnum" />
            </div>
            <div>
              <Label htmlFor="settings-role">Role</Label>
              <Input id="settings-role" defaultValue="Super Administrator" disabled />
            </div>
          </div>
      </SettingsSection>

      <SettingsSection title="Change password" saveLabel="Update Password" confirmation="Password update is disabled in demonstration mode.">
          <div className="space-y-4">
            <div>
              <Label htmlFor="current-password">Current password</Label>
              <Input id="current-password" type="password" autoComplete="current-password" />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="new-password">New password</Label>
                <Input id="new-password" type="password" autoComplete="new-password" />
              </div>
              <div>
                <Label htmlFor="confirm-password">Confirm new password</Label>
                <Input id="confirm-password" type="password" autoComplete="new-password" />
              </div>
            </div>
          </div>
      </SettingsSection>

      <SettingsSection title="Notification preferences" saveLabel="Save Preferences" confirmation="Notification preferences saved for this session.">
          <div className="space-y-4">
            <Checkbox
              id="notif-status"
              defaultChecked
              label="Complaint status updates"
              description="Receive notifications when a complaint status changes."
            />
            <Checkbox
              id="notif-assignment"
              defaultChecked
              label="Assignment notifications"
              description="Receive notifications when a complaint is assigned to you."
            />
            <Checkbox
              id="notif-system"
              defaultChecked
              label="System advisories"
              description="Receive maintenance and system update announcements."
            />
            <div className="pt-2">
              <Label htmlFor="notif-channel">Notification channel</Label>
              <Select id="notif-channel" className="sm:w-[280px]">
                <option>In-system and email</option>
                <option>In-system only</option>
                <option>Email only</option>
              </Select>
            </div>
          </div>
      </SettingsSection>
    </div>
  );
}