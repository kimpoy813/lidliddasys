import { NextResponse } from "next/server";
import { getSql } from "@/lib/db";
import { hashPassword, passwordProblem, verifyPassword } from "@/lib/password";
import {
  SESSION_COOKIE,
  getSession,
  sessionDigest,
} from "@/lib/session-server";
import { cookies } from "next/headers";

export const dynamic = "force-dynamic";

/**
 * POST /api/account/password — changes the signed-in account's password.
 *
 * Requires the current password, so a borrowed unlocked browser cannot be used
 * to lock the owner out of their own account. It is also the second half of
 * account recovery: the temporary password the Municipal Office set is the
 * current password here, and changing it clears the flag that keeps the
 * workspace closed until the holder has chosen their own.
 */
export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  let body: { current?: string; password?: string; confirm?: string };
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }
    body = parsed as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (
    (body.current !== undefined && typeof body.current !== "string") ||
    (body.password !== undefined && typeof body.password !== "string") ||
    (body.confirm !== undefined && typeof body.confirm !== "string")
  ) {
    return NextResponse.json({ error: "Passwords must be text values." }, { status: 400 });
  }

  if (body.password !== (body.confirm ?? "")) {
    return NextResponse.json({ error: "The two new passwords do not match." }, { status: 400 });
  }
  const problem = passwordProblem(body.password ?? "");
  if (problem) {
    return NextResponse.json({ error: problem }, { status: 400 });
  }

  try {
    const sql = getSql()!;
    const rows = (await sql`
      SELECT password_hash FROM users WHERE id = ${session.userId} LIMIT 1
    `) as Array<{ password_hash: string | null }>;
    const stored = rows[0]?.password_hash;
    if (!stored) {
      return NextResponse.json({ error: "Account not found." }, { status: 404 });
    }

    const ok = await verifyPassword(body.current ?? "", stored);
    if (!ok) {
      return NextResponse.json({ error: "Your current password is incorrect." }, { status: 403 });
    }

    // Clearing `must_change_password` is what opens the account: the sign-in
    // route and both workspace layouts hold it closed until this runs.
    const hash = await hashPassword(body.password!);
    await sql`
      UPDATE users
      SET password_hash = ${hash}, must_change_password = FALSE
      WHERE id = ${session.userId}
    `;

    // Revoke every other session so a stolen cookie stops working, but keep the
    // one that made this change so the person is not thrown out mid-task.
    const store = await cookies();
    const current = store.get(SESSION_COOKIE)?.value;
    if (current) {
      await sql`
        DELETE FROM user_sessions
        WHERE user_id = ${session.userId}
          AND token_hash <> ${sessionDigest(current)}
      `;
    }

    return NextResponse.json({
      ok: true,
      message: "Password updated. Other devices have been signed out.",
    });
  } catch (error) {
    console.error("Password change failed:", error);
    return NextResponse.json({ error: "Could not update the password." }, { status: 500 });
  }
}
