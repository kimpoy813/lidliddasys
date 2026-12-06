"use client";

import { useMemo, useState } from "react";
import { UserPlus, Pencil, Mail, ShieldCheck, Building2, UserCircle2 } from "lucide-react";
import { FilterBar } from "@/components/admin/filter-bar";
import { RowActionLink, RowActions } from "@/components/admin/row-actions";
import { RowActionButton } from "@/components/admin/row-action-button";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { Dialog } from "@/components/ui/dialog";
import { Label } from "@/components/ui/field";
import type { Barangay } from "@/lib/types";
import type { User } from "@/lib/types";

const roleLabels = {
  super_admin: { label: "Super Administrator", color: "#0C111D", bg: "#EEF4FF" },
  barangay_admin: { label: "Barangay Administrator", color: "var(--info-600)", bg: "#EEF8FA" },
  resident: { label: "Resident", color: "#526071", bg: "#F2F4F7" },
};

export function UsersTable({
  initial,
  barangays,
}: {
  initial: User[];
  barangays: Barangay[];
}) {
  const [users, setUsers] = useState(initial);
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("All");
  const [editing, setEditing] = useState<User | null>(null);
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", role: "resident" as User["role"] });

  const filtered = useMemo(() => {
    return users.filter((u) => {
      const matchesQuery =
        !query ||
        u.name.toLowerCase().includes(query.toLowerCase()) ||
        u.email.toLowerCase().includes(query.toLowerCase());
      const matchesRole = role === "All" || u.role === role;
      return matchesQuery && matchesRole;
    });
  }, [users, query, role]);

  async function saveEdit(event: React.FormEvent) {
    event.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/users/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: form.name, email: form.email, role: form.role }),
      });
      const json = (await res.json()) as { ok?: boolean; persisted?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setNotice(json.error ?? "Could not save the account.");
        return;
      }
      setUsers((prev) =>
        prev.map((u) =>
          u.id === editing.id ? { ...u, name: form.name, email: form.email, role: form.role } : u
        )
      );
      setEditing(null);
      setNotice("Account updated.");
    } catch {
      setNotice("Could not reach the server. Try again.");
    } finally {
      setSaving(false);
    }
  }

  async function addUser(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: form.name.split(" ")[0] || form.name,
          lastName: form.name.split(" ").slice(1).join(" "),
          email: form.email,
          role: form.role,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        persisted?: boolean;
        id?: string;
        error?: string;
        invite?: { path: string; expiresAt: string } | null;
      };
      if (!res.ok || !json.ok) {
        setNotice(json.error ?? "Could not add the account.");
        return;
      }
      const newUser: User = {
        id: json.id ?? `usr-${Date.now().toString(36)}`,
        name: form.name,
        email: form.email,
        role: form.role,
        createdAt: new Date().toISOString().slice(0, 10),
        active: true,
      };
      setUsers((prev) => [...prev, newUser]);
      setAdding(false);
      setForm({ name: "", email: "", role: "resident" });

      // A staff account has no password yet, so the invitation link is the
      // deliverable. It is shown once and expires in 72 hours.
      if (json.invite) {
        setNotice(
          `Account added. Invitation link (valid 72 hours, shown once): ${window.location.origin}${json.invite.path}`
        );
      } else {
        setNotice("Account added.");
      }
    } catch {
      setNotice("Could not reach the server. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="rounded-lg border border-border-tint bg-tint-50 px-5 py-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <span className="accent-rule block" aria-hidden="true" />
            <h1 className="mt-3 font-heading text-[23px] font-semibold leading-tight tracking-[-0.022em] text-text-primary">
              User Management
            </h1>
            <p className="on-tint-secondary mt-1.5 text-[14px] leading-relaxed text-text-secondary">
              Accounts and role assignments across the system.
            </p>
          </div>
          <Button onClick={() => setAdding(true)}>
            <UserPlus size={15} aria-hidden="true" />
            Add User
          </Button>
        </div>
      </div>

      {notice && (
        <p className="text-[13px] text-brand-green" role="status" aria-live="polite">
          {notice}
        </p>
      )}

      <FilterBar
        noun="accounts"
        resultCount={filtered.length}
        totalCount={users.length}
        onClearAll={() => {
          setQuery("");
          setRole("All");
        }}
        filters={[
          {
            kind: "search",
            id: "users-search",
            label: "Search users",
            placeholder: "Search by name or email",
            value: query,
            onChange: setQuery,
          },
          {
            kind: "select",
            id: "users-role",
            label: "Filter by role",
            allLabel: "All roles",
            value: role,
            options: [
              { value: "super_admin", label: "Super Administrator" },
              { value: "barangay_admin", label: "Barangay Administrator" },
              { value: "resident", label: "Resident" },
            ],
            onChange: setRole,
            width: "md:w-[220px]",
          },
        ]}
      />

      <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-xs">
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
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-text-muted">
                    No users match your search. Clear the filters to see all accounts.
                  </td>
                </tr>
              ) : (
                filtered.map((user) => {
                  const roleStyle = roleLabels[user.role];
                  return (
                    <tr key={user.id}>
                      <td>
                        <div className="flex items-center gap-2.5">
                          <UserCircle2 size={20} className="text-text-muted shrink-0" strokeWidth={1.75} aria-hidden="true" />
                          <span className="font-medium">{user.name}</span>
                        </div>
                      </td>
                      <td className="text-text-secondary">{user.email}</td>
                      <td>
                        <span
                          className="inline-flex items-center gap-1.5 rounded-md px-2 py-[3px] text-[12.5px] font-medium"
                          style={{ color: roleStyle.color, backgroundColor: roleStyle.bg }}
                        >
                          {user.role === "super_admin" && <ShieldCheck size={12} aria-hidden="true" />}
                          {user.role === "barangay_admin" && <Building2 size={12} aria-hidden="true" />}
                          {roleStyle.label}
                        </span>
                      </td>
                      <td className="text-text-secondary">
                        {user.barangayId
                          ? barangays.find((b) => b.id === user.barangayId)?.name ?? "Not set"
                          : "Not set"}
                      </td>
                      <td className="tnum text-text-secondary">{user.contact ?? "Not set"}</td>
                      <td className="tnum text-text-secondary">{user.createdAt}</td>
                      <td>
                        <span className="inline-flex items-center gap-1.5 text-[13px] text-brand-green">
                          <span className="h-1.5 w-1.5 rounded-full bg-brand-green" aria-hidden="true" />
                          Active
                        </span>
                      </td>
                      <td className="text-right">
                        <RowActions>
                          <RowActionButton
                            onClick={() => {
                              setEditing(user);
                              setForm({ name: user.name, email: user.email, role: user.role });
                            }}
                            label={`Edit ${user.name}`}
                            icon={Pencil}
                            tone="primary"
                          />
                          <RowActionLink
                            href={`mailto:${user.email}`}
                            label={`Email ${user.name}`}
                            icon={Mail}
                          />
                        </RowActions>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <div className="px-5 py-3.5 border-t border-border">
          <p className="text-[13px] text-text-muted">
            Showing <span className="tnum">{filtered.length}</span> of{" "}
            <span className="tnum">{users.length}</span> accounts. New and edited
            accounts are saved to the database.
          </p>
        </div>
      </div>

      <Dialog open={adding} onClose={() => setAdding(false)} title="Add user account">
        <form className="space-y-4" onSubmit={addUser}>
          <div>
            <Label htmlFor="add-name" required>
              Full name
            </Label>
            <Input
              id="add-name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>
          <div>
            <Label htmlFor="add-email" required>
              Email address
            </Label>
            <Input
              id="add-email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </div>
          <div>
            <Label htmlFor="add-role" required>
              Role
            </Label>
            <Select
              id="add-role"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value as User["role"] })}
            >
              <option value="resident">Resident</option>
              <option value="barangay_admin">Barangay Administrator</option>
              <option value="super_admin">Super Administrator</option>
            </Select>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => setAdding(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={saving}>
              {saving ? "Saving…" : "Add User"}
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog open={Boolean(editing)} onClose={() => setEditing(null)} title="Edit user account">
        <form className="space-y-4" onSubmit={saveEdit}>
          <div>
            <Label htmlFor="edit-name" required>
              Full name
            </Label>
            <Input
              id="edit-name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>
          <div>
            <Label htmlFor="edit-email" required>
              Email address
            </Label>
            <Input
              id="edit-email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </div>
          <div>
            <Label htmlFor="edit-role" required>
              Role
            </Label>
            <Select
              id="edit-role"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value as User["role"] })}
            >
              <option value="resident">Resident</option>
              <option value="barangay_admin">Barangay Administrator</option>
              <option value="super_admin">Super Administrator</option>
            </Select>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={saving}>
              {saving ? "Saving…" : "Save Changes"}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}