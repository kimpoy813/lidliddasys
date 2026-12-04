import type { Metadata } from "next";
import { PasswordForm } from "@/components/ui/password-form";
import { getBarangays, getUserById } from "@/lib/repository";
import { getSession } from "@/lib/session-server";
import { currentResident } from "@/lib/resident-session";
import { ProfileForm } from "./profile-forms";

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
          My Profile
        </h1>
        <p className="mt-1 text-[14px] text-text-secondary">
          Manage your personal information and account preferences.
        </p>
      </div>

      <ProfileForm user={account} barangays={barangays} />

      {/*
        These switches used to look saved but nothing was stored. They are shown
        as a description of what the office sends, without a false save action.
      */}
      <section className="rounded-lg border border-border bg-surface shadow-xs">
        <div className="border-b border-border px-5 py-4">
          <h2 className="text-[15px] font-semibold text-text-primary">Notifications you receive</h2>
          <p className="mt-0.5 text-[12.5px] text-text-muted">
            Always on for the account linked to your complaints.
          </p>
        </div>
        <ul className="divide-y divide-border">
          <li className="px-5 py-3.5">
            <p className="text-[13.5px] font-medium text-text-primary">Complaint status updates</p>
            <p className="mt-0.5 text-[12.5px] text-text-muted">
              Sent whenever your complaint moves to a new status.
            </p>
          </li>
          <li className="px-5 py-3.5">
            <p className="text-[13.5px] font-medium text-text-primary">Resolution notifications</p>
            <p className="mt-0.5 text-[12.5px] text-text-muted">
              Sent when your complaint is marked resolved.
            </p>
          </li>
        </ul>
      </section>

      <PasswordForm idPrefix="profile" title="Account security" />
    </div>
  );
}
