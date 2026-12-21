import { NextResponse } from "next/server";
import { getSql } from "@/lib/db";
import { getSession } from "@/lib/session-server";

export const dynamic = "force-dynamic";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * POST /api/account/profile — updates the signed-in account's own details.
 *
 * The row is chosen from the session, never from the request body, so a caller
 * can only ever edit themselves. Email addresses are unique, so a clash is
 * reported rather than silently overwriting another account.
 *
 * Contact, address and home barangay are part of this because they are what the
 * file-a-complaint form pre-fills. They used to be read-only and refused by
 * this endpoint, so a resident who signed up themselves had no way to tell the
 * system their number — which meant the complaint form asked for it every
 * single time. A resident owns these about themselves.
 *
 * `barangayId` is accepted only for residents. For staff it decides which
 * workspace and which records they may see, so it stays an administrative
 * assignment and cannot be changed from one's own profile.
 */
export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  let body: { name?: string; email?: string; contact?: string; address?: string; barangayId?: string | null };
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }
    body = parsed as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  // Every field that is sent must arrive as the text it claims to be. String()
  // coercion would turn a number into "123" and an object into "[object Object]"
  // and store either without a word.
  for (const key of ["name", "email", "contact", "address"] as const) {
    if (body[key] !== undefined && typeof body[key] !== "string") {
      return NextResponse.json({ error: "Profile details must be text values." }, { status: 400 });
    }
  }
  if (
    body.barangayId !== undefined &&
    body.barangayId !== null &&
    typeof body.barangayId !== "string"
  ) {
    return NextResponse.json({ error: "Profile details must be text values." }, { status: 400 });
  }
  if (body.name !== undefined && body.name.trim().length > 200) {
    return NextResponse.json({ error: "That name is too long." }, { status: 400 });
  }
  if (body.email !== undefined && body.email.trim().length > 254) {
    return NextResponse.json({ error: "That email address is too long." }, { status: 400 });
  }

  /**
   * Name and email are optional in the request, because this endpoint is called
   * from two places: the profile page edits the whole record, while the
   * complaint form saves back only the contact details a resident corrected
   * mid-filing. Whichever fields are absent keep their stored value.
   */
  const sql = getSql();
  if (!sql) {
    return NextResponse.json({ error: "No database is configured." }, { status: 503 });
  }

  let current: { name: string; email: string } | undefined;
  if (body.name === undefined || body.email === undefined) {
    const rows = (await sql`
      SELECT name, email FROM users WHERE id = ${session.userId} LIMIT 1
    `) as Array<{ name: string; email: string }>;
    current = rows[0];
    if (!current) {
      return NextResponse.json({ error: "Account not found." }, { status: 404 });
    }
  }

  const name = (body.name ?? current!.name).trim();
  const email = (body.email ?? current!.email).trim().toLowerCase();

  if (name.length < 2) {
    return NextResponse.json({ error: "Enter your full name." }, { status: 400 });
  }
  if (!EMAIL.test(email)) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  // Optional, but if given they are the resident's own contact details, so
  // their shape is checked rather than stored blindly.
  const contact = body.contact === undefined ? undefined : body.contact.trim();
  const address = body.address === undefined ? undefined : body.address.trim();
  if (contact !== undefined && contact.length > 40) {
    return NextResponse.json({ error: "That contact number is too long." }, { status: 400 });
  }
  if (address !== undefined && address.length > 200) {
    return NextResponse.json({ error: "That address is too long." }, { status: 400 });
  }

  /**
   * A resident's home barangay.
   *
   * `undefined` means "not in this request, leave it alone". Empty string means
   * "clear it". Staff never reach this: for them the barangay decides which
   * workspace and which records they may see, so it stays an administrative
   * assignment.
   */
  let barangayId: string | null | undefined;
  if (body.barangayId !== undefined) {
    if (session.role !== "resident") {
      return NextResponse.json(
        { error: "Only a resident sets a home barangay from this page." },
        { status: 403 },
      );
    }
    const chosen = (body.barangayId ?? "").trim();
    barangayId = chosen || null;
  }


  try {
    const clash = (await sql`
      SELECT id FROM users WHERE LOWER(email) = ${email} AND id <> ${session.userId} LIMIT 1
    `) as Array<{ id: string }>;
    if (clash.length > 0) {
      return NextResponse.json(
        { error: "That email address belongs to another account." },
        { status: 409 },
      );
    }

    if (barangayId) {
      const known = (await sql`
        SELECT id, active FROM barangays WHERE id = ${barangayId} LIMIT 1
      `) as Array<{ id: string; active: boolean }>;
      if (known.length === 0) {
        return NextResponse.json({ error: "That barangay does not exist." }, { status: 400 });
      }
      if (!known[0].active && barangayId !== session.barangayId) {
        return NextResponse.json({ error: "Choose an active barangay." }, { status: 400 });
      }
    }

    // Each optional field is written only when the request carried it. The
    // statement is built from a fixed set of templates, never from user text,
    // so nothing here can be injected.
    //
    // `barangay_id` is written through a branch rather than COALESCE: the
    // three values mean three different things. `undefined` (not in the
    // request) keeps the stored assignment; `null` (an emptied selector)
    // clears it; a barangay id sets it. COALESCE collapsed "clear" into
    // "keep", so a resident could never remove a wrong home barangay.
    await sql`
      UPDATE users SET
        name = ${name},
        email = ${email},
        contact = COALESCE(${contact ?? null}, contact),
        address = COALESCE(${address ?? null}, address),
        barangay_id = CASE WHEN ${barangayId === undefined} THEN barangay_id ELSE ${barangayId ?? null} END
      WHERE id = ${session.userId}
    `;

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Profile update failed:", error);
    return NextResponse.json({ error: "Could not save your details." }, { status: 500 });
  }
}
