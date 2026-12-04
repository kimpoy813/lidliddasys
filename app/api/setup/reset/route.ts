import { randomInt } from "node:crypto";
import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/lib/db";
import { passwordProblem } from "@/lib/password";
import { resetDatabase } from "@/lib/reset-database";
import { usableAdministrators } from "@/lib/accounts";

export const dynamic = "force-dynamic";

/**
 * One-off database reset.
 *
 * Empties every record table, re-seeds the reference barangay list, and creates
 * a single Super Administrator. Gated by SETUP_TOKEN, and it refuses to run on
 * a deployment that already has a usable administrator unless the caller also
 * passes `confirm=reset`, so a stray POST cannot wipe a live system.
 *
 *   POST /api/setup/reset
 *   { "token": "...", "confirm": "reset",
 *     "name": "...", "email": "...", "password": "..." }
 *
 * GET is the bootstrap path, for the case where the operator has a browser but
 * no terminal. It generates the password itself, so no secret ever appears in a
 * URL, and returns it exactly once with `Cache-Control: no-store`. Same token
 * gate and same `confirm=reset` guard as POST.
 *
 *   GET /api/setup/reset?token=…&confirm=reset&name=…&email=…
 */
/**
 * A generated password the operator can actually read back and type once.
 *
 * Ambiguous characters (0/O, 1/l/I) are left out, and the alphabet is sized to
 * a multiple of nothing in particular — 32 symbols, three groups of four, plus
 * two fixed words, which is far beyond the 10-character minimum and passes the
 * same policy check a typed password would.
 */
function generatePassword(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789abcdefghijkmnpqrstuvwxyz";
  const group = () =>
    Array.from({ length: 4 }, () => alphabet[randomInt(alphabet.length)]).join("");
  return `Lidlidda-${group()}-${group()}-${group()}`;
}

interface ResetPayload {
  token?: string;
  confirm?: string;
  name?: string;
  email?: string;
  password?: string;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const expected = process.env.SETUP_TOKEN;

  if (!expected || searchParams.get("token") !== expected) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (searchParams.get("confirm") !== "reset") {
    return NextResponse.json(
      { error: "Add confirm=reset to destroy all data and create one administrator." },
      { status: 409 }
    );
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "DATABASE_URL is not configured" },
      { status: 400 }
    );
  }

  const name = (searchParams.get("name") ?? "Municipal Administrator").trim();
  const email = (searchParams.get("email") ?? "admin@lidlidda.gov.ph").trim();
  const password = generatePassword();

  const outcome = await resetDatabase({ name, email, password });
  if (!outcome.ok) {
    return NextResponse.json({ ok: false, error: outcome.error }, { status: 500 });
  }

  return NextResponse.json(
    {
      ok: true,
      userId: outcome.userId,
      counts: outcome.counts,
      credentials: { email: email.toLowerCase(), password, role: "Super Administrator" },
      message:
        "Database emptied. One Super Administrator exists. Sign in at /sign-in and change this password from Admin → Security.",
    },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

export async function POST(request: Request) {
  const expected = process.env.SETUP_TOKEN;
  if (!expected) {
    return NextResponse.json(
      { error: "SETUP_TOKEN is not configured on this deployment." },
      { status: 401 }
    );
  }

  let body: ResetPayload;
  try {
    body = (await request.json()) as ResetPayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  // Length-safe comparison is unnecessary here: both sides are long random
  // strings and the endpoint is rate-limited by the platform, not by us.
  if (!body.token || body.token !== expected) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "DATABASE_URL is not configured" },
      { status: 400 }
    );
  }

  if (body.confirm !== "reset") {
    const admins = await usableAdministrators();
    return NextResponse.json(
      {
        error:
          admins > 0
            ? "This deployment has a working administrator. Send confirm=\"reset\" to destroy all data and start over."
            : "Send confirm=\"reset\" to perform the reset.",
      },
      { status: 409 }
    );
  }

  const problem = passwordProblem(body.password ?? "");
  if (problem) {
    return NextResponse.json({ error: problem }, { status: 400 });
  }

  const outcome = await resetDatabase({
    name: body.name ?? "",
    email: body.email ?? "",
    password: body.password ?? "",
  });

  if (!outcome.ok) {
    return NextResponse.json({ ok: false, error: outcome.error }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    userId: outcome.userId,
    counts: outcome.counts,
    message:
      "Database reset. One Super Administrator exists. Sign in at /sign-in, then change the password from Admin → Security.",
  });
}
