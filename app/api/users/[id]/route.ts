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

/**
 * DELETE /api/users/[id] — remove an account.
 *
 * Refuses to remove the last super administrator so the workspace can never be
 * left without an owner. Requires `?confirm=<email>` so a stray call cannot
 * delete an account by id alone.
 */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const url = new URL(request.url);
  const confirm = (url.searchParams.get("confirm") ?? "").trim().toLowerCase();

  const users = await getUsers();
  const target = users.find((u) => u.id === id);
  if (!target) {
    return NextResponse.json({ ok: false, error: "Account not found" }, { status: 404 });
  }
  if (confirm !== target.email.toLowerCase()) {
    return NextResponse.json(
      { ok: false, error: "Pass ?confirm=<account email> to remove this account" },
      { status: 400 }
    );
  }
  if (
    target.role === "super_admin" &&
    users.filter((u) => u.role === "super_admin").length <= 1
  ) {
    return NextResponse.json(
      { ok: false, error: "The last super administrator cannot be removed" },
      { status: 409 }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ ok: true, persisted: false });
  }

  try {
    const sql = getSql()!;
    await sql`DELETE FROM users WHERE id = ${id}`;
    return NextResponse.json({ ok: true, persisted: true, id });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Could not remove the account",
      },
      { status: 500 }
    );
  }
}
