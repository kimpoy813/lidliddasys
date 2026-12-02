import type { Metadata } from "next";
import { users } from "@/lib/data";
import { UsersTable } from "@/components/admin/users-table";

export const metadata: Metadata = {
  title: "User Management | BaraAction",
};

export default function UsersPage() {
  return <UsersTable initial={users} />;
}