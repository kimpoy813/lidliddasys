import { NextResponse } from "next/server";
import { getSql, isDatabaseConfigured } from "@/lib/db";
import { getUsers } from "@/lib/repository";
import { requireStaff } from "@/lib/api-guard";
import { hashPassword, passwordProblem } from "@/lib/password";
import { issueInvite } from "@/lib/accounts";
import { getSession } from "@/lib/session-server";

export const dynamic = "force-dynamic";

/** GET /api/users — list registered accounts (used by Admin → Users). */
/** Staff only: the account list contains personal contact details. */
export async function GET() {
  const guarded = await requireStaff();
  if ("response" in guarded) return guarded.response;

  const users = await getUsers();
  return NextResponse.json({ ok: true, count: users.length, users });
}

interface RegisterPayload {
  firstName: string;
  lastName: string;
  email: string;
  contact?: string;
  barangayId?: string;
  address?: string;
  /** Only honoured for administrator-created accounts. */
  role?: "super_admin" | "barangay_admin" | "resident";
  /** Chosen by the resident at self-registration. Ignored for staff accounts. */
  password?: string;
}

/**
 * POST /api/users — resident self-registration.
 *
 * Previously the registration form only flipped local state and claimed the
 * account existed. It now writes a real `users` row so the account appears in
 * Admin → Users (and rejects duplicates).
 */
export async function POST(request: Request) {
  let body: Partial<RegisterPayload>;
  try {
    body = (await request.json()) as Partial<RegisterPayload>;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON body" },
      { status: 400 }
    );
  }

  const firstName = (body.firstName ?? "").trim();
  const lastName = (body.lastName ?? "").trim();
  const email = (body.email ?? "").trim().toLowerCase();

  // Only an administrator may mint another administrator. Without this check a
  // crafted POST could self-promote to super_admin.
  const session = await getSession();
  const requestedRole = body.role ?? "resident";
  const canAssignRoles = session?.role === "super_admin";
  const role = canAssignRoles ? requestedRole : "resident";

  if (requestedRole !== "resident" && !canAssignRoles) {
    return NextResponse.json(
      { ok: false, error: "Only the DILG Municipal Office can create staff accounts." },
      { status: 403 }
    );
  }

  const password = body.password ?? "";

  if (!firstName || !email) {
    return NextResponse.json(
      { ok: false, error: "First and last name, and email are required" },
      { status: 400 }
    );
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { ok: false, error: "Enter a valid email address" },
      { status: 400 }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        persisted: false,
        error: "This deployment cannot create accounts because no database is configured.",
      },
      { status: 503 }
    );
  }

  // A resident picking their own password must meet the policy up front; a
  // staff account sets its password later through an invitation.
  if (role === "resident") {
    const problem = passwordProblem(password);
    if (problem) {
      return NextResponse.json({ ok: false, error: problem }, { status: 400 });
    }
  }

  try {
    const sql = getSql()!;
    const existing = (await sql`
      SELECT id FROM users WHERE LOWER(email) = ${email} LIMIT 1
    `) as Array<{ id: string }>;
    if (existing.length) {
      return NextResponse.json(
        { ok: false, error: "An account with that email already exists" },
        { status: 409 }
      );
    }

    const id = `usr-${Date.now().toString(36)}`;
    const hash = role === "resident" ? await hashPassword(password) : null;

    await sql`
      INSERT INTO users (id, name, email, role, barangay_id, contact, address, password_hash)
      VALUES (
        ${id},
        ${`${firstName} ${lastName}`.trim()},
        ${email},
        ${role},
        ${body.barangayId || null},
        ${body.contact || null},
        ${body.address || null},
        ${hash}
      )
    `;

    // Staff accounts have no password yet, so hand back a one-time invitation.
    let invite: { path: string; expiresAt: string } | null = null;
    if (role !== "resident") {
      const issued = await issueInvite(id);
      if (issued) {
        invite = { path: `/invite/${issued.token}`, expiresAt: issued.expiresAt };
      }
    }

    return NextResponse.json({
      ok: true,
      persisted: true,
      id,
      email,
      role,
      invite,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Registration failed",
      },
      { status: 500 }
    );
  }
}
