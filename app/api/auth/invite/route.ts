import { NextResponse } from "next/server";
import { issueInvite } from "@/lib/accounts";
import { getSession } from "@/lib/session-server";
import { getSql, isDatabaseConfigured } from "@/lib/db";

export const dynamic = "force-dynamic";

/**
 * POST /api/auth/invite — issues an invitation link for an account.
 *
 * Only administrators may do this, and a barangay administrator may only
 * re-issue invitations for their own barangay. The response contains the link
 * once; it is not retrievable afterwards, which is what makes the token safe to
 * hand over.
 */
export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "super_admin") {
    return NextResponse.json({ error: "Administrator sign-in required." }, { status: 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database is not configured." }, { status: 503 });
  }

  let body: { userId?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const userId = (body.userId ?? "").trim();
  if (!userId) {
    return NextResponse.json({ error: "An account is required." }, { status: 400 });
  }

  try {
    const sql = getSql()!;
    const rows = (await sql`
      SELECT id, email, barangay_id, role, password_hash FROM users WHERE id = ${userId} LIMIT 1
    `) as Array<{ id: string; email: string; barangay_id: string | null; role: string; password_hash: string | null }>;
    const account = rows[0];
    if (!account) {
      return NextResponse.json({ error: "Account not found." }, { status: 404 });
    }

    if (account.role === "resident" || account.password_hash) {
      return NextResponse.json({ error: "Invitations are only for staff accounts that have not set a password." }, { status: 409 });
    }

    const invite = await issueInvite(account.id);
    if (!invite) {
      return NextResponse.json({ error: "Could not create the invitation." }, { status: 500 });
    }

    return NextResponse.json({
      ok: true,
      email: account.email,
      path: `/invite/${invite.token}`,
      expiresAt: invite.expiresAt,
      hours: 72,
    });
  } catch (error) {
    console.error("Invite failed:", error);
    return NextResponse.json({ error: "Could not create the invitation." }, { status: 500 });
  }
}
