import { getSession } from "@/lib/session-server";
import { RefreshRecords } from "@/components/ui/refresh-records";
import { getNotifications } from "@/lib/repository";
import { NotificationsList } from "@/components/admin/notifications-list";

export const dynamic = "force-dynamic";

export default async function ResidentNotificationsPage() {
  const session = await getSession();
  const notifications = await getNotifications(session?.userId);
  return (
    <div className="max-w-3xl space-y-5">
      <div>
        <h1 className="text-[24px] font-semibold text-text-primary">Notifications</h1>
        <p className="mt-1 text-[14px] text-text-secondary">In-system notices for selected events on complaints linked to your account. Use Refresh to check for new notices; email, SMS, and browser push alerts are not sent.</p>
      </div>
      <RefreshRecords />
      <NotificationsList initial={notifications} workspace="resident" />
    </div>
  );
}
