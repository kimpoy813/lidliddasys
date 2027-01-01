import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getSql, isDatabaseConfigured } from "@/lib/db";
import { getActiveBarangays, getUsers } from "@/lib/repository";
import { requireSuperAdmin } from "@/lib/api-guard";
import { hashPassword, passwordProblem } from "@/lib/password";
import { issueInvite } from "@/lib/accounts";
import { isAllowed } from "@/lib/config";
import { getSession } from "@/lib/session-server";

export const dynamic = "force-dynamic";

/** GET /api/users — list registered accounts (used by Admin → Users). */
/** Staff only: the account list contains personal contact details. */
export async function GET() {
  const guarded = await requireSuperAdmin();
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
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json(
        { ok: false, error: "Invalid JSON body" },
        { status: 400 }
      );
    }
    body = parsed as Partial<RegisterPayload>;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON body" },
      { status: 400 }
    );
  }

  // Names, contact details, and passwords must arrive as text. A number would
  // crash on .trim() below (a 500 with the form still open), and an object
  // would be stored as "[object Object]".
  for (const key of ["firstName", "lastName", "email", "contact", "barangayId", "address", "password"] as const) {
    if (body[key] !== undefined && typeof body[key] !== "string") {
      return NextResponse.json(
        { ok: false, error: "Account details must be text values." },
        { status: 400 }
      );
    }
  }
  if (
    (body.firstName ?? "").trim().length > 100 ||
    (body.lastName ?? "").trim().length > 100 ||
    (body.email ?? "").trim().length > 254 ||
    (body.contact ?? "").trim().length > 120 ||
    (body.address ?? "").trim().length > 500
  ) {
    return NextResponse.json(
      { ok: false, error: "One or more account details are too long." },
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
  if (canAssignRoles && !(await isAllowed("super_admin", "manage_users"))) {
    return NextResponse.json(
      { ok: false, error: "Creating staff accounts is switched off in Admin → Permissions." },
      { status: 403 }
    );
  }

  // A crafted request could otherwise write an arbitrary string into the
  // role column, producing an account that no workspace accepts.
  const ROLES = ["super_admin", "barangay_admin", "resident"] as const;
  if (!ROLES.includes(requestedRole as (typeof ROLES)[number])) {
    return NextResponse.json(
      { ok: false, error: "Unknown role" },
      { status: 400 }
    );
  }

  const password = body.password ?? "";

  if (!firstName || !lastName || !email) {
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

  // A barangay administrator exists to run one barangay. Without an explicit
  // assignment the account would sign in to a workspace that can see nothing,
  // so the choice is required here rather than silently defaulted.
  const barangayId = (body.barangayId ?? "").trim();
  if (role === "barangay_admin" && !barangayId) {
    return NextResponse.json(
      { ok: false, error: "Choose the barangay this administrator will manage." },
      { status: 400 }
    );
  }
  if (barangayId) {
    const known = await getActiveBarangays();
    if (!known.some((b) => b.id === barangayId)) {
      return NextResponse.json(
        { ok: false, error: "That barangay does not exist." },
        { status: 400 }
      );
    }
    // One administrator per barangay keeps responsibility unambiguous: a
    // complaint has exactly one office accountable for it.
    if (role === "barangay_admin") {
      const taken = await getUsers();
      const existingAdmin = taken.find(
        (u) => u.role === "barangay_admin" && u.barangayId === barangayId
      );
      if (existingAdmin) {
        return NextResponse.json(
          {
            ok: false,
            error: `${existingAdmin.name} already administers that barangay. Reassign or remove that account first.`,
          },
          { status: 409 }
        );
      }
    }
  }

  // A resident must pick their own password, and it has to meet the policy up
  // front. A staff account may instead be given one here — the office often has
  // the person in front of it and no way to send them a link — but a value the
  // office holds must not become the credential that keeps working, so it is
  // flagged for a change at first sign-in.
  if (role === "resident" || password) {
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

    const id = `usr-${randomUUID()}`;
    // A supplied password is used for any role. A staff account left without
    // one gets an invitation instead, so there is exactly one way in — never
    // both a password the office chose and a link the holder could claim.
    const hash = password ? await hashPassword(password) : null;
    const mustChangePassword = role !== "resident" && Boolean(password);

    await sql`
      INSERT INTO users (id, name, email, role, barangay_id, contact, address, password_hash, must_change_password)
      VALUES (
        ${id},
        ${`${firstName} ${lastName}`.trim()},
        ${email},
        ${role},
        ${barangayId || null},
        ${body.contact || null},
        ${body.address || null},
        ${hash},
        ${mustChangePassword}
      )
    `;

    // A staff account with no password yet is opened by a one-time invitation.
    // One that was given a password here is already open, so no link is issued.
    let invite: { path: string; expiresAt: string } | null = null;
    if (role !== "resident" && !password) {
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
      barangayId: barangayId || null,
      invite,
      // Tells the dialog which deliverable it is holding: an invitation link,
      // or a password the office typed and must now hand over.
      passwordSet: Boolean(password),
    });
  } catch (error) {
    // The unique constraint on email can still fire when two requests race
    // past the lookup above. That is a conflict, not a server fault — and the
    // raw driver message ("duplicate key value violates unique constraint
    // \"users_email_key\"") is not something to show a resident.
    const code =
      typeof error === "object" && error !== null && "code" in error
        ? String((error as { code?: unknown }).code)
        : "";
    const message = error instanceof Error ? error.message : "";
    if (code === "23505" || /duplicate key|unique/i.test(message)) {
      return NextResponse.json(
        { ok: false, error: "An account with that email already exists" },
        { status: 409 }
      );
    }
    console.error("Account creation failed:", error);
    return NextResponse.json(
      { ok: false, error: "Could not create the account. Please try again." },
      { status: 500 }
    );
  }
}
