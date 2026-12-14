import type { Metadata } from "next";
import { RefreshRecords } from "@/components/ui/refresh-records";
import { getSession } from "@/lib/session-server";
import { PageHeader } from "@/components/ui/card";
import { BrandGraphicIcon } from "@/components/brand/artwork";
import { getNotificationMeta, getNotifications } from "@/lib/repository";
import { NOTIFICATION_PAGE_SIZE } from "@/lib/types";
import { NotificationFeed } from "@/components/notifications/notification-feed";

export const metadata: Metadata = {
  title: "Notifications | BaraAction",
};

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const session = await getSession();
  const [notifications, meta] = await Promise.all([
    getNotifications(session?.userId, { limit: NOTIFICATION_PAGE_SIZE }),
    getNotificationMeta(session?.userId),
  ]);

  return (
    <div className="space-y-5 max-w-4xl">
      <PageHeader
        icon={<BrandGraphicIcon name="notifications" size={28} />}
        title="Notifications"
        description="In-system notices for complaint filings and selected case events. Use Refresh to check for new notices; email, SMS, and browser push alerts are not sent."
      >
        <RefreshRecords />
      </PageHeader>
      <NotificationFeed
        initial={notifications}
        initialTotal={meta.total}
        initialUnread={meta.unread}
      />
    </div>
  );
}