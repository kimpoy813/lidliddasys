import { NextResponse } from "next/server";
import { getSql, isDatabaseConfigured } from "@/lib/db";
import { usableAdministrators } from "@/lib/accounts";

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
        setup: "Set DATABASE_URL, then run first-run setup at /api/setup?token=…",
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    );
  }

  try {
    const sql = getSql()!;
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