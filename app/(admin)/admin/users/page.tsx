import type { Metadata } from "next";
import { UserPlus, Search, ShieldCheck, Building2, UserCircle2 } from "lucide-react";
import { PageHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { users, barangayName } from "@/lib/data";

export const metadata: Metadata = {
  title: "User Management — BaraAction",
};

const roleLabels = {
  super_admin: { label: "Super Administrator", color: "#10184A", bg: "#EDF1FA" },
  barangay_admin: { label: "Barangay Administrator", color: "#17657A", bg: "#E8F4F7" },
  resident: { label: "Resident", color: "#526071", bg: "#EEF1F4" },
};

export default function UsersPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        title="User Management"
        description="Manage authorized user accounts and role assignments across the system."
      >
        <Button>
          <UserPlus size={15} aria-hidden="true" />
          Add User
        </Button>
      </PageHeader>

      <div className="bg-surface border border-border rounded-lg p-3.5">
        <div className="flex flex-col md:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" aria-hidden="true" />
            <Input
              type="search"
              placeholder="Search by name or email"
              aria-label="Search users"
              className="pl-9 h-9"
            />
          </div>
          <Select aria-label="Filter by role" className="h-9 text-[13px] md:w-[200px]">
            <option>All roles</option>
            <option>Super Administrator</option>
            <option>Barangay Administrator</option>
            <option>Resident</option>
          </Select>
          <Select aria-label="Filter by status" className="h-9 text-[13px] md:w-[150px]">
            <option>All statuses</option>
            <option>Active</option>
            <option>Inactive</option>
          </Select>
        </div>
      </div>

      <div className="bg-surface border border-border rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Assigned Barangay</th>
                <th>Contact</th>
                <th>Date Created</th>
                <th>Status</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => {
                const role = roleLabels[user.role];
                return (
                  <tr key={user.id}>
                    <td>
                      <div className="flex items-center gap-2.5">
                        <UserCircle2 size={20} className="text-text-muted shrink-0" strokeWidth={1.5} aria-hidden="true" />
                        <span className="font-medium">{user.name}</span>
                      </div>
                    </td>
                    <td className="text-text-secondary">{user.email}</td>
                    <td>
                      <span
                        className="inline-flex items-center gap-1.5 rounded-sm px-2 py-[3px] text-[11.5px] font-medium"
                        style={{ color: role.color, backgroundColor: role.bg }}
                      >
                        {user.role === "super_admin" && <ShieldCheck size={12} aria-hidden="true" />}
                        {user.role === "barangay_admin" && <Building2 size={12} aria-hidden="true" />}
                        {role.label}
                      </span>
                    </td>
                    <td className="text-text-secondary">
                      {user.barangayId ? barangayName(user.barangayId) : "—"}
                    </td>
                    <td className="tnum text-text-secondary">{user.contact ?? "—"}</td>
                    <td className="tnum text-text-secondary">{user.createdAt}</td>
                    <td>
                      <span className="inline-flex items-center gap-1.5 text-[12.5px] text-brand-green">
                        <span className="h-1.5 w-1.5 rounded-full bg-brand-green" aria-hidden="true" />
                        Active
                      </span>
                    </td>
                    <td className="text-right">
                      <button type="button" className="text-[12.5px] font-medium text-brand-blue hover:underline">
                        Edit
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="px-5 py-3.5 border-t border-border">
          <p className="text-[12px] text-text-muted">
            <span className="tnum">{users.length}</span> registered accounts ·{" "}
            <span className="tnum">{users.filter((u) => u.role === "barangay_admin").length}</span> barangay
            administrators ·{" "}
            <span className="tnum">{users.filter((u) => u.role === "resident").length}</span> residents
          </p>
        </div>
      </div>
    </div>
  );
}