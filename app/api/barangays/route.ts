import { NextResponse } from "next/server";
import { getSql, isDatabaseConfigured } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/api-guard";
import { getActiveBarangays } from "@/lib/repository";

export const dynamic = "force-dynamic";

/** GET /api/barangays — participating barangays. */
export async function GET() {
  const barangays = await getActiveBarangays();
  return NextResponse.json({ ok: true, count: barangays.length, barangays });
}

interface BarangayPayload {
  name: string;
  district: string;
  captain: string;
  contact: string;
  address?: string;
  population?: number;
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** POST /api/barangays — add a participating barangay. */
export async function POST(request: Request) {
  const guarded = await requireSuperAdmin();
  if ("response" in guarded) return guarded.response;

  let body: Partial<BarangayPayload>;
  try {
    body = (await request.json()) as Partial<BarangayPayload>;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const name = (body.name ?? "").trim();
  const district = (body.district ?? "").trim();
  const captain = (body.captain ?? "").trim();
  const contact = (body.contact ?? "").trim();

  if (!name || !district || !captain || !contact) {
    return NextResponse.json(
      { ok: false, error: "Barangay name, district, captain, and contact are required" },
      { status: 400 }
    );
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

  try {
    const sql = getSql()!;
    const existing = (await sql`
      SELECT name FROM barangays WHERE LOWER(name) = ${name.toLowerCase()} LIMIT 1
    `) as Array<{ name: string }>;
    if (existing.length) {
      return NextResponse.json(
        { ok: false, error: "That barangay is already participating" },
        { status: 409 }
      );
    }

    const id = `brgy-${slugify(name) || Date.now().toString(36)}`;
    await sql`
      INSERT INTO barangays (id, name, district, captain, contact, address, population)
      VALUES (
        ${id}, ${name}, ${district}, ${captain}, ${contact},
        ${body.address || `Barangay ${name}, Lidlidda, Ilocos Sur`},
        ${body.population ?? 0}
      )
    `;

    return NextResponse.json({ ok: true, persisted: true, id, name });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Could not add the barangay",
      },
      { status: 500 }
    );
  }
}
