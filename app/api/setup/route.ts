import { NextResponse } from "next/server";
import { createSchema, dropSchema } from "@/lib/schema";
import { seedDatabase } from "@/lib/seed";
import { getSql, isDatabaseConfigured } from "@/lib/db";

export const dynamic = "force-dynamic";

/**
 * One-time database setup endpoint.
 *
 * GET  /api/setup?token=...            -> creates schema and seeds reference data
 * GET  /api/setup?token=...&reset=1    -> drops, recreates, and reseeds
 *
 * Protected by SETUP_TOKEN. Remove or rotate the token after initial setup.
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
    const reset = searchParams.get("reset") === "1";
    if (reset) await dropSchema();
    await createSchema();
    const result = await seedDatabase();

    const sql = getSql()!;
    const version = (await sql`SELECT version()`) as Array<{ version: string }>;

    return NextResponse.json({
      ok: true,
      reset,
      seeded: result.seeded,
      counts: result.counts,
      database: version[0]?.version?.split(" ").slice(0, 2).join(" "),
    });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Setup failed" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  return GET(request);
}