import { NextResponse } from "next/server";
import { getSession, type SessionUser } from "@/lib/session-server";
import { isAllowed } from "@/lib/config";
import type { CapabilityKey } from "@/lib/capabilities";
import { maySeeBarangay } from "@/lib/api-guard";
import { manilaDateOnlyOf } from "./manila-date";

export const KP_NO_STORE = {
  "Cache-Control": "no-store, private",
  "Referrer-Policy": "no-referrer",
} as const;

export function kpDeny(status: number, error: string) {
  return NextResponse.json({ ok: false, error }, { status, headers: KP_NO_STORE });
}

export async function requireKpCapability(capability: CapabilityKey): Promise<
  { session: SessionUser } | { response: NextResponse }
> {
  const session = await getSession();
  if (!session) return { response: kpDeny(401, "Sign in required.") };
  if (session.role === "resident") return { response: kpDeny(403, "This area is for barangay staff.") };
  if (!(await isAllowed(session.role, capability))) {
    return { response: kpDeny(403, "That action is switched off for your role in Admin → Permissions.") };
  }
  return { session };
}

export interface ScopedComplaintRow {
  id: string;
  tracking_number: string;
  barangay_id: string;
  status: string;
  date_filed: string;
  channel: string;
  complainant_name: string;
  complainant_address: string;
}

/** Return a complaint only when the session's role and barangay permit it. */
export async function scopedComplaint(
  sql: NonNullable<ReturnType<typeof import("@/lib/db").getSql>>,
  complaintId: string,
  session: SessionUser
): Promise<{ complaint: ScopedComplaintRow } | { response: NextResponse }> {
  const rows = (await sql.query(
    `SELECT id, tracking_number, barangay_id, status, date_filed, channel, complainant_name, complainant_address
       FROM complaints WHERE id = $1`,
    [complaintId]
  )) as ScopedComplaintRow[];
  const complaint = rows[0];
  if (!complaint || !maySeeBarangay(session, complaint.barangay_id)) {
    return { response: kpDeny(404, "This complaint is unavailable.") };
  }
  return { complaint };
}

export function clean(value: unknown, maxLength = 500): string {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

export function dateOnly(value: unknown): string {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return manilaDateOnlyOf(value);
  if (typeof value === "string") {
    const prefix = value.match(/^(\d{4}-\d{2}-\d{2})/)?.[1];
    if (prefix && validDate(prefix)) return prefix;
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return manilaDateOnlyOf(parsed);
  }
  return "";
}

export function validDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function jsonBody(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}
