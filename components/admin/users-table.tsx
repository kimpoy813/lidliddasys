"use client";

import { useMemo, useRef, useState } from "react";
import {
  UserPlus,
  Pencil,
  Mail,
  ShieldCheck,
  Building2,
  UserCircle2,
  Check,
  Copy,
} from "lucide-react";
import { FilterBar } from "@/components/admin/filter-bar";
import { RowActionLink, RowActions } from "@/components/admin/row-actions";
import { RowActionButton } from "@/components/admin/row-action-button";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/card";
import { FieldHint, Input, Select } from "@/components/ui/field";
import { Dialog } from "@/components/ui/dialog";
import { Pagination } from "@/components/ui/pagination";
import { Label } from "@/components/ui/field";
import type { Barangay } from "@/lib/types";
import type { User } from "@/lib/types";
import { LocalizedText, useTranslation } from "@/components/i18n/language-provider";
import { useToast } from "@/components/ui/toast";
import { manilaToday } from "@/lib/manila-date";


const roleLabels = {
  super_admin: { label: "Super Administrator", color: "var(--gray-950)", bg: "var(--accent-50)" },
  barangay_admin: { label: "Barangay Administrator", color: "var(--info-600)", bg: "var(--info-50)" },
  resident: { label: "Resident", color: "var(--text-secondary)", bg: "var(--gray-100)" },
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
function barangayLabel(barangays: Barangay[], id: string): string | null {
  return barangays.find((b) => b.id === id)?.name ?? null;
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
  const t = useTranslation();
  const toast = useToast();
  const [users, setUsers] = useState(initial);
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("All");
  const [editing, setEditing] = useState<User | null>(null);
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<UserForm>(emptyForm);
  const [error, setError] = useState("");
  const [inviteLink, setInviteLink] = useState("");
  const [copied, setCopied] = useState(false);
  // Distinguishes the server having no database from "nothing to show yet",
  // so the table does not claim a save that did not happen.
  const [live, setLive] = useState<boolean | null>(null);
  const inviteRef = useRef<HTMLInputElement>(null);
  const [page, setPage] = useState(1);
  const USERS_PAGE_SIZE = 12;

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

  // A filter change re-aims the list; a page that no longer exists must not
  // show an empty frame.
  const usersPages = Math.max(1, Math.ceil(filtered.length / USERS_PAGE_SIZE));
  const safePage = Math.min(page, usersPages);
  const userRows = filtered.slice((safePage - 1) * USERS_PAGE_SIZE, safePage * USERS_PAGE_SIZE);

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
      toast.error("Choose the barangay this administrator will manage.");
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
        toast.error(json.error ?? "Could not save the account.");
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
      toast.success("Account updated.");
    } catch {
      setError("Could not reach the server. Try again.");
      toast.error("Could not reach the server. Try again.");
    } finally {
      setSaving(false);
    }
  }

  async function addUser(event: React.FormEvent) {
    event.preventDefault();
    if (barangayRequired(form.role) && !form.barangayId) {
      setError("Choose the barangay this administrator will manage.");
      toast.error("Choose the barangay this administrator will manage.");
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
        toast.error(json.error ?? "Could not add the account.");
        return;
      }

      const newUser: User = {
        id: json.id ?? `usr-${Date.now().toString(36)}`,
        name: `${form.firstName} ${form.lastName}`.trim(),
        email: form.email,
        role: form.role,
        barangayId: form.barangayId || undefined,
        createdAt: manilaToday(),
        active: true,
      };
      setUsers((prev) => [...prev, newUser]);
      setLive(json.persisted === true);
      setAdding(false);
      setForm(emptyForm);

      // A staff account has no password yet, so the invitation link is the
      // deliverable. It is shown once and expires in 72 hours.
      const barangayName = newUser.barangayId
        ? barangayLabel(barangays, newUser.barangayId) ?? t("Unknown barangay")
        : "";
      const assignment = barangayName ? ` ${t("for {barangay}", { barangay: barangayName })}` : "";
      const noticeValues = {
        name: newUser.name,
        role: t(roleLabels[newUser.role].label),
        assignment,
      };
      if (json.persisted === false) {
        // The server answered but stored nothing: the row added above is a
        // fabrication for this session only, and saying "added" would be a
        // success that never happened. Keep the dialog inputs and say so.
        setError("The account could not be stored. Nothing was saved — please try again.");
        toast.error("The account could not be stored. Nothing was saved — please try again.");
        setUsers((prev) => prev.filter((u) => u.id !== newUser.id));
        return;
      }
      if (json.invite) {
        setInviteLink(`${window.location.origin}${json.invite.path}`);
        toast.success(t("{name} added as {role}{assignment}. Copy the invitation link below and hand it to them.", noticeValues));
      } else {
        toast.success(t("{name} added as {role}{assignment}.", noticeValues));
      }
    } catch {
      setError("Could not reach the server. Try again.");
      toast.error("Could not reach the server. Try again.");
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
      toast.error("Could not copy automatically. The invitation link is selected — copy it manually.");
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        icon={<UserCircle2 size={26} aria-hidden="true" />}
        title="User Management"
        description={
          <LocalizedText>Accounts and role assignments across the system. Each barangay
          administrator is tied to the one barangay they manage.
          </LocalizedText>
        }
      >
        <Button onClick={openAdd}>
          <UserPlus size={15} aria-hidden="true" />
          <LocalizedText>Add User
          </LocalizedText></Button>
      </PageHeader>

      {inviteLink && (
        <div className="rounded-lg border border-border bg-surface px-4 py-3.5">
          <p className="text-[13px] font-medium text-text-primary">
            <LocalizedText>Invitation link (valid 72 hours, shown once)
          </LocalizedText></p>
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
              <LocalizedText>{copied ? "Copied" : "Copy"}</LocalizedText>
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

      {/* Narrow screens: one account per card — an eight-column table at 360px
          is a sideways crawl with the action column off-screen. */}
      <ul className="space-y-2 lg:hidden">
        {filtered.length === 0 ? (
          <li className="rounded-lg border border-border bg-surface px-4 py-8 text-center text-[13.5px] text-text-muted">
            <LocalizedText>No users match your search. Clear the filters to see all accounts.
          </LocalizedText></li>
        ) : (
          userRows.map((user) => {
            const roleStyle = roleLabels[user.role];
            return (
              <li key={user.id} className="rounded-lg border border-border bg-surface p-3.5 shadow-xs">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <UserCircle2 size={22} className="shrink-0 text-text-muted" strokeWidth={1.75} aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-semibold text-text-primary">{user.name}</p>
                      <p className="break-all text-[12.5px] text-text-muted">{user.email}</p>
                    </div>
                  </div>
                  <span
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-[3px] text-[12px] font-medium"
                    style={{ color: roleStyle.color, backgroundColor: roleStyle.bg }}
                  >
                    {user.role === "super_admin" && <ShieldCheck size={12} aria-hidden="true" />}
                    {user.role === "barangay_admin" && <Building2 size={12} aria-hidden="true" />}
                    <LocalizedText>{roleStyle.label}</LocalizedText>
                  </span>
                </div>
                <dl className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1 text-[13px]">
                  <div>
                    <dt className="text-text-muted"><LocalizedText>Barangay</LocalizedText></dt>
                    <dd className="text-text-primary">
                      {user.role === "super_admin" ? (
                        <LocalizedText>Municipality-wide</LocalizedText>
                      ) : user.barangayId ? (
                        barangayLabel(barangays, user.barangayId) ?? <LocalizedText>Unknown barangay</LocalizedText>
                      ) : (
                        <LocalizedText>Not set</LocalizedText>
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-text-muted"><LocalizedText>Created</LocalizedText></dt>
                    <dd className="tnum text-text-primary">{user.createdAt}</dd>
                  </div>
                  <div>
                    <dt className="text-text-muted"><LocalizedText>Contact</LocalizedText></dt>
                    <dd className="text-text-primary">{user.contact ?? <LocalizedText>Not set</LocalizedText>}</dd>
                  </div>
                  <div>
                    <dt className="text-text-muted"><LocalizedText>Status</LocalizedText></dt>
                    <dd className="inline-flex items-center gap-1.5 text-brand-green">
                      <span className="h-1.5 w-1.5 rounded-full bg-brand-green" aria-hidden="true" />
                      <LocalizedText>Active</LocalizedText>
                    </dd>
                  </div>
                </dl>
                <div className="mt-2.5 flex justify-end border-t border-border pt-2">
                  <RowActions>
                    <RowActionButton
                      onClick={() => openEdit(user)}
                      label={t("Edit account")}
                      icon={Pencil}
                      tone="primary"
                    />
                    <RowActionLink
                      href={`mailto:${user.email}`}
                      label={t("Email user")}
                      icon={Mail}
                    />
                  </RowActions>
                </div>
              </li>
            );
          })
        )}
      </ul>

      <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-xs hidden lg:block">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th><LocalizedText>Name</LocalizedText></th>
                <th><LocalizedText>Email</LocalizedText></th>
                <th><LocalizedText>Role</LocalizedText></th>
                <th><LocalizedText>Assigned Barangay</LocalizedText></th>
                <th><LocalizedText>Contact</LocalizedText></th>
                <th><LocalizedText>Date Created</LocalizedText></th>
                <th><LocalizedText>Status</LocalizedText></th>
                <th className="text-right"><LocalizedText>Actions</LocalizedText></th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-text-muted">
                    <LocalizedText>No users match your search. Clear the filters to see all accounts.
                  </LocalizedText></td>
                </tr>
              ) : (
                userRows.map((user) => {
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
                          <LocalizedText>{roleStyle.label}</LocalizedText>
                        </span>
                      </td>
                      <td className="text-text-secondary">
                        {user.role === "super_admin" ? (
                          <LocalizedText>Municipality-wide</LocalizedText>
                        ) : user.barangayId ? (
                          barangayLabel(barangays, user.barangayId) ?? <LocalizedText>Unknown barangay</LocalizedText>
                        ) : (
                          <LocalizedText>Not set</LocalizedText>
                        )}
                      </td>
                      <td className="tnum text-text-secondary">
                        {user.contact ?? <LocalizedText>Not set</LocalizedText>}
                      </td>
                      <td className="tnum text-text-secondary">{user.createdAt}</td>
                      <td>
                        <span className="inline-flex items-center gap-1.5 text-[13px] text-brand-green">
                          <span className="h-1.5 w-1.5 rounded-full bg-brand-green" aria-hidden="true" />
                          <LocalizedText>Active
                        </LocalizedText></span>
                      </td>
                      <td className="text-right">
                        <RowActions>
                          <RowActionButton
                            onClick={() => openEdit(user)}
                            label={t("Edit account")}
                            icon={Pencil}
                            tone="primary"
                          />
                          <RowActionLink
                            href={`mailto:${user.email}`}
                            label={t("Email user")}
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
      </div>

      {/* The accounts table is client-filtered, so its pagination is button
          based; the URL carries no register state worth sharing. */}
      {filtered.length > 0 && (
        <Pagination
          page={safePage}
          pages={usersPages}
          onNavigate={setPage}
          from={(safePage - 1) * USERS_PAGE_SIZE + 1}
          to={Math.min(safePage * USERS_PAGE_SIZE, filtered.length)}
          total={filtered.length}
        />
      )}

      <p className="text-[13px] text-text-muted">
        <LocalizedText>
          {live === false
            ? "This deployment has no database configured, so the accounts above were not saved."
            : "New and edited accounts are saved to the database."}
        </LocalizedText>
      </p>

      <Dialog open={adding} onClose={() => setAdding(false)} title="Add user account">
        <form className="space-y-4" onSubmit={addUser}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="add-first" required>
                <LocalizedText>First name
              </LocalizedText></Label>
              <Input
                id="add-first"
                autoComplete="off"
                value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                required
              />
            </div>
            <div>
              <Label htmlFor="add-last"><LocalizedText>Last name</LocalizedText></Label>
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
              <LocalizedText>Email address
            </LocalizedText></Label>
            <Input
              id="add-email"
              type="email"
              autoComplete="off"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
            <FieldHint>
              <LocalizedText>The invitation link is sent here; the account holder chooses their own password.
            </LocalizedText></FieldHint>
          </div>
          <div>
            <Label htmlFor="add-role" required>
              <LocalizedText>Role
            </LocalizedText></Label>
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
              <option value="resident" data-localize-option="true">Resident</option>
              <option value="barangay_admin" data-localize-option="true">Barangay Administrator</option>
              <option value="super_admin" data-localize-option="true">Super Administrator</option>
            </Select>
          </div>
          {form.role !== "super_admin" && (
            <div>
              <Label htmlFor="add-barangay" required={barangayRequired(form.role)}>
                <LocalizedText>Assigned barangay
              </LocalizedText></Label>
              <Select
                id="add-barangay"
                value={form.barangayId}
                required={barangayRequired(form.role)}
                onChange={(e) => setForm({ ...form, barangayId: e.target.value })}
              >
                <option value="" data-localize-option="true">{barangayRequired(form.role) ? "Select a barangay" : "No barangay"}</option>
                {barangays.map((b) => (
                  <option key={b.id} value={b.id} disabled={!b.active && b.id !== form.barangayId}>
                    {b.name}{!b.active ? " (inactive)" : ""}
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
            <p className="text-[12.5px] font-medium leading-5 text-brand-red" role="alert">
              <LocalizedText>{error}</LocalizedText>
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => setAdding(false)}>
              <LocalizedText>Cancel
            </LocalizedText></Button>
            <Button type="submit" size="sm" disabled={saving}>
              <LocalizedText>{saving ? "Saving…" : "Add User"}</LocalizedText>
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog open={Boolean(editing)} onClose={() => setEditing(null)} title="Edit user account">
        <form className="space-y-4" onSubmit={saveEdit}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="edit-first" required>
                <LocalizedText>First name
              </LocalizedText></Label>
              <Input
                id="edit-first"
                autoComplete="off"
                value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                required
              />
            </div>
            <div>
              <Label htmlFor="edit-last"><LocalizedText>Last name</LocalizedText></Label>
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
              <LocalizedText>Email address
            </LocalizedText></Label>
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
              <LocalizedText>Role
            </LocalizedText></Label>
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
              <option value="resident" data-localize-option="true">Resident</option>
              <option value="barangay_admin" data-localize-option="true">Barangay Administrator</option>
              <option value="super_admin" data-localize-option="true">Super Administrator</option>
            </Select>
          </div>
          {form.role !== "super_admin" && (
            <div>
              <Label htmlFor="edit-barangay" required={barangayRequired(form.role)}>
                <LocalizedText>Assigned barangay
              </LocalizedText></Label>
              <Select
                id="edit-barangay"
                value={form.barangayId}
                required={barangayRequired(form.role)}
                onChange={(e) => setForm({ ...form, barangayId: e.target.value })}
              >
                <option value="" data-localize-option="true">{barangayRequired(form.role) ? "Select a barangay" : "No barangay"}</option>
                {barangays.map((b) => (
                  <option key={b.id} value={b.id} disabled={!b.active && b.id !== form.barangayId}>
                    {b.name}{!b.active ? " (inactive)" : ""}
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
            <p className="text-[12.5px] font-medium leading-5 text-brand-red" role="alert">
              <LocalizedText>{error}</LocalizedText>
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => setEditing(null)}>
              <LocalizedText>Cancel
            </LocalizedText></Button>
            <Button type="submit" size="sm" disabled={saving}>
              <LocalizedText>{saving ? "Saving…" : "Save Changes"}</LocalizedText>
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
