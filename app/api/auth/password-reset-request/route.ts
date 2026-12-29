import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/lib/db";
import { RESET_REQUEST_NOTE_MAX, requestPasswordReset } from "@/lib/accounts";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store, private" } as const;

/**
 * The one answer the form gives, whatever it finds.
 *
 * A known address, an unknown one, a deactivated account, and a deployment with
 * no database all return this sentence. Saying "no such account" would turn a
 * public form into a directory of who is registered with the municipality, and
 * the office cannot act on a request it never received either way.
 */
const ACKNOWLEDGEMENT =
  "If an account uses that email address, the Municipal Office has been notified and will help you set a new password. You can also call the office directly.";

/**
 * POST /api/auth/password-reset-request — the public half of account recovery.
 *
 * A person who cannot sign in gives the address on their account. The office is
 * notified in-system and the request is parked on the account for User
 * Management; an administrator then issues a single-use link, and the account
 * holder chooses the new password. Nothing is emailed and no credential is
 * created here.
 *
 * The cooldown and the identical answer are what keep a public form from
 * becoming an abuse channel: see `requestPasswordReset`.
 */
export async function POST(request: Request) {
  let body: { email?: string; note?: string };
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
    }
    body = parsed as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  // An object or a number would be stringified into the lookup below and match
  // nothing, which reads as "not registered" for a request that was never
  // understood. Refuse it as the client error it is.
  if (
    (body.email !== undefined && typeof body.email !== "string") ||
    (body.note !== undefined && typeof body.note !== "string")
  ) {
    return NextResponse.json(
      { ok: false, error: "Account details must be text values." },
      { status: 400 }
    );
  }

  const email = (body.email ?? "").trim().toLowerCase();
  const note = (body.note ?? "").trim();

  if (!email) {
    return NextResponse.json(
      { ok: false, error: "Enter the email address on your account." },
      { status: 400 }
    );
  }
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ ok: false, error: "Enter a valid email address." }, { status: 400 });
  }
  if (note.length > RESET_REQUEST_NOTE_MAX) {
    return NextResponse.json(
      { ok: false, error: `Keep the note under ${RESET_REQUEST_NOTE_MAX} characters.` },
      { status: 400 }
    );
  }

  if (!isDatabaseConfigured()) {
    // A deployment state, not a fact about the account, so it may be said
    // plainly — and it points at the office rather than at a form that cannot
    // store anything.
    return NextResponse.json(
      {
        ok: false,
        error:
          "Account recovery is unavailable because this deployment has no database configured. Call the Municipal Office instead.",
      },
      { status: 503, headers: NO_STORE }
    );
  }

  try {
    await requestPasswordReset(email, note);
  } catch {
    // The helper already swallows database faults; this is the belt to that
    // braces so a request never fails as a 500 with the form still open.
    console.error("Password reset request failed:");
  }

  return NextResponse.json({ ok: true, message: ACKNOWLEDGEMENT }, { headers: NO_STORE });
}
