"use client";

import { useSession } from "@/lib/session";
import { AdminShell } from "./admin-shell";
import { StorageNotice } from "@/components/ui/storage-notice";

export function AdminFrame({ children }: { children: React.ReactNode }) {
  const session = useSession();
  const isSuper = session.role !== "barangay_admin";
  return (
    <AdminShell
      role={isSuper ? "super_admin" : "barangay_admin"}
      workspace={session.workspace}
      userName={session.name}
      userRoleLabel={isSuper ? "Super Administrator" : "Barangay Administrator"}
    >
      <StorageNotice className="mb-5" />
      {children}
    </AdminShell>
  );
}