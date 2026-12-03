import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/card";
import { Input, Label, Select, Checkbox } from "@/components/ui/field";
import { SettingsSection } from "@/components/ui/settings-form";
import { getUsers } from "@/lib/repository";

export const metadata: Metadata = {
  title: "Settings | BaraAction",
};

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const users = await getUsers();
  const account =
    users.find((u) => u.role === "super_admin") ??
    users[0] ?? {
      id: "",
      name: "DILG Municipal Office",
      email: "admin@lidlidda.gov.ph",
    };

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        title="Account Settings"
        description="Manage your account information, security, and notification preferences."
      />

      <SettingsSection
        title="Profile information"
        saveLabel="Save Changes"
        confirmation="Profile details updated."
        onSave={async (data) => {
          "use server";
          const id = String(data.get("id") ?? "");
          const name = String(data.get("name") ?? "").trim();
          const email = String(data.get("email") ?? "").trim();
          if (!id || !name || !email) return;
          const { getSql, isDatabaseConfigured } = await import("@/lib/db");
          if (!isDatabaseConfigured()) return;
          const sql = getSql()!;
          await sql`UPDATE users SET name = ${name}, email = ${email} WHERE id = ${id}`;
        }}
      >
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="settings-name">Full name</Label>
              <Input id="settings-name" name="name" defaultValue={account.name} />
            </div>
            <div>
              <Label htmlFor="settings-email">Email address</Label>
              <Input id="settings-email" name="email" type="email" defaultValue={account.email} />
              <input type="hidden" name="id" value={account.id} />
            </div>
            <div>
              <Label htmlFor="settings-contact">Contact number</Label>
              <Input id="settings-contact" defaultValue="(077) 633-0100" className="tnum" readOnly />
            </div>
            <div>
              <Label htmlFor="settings-role">Role</Label>
              <Input id="settings-role" defaultValue="Super Administrator" disabled />
            </div>
          </div>
      </SettingsSection>

      <SettingsSection title="Change password" saveLabel="Update Password" confirmation="Password change is not available in this demonstration build.">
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

      <SettingsSection title="Notification preferences" saveLabel="Save Preferences" confirmation="Notification preferences saved.">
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