import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/ui/card";
import { PermissionMatrix } from "@/components/admin/permission-matrix";
import { getPermissions } from "@/lib/config";
import { getSession } from "@/lib/session-server";

export const metadata: Metadata = {
  title: "Access Permissions | BaraAction",
};

export const dynamic = "force-dynamic";

/**
 * Access permissions (spec §8).
 *
 * What each of the three roles may do, editable by the municipal office. This
 * is the one place in the system where a permission is decided, so a reviewer
 * can see the whole access model on one screen instead of reading guards across
 * forty route handlers.
 */
export default async function PermissionsPage() {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  if (session.role !== "super_admin") redirect("/admin/barangay");

  const permissions = await getPermissions();

  return (
    <div className="space-y-6">
      <PageHeader
        icon={<ShieldCheck size={26} aria-hidden="true" />}
        title="Access Permissions"
        description="What each role may do in BaraAction. Changes apply to every account in that role."
      />
      <PermissionMatrix initial={permissions} />
    </div>
  );
}
