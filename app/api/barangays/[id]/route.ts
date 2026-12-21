import { NextResponse } from "next/server";
import { getSql, isDatabaseConfigured } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/api-guard";
import { deleteRetiredBarangay } from "@/lib/barangay-cleanup";

export const dynamic = "force-dynamic";

type EditableField = "district" | "captain" | "contact" | "address";
type UpdateBody = Partial<Record<EditableField | "active", unknown>>;
const detailFields: EditableField[] = ["district", "captain", "contact", "address"];

function textValue(value: unknown): string | null | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "string") return null;
  return value.trim();
}

/**
 * PATCH /api/barangays/[id] — update office/contact metadata or directory status.
 *
 * The optional `active` value must be a boolean. A status-only request updates
 * just that flag; it cannot rename a barangay, change its population, or rewrite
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

  const requestedActive = body.active;
  if (requestedActive !== undefined && typeof requestedActive !== "boolean") {
    return NextResponse.json(
      { ok: false, error: "Barangay active status must be true or false." },
      { status: 400 }
    );
  }
  const hasDetailsUpdate = detailFields.some((field) => body[field] !== undefined);
  const sql = getSql()!;

  try {
    // The status button sends only this field. Do not require or rewrite office
    // details merely because an administrator changed the directory status.
    if (requestedActive !== undefined && !hasDetailsUpdate) {
      const updated = (await sql`
        UPDATE barangays
        SET active = ${requestedActive}
        WHERE id = ${id}
        RETURNING id, active
      `) as Array<{ id: string; active: boolean }>;
      if (!updated.length) {
        return NextResponse.json({ ok: false, error: "That barangay does not exist." }, { status: 404 });
      }
      return NextResponse.json({
        ok: true,
        persisted: true,
        id,
        active: updated[0].active,
      });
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

    const existing = (await sql`
      SELECT district, captain, contact, address, active FROM barangays WHERE id = ${id} LIMIT 1
    `) as Array<Record<EditableField, string> & { active: boolean }>;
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

    const nextActive = requestedActive ?? existing[0].active;
    const updated = (await sql`
      UPDATE barangays
      SET district = ${value.district},
          captain = ${value.captain},
          contact = ${value.contact},
          address = ${value.address},
          active = ${nextActive}
      WHERE id = ${id}
      RETURNING id, active
    `) as Array<{ id: string; active: boolean }>;
    if (!updated.length) {
      return NextResponse.json({ ok: false, error: "That barangay does not exist." }, { status: 404 });
    }

    return NextResponse.json({
      ok: true,
      persisted: true,
      id,
      ...(requestedActive !== undefined ? { active: updated[0].active } : {}),
    });
  } catch (error) {
    console.error("Updating barangay failed:", error);
    return NextResponse.json(
      { ok: false, error: "Could not update the barangay. Please try again." },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/barangays/[id] — permanently remove an inactive retired row.
 *
 * The button is only one part of the safeguard: this endpoint independently
 * checks super-admin access, the retired-ID allowlist, the current inactive
 * state, and the typed name. The cleanup helper revalidates and locks the row
 * inside the same transaction as all dependent deletes.
 */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const guarded = await requireSuperAdmin();
  if ("response" in guarded) return guarded.response;

  const { id } = await params;
  let body: { confirmName?: unknown };
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Invalid body");
    }
    body = parsed as { confirmName?: unknown };
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const confirmedName = typeof body.confirmName === "string" ? body.confirmName : "";
  if (!confirmedName.trim()) {
    return NextResponse.json(
      { ok: false, error: "Type the barangay name to confirm deletion." },
      { status: 400 },
    );
  }

  const result = await deleteRetiredBarangay(id, confirmedName, {
    name: guarded.session.name,
    role: guarded.session.role,
  });
  if (!result.ok) {
    return NextResponse.json(result, {
      status: result.status,
      headers: { "Cache-Control": "no-store, private" },
    });
  }
  return NextResponse.json(
    { ...result, persisted: true },
    { headers: { "Cache-Control": "no-store, private" } },
  );
}
