import type { Metadata } from "next";
import { RefreshRecords } from "@/components/ui/refresh-records";
import { getSession } from "@/lib/session-server";
import { PageHeader } from "@/components/ui/card";
import { getNotifications } from "@/lib/repository";
import { NotificationsList } from "@/components/admin/notifications-list";

export const metadata: Metadata = {
  title: "Notifications | BaraAction",
};

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const session = await getSession();
  const notifications = await getNotifications(session?.userId);

  return (
    <div className="space-y-5 max-w-4xl">
      <PageHeader
        eyebrow="Inbox"
        title="Notifications"
        description="Status changes, assignments and system advisories across the records you can see."
      />
      <RefreshRecords />
      <NotificationsList initial={notifications} />

    </div>
  );
}