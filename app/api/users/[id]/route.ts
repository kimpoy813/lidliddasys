import { NextResponse } from "next/server";
import { getSql, isDatabaseConfigured } from "@/lib/db";
import { getBarangays, getUsers } from "@/lib/repository";
import { getSession } from "@/lib/session-server";
import { isAllowed } from "@/lib/config";
import type { User } from "@/lib/types";

export const dynamic = "force-dynamic";

/**
 * PATCH /api/users/[id] — update an account's name, email, role, or barangay.
 *
 * The municipal office may edit accounts. Other users may edit only their own name
 * and email, and may never change a role — otherwise anyone could promote
 * themselves to super administrator by calling this endpoint directly.
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const session = await getSession();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: "Sign in required." },
      { status: 401 }
    );
  }

  const isAdmin = session.role === "super_admin";
  if (isAdmin && !(await isAllowed("super_admin", "manage_users"))) {
    return NextResponse.json(
      { ok: false, error: "Managing accounts is switched off in Admin → Permissions." },
      { status: 403 }
    );
  }
  if (!isAdmin && session.userId !== id) {
    return NextResponse.json(
      { ok: false, error: "You can only change your own account." },
      { status: 403 }
    );
  }

  let body: {
    name?: string;
    email?: string;
    role?: User["role"];
    /** `null` or "" clears the assignment. */
    barangayId?: string | null;
  };
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json(
        { ok: false, error: "Invalid JSON body" },
        { status: 400 }
      );
    }
    body = parsed as typeof body;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON body" },
      { status: 400 }
    );
  }

  if (
    (body.name !== undefined && typeof body.name !== "string") ||
    (body.email !== undefined && typeof body.email !== "string") ||
    (body.barangayId !== undefined && body.barangayId !== null && typeof body.barangayId !== "string") ||
    (body.name !== undefined && body.name.trim().length > 200) ||
    (body.email !== undefined && body.email.trim().length > 254)
  ) {
    return NextResponse.json({ ok: false, error: "Account details must be text values." }, { status: 400 });
  }

  if (!isAdmin && body.role) {
    return NextResponse.json(
      { ok: false, error: "Only the municipal office can change a role." },
      { status: 403 }
    );
  }

  const role = body.role ?? undefined;
  const allowed: Array<User["role"]> = ["super_admin", "barangay_admin", "resident"];
  if (role && !allowed.includes(role)) {
    return NextResponse.json({ ok: false, error: "Unknown role" }, { status: 400 });
  }

  // Only the municipal office decides which barangay an account belongs to;
  // a barangay administrator must not be able to move an account (or
  // themselves) into somebody else's barangay.
  if (body.barangayId !== undefined && session.role !== "super_admin") {
    return NextResponse.json(
      { ok: false, error: "Only the DILG Municipal Office can change a barangay assignment." },
      { status: 403 }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { ok: false, error: "Storage is not configured." },
      { status: 503 }
    );
  }

  const existing = (await getUsers()).find((u) => u.id === id);
  if (!existing) {
    return NextResponse.json({ ok: false, error: "Account not found" }, { status: 404 });
  }

  const name = (body.name ?? existing.name).trim();
  const email = (body.email ?? existing.email).trim().toLowerCase();
  const nextRole = role ?? existing.role;
  const nextBarangay =
    body.barangayId === undefined
      ? existing.barangayId ?? ""
      : (body.barangayId ?? "").trim();

  if (name.length < 2) {
    return NextResponse.json({ ok: false, error: "Enter a full name" }, { status: 400 });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ ok: false, error: "Enter a valid email address" }, { status: 400 });
  }

  if (nextRole === "barangay_admin" && !nextBarangay) {
    return NextResponse.json(
      { ok: false, error: "Choose the barangay this administrator will manage." },
      { status: 400 }
    );
  }
  if (nextRole === "super_admin" && nextBarangay) {
    return NextResponse.json(
      { ok: false, error: "A super administrator oversees the whole municipality, not one barangay." },
      { status: 400 }
    );
  }
  if (nextBarangay) {
    const known = await getBarangays();
    const assigned = known.find((b) => b.id === nextBarangay);
    if (!assigned) {
      return NextResponse.json(
        { ok: false, error: "That barangay does not exist." },
        { status: 400 }
      );
    }
    const assignmentChanged = nextBarangay !== (existing.barangayId ?? "");
    const newBarangayAdmin = nextRole === "barangay_admin" && existing.role !== "barangay_admin";
    if ((assignmentChanged || newBarangayAdmin) && !assigned.active) {
      return NextResponse.json(
        { ok: false, error: "Choose an active barangay for this assignment." },
        { status: 400 }
      );
    }
    if (nextRole === "barangay_admin") {
      const holder = (await getUsers()).find(
        (u) => u.role === "barangay_admin" && u.barangayId === nextBarangay && u.id !== id
      );
      if (holder) {
        return NextResponse.json(
          {
            ok: false,
            error: `${holder.name} already administers that barangay. Reassign or remove that account first.`,
          },
          { status: 409 }
        );
      }
    }
  }

  // Never let the last super administrator be demoted, or the workspace would
  // be left with nobody able to administer it.
  if (
    existing.role === "super_admin" &&
    nextRole !== "super_admin" &&
    (await getUsers()).filter((u) => u.role === "super_admin").length <= 1
  ) {
    return NextResponse.json(
      { ok: false, error: "The last super administrator must stay a super administrator." },
      { status: 409 }
    );
  }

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
      SET name = ${name},
          email = ${email},
          role = ${nextRole},
          barangay_id = ${nextBarangay || null}
      WHERE id = ${id}
    `;

    return NextResponse.json({
      ok: true,
      persisted: true,
      id,
      name,
      email,
      role: nextRole,
      barangayId: nextBarangay || null,
    });
  } catch (error) {
    console.error("Account update failed:", error);
    return NextResponse.json({ ok: false, error: "Could not save the account" }, { status: 500 });
  }
}

/**
 * DELETE /api/users/[id] — remove an account.
 *
 * Admin only. Refuses to remove the last super administrator so the workspace
 * can never be left without an owner, and requires `?confirm=<email>` so a
 * stray call cannot delete an account by id alone.
 */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const session = await getSession();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: "Sign in required." },
      { status: 401 }
    );
  }
  if (session.role !== "super_admin") {
    return NextResponse.json(
      { ok: false, error: "Only the municipal office can remove an account." },
      { status: 403 }
    );
  }
  if (!(await isAllowed("super_admin", "manage_users"))) {
    return NextResponse.json(
      { ok: false, error: "Managing accounts is switched off in Admin → Permissions." },
      { status: 403 }
    );
  }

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
    return NextResponse.json(
      { ok: false, error: "Storage is not configured." },
      { status: 503 }
    );
  }

  try {
    const sql = getSql()!;
    await sql`DELETE FROM users WHERE id = ${id}`;
    return NextResponse.json({ ok: true, persisted: true, id });
  } catch (error) {
    console.error("Account removal failed:", error);
    return NextResponse.json({ ok: false, error: "Could not remove the account" }, { status: 500 });
  }
}
