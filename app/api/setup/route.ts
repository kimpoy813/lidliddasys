import { NextResponse } from "next/server";
import {
  createSchema,
  dropSchema,
  missingColumns,
  SchemaUpgradeError,
} from "@/lib/schema";
import { seedDatabase } from "@/lib/seed";
import { getSql, isDatabaseConfigured } from "@/lib/db";
import { hashPassword, passwordProblem } from "@/lib/password";
import { usableAdministrators } from "@/lib/accounts";
import { retireSampleData } from "@/lib/retire-sample-data";
import { resetBootstrapCheck, schemaUpgradeFailure } from "@/lib/bootstrap";

export const dynamic = "force-dynamic";

/**
 * The upgrade failure to report, preferring what this request just saw.
 *
 * `resetBootstrapCheck()` at the top of the GET clears the remembered failure,
 * and the upgrade it runs is `createSchema()` — not the bootstrap — so nothing
 * records the failure again. Reading only the remembered value therefore
 * reported a bare error for the one request that actually re-ran the upgrade.
 * The thrown error carries the statement, so it is read from there first.
 */
function reportedUpgradeFailure(error: unknown) {
  return schemaUpgradeFailure() ?? statementFrom(error);
}

function statementFrom(error: unknown): { statement: string; message: string } | null {
  if (error instanceof SchemaUpgradeError) {
    return { statement: error.statement, message: error.message };
  }
  return null;
}

/**
 * First-run setup.
 *
 * GET  /api/setup?token=…                     → creates schema, seeds barangays
 * POST /api/setup  { token, name, email, password } → creates the first
 *                                                Super Administrator
 *
 * Both are gated by SETUP_TOKEN. The administrator's password is chosen here
 * by the person setting the system up and stored only as a scrypt hash — the
 * system never ships a default credential.
 *
 * Once an administrator exists, POST refuses: the account normal path is
 * Admin → Users, which sends an invitation instead.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token");
  const expected = process.env.SETUP_TOKEN;

  if (!expected || token !== expected) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "DATABASE_URL is not configured" },
      { status: 400 }
    );
  }

  try {
    // Removes the pre-pass-9 sample dataset without touching anything real.
    // Same SETUP_TOKEN gate as the rest of this endpoint, and it refuses on its
    // own once an administrator can sign in.
    if (searchParams.get("retireSamples") === "1") {
      const outcome = await retireSampleData();
      if (!outcome.ok) {
        return NextResponse.json({ ok: false, error: outcome.reason }, { status: 409 });
      }
      return NextResponse.json({
        ok: true,
        removed: outcome.removed,
        next: "Sample data removed. Complete first-run setup at /setup.",
      });
    }

    const reset = searchParams.get("reset") === "1";
    if (reset) await dropSchema();
    // This endpoint is also the documented way to complete an interrupted or
    // out-of-date upgrade, so it must re-check the schema rather than trust a
    // cached answer from an earlier boot.
    resetBootstrapCheck();
    await createSchema();
    const result = await seedDatabase();

    const sql = getSql()!;
    const version = (await sql`SELECT version()`) as Array<{ version: string }>;
    const admins = await usableAdministrators();

    return NextResponse.json({
      ok: true,
      reset,
      seeded: result.seeded,
      counts: result.counts,
      administrators: admins,
      next:
        admins === 0
          ? "POST this endpoint with name, email and password to create the first administrator."
          : "An administrator exists. Create further accounts from Admin → Users.",
      database: version[0]?.version?.split(" ").slice(0, 2).join(" "),
      // Empty means the upgrade finished. Anything listed here is a column that
      // could not be added, and the reason complaints would still be refused.
      missingColumns: await missingColumns(),
      // Present only when an upgrade statement itself failed, which retrying
      // cannot fix — the statement and the driver's message are what a
      // deployment's owner needs to see.
      upgradeError: schemaUpgradeFailure()?.message,
    });
  } catch (error) {
    // A failed upgrade has a state of its own in the health report; the setup
    // endpoint has to agree, or the two pages describe two different problems.
    return NextResponse.json(
      {
        ok: false,
        ...(() => {
          const failure = reportedUpgradeFailure(error);
          return failure
            ? { status: "schema_upgrade_failed", failedStatement: failure.statement }
            : {};
        })(),
        error: error instanceof Error ? error.message : "Setup failed",
      },
      { status: 500 }
    );
  }
}

interface FirstAdminPayload {
  token?: string;
  name?: string;
  email?: string;
  password?: string;
}

export async function POST(request: Request) {
  const expected = process.env.SETUP_TOKEN;
  if (!expected) {
    return NextResponse.json(
      { error: "SETUP_TOKEN is not configured on this deployment." },
      { status: 401 }
    );
  }

  let body: FirstAdminPayload;
  try {
    body = (await request.json()) as FirstAdminPayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (body.token !== expected) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "DATABASE_URL is not configured" },
      { status: 400 }
    );
  }

  const name = (body.name ?? "").trim();
  const email = (body.email ?? "").trim().toLowerCase();
  const password = body.password ?? "";

  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { error: "A full name and a valid email address are required." },
      { status: 400 }
    );
  }
  const problem = passwordProblem(password);
  if (problem) {
    return NextResponse.json({ error: problem }, { status: 400 });
  }

  try {
    resetBootstrapCheck();
    await createSchema();
    await seedDatabase();
    const sql = getSql()!;

    if ((await usableAdministrators()) > 0) {
      return NextResponse.json(
        {
          error:
            "An administrator already exists. Add further accounts from Admin → Users.",
        },
        { status: 409 }
      );
    }

    const dupe = (await sql`
      SELECT id FROM users WHERE LOWER(email) = ${email} LIMIT 1
    `) as Array<{ id: string }>;
    if (dupe.length) {
      return NextResponse.json(
        { error: "That email address is already registered." },
        { status: 409 }
      );
    }

    const id = `usr-${Date.now().toString(36)}`;
    const hash = await hashPassword(password);
    await sql`
      INSERT INTO users (id, name, email, role, password_hash, active)
      VALUES (${id}, ${name}, ${email}, 'super_admin', ${hash}, TRUE)
    `;

    return NextResponse.json({
      ok: true,
      userId: id,
      message: "Administrator created. Sign in at /sign-in to continue.",
    });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Setup failed" },
      { status: 500 }
    );
  }
}
