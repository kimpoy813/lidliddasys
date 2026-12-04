import { NextResponse } from "next/server";
import { getSql, isDatabaseConfigured } from "@/lib/db";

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

    const admins = (await sql`
      SELECT COUNT(*)::int AS count FROM users
      WHERE role IN ('super_admin','barangay_admin') AND active = TRUE
    `) as Array<{ count: number }>;

    const ready = rows[0].barangays > 0 && (admins[0]?.count ?? 0) > 0;

    return NextResponse.json({
      status: ready ? "ok" : "not_ready",
      database: "connected",
      ready,
      setup:
        ready
          ? "Configured. Staff accounts are managed in Admin → Users."
          : admins[0]?.count === 0
            ? "No administrator yet. Complete first-run setup at /setup."
            : "No barangays registered. Add them in Admin → Barangays.",
      counts: { ...rows[0], administrators: admins[0]?.count ?? 0 },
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