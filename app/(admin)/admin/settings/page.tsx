import type { Metadata } from "next";
import { Save } from "lucide-react";
import { PageHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Checkbox } from "@/components/ui/field";

export const metadata: Metadata = {
  title: "Settings — BaraAction",
};

export default function SettingsPage() {
  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        title="Account Settings"
        description="Manage your account information, security, and notification preferences."
      />

      <section className="bg-surface border border-border rounded-lg">
        <div className="px-5 py-4 border-b border-border">
          <h2 className="text-[15px] font-semibold text-text-primary">
            Profile information
          </h2>
        </div>
        <div className="p-5 grid sm:grid-cols-2 gap-4">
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
        <div className="px-5 py-4 border-t border-border flex justify-end">
          <Button size="sm">
            <Save size={14} aria-hidden="true" />
            Save Changes
          </Button>
        </div>
      </section>

      <section className="bg-surface border border-border rounded-lg">
        <div className="px-5 py-4 border-b border-border">
          <h2 className="text-[15px] font-semibold text-text-primary">
            Change password
          </h2>
        </div>
        <div className="p-5 space-y-4">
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
        <div className="px-5 py-4 border-t border-border flex justify-end">
          <Button size="sm">Update Password</Button>
        </div>
      </section>

      <section className="bg-surface border border-border rounded-lg">
        <div className="px-5 py-4 border-b border-border">
          <h2 className="text-[15px] font-semibold text-text-primary">
            Notification preferences
          </h2>
        </div>
        <div className="p-5 space-y-4">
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
        <div className="px-5 py-4 border-t border-border flex justify-end">
          <Button size="sm">Save Preferences</Button>
        </div>
      </section>
    </div>
  );
}