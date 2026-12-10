import { NextResponse } from "next/server";
import { getSession, type SessionUser } from "./session-server";

/**
 * Shared API access rules.
 *
 * Every endpoint that returns personal data or changes a record goes through
 * one of these helpers. Failing closed is deliberate: when no session can be
 * established the caller receives 401/403 rather than a filtered page of
 * somebody else's information.
 */

export type Guarded = { session: SessionUser } | { response: NextResponse };

export function forbidden(message = "You do not have access to this record.") {
  return NextResponse.json({ ok: false, error: message }, { status: 403 });
}

export function unauthenticated() {
  return NextResponse.json(
    { ok: false, error: "Sign in required." },
    { status: 401 }
  );
}

/** Any signed-in account. */
export async function requireSession(): Promise<Guarded> {
  const session = await getSession();
  if (!session) return { response: unauthenticated() };
  return { session };
}

/** Staff only — super administrators and barangay administrators. */
export async function requireStaff(): Promise<Guarded> {
  const session = await getSession();
  if (!session) return { response: unauthenticated() };
  if (session.role === "resident") {
    return {
      response: forbidden("This area is for municipal staff."),
    };
  }
  return { session };
}

/** The municipal office only — super administrators. */
export async function requireSuperAdmin(): Promise<Guarded> {
  const session = await getSession();
  if (!session) return { response: unauthenticated() };
  if (session.role !== "super_admin") {
    return {
      response: forbidden("Only the municipal office can do this."),
    };
  }
  return { session };
}

/**
 * A staff session scoped to one barangay. Returns null when the session is a
 * barangay administrator covering that barangay, or a super administrator.
 */
export function maySeeBarangay(session: SessionUser, barangayId: string): boolean {
  if (session.role === "super_admin") return true;
  if (session.role === "barangay_admin") return session.barangayId === barangayId;
  return false;
}
