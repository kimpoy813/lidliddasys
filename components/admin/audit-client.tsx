"use client";

import { useMemo, useState } from "react";
import { ShieldCheck, Inbox, Copy, Check, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FilterBar } from "@/components/admin/filter-bar";
import { RowActions } from "@/components/admin/row-actions";
import { RowActionButton } from "@/components/admin/row-action-button";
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
  const [copied, setCopied] = useState<string | null>(null);

  // Copy one entry as plain text. The trail is evidence, and the thing an
  // operator actually does with a row is quote it in a report, so copying is a
  // real action rather than a placeholder. `copied` swaps the glyph to a check
  // for two seconds so the action has a visible result without a toast.
  function copy(entry: AuditEntry) {
    const text = [
      entry.timestamp,
      `${entry.actor} (${entry.role})`,
      entry.action,
      entry.target,
      entry.ipAddress,
      entry.details,
    ].join(" · ");
    void navigator.clipboard?.writeText(text).then(() => {
      setCopied(entry.id);
      window.setTimeout(() => setCopied((id) => (id === entry.id ? null : id)), 2000);
    });
  }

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

  return (
    <>
      <FilterBar
        noun="entries"
        resultCount={filtered.length}
        totalCount={entries.length}
        onClearAll={() => {
          setQuery("");
          setRole("All");
          setAction("All");
        }}
        filters={[
          {
            kind: "search",
            id: "audit-search",
            label: "Search audit trail",
            placeholder: "Search by user, action, or target record",
            value: query,
            onChange: setQuery,
          },
          {
            kind: "select",
            id: "audit-role",
            label: "Filter by role",
            allLabel: "All roles",
            value: role,
            options: roles.map((r) => ({ value: r, label: r })),
            onChange: setRole,
            width: "md:w-[210px]",
          },
          {
            kind: "select",
            id: "audit-action",
            label: "Filter by action",
            allLabel: "All actions",
            value: action,
            options: actions.map((a) => ({ value: a, label: a })),
            onChange: setAction,
            width: "md:w-[190px]",
          },
        ]}
      />

      <div className="overflow-hidden border border-border bg-surface">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-border bg-tint-25 px-4 py-2.5">
          <h2 className="text-[13px] font-semibold text-text-primary">Entry log</h2>
          <p className="num text-[12.5px] text-text-muted">
            {filtered.length} shown of {entries.length}
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>User</th>
                <th>Action</th>
                <th>Target record</th>
                <th>Details</th>
                <th>IP address</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="settle-group">
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-14 text-center">
                    {entries.length === 0 ? (
                      <>
                        <Inbox size={18} className="mx-auto text-text-faint" aria-hidden="true" />
                        <p className="mt-3 text-[13.5px] font-semibold text-text-primary">
                          No audit entries yet
                        </p>
                        <p className="mx-auto mt-1 max-w-[46ch] text-[12.5px] leading-relaxed text-text-muted">
                          Sign-ins, status changes and exports are written here the
                          first time staff use the system.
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
                  <td className="num whitespace-nowrap text-[12.5px] text-text-secondary">
                    {entry.timestamp}
                  </td>
                  <td className="whitespace-nowrap">
                    <span className="block font-medium text-text-primary">{entry.actor}</span>
                    <span className="block text-[12.5px] text-text-muted">{entry.role}</span>
                  </td>
                  <td className="whitespace-nowrap text-text-primary">{entry.action}</td>
                  <td className="ref whitespace-nowrap text-[12.5px] text-accent-700">
                    {entry.target}
                  </td>
                  <td className="max-w-[260px] text-text-secondary">
                    <span className="block truncate" title={entry.details}>
                      {entry.details}
                    </span>
                  </td>
                  <td className="num whitespace-nowrap text-[12.5px] text-text-faint">
                    {entry.ipAddress}
                  </td>
                  <td className="text-right">
                    <RowActions>
                      <RowActionButton
                        onClick={() => copy(entry)}
                        label={
                          copied === entry.id
                            ? `Copied ${entry.action} by ${entry.actor}`
                            : `Copy ${entry.action} by ${entry.actor}`
                        }
                        icon={copied === entry.id ? Check : Copy}
                      />
                    </RowActions>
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
          <p className="text-[12.5px] text-text-muted">
            Showing{" "}
            <span className="num font-medium text-text-secondary">{filtered.length}</span> of{" "}
            <span className="num">{entries.length}</span> most recent entries. Audit records
            are retained under the municipal records management policy and cannot be
            edited or deleted from this screen.
          </p>
        </div>
      </div>
    </>
  );
}
