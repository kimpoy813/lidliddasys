import type { Metadata } from "next";
import { getBarangays, getUsers } from "@/lib/repository";
import { UsersTable } from "@/components/admin/users-table";

export const metadata: Metadata = {
  title: "User Management | BaraAction",
};

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const [users, barangays] = await Promise.all([getUsers(), getBarangays()]);

  return <UsersTable initial={users} barangays={barangays} />;
}