import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui/card";
import { notifications } from "@/lib/data";
import { NotificationsList } from "@/components/admin/notifications-list";

export const metadata: Metadata = {
  title: "Notifications | BaraAction",
};

export default function NotificationsPage() {
  return (
    <div className="space-y-5 max-w-4xl">
      <PageHeader
        title="Notifications"
        description="Updates on complaint status changes, assignments, and system advisories."
      />
      <NotificationsList initial={notifications} />
      <p className="text-[12px] text-text-muted">
        Notification preferences can be managed in{" "}
        <Link href="/admin/settings" className="text-brand-blue underline underline-offset-4">
          Account Settings
        </Link>
        .
      </p>
    </div>
  );
}