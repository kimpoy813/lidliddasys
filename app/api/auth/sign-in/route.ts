import { NextResponse } from "next/server";
import { getUsers } from "@/lib/repository";

export const dynamic = "force-dynamic";

/**
 * POST /api/auth/sign-in — resolve which account an email belongs to.
 *
 * The sign-in screen used to guess the role from substrings in the email, so a
 * resident who registered through the form was sent to the demo dashboard.
 * This looks the address up in the users table and falls back to the demo
 * personas only when nothing matches.
 *
 * Demonstration build: passwords are not verified yet (the form says so).
 */
export async function POST(request: Request) {
  let body: { email?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const email = (body.email ?? "").trim().toLowerCase();
  if (!email) {
    return NextResponse.json(
      { ok: false, error: "Enter your email address" },
      { status: 400 }
    );
  }

  const users = await getUsers();
  const account = users.find((u) => u.email.toLowerCase() === email);

  if (account) {
    return NextResponse.json({
      ok: true,
      matched: true,
      role: account.role,
      name: account.name,
      email: account.email,
      barangayId: account.barangayId ?? null,
    });
  }

  // Demonstration fallbacks so the sample accounts keep working.
  if (email.includes("admin")) {
    return NextResponse.json({
      ok: true,
      matched: false,
      role: "super_admin",
      name: "DILG Municipal Office",
      email,
    });
  }
  if (email.includes("barangay") || email.includes("poblacion") || email.includes("sanvicente")) {
    return NextResponse.json({
      ok: true,
      matched: false,
      role: "barangay_admin",
      name: "Nena S. Agustin",
      email,
      barangayId: "brgy-poblacion",
    });
  }

  // Anything else: treat as the resident demonstration persona.
  return NextResponse.json({
    ok: true,
    matched: false,
    role: "resident",
    name: "Juan Dela Cruz",
    email,
    barangayId: "brgy-poblacion",
  });
}
