import type { Metadata } from "next";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Checkbox } from "@/components/ui/field";
import { barangays } from "@/lib/data";

export const metadata: Metadata = {
  title: "My Profile — BaraAction",
};

export default function ResidentProfilePage() {
  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight text-text-primary">
          My Profile
        </h1>
        <p className="mt-1 text-[13.5px] text-text-secondary">
          Manage your personal information and account preferences.
        </p>
      </div>

      <section className="bg-surface border border-border rounded-lg">
        <div className="px-5 py-4 border-b border-border">
          <h2 className="text-[15px] font-semibold text-text-primary">
            Personal information
          </h2>
        </div>
        <div className="p-5 grid sm:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="profile-first">First name</Label>
            <Input id="profile-first" defaultValue="Juan" />
          </div>
          <div>
            <Label htmlFor="profile-last">Last name</Label>
            <Input id="profile-last" defaultValue="Dela Cruz" />
          </div>
          <div>
            <Label htmlFor="profile-email">Email address</Label>
            <Input id="profile-email" type="email" defaultValue="juan.delacruz@example.com" />
          </div>
          <div>
            <Label htmlFor="profile-contact">Mobile number</Label>
            <Input id="profile-contact" defaultValue="0917-555-2001" className="tnum" />
          </div>
          <div>
            <Label htmlFor="profile-barangay">Barangay</Label>
            <Select id="profile-barangay" defaultValue="brgy-poblacion">
              {barangays.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="profile-address">Home address</Label>
            <Input id="profile-address" defaultValue="Purok 2, Poblacion, Lidlidda" />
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
            Notification preferences
          </h2>
        </div>
        <div className="p-5 space-y-4">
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
      </section>

      <section className="bg-surface border border-border rounded-lg">
        <div className="px-5 py-4 border-b border-border">
          <h2 className="text-[15px] font-semibold text-text-primary">
            Account security
          </h2>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <Label htmlFor="profile-current-password">Current password</Label>
            <Input id="profile-current-password" type="password" autoComplete="current-password" />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="profile-new-password">New password</Label>
              <Input id="profile-new-password" type="password" autoComplete="new-password" />
            </div>
            <div>
              <Label htmlFor="profile-confirm-password">Confirm new password</Label>
              <Input id="profile-confirm-password" type="password" autoComplete="new-password" />
            </div>
          </div>
          <div className="flex justify-end">
            <Button size="sm">Update Password</Button>
          </div>
        </div>
      </section>
    </div>
  );
}