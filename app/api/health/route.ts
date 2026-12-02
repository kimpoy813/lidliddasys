import { NextResponse } from "next/server";
import { getSql, isDatabaseConfigured } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Reports application and database connectivity for deployment verification. */
export async function GET() {
  const configured = isDatabaseConfigured();
  if (!configured) {
    return NextResponse.json({
      status: "ok",
      database: "not_configured",
      timestamp: new Date().toISOString(),
    });
  }

  try {
    const sql = getSql()!;
    const rows = (await sql`
      SELECT
        (SELECT COUNT(*)::int FROM complaints) AS complaints,
        (SELECT COUNT(*)::int FROM barangays) AS barangays,
        (SELECT COUNT(*)::int FROM users) AS users
    `) as Array<{ complaints: number; barangays: number; users: number }>;

    return NextResponse.json({
      status: "ok",
      database: "connected",
      counts: rows[0],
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