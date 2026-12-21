import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getSql, isDatabaseConfigured } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/api-guard";
import { isAllowed } from "@/lib/config";
import { getOrdinances } from "@/lib/repository";
import { validateOrdinanceInput } from "@/lib/ordinance-validation";
import type { OrdinancePayload } from "@/lib/ordinance-validation";
import { manilaNaiveTimestamp, manilaToday } from "@/lib/manila-date";

export const dynamic = "force-dynamic";

/**
 * Ordinance records.
 *
 * The directory is public; changing it is not. Only the municipal office may
 * write here — a barangay administrator records violations, but does not decide
 * what the ordinance says, and an ordinance number or fine that anyone can edit
 * is not a record.
 */

function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

/** GET /api/ordinances — published reference entries only. */
export async function GET() {
  const ordinances = (await getOrdinances()).filter((ordinance) => ordinance.status !== "Draft");
  return NextResponse.json({ ok: true, count: ordinances.length, ordinances });
}

/** POST /api/ordinances — record a new ordinance. */
export async function POST(request: Request) {
  const guarded = await requireSuperAdmin();
  if ("response" in guarded) return guarded.response;
  if (!(await isAllowed(guarded.session.role, "manage_ordinances"))) {
    return NextResponse.json(
      { ok: false, error: "Managing ordinances is switched off for your role in Admin → Permissions." },
      { status: 403 }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        persisted: false,
        error:
          "This deployment cannot store records because no database is configured.",
      },
      { status: 503 }
    );
  }

  let body: Partial<OrdinancePayload>;
  try {
    body = (await request.json()) as Partial<OrdinancePayload>;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const checked = validateOrdinanceInput(body);
  if (!checked.ok || !checked.value) {
    return NextResponse.json({ ok: false, error: checked.error }, { status: 400 });
  }
  const value = checked.value;

  try {
    const sql = getSql()!;
    const duplicate = (await sql`
      SELECT id FROM ordinances WHERE LOWER(number) = ${value.number.toLowerCase()} LIMIT 1
    `) as Array<{ id: string }>;
    if (duplicate.length) {
      return NextResponse.json(
        { ok: false, error: "An ordinance with that number is already on file." },
        { status: 409 }
      );
    }

    // sort_order is a small INTEGER sequence (the seed writes 0..n and the
    // directory lists by it). Date.now() overflowed int4 and every create
    // failed with a 500; MAX+1 is the pattern complaint_categories uses.
    const sortRows = (await sql`
      SELECT COALESCE(MAX(sort_order), 0) + 1 AS next FROM ordinances
    `) as Array<{ next: number | string }>;
    const nextSortOrder = Number(sortRows[0]?.next ?? 1);

    const id = `ord-${slugify(value.number) || randomUUID().slice(0, 8)}`;
    const today = manilaToday();
    await sql`
      INSERT INTO ordinances (
        id, number, title, category, enacting_body, barangay_id, date_enacted,
        effectivity_date, status, summary, penalties, legal_basis, enforcement,
        sort_order, updated_at
      ) VALUES (
        ${id}, ${value.number}, ${value.title}, ${value.category},
        ${value.enactingBody}, ${value.barangayId}, ${value.dateEnacted},
        ${value.effectivityDate}, ${value.status}, ${value.summary},
        ${JSON.stringify(value.penalties)}::jsonb, ${value.legalBasis},
        ${value.enforcement}, ${nextSortOrder}, ${today}
      )`;

    await audit(sql, guarded.session.name, "Record ordinance", value.number, value.status);

    return NextResponse.json({ ok: true, persisted: true, id, number: value.number });
  } catch (error) {
    console.error("Recording an ordinance failed:", error);
    return NextResponse.json(
      { ok: false, error: "Could not save the ordinance. Please try again." },
      { status: 500 }
    );
  }
}

/** PATCH /api/ordinances?id=… — amend an ordinance, or mark it repealed. */
export async function PATCH(request: Request) {
  const guarded = await requireSuperAdmin();
  if ("response" in guarded) return guarded.response;
  if (!(await isAllowed(guarded.session.role, "manage_ordinances"))) {
    return NextResponse.json(
      { ok: false, error: "Managing ordinances is switched off for your role in Admin → Permissions." },
      { status: 403 }
    );
  }

  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!id) {
    return NextResponse.json({ ok: false, error: "An ordinance id is required." }, { status: 400 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { ok: false, persisted: false, error: "This deployment has no database configured." },
      { status: 503 }
    );
  }

  let body: Partial<OrdinancePayload>;
  try {
    body = (await request.json()) as Partial<OrdinancePayload>;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const checked = validateOrdinanceInput(body);
  if (!checked.ok || !checked.value) {
    return NextResponse.json({ ok: false, error: checked.error }, { status: 400 });
  }
  const value = checked.value;

  try {
    const sql = getSql()!;
    const today = manilaToday();
    const updated = (await sql`
      UPDATE ordinances SET
        number = ${value.number},
        title = ${value.title},
        category = ${value.category},
        enacting_body = ${value.enactingBody},
        barangay_id = ${value.barangayId},
        date_enacted = ${value.dateEnacted},
        effectivity_date = ${value.effectivityDate},
        status = ${value.status},
        summary = ${value.summary},
        penalties = ${JSON.stringify(value.penalties)}::jsonb,
        legal_basis = ${value.legalBasis},
        enforcement = ${value.enforcement},
        updated_at = ${today}
      WHERE id = ${id}
      RETURNING id
    `) as Array<{ id: string }>;

    if (!updated.length) {
      return NextResponse.json({ ok: false, error: "That ordinance is not on file." }, { status: 404 });
    }

    await audit(
      sql,
      guarded.session.name,
      value.status === "Repealed" ? "Repeal ordinance" : "Amend ordinance",
      value.number,
      value.status
    );

    return NextResponse.json({ ok: true, persisted: true, id });
  } catch (error) {
    console.error("Updating an ordinance failed:", error);
    return NextResponse.json(
      { ok: false, error: "Could not update the ordinance. Please try again." },
      { status: 500 }
    );
  }
}

/**
 * Every write to the directory lands in the audit trail.
 *
 * An ordinance sets what a resident can be fined for; "who changed this, and
 * when" has to be answerable years later, which is the whole reason the audit
 * trail exists.
 */
async function audit(
  sql: NonNullable<ReturnType<typeof getSql>>,
  actor: string,
  action: string,
  target: string,
  detail: string
) {
  const timestamp = manilaNaiveTimestamp();
  await sql`
    INSERT INTO audit_trail (id, timestamp, actor, role, action, target, ip_address, details)
    VALUES (
      ${`aud-${randomUUID()}`}, ${timestamp}, ${actor}, 'Super Administrator',
      ${action}, ${target}, 'server', ${`Ordinance status set to ${detail}`}
    )`;
}
