import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { getSql, isDatabaseConfigured } from "./db";

/**
 * Server-side sessions.
 *
 * The cookie carries a random token; the database stores only its SHA-256
 * digest. A leaked database therefore cannot be replayed as a login, and
 * signing out actually revokes the session rather than just forgetting it.
 *
 * The cookie is httpOnly (script cannot read it), sameSite=lax (no cross-site
 * form posts) and secure outside development.
 */
export const SESSION_COOKIE = "baraaction_session";
export const RESIDENT_COOKIE = "baraaction_resident";
const SESSION_DAYS = 30;

export type SessionRole = "super_admin" | "barangay_admin" | "resident";

export interface SessionUser {
  userId: string;
  name: string;
  email: string;
  role: SessionRole;
  barangayId?: string;
}

export function sessionDigest(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function cookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeSeconds,
  };
}

/**
 * Creates a session row and sets the cookie. Also refreshes the lightweight
 * resident cookie so existing server components keep working unchanged.
 */
export async function createSession(user: SessionUser): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const store = await cookies();

  if (isDatabaseConfigured()) {
    const sql = getSql()!;
    const expires = new Date(Date.now() + SESSION_DAYS * 86_400_000);
    await sql`
      INSERT INTO user_sessions (token_hash, user_id, role, expires_at)
      VALUES (${sessionDigest(token)}, ${user.userId}, ${user.role}, ${expires.toISOString()})
    `;
    await sql`DELETE FROM user_sessions WHERE expires_at < NOW()`;
  }

  store.set(SESSION_COOKIE, token, cookieOptions(SESSION_DAYS * 86_400));
  store.set(
    RESIDENT_COOKIE,
    encodeURIComponent(JSON.stringify({ name: user.name, email: user.email })),
    { ...cookieOptions(SESSION_DAYS * 86_400), httpOnly: false }
  );
}

/**
 * The digest of the current session cookie, or null.
 *
 * Legacy verification grants are keyed to this rather than to the user id, so
 * two sessions of the same account do not share a verification record. These
 * grants are retained for compatibility and do not determine complaint access.
 */
export async function currentSessionHash(): Promise<string | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  return token ? sessionDigest(token) : null;
}

/** Resolves the signed-in user, or null. Touches the database only when needed. */
export async function getSession(): Promise<SessionUser | null> {
  if (!isDatabaseConfigured()) return null;
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  try {
    const sql = getSql()!;
    const rows = (await sql`
      SELECT s.user_id, u.name, u.email, u.role, u.barangay_id, u.active
      FROM user_sessions s
      JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ${sessionDigest(token)} AND s.expires_at > NOW()
      LIMIT 1
    `) as Array<{
      user_id: string;
      name: string;
      email: string;
      role: SessionRole;
      barangay_id: string | null;
      active: boolean;
    }>;

    const row = rows[0];
    if (!row || !row.active) return null;
    return {
      userId: row.user_id,
      name: row.name,
      email: row.email,
      role: row.role,
      barangayId: row.barangay_id ?? undefined,
    };
  } catch {
    return null;
  }
}

/** Revokes the current session and clears both cookies. */
export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;

  if (token && isDatabaseConfigured()) {
    try {
      const sql = getSql()!;
      await sql`DELETE FROM user_sessions WHERE token_hash = ${sessionDigest(token)}`;
    } catch {
      /* the cookie is cleared regardless */
    }
  }

  store.set(SESSION_COOKIE, "", { ...cookieOptions(0), maxAge: 0 });
  store.set(RESIDENT_COOKIE, "", { ...cookieOptions(0), maxAge: 0, httpOnly: false });
}

/**
 * Where each role belongs after signing in. Used by the sign-in route and by
 * the workspace guards, so there is one answer to "whose workspace is this".
 *
 * A barangay administrator lands on the barangay overview, not the municipal
 * one. Both are admin pages, so the old answer sent them to a dashboard they
 * are not allowed to act on: every figure there covers the whole municipality.
 * The overview they do own is one page, and it is the one that opens already
 * filtered to their barangay.
 */
export function workspaceFor(role: SessionRole, barangayId?: string): string {
  if (role === "resident") return "/resident";
  if (role === "barangay_admin") return "/admin/barangay";
  return "/admin/municipal";
}

/** Which roles may enter a given workspace. */
export function roleAllowed(role: SessionRole, area: "admin" | "resident"): boolean {
  return area === "admin" ? role !== "resident" : role === "resident";
}
