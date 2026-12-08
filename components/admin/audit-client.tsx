"use client";

import { useMemo, useState } from "react";
import { ShieldCheck, Inbox, Copy, Check, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FilterBar } from "@/components/admin/filter-bar";
import { RowActions } from "@/components/admin/row-actions";
import { RowActionButton } from "@/components/admin/row-action-button";
import type { AuditEntry } from "@/lib/types";
import { LocalizedText } from "@/components/i18n/language-provider";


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
      <div className="flex items-center justify-between gap-3">
        <p className="text-[13px] font-semibold text-text-primary"><LocalizedText>Audit trail</LocalizedText></p>
        <a href="/api/export/audit" download>
          <Button variant="secondary" size="sm">
            <Download size={15} aria-hidden="true" />
            <LocalizedText>Export CSV
          </LocalizedText></Button>
        </a>
      </div>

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

      <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-xs">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th><LocalizedText>Timestamp</LocalizedText></th>
                <th><LocalizedText>User</LocalizedText></th>
                <th><LocalizedText>Role</LocalizedText></th>
                <th><LocalizedText>Action</LocalizedText></th>
                <th><LocalizedText>Target Record</LocalizedText></th>
                <th><LocalizedText>IP Address</LocalizedText></th>
                <th><LocalizedText>Details</LocalizedText></th>
                <th className="text-right"><LocalizedText>Actions</LocalizedText></th>
              </tr>
            </thead>
            <tbody className="settle-group">
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-14 text-center">
                    {entries.length === 0 ? (
                      <>
                        <span className="mx-auto flex h-9 w-9 items-center justify-center rounded-full bg-tint-100 text-accent-700">
                          <Inbox size={17} aria-hidden="true" />
                        </span>
                        <p className="mt-3 text-[13.5px] font-medium text-text-primary">
                          <LocalizedText>No audit entries yet
                        </LocalizedText></p>
                        <p className="mx-auto mt-1 max-w-[46ch] text-[12.5px] leading-relaxed text-text-muted">
                          <LocalizedText>Selected actions, including status changes, hearings, and
                          successful case-access verifications, are recorded here.
                          Not every system action is logged.
                        </LocalizedText></p>
                      </>
                    ) : (
                      <>
                        <p className="text-[13.5px] font-medium text-text-primary">
                          <LocalizedText>No entry matches these filters
                        </LocalizedText></p>
                        <p className="mt-1 text-[12.5px] text-text-muted">
                          <LocalizedText>Try a different search term, role, or action.
                        </LocalizedText></p>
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
          <p className="text-[13px] text-text-muted">
            <LocalizedText>Showing</LocalizedText>{" "}
            <span className="tnum font-medium text-text-secondary">
              {filtered.length}
            </span>{" "}
            <LocalizedText>of </LocalizedText><span className="tnum">{entries.length}</span> <LocalizedText>most recent entries.
            Audit records are retained in accordance with records management
            policies.
          </LocalizedText></p>
        </div>
      </div>
    </>
  );
}
