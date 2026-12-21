import { NextResponse } from "next/server";
import { getSql, isDatabaseConfigured } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/api-guard";

export const dynamic = "force-dynamic";

type EditableField = "district" | "captain" | "contact" | "address";
type UpdateBody = Partial<Record<EditableField, unknown>>;

function textValue(value: unknown): string | null | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "string") return null;
  return value.trim();
}

/**
 * PATCH /api/barangays/[id] — update office and contact metadata.
 *
 * Only the four editable text fields are written. In particular, this endpoint
 * cannot rename a barangay, change its population or active flag, or rewrite
 * any complaint/account foreign key.
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const guarded = await requireSuperAdmin();
  if ("response" in guarded) return guarded.response;

  const { id } = await params;
  if (!id) {
    return NextResponse.json({ ok: false, error: "A barangay id is required." }, { status: 400 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        persisted: false,
        error: "This deployment cannot store records because no database is configured.",
      },
      { status: 503 }
    );
  }

  let body: UpdateBody;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Invalid body");
    }
    body = parsed as UpdateBody;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const input: Record<EditableField, string | null | undefined> = {
    district: textValue(body.district),
    captain: textValue(body.captain),
    contact: textValue(body.contact),
    address: textValue(body.address),
  };
  if (Object.values(input).some((value) => value === null)) {
    return NextResponse.json(
      { ok: false, error: "Barangay details must be text values." },
      { status: 400 }
    );
  }

  const sql = getSql()!;
  try {
    const existing = (await sql`
      SELECT district, captain, contact, address FROM barangays WHERE id = ${id} LIMIT 1
    `) as Array<Record<EditableField, string>>;
    if (!existing.length) {
      return NextResponse.json({ ok: false, error: "That barangay does not exist." }, { status: 404 });
    }

    // Undefined fields retain their stored values, so API clients may update a
    // single detail without having to round-trip the whole row.
    const value = {
      district: (input.district ?? existing[0].district).trim(),
      captain: (input.captain ?? existing[0].captain).trim(),
      contact: (input.contact ?? existing[0].contact).trim(),
      address: (input.address ?? existing[0].address).trim(),
    };
    if (Object.values(value).some((field) => !field)) {
      return NextResponse.json(
        { ok: false, error: "District, captain, contact, and address are required." },
        { status: 400 }
      );
    }
    if (
      value.district.length > 80 ||
      value.captain.length > 160 ||
      value.contact.length > 80 ||
      value.address.length > 300
    ) {
      return NextResponse.json(
        { ok: false, error: "One or more barangay details are too long." },
        { status: 400 }
      );
    }

    const updated = (await sql`
      UPDATE barangays
      SET district = ${value.district},
          captain = ${value.captain},
          contact = ${value.contact},
          address = ${value.address}
      WHERE id = ${id}
      RETURNING id
    `) as Array<{ id: string }>;
    if (!updated.length) {
      return NextResponse.json({ ok: false, error: "That barangay does not exist." }, { status: 404 });
    }

    return NextResponse.json({ ok: true, persisted: true, id });
  } catch (error) {
    console.error("Updating barangay details failed:", error);
    return NextResponse.json(
      { ok: false, error: "Could not update the barangay. Please try again." },
      { status: 500 }
    );
  }
}
