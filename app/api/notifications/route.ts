import { NextResponse } from "next/server";
import { getSql, isDatabaseConfigured } from "@/lib/db";
import { requireStaff } from "@/lib/api-guard";

export const dynamic = "force-dynamic";

interface MarkPayload {
  ids?: string[];
  all?: boolean;
}

/**
 * PATCH /api/notifications — mark notifications as read.
 *
 * "Mark all as read" and the per-row action used to change local state only, so
 * the unread badge came back on the next visit.
 */
export async function PATCH(request: Request) {
  const guarded = await requireStaff();
  if ("response" in guarded) return guarded.response;

  let body: MarkPayload;
  try {
    body = (await request.json()) as MarkPayload;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { ok: false, error: "This deployment cannot store records because no database is configured." },
      { status: 503 }
    );
  }

  try {
    const sql = getSql()!;
    if (body.all) {
      await sql`
        UPDATE notifications SET read = TRUE
        WHERE read = FALSE
      `;
    } else if (body.ids?.length) {
      await sql`
        UPDATE notifications SET read = TRUE
        WHERE id = ANY(${body.ids})
      `;
    } else {
      return NextResponse.json(
        { ok: false, error: "Provide ids or all:true" },
        { status: 400 }
      );
    }
    return NextResponse.json({ ok: true, persisted: true });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Could not update notifications",
      },
      { status: 500 }
    );
  }
}
