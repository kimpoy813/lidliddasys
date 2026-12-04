import { NextResponse } from "next/server";
import { accountForInvite, claimInvite } from "@/lib/accounts";
import { hashPassword, passwordProblem } from "@/lib/password";

export const dynamic = "force-dynamic";

/**
 * POST /api/auth/accept-invite — sets the account's own password.
 *
 * The invitation is burned in the same statement that writes the hash, so a
 * link cannot be replayed. No administrator ever learns the password.
 */
export async function POST(request: Request) {
  let body: { token?: string; password?: string; confirm?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const token = (body.token ?? "").trim();
  const password = body.password ?? "";

  if (!token) {
    return NextResponse.json({ ok: false, error: "This link is incomplete." }, { status: 400 });
  }
  if (password !== (body.confirm ?? "")) {
    return NextResponse.json({ ok: false, error: "The two passwords do not match." }, { status: 400 });
  }

  const problem = passwordProblem(password);
  if (problem) {
    return NextResponse.json({ ok: false, error: problem }, { status: 400 });
  }

  const account = await accountForInvite(token);
  if (!account) {
    return NextResponse.json(
      { ok: false, error: "This link has expired or has already been used." },
      { status: 410 }
    );
  }

  const hash = await hashPassword(password);
  const result = await claimInvite(token, hash);
  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.error }, { status: 410 });
  }

  return NextResponse.json({
    ok: true,
    email: account.email,
    message: "Password set. You can sign in now.",
  });
}
