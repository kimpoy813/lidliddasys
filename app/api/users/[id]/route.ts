import { NextResponse } from "next/server";
import { getSql, isDatabaseConfigured } from "@/lib/db";
import { getUsers } from "@/lib/repository";
import type { User } from "@/lib/types";

export const dynamic = "force-dynamic";

/**
 * PATCH /api/users/[id] — update an account's name, email, or role.
 *
 * Admin → Users used to mutate local component state only, so an edit was lost
 * on refresh. This writes the change to the database.
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  let body: { name?: string; email?: string; role?: User["role"] };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON body" },
      { status: 400 }
    );
  }

  const role = body.role ?? undefined;
  const allowed: Array<User["role"]> = ["super_admin", "barangay_admin", "resident"];
  if (role && !allowed.includes(role)) {
    return NextResponse.json({ ok: false, error: "Unknown role" }, { status: 400 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ ok: true, persisted: false });
  }

  const existing = (await getUsers()).find((u) => u.id === id);
  if (!existing) {
    return NextResponse.json({ ok: false, error: "Account not found" }, { status: 404 });
  }

  const name = (body.name ?? existing.name).trim();
  const email = (body.email ?? existing.email).trim().toLowerCase();
  const nextRole = role ?? existing.role;

  try {
    const sql = getSql()!;
    const clash = (await sql`
      SELECT id FROM users WHERE LOWER(email) = ${email} AND id <> ${id} LIMIT 1
    `) as Array<{ id: string }>;
    if (clash.length) {
      return NextResponse.json(
        { ok: false, error: "Another account already uses that email" },
        { status: 409 }
      );
    }

    await sql`
      UPDATE users
      SET name = ${name}, email = ${email}, role = ${nextRole}
      WHERE id = ${id}
    `;

    return NextResponse.json({ ok: true, persisted: true, id, name, email, role: nextRole });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Update failed",
      },
      { status: 500 }
    );
  }
}
