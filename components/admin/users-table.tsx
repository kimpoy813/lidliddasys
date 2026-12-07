"use client";

import { useMemo, useRef, useState } from "react";
import {
  UserPlus,
  Pencil,
  Mail,
  ShieldCheck,
  Building2,
  Check,
  Copy,
} from "lucide-react";
import { FilterBar } from "@/components/admin/filter-bar";
import { RowActionLink, RowActions } from "@/components/admin/row-actions";
import { RowActionButton } from "@/components/admin/row-action-button";
import { Button } from "@/components/ui/button";
import { FieldHint, Input, Select } from "@/components/ui/field";
import { Dialog } from "@/components/ui/dialog";
import { Label } from "@/components/ui/field";
import type { Barangay } from "@/lib/types";
import type { User } from "@/lib/types";

const roleLabels = {
  super_admin: { label: "Super Administrator", color: "var(--ink-900)", bg: "var(--accent-50)" },
  barangay_admin: { label: "Barangay Administrator", color: "var(--info-600)", bg: "var(--info-50)" },
  resident: { label: "Resident", color: "var(--steel-600)", bg: "var(--tint-50)" },
};

interface UserForm {
  firstName: string;
  lastName: string;
  email: string;
  role: User["role"];
  barangayId: string;
}

const emptyForm: UserForm = {
  firstName: "",
  lastName: "",
  email: "",
  role: "resident",
  barangayId: "",
};

/**
 * Barangay name lookup. Written here rather than imported from `lib/dataset`,
 * which reaches the database module: a client component must not import the
 * server environment (see e2e-harness/craft.mjs, check 13).
 */
function barangayLabel(barangays: Barangay[], id: string): string {
  return barangays.find((b) => b.id === id)?.name ?? "Unknown barangay";
}

