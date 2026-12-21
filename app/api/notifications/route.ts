import { NextResponse } from "next/server";
import { getSql, isDatabaseConfigured } from "@/lib/db";
import { requireSession } from "@/lib/api-guard";
import { deleteNotification, getNotificationMeta, getNotifications } from "@/lib/repository";
import { NOTIFICATION_PAGE_SIZE } from "@/lib/types";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store, private" } as const;

/**
 * GET /api/notifications — one page of the signed-in person's notices.
 *
 * `?page`, `?pageSize` and `?unread=1` are what the notification page uses;
 * the bell asks for `?pageSize=6` and nothing else. The response also carries
 * the totals, so the badge and the "N unread" line do not need a second call.
 */
export async function GET(request: Request) {
  const guarded = await requireSession();
  if ("response" in guarded) return guarded.response;

  const url = new URL(request.url);
  const unreadOnly = url.searchParams.get("unread") === "1" || url.searchParams.get("unread") === "true";
  const page = Math.max(Number.parseInt(url.searchParams.get("page") ?? "1", 10) || 1, 1);
  const requested =
    Number.parseInt(url.searchParams.get("pageSize") ?? String(NOTIFICATION_PAGE_SIZE), 10) ||
    NOTIFICATION_PAGE_SIZE;
  const pageSize = Math.min(Math.max(requested, 1), 50);

  try {
    const [notifications, meta] = await Promise.all([
      getNotifications(guarded.session.userId, {
        unreadOnly,
        limit: pageSize,
        offset: (page - 1) * pageSize,
      }),
      getNotificationMeta(guarded.session.userId),
    ]);
    return NextResponse.json(
      {
        ok: true,
        notifications,
        page,
        pageSize,
        total: unreadOnly ? meta.unread : meta.total,
        unread: meta.unread,
      },
      { headers: NO_STORE }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: "Notifications could not be read." },
      { status: 503, headers: NO_STORE }
    );
  }
}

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
  const guarded = await requireSession();
  if ("response" in guarded) return guarded.response;

  let body: MarkPayload;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
    }
    body = parsed as MarkPayload;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  // "all" must be a boolean, never a truthy string: { all: "false" } marking
  // every notice read is exactly the silent coercion this guard exists to stop.
  if (body.all !== undefined && typeof body.all !== "boolean") {
    return NextResponse.json({ ok: false, error: "all must be true or false." }, { status: 400 });
  }
  if (body.ids !== undefined) {
    if (
      !Array.isArray(body.ids) ||
      body.ids.length > 200 ||
      body.ids.some((id) => typeof id !== "string" || !id.trim() || id.length > 200)
    ) {
      return NextResponse.json(
        { ok: false, error: "ids must be a list of notification ids." },
        { status: 400 }
      );
    }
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
        WHERE read = FALSE AND recipient_user_id = ${guarded.session.userId}
      `;
    } else if (body.ids?.length) {
      await sql`
        UPDATE notifications SET read = TRUE
        WHERE id = ANY(${body.ids}) AND recipient_user_id = ${guarded.session.userId}
      `;
    } else {
      return NextResponse.json(
        { ok: false, error: "Provide ids or all:true" },
        { status: 400 }
      );
    }
    return NextResponse.json({ ok: true, persisted: true });
  } catch (error) {
    console.error("Marking notifications read failed:", error);
    return NextResponse.json(
      { ok: false, error: "Could not update notifications. Please try again." },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/notifications?id=… — remove one notice.
 *
 * Clearing a notice is a filing decision, not a record decision: the complaint,
 * its timeline and the audit trail are untouched, and the delete is scoped to
 * the signed-in recipient so an id from another account matches nothing.
 */
export async function DELETE(request: Request) {
  const guarded = await requireSession();
  if ("response" in guarded) return guarded.response;

  const id = new URL(request.url).searchParams.get("id")?.trim();
  if (!id) {
    return NextResponse.json({ ok: false, error: "Provide the notification id" }, { status: 400 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { ok: false, error: "This deployment cannot store records because no database is configured." },
      { status: 503 }
    );
  }

  try {
    const removed = await deleteNotification(guarded.session.userId, id);
    if (!removed) {
      return NextResponse.json({ ok: false, error: "That notification is not on file." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, persisted: true });
  } catch {
    return NextResponse.json({ ok: false, error: "Could not delete the notification." }, { status: 500 });
  }
}
