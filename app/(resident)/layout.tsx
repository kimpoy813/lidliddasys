import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { SessionProvider } from "@/lib/session";
import { ResidentShell } from "@/components/resident/resident-shell";
import { StorageNotice } from "@/components/ui/storage-notice";
import { ToastProvider } from "@/components/ui/toast";
import { getSession, roleAllowed } from "@/lib/session-server";
import { getUnreadNotificationCount } from "@/lib/repository";
import { isDatabaseConfigured } from "@/lib/db";

export const metadata: Metadata = {
  title: "Resident Portal | BaraAction",
};

export const dynamic = "force-dynamic";

/**
 * Resident workspace guard. Personal complaints are only ever shown to the
 * account that filed them, so this fails closed: no session, no access.
 */
export default async function ResidentLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();

  if (!session) redirect("/sign-in?next=/resident");
  if (!roleAllowed(session.role, "resident")) redirect("/admin/municipal");

  const unreadNotifications = await getUnreadNotificationCount(session.userId);

  return (
    <SessionProvider
      initialSession={{
        role: session.role,
        name: session.name,
        email: session.email,
        barangayId: session.barangayId,
      }}
    >
      <ToastProvider>
        <ResidentShell unreadNotifications={unreadNotifications}>
          {/* Resolved on the server; see components/ui/storage-notice.tsx. */}
          <StorageNotice configured={isDatabaseConfigured()} className="mb-5" />
          {children}
        </ResidentShell>
      </ToastProvider>
    </SessionProvider>
  );
}
