import { getSession } from "@/lib/session-server";
import { RefreshRecords } from "@/components/ui/refresh-records";
import { PageHeader } from "@/components/ui/card";
import { BrandGraphicIcon } from "@/components/brand/artwork";
import { getNotifications } from "@/lib/repository";
import { NotificationsList } from "@/components/admin/notifications-list";
import { LocalizedText } from "@/components/i18n/language-provider";


export const dynamic = "force-dynamic";

export default async function ResidentNotificationsPage() {
  const session = await getSession();
  const notifications = await getNotifications(session?.userId);
  return (
    <div className="max-w-3xl space-y-5">
      <PageHeader
        icon={<BrandGraphicIcon name="notifications" size={28} />}
        title="Notifications"
        description={
          <LocalizedText>In-system notices for selected events on complaints linked to your account. Use Refresh to check for new notices; email, SMS, and browser push alerts are not sent.</LocalizedText>
        }
      >
        <RefreshRecords />
      </PageHeader>
      <NotificationsList initial={notifications} workspace="resident" />
    </div>
  );
}
