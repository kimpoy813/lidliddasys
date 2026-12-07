import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/lib/db";
import { passwordProblem } from "@/lib/password";
import { resetDatabase } from "@/lib/reset-database";
import { usableAdministrators } from "@/lib/accounts";

export const dynamic = "force-dynamic";

/** Destructive reset is POST-only and must be explicitly enabled by an operator. */
interface ResetPayload {
  token?: string;
  confirm?: string;
  name?: string;
  email?: string;
  password?: string;
}

export async function POST(request: Request) {
  if (process.env.ENABLE_DATABASE_RESET !== "1") {
    return NextResponse.json({ error: "Database reset is disabled." }, { status: 403 });
  }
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
