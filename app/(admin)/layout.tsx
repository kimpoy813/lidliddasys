import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SessionProvider } from "@/lib/session";
import { AdminFrame } from "@/components/admin/admin-frame";
import { StorageNotice } from "@/components/ui/storage-notice";
import { getSession, roleAllowed } from "@/lib/session-server";
import { isDatabaseConfigured } from "@/lib/db";
import { getUnreadNotificationCount } from "@/lib/repository";

export const metadata: Metadata = {
  title: {
    default: "Administration | BaraAction",
    template: "%s | BaraAction",
  },
};

export const dynamic = "force-dynamic";

/**
 * Workspace guard.
 *
 * Every /admin route is server-rendered behind a real session. A resident or an
 * anonymous visitor is redirected to sign-in with a `next` parameter, so the
 * redirect itself never reveals whether an admin route exists.
 *
 * When no database is configured there is no way to authenticate anyone, so the
 * workspace is closed rather than open. Failing closed is the only safe default
 * for a system that holds complaint records.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();

  // No `next` target: which admin page is right depends on the role, and that
  // is not known until someone signs in.
  if (!session) redirect("/sign-in");
  // A temporary password the office set holds the workspace closed until the
  // holder chooses their own; see app/(auth)/set-password/page.tsx.
  if (session.mustChangePassword) redirect("/set-password");
  if (!roleAllowed(session.role, "admin")) redirect("/resident");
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
      <AdminFrame unreadNotifications={unreadNotifications}>
          {/* Decided here, on the server, and handed down as a prop. Reading the
              environment from the client frame made this render on deployments
              that were demonstrably connected to the database. */}
          <StorageNotice configured={isDatabaseConfigured()} className="mb-5" />
          {children}
        </AdminFrame>
    </SessionProvider>
  );
}
