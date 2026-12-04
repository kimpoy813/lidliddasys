import { NextResponse } from "next/server";
import { getSql } from "@/lib/db";
import { getSession } from "@/lib/session-server";

export const dynamic = "force-dynamic";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * POST /api/account/profile — updates the signed-in account's own details.
 *
 * The row is chosen from the session, never from the request body, so a caller
 * can only ever edit themselves. Email addresses are unique, so a clash is
 * reported rather than silently overwriting another account.
 */
export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  let body: { name?: string; email?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const name = (body.name ?? "").trim();
  const email = (body.email ?? "").trim().toLowerCase();

  if (name.length < 2) {
    return NextResponse.json({ error: "Enter your full name." }, { status: 400 });
  }
  if (!EMAIL.test(email)) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  try {
    const sql = getSql()!;
    const clash = (await sql`
      SELECT id FROM users WHERE LOWER(email) = ${email} AND id <> ${session.userId} LIMIT 1
    `) as Array<{ id: string }>;
    if (clash.length > 0) {
      return NextResponse.json(
        { error: "That email address belongs to another account." },
        { status: 409 },
      );
    }

    await sql`
      UPDATE users SET name = ${name}, email = ${email}
      WHERE id = ${session.userId}
    `;

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Profile update failed:", error);
    return NextResponse.json({ error: "Could not save your details." }, { status: 500 });
  }
}
