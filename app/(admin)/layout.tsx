import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SessionProvider } from "@/lib/session";
import { AdminFrame } from "@/components/admin/admin-frame";
import { getSession, roleAllowed } from "@/lib/session-server";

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

  if (!session) redirect("/sign-in?next=/admin/municipal");
  if (!roleAllowed(session.role, "admin")) redirect("/resident");

  return (
    <SessionProvider
      initialSession={{
        role: session.role,
        name: session.name,
        email: session.email,
        barangayId: session.barangayId,
      }}
    >
      <AdminFrame>{children}</AdminFrame>
    </SessionProvider>
  );
}
