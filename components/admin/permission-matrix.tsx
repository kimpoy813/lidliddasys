"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { CAPABILITIES, ROLE_LABELS, type PermissionRow } from "@/lib/capabilities";
import type { Role } from "@/lib/types";
import { LocalizedText, useTranslation } from "@/components/i18n/language-provider";


/**
 * The access permission matrix (spec §8).
 *
 * A grid of role × capability. Each cell that a capability was ever meant to
 * cover has a switch; the rest is a dash, on purpose. A barangay administrator
 * can never be granted "manage accounts", because that is not a permission the
 * role model has — the spec allows exactly three roles and this panel does not
 * invent a fourth.
 *
 * The matrix is a whole-municipality setting, so changing it is a deliberate act
 * with an audit line, not a per-device preference.
 */

export function PermissionMatrix({ initial }: { initial: PermissionRow[] }) {
  const router = useRouter();
  const toast = useToast();
  const t = useTranslation();
  const [rows, setRows] = useState(initial);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState("");

  const roles: Role[] = ["super_admin", "barangay_admin", "resident"];

  function allowedFor(role: Role, capability: string) {
    return rows.find((r) => r.role === role && r.capability === capability)?.allowed ?? false;
  }

  async function toggle(role: Role, capability: string, next: boolean) {
    setPending(`${role}:${capability}`);
    setError("");
    try {
      const response = await fetch("/api/admin/config", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "permission", role, capability, allowed: next }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) throw new Error(data.error ?? "The change could not be saved.");
      setRows((prev) =>
        prev.map((r) =>
          r.role === role && r.capability === capability ? { ...r, allowed: next } : r
        )
      );
      toast.success(next ? "Capability allowed." : "Capability withdrawn.");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "A network error occurred.");
      toast.error(e instanceof Error ? e.message : "A network error occurred.");
    } finally {
      setPending(null);
    }
  }

  const anyRow = (role: Role, capability: string) =>
    CAPABILITIES.find((c) => c.key === capability)?.roles.includes(role as never) ?? false;

  return (
    <div className="space-y-4">
      {error && (
        <p role="alert" className="border-l-2 border-l-danger-600 bg-danger-50 px-3 py-2 text-[14px] text-danger-700">
          <LocalizedText>{error}</LocalizedText>
        </p>
      )}

      {/* Desktop: a real table. */}
      <div className="hidden overflow-x-auto border border-border bg-surface lg:block">
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">
            <LocalizedText>Which role may perform each action
          </LocalizedText></caption>
          <thead>
            <tr className="border-b border-border bg-[var(--gray-50)]">
              <th scope="col" className="px-4 py-2.5 text-[12.5px] font-semibold text-text-secondary">
                <LocalizedText>Action
              </LocalizedText></th>
              {roles.map((role) => (
                <th
                  key={role}
                  scope="col"
                  className="px-4 py-2.5 text-center text-[12.5px] font-semibold text-text-secondary"
                >
                  <LocalizedText>{ROLE_LABELS[role]}</LocalizedText>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {CAPABILITIES.map((capability) => (
              <tr key={capability.key} className="border-b border-border last:border-0">
                <th scope="row" className="px-4 py-3 text-left align-top font-normal">
                  <p className="text-[14px] font-semibold text-text-primary"><LocalizedText>{capability.label}</LocalizedText></p>
                  <p className="mt-0.5 max-w-[46ch] text-[13px] leading-relaxed text-text-muted">
                    <LocalizedText>{capability.description}</LocalizedText>
                  </p>
                </th>
                {roles.map((role) => {
                  const applies = anyRow(role, capability.key);
                  const key = `${role}:${capability.key}`;
                  if (!applies) {
                    return (
                      <td key={role} className="px-4 py-3 text-center align-top">
                        <span className="text-[14px] text-text-faint" aria-label={t("Not applicable")}>
                          <LocalizedText>—
                        </LocalizedText></span>
                      </td>
                    );
                  }
                  const allowed = allowedFor(role, capability.key);
                  return (
                    <td key={role} className="px-4 py-3 text-center align-top">
                      <label className="touch-target-compact inline-flex cursor-pointer flex-col items-center gap-1">
                        <input
                          type="checkbox"
                          checked={allowed}
                          disabled={pending === key}
                          onChange={() => toggle(role, capability.key, !allowed)}
                          className="h-4 w-4 accent-[var(--accent-600)]"
                        />
                        <span className="text-[12px] text-text-muted">
                          <LocalizedText>{pending === key ? "Saving…" : allowed ? "Allowed" : "No"}</LocalizedText>
                        </span>
                      </label>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile: one card per capability, because a four-column matrix at 360px
          is a horizontal scroll with hidden column headers. */}
      <ul className="space-y-3 lg:hidden">
        {CAPABILITIES.map((capability) => (
          <li key={capability.key} className="border border-border bg-surface p-3.5">
            <p className="text-[14px] font-semibold text-text-primary"><LocalizedText>{capability.label}</LocalizedText></p>
            <p className="mt-0.5 text-[13px] leading-relaxed text-text-muted">
              <LocalizedText>{capability.description}</LocalizedText>
            </p>
            <div className="mt-2.5 space-y-2">
              {roles.map((role) => {
                if (!anyRow(role, capability.key)) return null;
                const allowed = allowedFor(role, capability.key);
                const key = `${role}:${capability.key}`;
                return (
                  <label
                    key={role}
                    className="touch-target-compact flex min-h-10 cursor-pointer items-center justify-between gap-3 border border-border-strong px-3"
                  >
                    <span className="text-[13.5px] text-text-primary"><LocalizedText>{ROLE_LABELS[role]}</LocalizedText></span>
                    <span className="flex items-center gap-2">
                      <span className="text-[12.5px] text-text-muted">
                        <LocalizedText>{pending === key ? "Saving…" : allowed ? "Allowed" : "No"}</LocalizedText>
                      </span>
                      <input
                        type="checkbox"
                        checked={allowed}
                        disabled={pending === key}
                        onChange={() => toggle(role, capability.key, !allowed)}
                        className="h-4 w-4 accent-[var(--accent-600)]"
                      />
                    </span>
                  </label>
                );
              })}
            </div>
          </li>
        ))}
      </ul>

      <div className="border border-border bg-[var(--gray-50)] px-4 py-3">
        <p className="text-[14px] leading-relaxed text-text-secondary">
          <LocalizedText>A dash is not &ldquo;denied&rdquo; — it is a combination the system does
          not have. The three roles are fixed: there is no fourth role to create,
          no department to route to, and no officer to assign a case to.
        </LocalizedText></p>
      </div>

      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => router.refresh()}
        className="text-text-secondary"
      >
        <LocalizedText>Refresh
      </LocalizedText></Button>
    </div>
  );
}
