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
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
    }
    body = parsed as Partial<BarangayPayload>;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  // Types and lengths are checked as sent: a numeric name must not crash on
  // .trim(), an object address must not reach the driver, and a population
  // must be a whole non-negative number rather than whatever JSON held.
  for (const key of ["name", "district", "captain", "contact", "address"] as const) {
    if (body[key] !== undefined && typeof body[key] !== "string") {
      return NextResponse.json({ ok: false, error: "Barangay details must be text values." }, { status: 400 });
    }
  }
  if (
    (body.name ?? "").trim().length > 160 ||
    (body.district ?? "").trim().length > 80 ||
    (body.captain ?? "").trim().length > 160 ||
    (body.contact ?? "").trim().length > 80 ||
    (body.address ?? "").trim().length > 300
  ) {
    return NextResponse.json({ ok: false, error: "One or more barangay details are too long." }, { status: 400 });
  }
  if (
    body.population !== undefined &&
    (typeof body.population !== "number" || !Number.isInteger(body.population) || body.population < 0)
  ) {
    return NextResponse.json({ ok: false, error: "Population must be a whole number of people." }, { status: 400 });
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
    // The driver message names tables and constraints; the administrator only
    // needs to know the add failed and to retry.
    console.error("Adding a barangay failed:", error);
    return NextResponse.json(
      { ok: false, error: "Could not add the barangay. Please try again." },
      { status: 500 }
    );
  }
}
