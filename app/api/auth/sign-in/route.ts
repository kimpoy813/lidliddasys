import { NextResponse } from "next/server";
import { getSql, isDatabaseConfigured } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { createSession, workspaceFor, type SessionRole } from "@/lib/session-server";
import { touchSignIn } from "@/lib/accounts";

export const dynamic = "force-dynamic";

/**
 * POST /api/auth/sign-in
 *
 * Verifies an email and password against the users table and opens a real
 * server-side session. There is no fallback: an unknown address, a wrong
 * password, a deactivated account, or an account that has not accepted its
 * invitation all fail with the same message. Telling an attacker which of those
 * it was would confirm whether an address is registered.
 */
export async function POST(request: Request) {
  let body: { email?: string; password?: string; remember?: boolean };
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
    }
    body = parsed as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  if (
    (body.email !== undefined && typeof body.email !== "string") ||
    (body.password !== undefined && typeof body.password !== "string") ||
    (body.remember !== undefined && typeof body.remember !== "boolean")
  ) {
    return NextResponse.json({ ok: false, error: "Enter your email address and password." }, { status: 400 });
  }

  const email = (body.email ?? "").trim().toLowerCase();
  const password = body.password ?? "";

  if (!email || !password) {
    return NextResponse.json(
      { ok: false, error: "Enter your email address and password." },
      { status: 400 }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Sign-in is unavailable because the database is not configured. Set DATABASE_URL and try again.",
      },
      { status: 503 }
    );
  }

  const failure = () =>
    NextResponse.json(
      { ok: false, error: "Email or password is incorrect." },
      { status: 401 }
    );

  try {
    const sql = getSql()!;
    const rows = (await sql`
      SELECT id, name, email, role, barangay_id, password_hash, active, must_change_password
      FROM users
      WHERE LOWER(email) = ${email}
      LIMIT 1
    `) as Array<{
      id: string;
      name: string;
      email: string;
      role: SessionRole;
      barangay_id: string | null;
      password_hash: string | null;
      active: boolean;
      must_change_password: boolean;
    }>;

    const account = rows[0];
    if (!account || !account.active || !account.password_hash) return failure();

    const valid = await verifyPassword(password, account.password_hash);
    if (!valid) return failure();

    await createSession(
      {
        userId: account.id,
        name: account.name,
        email: account.email,
        role: account.role,
        barangayId: account.barangay_id ?? undefined,
      },
      // Absent means "not asked" (scripts, API clients) and keeps the long
      // default; the checkbox sends true or false explicitly.
      { remember: body.remember !== false }
    );
    await touchSignIn(account.id);

    // An account still holding a temporary password the office set is signed
    // in, but not let in: the holder chooses their own password first. The
    // workspace layouts repeat this check, so a bookmark cannot skip it.
    return NextResponse.json({
      ok: true,
      role: account.role,
      name: account.name,
      email: account.email,
      barangayId: account.barangay_id,
      mustChangePassword: Boolean(account.must_change_password),
      redirectTo: account.must_change_password ? "/set-password" : workspaceFor(account.role),
    });
  } catch (error) {
    console.error("Sign-in failed:", error);
    return NextResponse.json(
      { ok: false, error: "Could not sign in right now. Try again." },
      { status: 500 }
    );
  }
}
