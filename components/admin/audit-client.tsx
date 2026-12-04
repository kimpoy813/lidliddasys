"use client";

import { useMemo, useState } from "react";
import { Search, ShieldCheck, Inbox } from "lucide-react";
import { Input, Select, Label } from "@/components/ui/field";
import type { AuditEntry } from "@/lib/types";

/**
 * Audit trail, made filterable.
 *
 * The search box and both selects on this page previously had no handler at
 * all — the table never changed. Filtering now happens here in the browser
 * because the trail is already loaded and bounded to the most recent entries,
 * so a round trip would only add latency.
 */
export function AuditClientView({ entries }: { entries: AuditEntry[] }) {
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("All");
  const [action, setAction] = useState("All");

  // Roles and actions come from the data, so the options can never drift from
  // the values actually present in the trail.
  const roles = useMemo(
    () => Array.from(new Set(entries.map((e) => e.role))).sort(),
    [entries]
  );
  const actions = useMemo(
    () => Array.from(new Set(entries.map((e) => e.action))).sort(),
    [entries]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((entry) => {
      if (role !== "All" && entry.role !== role) return false;
      if (action !== "All" && entry.action !== action) return false;
      if (!q) return true;
      return `${entry.actor} ${entry.action} ${entry.target} ${entry.details} ${entry.role}`
        .toLowerCase()
        .includes(q);
    });
  }, [entries, query, role, action]);

  const filtering = Boolean(query.trim()) || role !== "All" || action !== "All";

  return (
    <>
      <div className="rounded-lg border border-border-tint bg-tint-50 p-3.5">
        <div className="flex flex-col gap-2.5 md:flex-row">
          <div className="relative flex-1">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
              aria-hidden="true"
            />
            <Label htmlFor="audit-search" className="sr-only">
              Search audit trail
            </Label>
            <Input
              id="audit-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by user, action, or target record"
              className="h-9 pl-9"
            />
          </div>
          <div>
            <Label htmlFor="audit-role" className="sr-only">
              Filter by role
            </Label>
            <Select
              id="audit-role"
              className="h-9 text-[14px] md:w-[190px]"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="All">All roles</option>
              {roles.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="audit-action" className="sr-only">
              Filter by action
            </Label>
            <Select
              id="audit-action"
              className="h-9 text-[14px] md:w-[180px]"
              value={action}
              onChange={(e) => setAction(e.target.value)}
            >
              <option value="All">All actions</option>
              {actions.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </Select>
          </div>
        </div>
        <p className="mt-2 text-[12px] text-text-muted" aria-live="polite">
          {filtering
            ? `${filtered.length} of ${entries.length} entries match`
            : `${entries.length} ${entries.length === 1 ? "entry" : "entries"} recorded`}
          {filtering && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setRole("All");
                setAction("All");
              }}
              className="ml-2 font-medium text-brand-blue hover:underline"
            >
              Clear
            </button>
          )}
        </p>
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-xs">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>User</th>
                <th>Role</th>
                <th>Action</th>
                <th>Target Record</th>
                <th>IP Address</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody className="settle-group">
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-14 text-center">
                    {entries.length === 0 ? (
                      <>
                        <span className="mx-auto flex h-9 w-9 items-center justify-center rounded-full bg-tint-100 text-accent-700">
                          <Inbox size={17} aria-hidden="true" />
                        </span>
                        <p className="mt-3 text-[13.5px] font-medium text-text-primary">
                          No audit entries yet
                        </p>
                        <p className="mx-auto mt-1 max-w-[46ch] text-[12.5px] leading-relaxed text-text-muted">
                          Sign-ins, status changes, and exports are written here
                          as staff begin using the system.
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="text-[13.5px] font-medium text-text-primary">
                          No entry matches these filters
                        </p>
                        <p className="mt-1 text-[12.5px] text-text-muted">
                          Try a different search term, role, or action.
                        </p>
                      </>
                    )}
                  </td>
                </tr>
              )}
              {filtered.map((entry) => (
                <tr key={entry.id}>
                  <td className="tnum whitespace-nowrap text-text-secondary">
                    {entry.timestamp}
                  </td>
                  <td className="whitespace-nowrap font-medium">{entry.actor}</td>
                  <td className="whitespace-nowrap text-text-secondary">{entry.role}</td>
                  <td className="whitespace-nowrap">{entry.action}</td>
                  <td className="whitespace-nowrap font-medium text-brand-blue">
                    {entry.target}
                  </td>
                  <td className="tnum text-text-muted">{entry.ipAddress}</td>
                  <td className="max-w-[240px] text-text-secondary">
                    <span className="block truncate" title={entry.details}>
                      {entry.details}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-border px-5 py-3.5">
          <ShieldCheck
            size={13}
            className="text-[var(--success-600)]"
            aria-hidden="true"
          />
          <p className="text-[13px] text-text-muted">
            Showing{" "}
            <span className="tnum font-medium text-text-secondary">
              {filtered.length}
            </span>{" "}
            of <span className="tnum">{entries.length}</span> most recent entries.
            Audit records are retained in accordance with records management
            policies.
          </p>
        </div>
      </div>
    </>
  );
}
