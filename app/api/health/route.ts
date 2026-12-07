import { NextResponse } from "next/server";
import { getSql, isDatabaseConfigured } from "@/lib/db";
import { usableAdministrators } from "@/lib/accounts";
import { missingColumns } from "@/lib/schema";
import { ensureDatabaseReady, schemaUpgradeFailure } from "@/lib/bootstrap";

export const dynamic = "force-dynamic";

/** Reports application and database connectivity for deployment verification. */
export async function GET() {
  const configured = isDatabaseConfigured();
  if (!configured) {
    return NextResponse.json(
      {
        status: "not_ready",
        database: "not_configured",
        ready: false,
        setup: "Set DATABASE_URL, then run first-run setup at /api/setup with the X-Setup-Token header",
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    );
  }

  // The upgrade is driven by the bootstrap, which is what setup and every page
  // call. Reading `missingColumns()` without touching it reported a deployment
  // that had never attempted an upgrade as if it had run one and failed, and
  // never attempted one at all on a server whose first request was this check.
  await ensureDatabaseReady();

  try {
    const sql = getSql()!;

    // An out-of-date schema is its own condition: the connection is fine and the
    // tables are there, but writes naming the newer columns fail. Reporting
    // "ok" here is what let a broken deployment look healthy while every
    // complaint submission was rejected.
    const outdated = await missingColumns();
    if (outdated.length) {
      // A column is missing either because the upgrade has not been run, or
      // because it ran and one statement failed. Those need different answers:
      // the first is fixed by running setup again, the second never is.
      const failure = schemaUpgradeFailure();
      return NextResponse.json(
        {
          status: failure ? "schema_upgrade_failed" : "schema_outdated",
          database: "connected",
          ready: false,
          missing: outdated,
          ...(failure ? { failedStatement: failure.statement } : {}),
          setup: failure
            ? "An upgrade statement failed on this database, so the missing fields cannot be added by retrying setup. The failed statement and the driver's message are in failedStatement and upgradeError."
            : "The database is missing fields this build writes, so complaints cannot be recorded. Run the setup endpoint again (/api/setup with the X-Setup-Token header) to finish the upgrade.",
          ...(failure ? { upgradeError: failure.message } : {}),
          timestamp: new Date().toISOString(),
        },
        { status: 503 }
      );
    }

    const rows = (await sql`
      SELECT
        (SELECT COUNT(*)::int FROM complaints) AS complaints,
        (SELECT COUNT(*)::int FROM barangays) AS barangays,
        (SELECT COUNT(*)::int FROM users) AS users
    `) as Array<{ complaints: number; barangays: number; users: number }>;

    // An administrator must be able to sign in to count. A staff row without a
    // password hash cannot authenticate, so treating it as ready would report a
    // healthy deployment that nobody can actually use.
    const admins = await usableAdministrators();

    const ready = rows[0].barangays > 0 && admins > 0;

    return NextResponse.json({
      status: ready ? "ok" : "not_ready",
      database: "connected",
      ready,
      setup:
        ready
          ? "Configured. Staff accounts are managed in Admin → Users."
          : admins === 0
            ? rows[0].barangays === 0
              ? "No barangays yet. Run first-run setup at /setup."
              : "No administrator who can sign in yet. Complete first-run setup at /setup."
            : "No barangays registered. Add them in Admin → Barangays.",
      counts: { ...rows[0], administrators: admins },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      {
        status: "degraded",
        database: "unreachable",
        error: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    );
  }
}