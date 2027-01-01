import { createHash, randomBytes, randomUUID } from "node:crypto";
import { getSql, isDatabaseConfigured } from "./db";
import { manilaNaiveTimestamp, parseManilaDateTime } from "./manila-date";
import { hashPassword } from "./password";

/**
 * Account lifecycle helpers.
 *
 * New accounts do not get a password chosen by whoever created them. The DILG
 * office issues an invitation: a single-use token that is mailed or handed over
 * and expires after 72 hours. The account holder sets their own password, so no
 * shared credential exists that one person could use to act as another.
 *
 * Account recovery is deliberately office-shaped. A person who cannot sign in
 * asks from the public form; the office is notified in-system; an administrator
 * verifies the person and sets one temporary password; the holder signs in with
 * it once and must choose their own before the account opens. The temporary
 * value is generated server-side and shown once, and setting it signs out every
 * device, so a password read out over the telephone is never a password that
 * keeps working.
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

    // A password set through a link also ends every session that was already
    // open. Whoever holds the link is the person setting the password, and a
    // session stolen before the reset must not outlive it. The same statement
    // covers a first invitation, where there are no sessions to remove.
    try {
      await sql`DELETE FROM user_sessions WHERE user_id = ${rows[0].id}`;
    } catch {
      /* the password is already changed; a leftover session is not fatal */
    }

    return { ok: true, userId: rows[0].id };
  } catch {
    return { ok: false, error: "Could not set the password. Try again." };
  }
}

/**
 * How long a pending reset request suppresses another one for the same
 * account.
 *
 * The form is public, so without this a single person retyping an address — or
 * a stranger doing it to somebody else — would bury the office's notification
 * feed with the same request. A repeat inside the window is answered exactly
 * like a first one, so the answer still cannot be used to probe which
 * addresses are registered.
 */
export const RESET_REQUEST_COOLDOWN_MINUTES = 15;

/** The longest note the office is shown. A call-back number, not an essay. */
export const RESET_REQUEST_NOTE_MAX = 300;

/**
 * Records a password-reset request and tells the municipal office about it.
 *
 * The request is parked on the account row so User Management can list it, and
 * a notice is written for every active super administrator. Nothing here
 * creates a credential: an administrator still has to issue a link.
 *
 * Unknown, inactive, and unconfigured addresses are indistinguishable from a
 * recorded one to the caller. That is the point — this endpoint is public, and
 * "no such account" would turn it into a directory of who is registered.
 */
export async function requestPasswordReset(email: string, note: string): Promise<void> {
  if (!isDatabaseConfigured()) return;
  const sql = getSql()!;

  try {
    const rows = (await sql`
      SELECT id, name, email, reset_requested_at
      FROM users
      WHERE LOWER(email) = ${email} AND active = TRUE
      LIMIT 1
    `) as Array<{
      id: string;
      name: string;
      email: string;
      reset_requested_at: string | Date | null;
    }>;

    const account = rows[0];
    // No such account, or a deactivated one: nothing to notify about, and
    // nothing that says so out loud.
    if (!account) return;

    const lastRequest = account.reset_requested_at
      ? parseManilaDateTime(
          account.reset_requested_at instanceof Date
            ? account.reset_requested_at.toISOString()
            : account.reset_requested_at
        )
      : null;
    const cooldownMs = RESET_REQUEST_COOLDOWN_MINUTES * 60_000;
    if (lastRequest && Date.now() - lastRequest.getTime() < cooldownMs) return;

    await sql`
      UPDATE users
      SET reset_requested_at = NOW(),
          reset_request_note = ${note || null}
      WHERE id = ${account.id}
    `;

    // One notice per active municipal administrator, written in a single
    // statement so two requests arriving together cannot leave the office with
    // a half-written feed. The notice carries no complaint link, so it reads as
    // a plain message; the message itself says where to act.
    // The instruction comes before the note, so a note that already ends with
    // a full stop does not produce two of them in a row.
    const message =
      `${account.name} (${account.email}) asked the Municipal Office for a password reset. ` +
      `Open Admin → User Management to set a temporary password.` +
      (note ? ` Note from the account holder: ${note}` : "");

    await sql`
      INSERT INTO notifications (id, recipient_user_id, title, message, date, read, type, staff_only)
      SELECT ${`ntf-${randomUUID()}-`} || u.id, u.id, 'Password reset requested',
             ${message}, ${manilaNaiveTimestamp()}, FALSE, 'system', TRUE
      FROM users u
      WHERE u.active = TRUE AND u.role = 'super_admin'
      RETURNING id
    `;
  } catch {
    // A database fault must not become "no such account". The form answers the
    // same either way, and the office telephone number is on the same page.
  }
}

/**
 * A temporary password the office can read out or print for one person.
 *
 * The alphabet drops the characters people misread over the telephone — I, O,
 * 0 and 1 — and twelve characters from it is sixty bits, which is more than
 * enough for a password that exists for one sign-in and must be replaced
 * immediately. It is generated server-side rather than by the office because a
 * password an administrator invents tends to be a word they can remember, and
 * a word they can remember is a word somebody else can guess.
 */
const TEMPORARY_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateTemporaryPassword(length = 12): string {
  const bytes = randomBytes(length);
  let out = "";
  for (let index = 0; index < length; index++) {
    out += TEMPORARY_ALPHABET[bytes[index] % TEMPORARY_ALPHABET.length];
  }
  return out;
}

/**
 * Sets a temporary password on an account and forces a change at next sign-in.
 *
 * Three things happen together, because a reset that leaves any of them out is
 * worse than no reset at all:
 *
 *   - the hash is replaced, so the old password stops working immediately;
 *   - `must_change_password` is set, so the holder cannot keep using the value
 *     the office read out — the sign-in route sends them to the change form and
 *     the workspace stays closed until they do;
 *   - every open session is deleted, so a session stolen before the reset does
 *     not outlive it.
 *
 * The pending request is cleared in the same statement: the office has acted on
 * it, and leaving it on the list would ask for the same thing twice.
 */
export async function setTemporaryPassword(
  userId: string,
  password: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!isDatabaseConfigured()) {
    return { ok: false, error: "The database is not reachable right now." };
  }
  const sql = getSql()!;

  try {
    const hash = await hashPassword(password);
    const rows = (await sql`
      UPDATE users
      SET password_hash = ${hash},
          must_change_password = TRUE,
          reset_requested_at = NULL,
          reset_request_note = NULL
      WHERE id = ${userId}
      RETURNING id
    `) as Array<{ id: string }>;

    if (!rows.length) return { ok: false, error: "Account not found." };

    await sql`DELETE FROM user_sessions WHERE user_id = ${userId}`;
    return { ok: true };
  } catch (error) {
    // Keep the office's message plain, but leave the real cause in the server
    // logs: a missing column or table is a schema upgrade problem, and hiding
    // the driver's error made it indistinguishable from a transient failure.
    console.error("Setting a temporary password on an account failed:", error);
    return { ok: false, error: "Could not set the temporary password. Try again." };
  }
}

/**
 * Clears a pending request once the office has acted on it — a password set, or
 * the request dismissed after checking with the account holder.
 */
export async function clearResetRequest(userId: string): Promise<boolean> {
  if (!isDatabaseConfigured()) return false;
  const sql = getSql()!;
  try {
    const rows = (await sql`
      UPDATE users
      SET reset_requested_at = NULL, reset_request_note = NULL
      WHERE id = ${userId}
      RETURNING id
    `) as Array<{ id: string }>;
    return rows.length > 0;
  } catch {
    return false;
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
