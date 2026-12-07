import { getSession } from "@/lib/session-server";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getBarangays, getUsers } from "@/lib/repository";
import { UsersTable } from "@/components/admin/users-table";

export const metadata: Metadata = {
  title: "User Management | BaraAction",
};

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  if (session.role !== "super_admin") redirect("/admin/barangay");
  const [users, barangays] = await Promise.all([getUsers(), getBarangays()]);

  return <UsersTable initial={users} barangays={barangays} />;
}