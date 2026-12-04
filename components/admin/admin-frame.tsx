"use client";

import { useSession } from "@/lib/session";
import { AdminShell } from "./admin-shell";

/**
 * The workspace chrome for every admin route.
 *
 * `StorageNotice` used to be rendered here. This file is a client component, so
 * the notice could not see `process.env` and reported a missing database on
 * every deployment, including ones reading live records. The notice is now
 * rendered by the server layout above this component.
 */
export function AdminFrame({
  children,
  unreadNotifications = 0,
}: {
  children: React.ReactNode;
  /**
   * Counted on the server and passed down. This is a client component, so it
   * cannot query the database itself — the same reason the storage notice moved
   * out of here.
   */
  unreadNotifications?: number;
}) {
  const session = useSession();
  const isSuper = session.role !== "barangay_admin";
  return (
    <AdminShell
      role={isSuper ? "super_admin" : "barangay_admin"}
      workspace={session.workspace}
      userName={session.name}
      userRoleLabel={isSuper ? "Super Administrator" : "Barangay Administrator"}
      unreadNotifications={unreadNotifications}
    >
      {children}
    </AdminShell>
  );
}
