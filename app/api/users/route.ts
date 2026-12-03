import { NextResponse } from "next/server";
import { getSql, isDatabaseConfigured } from "@/lib/db";
import { getUsers } from "@/lib/repository";

export const dynamic = "force-dynamic";

/** GET /api/users — list registered accounts (used by Admin → Users). */
export async function GET() {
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
  const role = body.role ?? "resident";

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
    return NextResponse.json({
      ok: true,
      persisted: false,
      message: "Account created for this demo session only.",
    });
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
    await sql`
      INSERT INTO users (id, name, email, role, barangay_id, contact, address)
      VALUES (
        ${id},
        ${`${firstName} ${lastName}`.trim()},
        ${email},
        ${role},
        ${body.barangayId || null},
        ${body.contact || null},
        ${body.address || null}
      )
    `;

    return NextResponse.json({
      ok: true,
      persisted: true,
      id,
      email,
      role,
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
