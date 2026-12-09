import type { Metadata } from "next";
import { RefreshRecords } from "@/components/ui/refresh-records";
import { getSession } from "@/lib/session-server";
import { PageHeader } from "@/components/ui/card";
import { BrandGraphicIcon } from "@/components/brand/artwork";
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
        icon={<BrandGraphicIcon name="notifications" size={28} />}
        title="Notifications"
        description="In-system notices for complaint filings and selected case events. Use Refresh to check for new notices; email, SMS, and browser push alerts are not sent."
      >
        <RefreshRecords />
      </PageHeader>
      <NotificationsList initial={notifications} />

    </div>
  );
}