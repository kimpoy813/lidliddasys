import { createHash, randomBytes } from "node:crypto";
import { getSql, isDatabaseConfigured } from "./db";

/**
 * Account lifecycle helpers.
 *
 * New accounts do not get a password chosen by whoever created them. The DILG
 * office issues an invitation: a single-use token that is mailed or handed over
 * and expires after 72 hours. The account holder sets their own password, so no
 * shared credential exists that one person could use to act as another.
 *
 * Only the token's digest is stored, so the database cannot be mined for
 * working invitation links.
 */
export const INVITE_HOURS = 72;

export function inviteDigest(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export interface IssuedInvite {
  token: string;
  expiresAt: string;
}

/**
 * Creates a fresh invitation for an existing user row, invalidating any earlier
 * one. Requires a database; in a stateless preview there is nothing to store.
 */
export async function issueInvite(userId: string): Promise<IssuedInvite | null> {
  if (!isDatabaseConfigured()) return null;
  const sql = getSql()!;
  const token = randomBytes(24).toString("base64url");
  const expires = new Date(Date.now() + INVITE_HOURS * 3_600_000);

  await sql`
    UPDATE users
    SET invite_token_hash = ${inviteDigest(token)},
        invite_expires_at = ${expires.toISOString()}
    WHERE id = ${userId}
  `;

  return { token, expiresAt: expires.toISOString() };
}

export interface InvitedAccount {
  id: string;
  name: string;
  email: string;
  role: string;
  hasPassword: boolean;
  inviteValid: boolean;
}

/**
 * Resolves an invitation token to the account it belongs to. Returns null for
 * unknown, expired, or already-claimed invitations — the caller cannot tell
 * which, which is the point.
 */
export async function accountForInvite(token: string): Promise<InvitedAccount | null> {
  if (!isDatabaseConfigured() || !token) return null;
  try {
    const sql = getSql()!;
    const rows = (await sql`
      SELECT id, name, email, role, password_hash, invite_expires_at
      FROM users
      WHERE invite_token_hash = ${inviteDigest(token)}
      LIMIT 1
    `) as Array<{
      id: string;
      name: string;
      email: string;
      role: string;
      password_hash: string | null;
      invite_expires_at: string | null;
    }>;

    const row = rows[0];
    if (!row || !row.invite_expires_at) return null;
    if (new Date(row.invite_expires_at).getTime() < Date.now()) return null;

    return {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
      hasPassword: Boolean(row.password_hash),
      inviteValid: true,
    };
  } catch {
    return null;
  }
}

/**
 * Sets a password and burns the invitation in one statement, so a token cannot
 * be replayed even if two requests arrive together.
 */
export async function claimInvite(
  token: string,
  passwordHash: string
): Promise<{ ok: true; userId: string } | { ok: false; error: string }> {
  if (!isDatabaseConfigured()) {
    return { ok: false, error: "The database is not reachable right now." };
  }
  const sql = getSql()!;

  try {
    const rows = (await sql`
      UPDATE users
      SET password_hash = ${passwordHash},
          invite_token_hash = NULL,
          invite_expires_at = NULL,
          last_sign_in_at = NOW()
      WHERE invite_token_hash = ${inviteDigest(token)}
        AND invite_expires_at > NOW()
      RETURNING id
    `) as Array<{ id: string }>;

    if (!rows.length) {
      return {
        ok: false,
        error: "This link has expired or has already been used.",
      };
    }
    return { ok: true, userId: rows[0].id };
  } catch {
    return { ok: false, error: "Could not set the password. Try again." };
  }
}

/** Records a successful sign-in. Best effort; never blocks authentication. */
export async function touchSignIn(userId: string): Promise<void> {
  if (!isDatabaseConfigured()) return;
  try {
    const sql = getSql()!;
    await sql`UPDATE users SET last_sign_in_at = NOW() WHERE id = ${userId}`;
  } catch {
    /* non-critical */
  }
}

/**
 * An administrator who can actually sign in.
 *
 * A row with role = 'super_admin' is not enough. Accounts created by the old
 * seeded dataset have no password_hash, so they can never authenticate — and
 * counting them made first-run setup refuse to create a usable administrator,
 * which locked the deployment out. Readiness and the setup gate both use this
 * one definition so they cannot drift apart again.
 */
export async function usableAdministrators(): Promise<number> {
  if (!isDatabaseConfigured()) return 0;
  try {
    const sql = getSql()!;
    const rows = (await sql`
      SELECT COUNT(*)::int AS count FROM users
      WHERE role IN ('super_admin', 'barangay_admin')
        AND active = TRUE
        AND password_hash IS NOT NULL
        AND password_hash <> ''
    `) as Array<{ count: number }>;
    return rows[0]?.count ?? 0;
  } catch {
    return 0;
  }
}
