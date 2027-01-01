import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getSql, isDatabaseConfigured } from "@/lib/db";
import { ensureDatabaseReady } from "@/lib/bootstrap";
import { getSession, type SessionUser } from "@/lib/session-server";
import { isAllowed } from "@/lib/config";
import { clearResetRequest, generateTemporaryPassword, setTemporaryPassword } from "@/lib/accounts";
import { PASSWORD_MIN_LENGTH, passwordProblem } from "@/lib/password";
import { manilaNaiveTimestamp } from "@/lib/manila-date";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store, private" } as const;

/**
 * The office half of account recovery.
 *
 * POST sets a temporary password on an account; DELETE clears a pending request
 * the office has already dealt with by telephone or in person. A temporary
 * password is not a way in that keeps working: the account is flagged so the
 * holder must choose their own at the next sign-in, and every open session is
 * signed out when it is set.
 *
 * Both are municipal-office actions. A barangay administrator manages cases in
 * one barangay, not the municipality's accounts, and the User Management page
 * they would reach this from is municipal-only as well.
 */
async function guard(): Promise<{ session: SessionUser } | { response: NextResponse }> {
  const session = await getSession();
  if (!session) {
    return { response: NextResponse.json({ ok: false, error: "Sign in required." }, { status: 401 }) };
  }
  if (session.role !== "super_admin") {
    return {
      response: NextResponse.json(
        { ok: false, error: "Only the Municipal Office can reset an account password." },
        { status: 403 }
      ),
    };
  }
  if (!(await isAllowed("super_admin", "manage_users"))) {
    return {
      response: NextResponse.json(
        { ok: false, error: "Managing accounts is switched off in Admin → Permissions." },
        { status: 403 }
      ),
    };
  }
  return { session };
}

interface Target {
  id: string;
  name: string;
  email: string;
  active: boolean;
}

async function loadTarget(userId: string): Promise<Target | null> {
  const sql = getSql()!;
  const rows = (await sql`
    SELECT id, name, email, active FROM users WHERE id = ${userId} LIMIT 1
  `) as Target[];
  return rows[0] ?? null;
}

/**
 * POST /api/admin/password-reset — set a temporary password.
 *
 * The password is returned once and is not retrievable afterwards, which is
 * what makes it safe to hand over: a second read of it would be a second copy
 * of a credential that is supposed to exist for one sign-in.
 */
export async function POST(request: Request) {
  const guarded = await guard();
  if ("response" in guarded) return guarded.response;
  const session = guarded.session;

  let body: { userId?: string; password?: string };
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
    }
    body = parsed as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const userId = (body.userId ?? "").trim();
  if (!userId) {
    return NextResponse.json({ ok: false, error: "An account is required." }, { status: 400 });
  }
  // A password the office types must meet the same policy as one a resident
  // chooses; a number would be stringified into a hash nobody can type back.
  if (body.password !== undefined && typeof body.password !== "string") {
    return NextResponse.json(
      { ok: false, error: "The temporary password must be text." },
      { status: 400 }
    );
  }

  const typed = (body.password ?? "").trim();
  if (typed) {
    const problem = passwordProblem(typed);
    if (problem) {
      return NextResponse.json({ ok: false, error: problem }, { status: 400 });
    }
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { ok: false, error: "Storage is not configured." },
      { status: 503, headers: NO_STORE }
    );
  }
  // A deployment provisioned before office-assisted password recovery may still
  // be missing its columns. The bootstrap upgrades the schema in place, so the
  // first reset request repairs it instead of failing and telling the office to
  // try again forever.
  if (!(await ensureDatabaseReady())) {
    return NextResponse.json(
      { ok: false, error: "Storage is not ready. Check /api/health." },
      { status: 503, headers: NO_STORE }
    );
  }

  try {
    const sql = getSql()!;
    const account = await loadTarget(userId);
    if (!account) {
      return NextResponse.json({ ok: false, error: "Account not found." }, { status: 404 });
    }
    if (!account.active) {
      // A deactivated account is refused at sign-in anyway; a temporary
      // password would promise a way back in that does not exist.
      return NextResponse.json(
        { ok: false, error: "This account is deactivated. Reactivate it before setting a password." },
        { status: 409 }
      );
    }

    const temporaryPassword = typed || generateTemporaryPassword();
    const result = await setTemporaryPassword(account.id, temporaryPassword);
    if (!result.ok) {
      return NextResponse.json({ ok: false, error: result.error }, { status: 500 });
    }

    await sql`
      INSERT INTO audit_trail (id, timestamp, actor, role, action, target, ip_address, details)
      VALUES (
        ${`aud-${randomUUID()}`}, ${manilaNaiveTimestamp()},
        ${session.name}, ${session.role}, 'Temporary password set',
        ${`${account.name} (${account.email})`}, 'server',
        ${`One-time password; the holder must choose a new one at sign-in (minimum ${PASSWORD_MIN_LENGTH} characters). Open sessions signed out.`}
      )
    `;

    return NextResponse.json(
      {
        ok: true,
        persisted: true,
        name: account.name,
        email: account.email,
        temporaryPassword,
        mustChange: true,
      },
      { headers: NO_STORE }
    );
  } catch (error) {
    console.error("Setting a temporary password failed:", error);
    return NextResponse.json(
      { ok: false, error: "Could not set the temporary password. Please try again." },
      { status: 500, headers: NO_STORE }
    );
  }
}

/**
 * DELETE /api/admin/password-reset?userId=… — dismiss a pending request.
 *
 * The office checks with the account holder first and sometimes finds the
 * problem is something else — a mistyped address, an old phone, a deactivated
 * account. Dismissing records that the request was seen and closed without
 * handing out a password.
 */
export async function DELETE(request: Request) {
  const guarded = await guard();
  if ("response" in guarded) return guarded.response;
  const session = guarded.session;

  const userId = (new URL(request.url).searchParams.get("userId") ?? "").trim();
  if (!userId) {
    return NextResponse.json({ ok: false, error: "An account is required." }, { status: 400 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { ok: false, error: "Storage is not configured." },
      { status: 503, headers: NO_STORE }
    );
  }
  if (!(await ensureDatabaseReady())) {
    return NextResponse.json(
      { ok: false, error: "Storage is not ready. Check /api/health." },
      { status: 503, headers: NO_STORE }
    );
  }

  try {
    const sql = getSql()!;
    const account = await loadTarget(userId);
    if (!account) {
      return NextResponse.json({ ok: false, error: "Account not found." }, { status: 404 });
    }

    const cleared = await clearResetRequest(account.id);
    if (!cleared) {
      return NextResponse.json(
        { ok: false, error: "There is no pending request on that account." },
        { status: 409 }
      );
    }

    await sql`
      INSERT INTO audit_trail (id, timestamp, actor, role, action, target, ip_address, details)
      VALUES (
        ${`aud-${randomUUID()}`}, ${manilaNaiveTimestamp()},
        ${session.name}, ${session.role}, 'Password reset request dismissed',
        ${`${account.name} (${account.email})`}, 'server',
        'Request closed by the Municipal Office without setting a temporary password.'
      )
    `;

    return NextResponse.json({ ok: true, persisted: true }, { headers: NO_STORE });
  } catch (error) {
    console.error("Dismissing a password reset request failed:", error);
    return NextResponse.json(
      { ok: false, error: "Could not dismiss the request. Please try again." },
      { status: 500, headers: NO_STORE }
    );
  }
}