/** A role that only works when it is tied to one barangay. */
function barangayRequired(role: User["role"]) {
  return role === "barangay_admin";
}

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
  const [form, setForm] = useState<UserForm>(emptyForm);
  const [error, setError] = useState("");
  const [inviteLink, setInviteLink] = useState("");
  const [copied, setCopied] = useState(false);
  // Distinguishes the server having no database from "nothing to show yet",
  // so the table does not claim a save that did not happen.
  const [live, setLive] = useState<boolean | null>(null);
  const inviteRef = useRef<HTMLInputElement>(null);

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

  function openAdd() {
    setForm(emptyForm);
    setError("");
    setInviteLink("");
    setCopied(false);
    setAdding(true);
  }

  function openEdit(user: User) {
    setEditing(user);
    setError("");
    setInviteLink("");
    setCopied(false);
    // Split on the first space only: "Maria Clara de la Cruz" keeps the rest.
    const [firstName, ...rest] = user.name.split(" ");
    setForm({
      firstName: firstName ?? "",
      lastName: rest.join(" "),
      email: user.email,
      role: user.role,
      barangayId: user.barangayId ?? "",
    });
  }

  async function saveEdit(event: React.FormEvent) {
    event.preventDefault();
    if (!editing) return;
    if (barangayRequired(form.role) && !form.barangayId) {
      setError("Choose the barangay this administrator will manage.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const res = await fetch(`/api/users/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: `${form.firstName} ${form.lastName}`.trim(),
          email: form.email,
          role: form.role,
          barangayId: form.barangayId,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; persisted?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setError(json.error ?? "Could not save the account.");
        return;
      }
      setUsers((prev) =>
        prev.map((u) =>
          u.id === editing.id
            ? {
                ...u,
                name: `${form.firstName} ${form.lastName}`.trim(),
                email: form.email,
                role: form.role,
                barangayId: form.barangayId || undefined,
              }
            : u
        )
      );
      setEditing(null);
      setNotice("Account updated.");
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setSaving(false);
    }
  }

  async function addUser(event: React.FormEvent) {
    event.preventDefault();
    if (barangayRequired(form.role) && !form.barangayId) {
      setError("Choose the barangay this administrator will manage.");
      return;
    }
    setSaving(true);
    setError("");
    setInviteLink("");
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: form.firstName,
          lastName: form.lastName,
          email: form.email,
          role: form.role,
          barangayId: form.barangayId || undefined,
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
        setError(json.error ?? "Could not add the account.");
        return;
      }

      const newUser: User = {
        id: json.id ?? `usr-${Date.now().toString(36)}`,
        name: `${form.firstName} ${form.lastName}`.trim(),
        email: form.email,
        role: form.role,
        barangayId: form.barangayId || undefined,
        createdAt: new Date().toISOString().slice(0, 10),
        active: true,
      };
      setUsers((prev) => [...prev, newUser]);
      setLive(json.persisted === true);
      setAdding(false);
      setForm(emptyForm);

      // A staff account has no password yet, so the invitation link is the
      // deliverable. It is shown once and expires in 72 hours.
      if (json.invite) {
        setInviteLink(`${window.location.origin}${json.invite.path}`);
        setNotice(
          `${newUser.name} added as ${roleLabels[newUser.role].label}${
            newUser.barangayId ? ` for ${barangayLabel(barangays, newUser.barangayId)}` : ""
          }. Copy the invitation link below and hand it to them.`
        );
      } else {
        setNotice(
          `${newUser.name} added as ${roleLabels[newUser.role].label}${
            newUser.barangayId ? ` for ${barangayLabel(barangays, newUser.barangayId)}` : ""
          }.`
        );
      }
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setSaving(false);
    }
  }

  async function copyInvite() {
    if (!inviteLink) return;
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard access can be blocked; the field is selectable as a fallback.
      inviteRef.current?.select();
    }
  }

  return (
    <>
      <header>
        <p className="section-mark">
          <span className="inline-block h-1.5 w-1.5 bg-[var(--gold-500)]" aria-hidden="true" />
          Municipal staff
        </p>
        <div className="mt-2 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h1 className="font-heading text-[28px] font-semibold leading-[1.1] tracking-[-0.03em] text-text-primary">
              Accounts
            </h1>
            <p className="mt-2 max-w-[62ch] text-[13.5px] leading-relaxed text-text-secondary">
              Who can sign in, and what each of them is accountable for. A barangay
              administrator is tied to the one barangay they manage.
            </p>
          </div>
          <Button onClick={openAdd} className="shrink-0">
            <UserPlus size={15} aria-hidden="true" />
            Add account
          </Button>
        </div>
        <div className="double-rule mt-4" aria-hidden="true" />
      </header>

      {notice && (
        <p className="text-[13.5px] text-[var(--success-700)]" role="status" aria-live="polite">
          {notice}
        </p>
      )}

      {inviteLink && (
        <div className="rounded-sm border border-border bg-surface px-4 py-3.5">
          <p className="text-[13.5px] font-medium text-text-primary">
            Invitation link (valid 72 hours, shown once)
          </p>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <Input
              ref={inviteRef}
              readOnly
              value={inviteLink}
              onFocus={(e) => e.currentTarget.select()}
              aria-label="Invitation link"
              className="font-mono text-[12.5px]"
            />
            <Button type="button" variant="secondary" onClick={copyInvite} className="shrink-0">
              {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
              {copied ? "Copied" : "Copy"}
            </Button>
          </div>
        </div>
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

      <div className="overflow-hidden border border-border bg-surface">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-border bg-tint-25 px-4 py-2.5">
          <h2 className="text-[13px] font-semibold text-text-primary">Account register</h2>
          <p className="num text-[12.5px] text-text-muted">
            {filtered.length} of {users.length}
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Assigned barangay</th>
                <th>Created</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-[13px] text-text-muted">
                    No account matches this search. Clear the filters to see all accounts.
                  </td>
                </tr>
              ) : (
                filtered.map((user) => {
                  const roleStyle = roleLabels[user.role];
                  return (
                    <tr key={user.id}>
                      <td>
                        <span className="flex items-center gap-2.5">
                          {/* Initials in a square, the way a records office
                              marks a file. No avatar stack, no circles. */}
                          <span
                            className="num flex h-6 w-6 shrink-0 items-center justify-center rounded-[2px] border border-border bg-tint-25 text-[12.5px] font-medium text-text-secondary"
                            aria-hidden="true"
                          >
                            {user.name.split(/\s+/).slice(0, 2).map((p) => p[0]).join("")}
                          </span>
                          <span className="font-medium text-text-primary">{user.name}</span>
                        </span>
                      </td>
                      <td className="text-text-secondary">{user.email}</td>
                      <td>
                        <span
                          className="inline-flex items-center gap-1.5 rounded-[2px] px-1.5 py-[2px] text-[12.5px] font-medium"
                          style={{ color: roleStyle.color, backgroundColor: roleStyle.bg }}
                        >
                          {user.role === "super_admin" && <ShieldCheck size={12} aria-hidden="true" />}
                          {user.role === "barangay_admin" && <Building2 size={12} aria-hidden="true" />}
                          {roleStyle.label}
                        </span>
                      </td>
                      <td className="text-text-secondary">
                        {user.role === "super_admin"
                          ? "Municipality-wide"
                          : user.barangayId
                            ? barangayLabel(barangays, user.barangayId)
                            : "Not set"}
                      </td>
                      <td className="num text-text-secondary">{user.createdAt || "—"}</td>
                      <td className="text-right">
                        <RowActions>
                          <RowActionButton
                            onClick={() => openEdit(user)}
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
        <div className="px-4 py-2.5 border-t border-border">
          <p className="text-[12.5px] text-text-muted">
            Showing <span className="num">{filtered.length}</span> of{" "}
            <span className="num">{users.length}</span> accounts.{" "}
            {live === false
              ? "This deployment has no database configured, so the accounts above were not saved."
              : "New and edited accounts are saved to the database."}
          </p>
        </div>
      </div>

      <Dialog open={adding} onClose={() => setAdding(false)} title="Add user account">
        <form className="space-y-4" onSubmit={addUser}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="add-first" required>
                First name
              </Label>
              <Input
                id="add-first"
                autoComplete="off"
                value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                required
              />
            </div>
            <div>
              <Label htmlFor="add-last">Last name</Label>
              <Input
                id="add-last"
                autoComplete="off"
                value={form.lastName}
                onChange={(e) => setForm({ ...form, lastName: e.target.value })}
              />
            </div>
          </div>
          <div>
            <Label htmlFor="add-email" required>
              Email address
            </Label>
            <Input
              id="add-email"
              type="email"
              autoComplete="off"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
            <FieldHint>
              The invitation link is sent here; the account holder chooses their own password.
            </FieldHint>
          </div>
          <div>
            <Label htmlFor="add-role" required>
              Role
            </Label>
            <Select
              id="add-role"
              value={form.role}
              onChange={(e) => {
                const nextRole = e.target.value as User["role"];
                // Clear the barangay when the new role no longer uses one, so a
                // leftover choice cannot be saved against a super administrator.
                setForm({
                  ...form,
                  role: nextRole,
                  barangayId: nextRole === "super_admin" ? "" : form.barangayId,
                });
              }}
            >
              <option value="resident">Resident</option>
              <option value="barangay_admin">Barangay Administrator</option>
              <option value="super_admin">Super Administrator</option>
            </Select>
          </div>
          {form.role !== "super_admin" && (
            <div>
              <Label htmlFor="add-barangay" required={barangayRequired(form.role)}>
                Assigned barangay
              </Label>
              <Select
                id="add-barangay"
                value={form.barangayId}
                required={barangayRequired(form.role)}
                onChange={(e) => setForm({ ...form, barangayId: e.target.value })}
              >
                <option value="">{barangayRequired(form.role) ? "Select a barangay" : "No barangay"}</option>
                {barangays.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </Select>
              <FieldHint>
                {barangayRequired(form.role)
                  ? "This administrator sees and acts on complaints for this barangay only."
                  : "The barangay whose complaints this resident may file. Can be set later."}
              </FieldHint>
            </div>
          )}
          {error && (
            <p className="text-[12.5px] font-medium leading-5 text-[var(--stamp-600)]" role="alert">
              {error}
            </p>
          )}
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
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="edit-first" required>
                First name
              </Label>
              <Input
                id="edit-first"
                autoComplete="off"
                value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                required
              />
            </div>
            <div>
              <Label htmlFor="edit-last">Last name</Label>
              <Input
                id="edit-last"
                autoComplete="off"
                value={form.lastName}
                onChange={(e) => setForm({ ...form, lastName: e.target.value })}
              />
            </div>
          </div>
          <div>
            <Label htmlFor="edit-email" required>
              Email address
            </Label>
            <Input
              id="edit-email"
              type="email"
              autoComplete="off"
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
              onChange={(e) => {
                const nextRole = e.target.value as User["role"];
                setForm({
                  ...form,
                  role: nextRole,
                  barangayId: nextRole === "super_admin" ? "" : form.barangayId,
                });
              }}
            >
              <option value="resident">Resident</option>
              <option value="barangay_admin">Barangay Administrator</option>
              <option value="super_admin">Super Administrator</option>
            </Select>
          </div>
          {form.role !== "super_admin" && (
            <div>
              <Label htmlFor="edit-barangay" required={barangayRequired(form.role)}>
                Assigned barangay
              </Label>
              <Select
                id="edit-barangay"
                value={form.barangayId}
                required={barangayRequired(form.role)}
                onChange={(e) => setForm({ ...form, barangayId: e.target.value })}
              >
                <option value="">{barangayRequired(form.role) ? "Select a barangay" : "No barangay"}</option>
                {barangays.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </Select>
              <FieldHint>
                {barangayRequired(form.role)
                  ? "This administrator sees and acts on complaints for this barangay only."
                  : "The barangay whose complaints this resident may file."}
              </FieldHint>
            </div>
          )}
          {error && (
            <p className="text-[12.5px] font-medium leading-5 text-[var(--stamp-600)]" role="alert">
              {error}
            </p>
          )}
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
