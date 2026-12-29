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
/** How long "Keep me signed in on this device" keeps a session. */
export const SESSION_DAYS = 30;
/**
 * How long a session lasts when the box is left unticked: it ends when the
 * browser closes (the cookie has no expiry) and the row lapses the same day, so
 * a shared or public computer does not stay signed in for a month.
 */
export const SHORT_SESSION_HOURS = 12;

export type SessionRole = "super_admin" | "barangay_admin" | "resident";

export interface SessionUser {
  userId: string;
  name: string;
  email: string;
  role: SessionRole;
  barangayId?: string;
  /**
   * The account is still holding a password the office set for it. The session
   * is real, but the workspace stays closed until the holder chooses their own:
   * a temporary password read out over the telephone must not become the
   * password that keeps working.
   */
  mustChangePassword?: boolean;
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
 *
 * `remember` is what the sign-in page's "Keep me signed in on this device"
 * checkbox controls. It used to be decoration: whatever the person ticked, the
 * session was a month long. Unticked, the cookie now lasts only for the
 * browser session and the row lapses after SHORT_SESSION_HOURS; omitted (as an
 * API client that never asked the question), it keeps the long-lived default.
 */
export async function createSession(
  user: SessionUser,
  options: { remember?: boolean } = {}
): Promise<void> {
  const remember = options.remember !== false;
  const token = randomBytes(32).toString("base64url");
  const store = await cookies();
  const maxAgeSeconds = remember ? SESSION_DAYS * 86_400 : SHORT_SESSION_HOURS * 3_600;
  const persistent = cookieOptions(maxAgeSeconds);
  const cookie = remember ? persistent : { ...persistent, maxAge: undefined };

  if (isDatabaseConfigured()) {
    const sql = getSql()!;
    const expires = new Date(Date.now() + maxAgeSeconds * 1000);
    await sql`
      INSERT INTO user_sessions (token_hash, user_id, role, expires_at)
      VALUES (${sessionDigest(token)}, ${user.userId}, ${user.role}, ${expires.toISOString()})
    `;
    await sql`DELETE FROM user_sessions WHERE expires_at < NOW()`;
  }

  store.set(SESSION_COOKIE, token, cookie);
  store.set(
    RESIDENT_COOKIE,
    encodeURIComponent(JSON.stringify({ name: user.name, email: user.email })),
    { ...cookie, httpOnly: false }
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
      SELECT s.user_id, u.name, u.email, u.role, u.barangay_id, u.active, u.must_change_password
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
      must_change_password: boolean;
    }>;

    const row = rows[0];
    if (!row || !row.active) return null;
    return {
      userId: row.user_id,
      name: row.name,
      email: row.email,
      role: row.role,
      barangayId: row.barangay_id ?? undefined,
      mustChangePassword: Boolean(row.must_change_password),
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
export function workspaceFor(role: SessionRole): string {
  if (role === "resident") return "/resident";
  if (role === "barangay_admin") return "/admin/barangay";
  return "/admin/municipal";
}

/** Which roles may enter a given workspace. */
export function roleAllowed(role: SessionRole, area: "admin" | "resident"): boolean {
  return area === "admin" ? role !== "resident" : role === "resident";
}
