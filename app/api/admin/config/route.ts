import { manilaNaiveTimestamp } from "@/lib/manila-date";
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getSql } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/api-guard";
import {
  CAPABILITIES,
  ROLES,
  getCategories,
  setPermission,
  type CapabilityKey,
} from "@/lib/config";
import type { Role } from "@/lib/types";
import {
  getInterfaceTranslationsEnabled,
  setInterfaceTranslationsEnabled,
} from "@/lib/system-settings";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store, private" };

/**
 * Configuration writes (spec §8, §9).
 *
 * Super-administrator only, and audited. Both the category list and the
 * permission matrix are municipal-wide decisions: a barangay administrator who
 * could rename a category would be renaming it for eleven other barangays.
 *
 * One route, four actions, because they share the same guard and the same
 * audit line. Splitting them into four files would have duplicated the guard
 * four times.
 */
export async function POST(request: Request) {
  const guard = await requireSuperAdmin();
  if ("response" in guard) return guard.response;
  const { session } = guard;

  let body: {
    action?: string;
    id?: string;
    name?: string;
    description?: string;
    active?: boolean;
    role?: string;
    capability?: string;
    allowed?: boolean;
    enabled?: boolean;
  };
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ ok: false, error: "Invalid request body." }, { status: 400 });
    }
    body = parsed as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request body." }, { status: 400 });
  }

  const sql = getSql();
  if (!sql) {
    return NextResponse.json(
      { ok: false, error: "The database is unavailable." },
      { status: 503, headers: NO_STORE }
    );
  }
  const timestamp = manilaNaiveTimestamp();
  const audit = async (action: string, details: string) => {
    await sql.query(
      `INSERT INTO audit_trail (id, timestamp, actor, role, action, target, ip_address, details)
       VALUES ($1, $2, $3, $4, $5, $6, 'server', $7)`,
      [randomUUID(), timestamp, session.name, session.role, action, "system configuration", details]
    );
  };

  try {
    if (body.action === "category-add" || body.action === "category-update") {
      // Over-long text is refused, not silently truncated into a different
      // category name than the one the administrator typed.
      if (
        (body.name !== undefined && typeof body.name !== "string") ||
        (body.description !== undefined && typeof body.description !== "string") ||
        (body.active !== undefined && typeof body.active !== "boolean") ||
        (body.id !== undefined && typeof body.id !== "string")
      ) {
        return NextResponse.json(
          { ok: false, error: "Category details must be text values, with active set by true or false." },
          { status: 400, headers: NO_STORE }
        );
      }
      const name = (body.name ?? "").trim();
      if (name.length > 80) {
        return NextResponse.json(
          { ok: false, error: "Category names cannot exceed 80 characters." },
          { status: 400, headers: NO_STORE }
        );
      }
      if ((body.description ?? "").trim().length > 160) {
        return NextResponse.json(
          { ok: false, error: "Category descriptions cannot exceed 160 characters." },
          { status: 400, headers: NO_STORE }
        );
      }
      if (!name) {
        return NextResponse.json(
          { ok: false, error: "Give the category a name." },
          { status: 400, headers: NO_STORE }
        );
      }
      if (body.action === "category-add") {
        // A duplicate name is not an error worth a stack trace: it is the
        // administrator asking for something that already exists.
        const existing = (await sql.query(
          `SELECT id FROM complaint_categories WHERE lower(name) = lower($1)`,
          [name]
        )) as Array<{ id: string }>;
        if (existing[0]) {
          return NextResponse.json(
            { ok: false, error: `"${name}" is already a category.` },
            { status: 409, headers: NO_STORE }
          );
        }
        const next = (await sql.query(
          `SELECT COALESCE(MAX(sort_order), 0) + 1 AS next FROM complaint_categories`
        )) as Array<{ next: number }>;
        await sql.query(
          `INSERT INTO complaint_categories (id, name, description, active, sort_order)
           VALUES ($1, $2, $3, TRUE, $4)`,
          [
            `cat-${randomUUID().slice(0, 8)}`,
            name,
            (body.description ?? "").trim() || null,
            Number(next[0]?.next) || 1,
          ]
        );
        await audit("Add complaint category", name);
        return NextResponse.json({ ok: true, categories: await getCategories(true) }, { headers: NO_STORE });
      }

      const id = body.id;
      if (!id) {
        return NextResponse.json(
          { ok: false, error: "Choose a category." },
          { status: 400, headers: NO_STORE }
        );
      }
      const rows = (await sql.query(
        `SELECT id, name, active FROM complaint_categories WHERE id = $1`,
        [id]
      )) as Array<{ id: string; name: string; active: boolean }>;
      const current = rows[0];
      if (!current) {
        return NextResponse.json(
          { ok: false, error: "That category does not exist." },
          { status: 404, headers: NO_STORE }
        );
      }
      // A rename must not collide with another category's name.
      const clash = (await sql.query(
        `SELECT id FROM complaint_categories WHERE lower(name) = lower($1) AND id <> $2`,
        [name, id]
      )) as Array<{ id: string }>;
      if (clash[0]) {
        return NextResponse.json(
          { ok: false, error: `"${name}" is already a category.` },
          { status: 409, headers: NO_STORE }
        );
      }
      // The last active category cannot be switched off: the filing form would
      // have an empty select, and a complaint could not be recorded at all.
      const active = body.active ?? current.active;
      if (!active) {
        const remaining = (await sql.query(
          `SELECT COUNT(*)::int AS n FROM complaint_categories WHERE active = TRUE AND id <> $1`,
          [id]
        )) as Array<{ n: number }>;
        if (!Number(remaining[0]?.n)) {
          return NextResponse.json(
            {
              ok: false,
              error: "Keep at least one active category, or nothing can be filed.",
            },
            { status: 409, headers: NO_STORE }
          );
        }
      }
      await sql.query(
        `UPDATE complaint_categories
            SET name = $2, description = $3, active = $4
          WHERE id = $1`,
        [id, name, (body.description ?? "").trim() || null, active]
      );
      await audit(
        active ? "Update complaint category" : "Deactivate complaint category",
        `${current.name}${current.name !== name ? ` → ${name}` : ""}`
      );
      return NextResponse.json({ ok: true, categories: await getCategories(true) }, { headers: NO_STORE });
    }

    if (body.action === "permission") {
      const role = body.role as Role;
      const capability = body.capability as CapabilityKey;
      if (!ROLES.includes(role)) {
        return NextResponse.json(
          { ok: false, error: "Unknown role." },
          { status: 400, headers: NO_STORE }
        );
      }
      const entry = CAPABILITIES.find((c) => c.key === capability);
      if (!entry || !(entry.roles as readonly string[]).includes(role)) {
        // A capability a role was never meant to hold is not a switch to flip,
        // it is a change to the role model — which the spec does not allow.
        return NextResponse.json(
          { ok: false, error: "That capability does not belong to this role." },
          { status: 400, headers: NO_STORE }
        );
      }
      if (typeof body.allowed !== "boolean") {
        return NextResponse.json(
          { ok: false, error: "Say whether the role may do this." },
          { status: 400, headers: NO_STORE }
        );
      }
      await setPermission(role, capability, body.allowed, session.name);
      await audit(
        body.allowed ? "Allow capability" : "Withdraw capability",
        `${entry.label} for ${role}`
      );
      return NextResponse.json({ ok: true }, { headers: NO_STORE });
    }

    if (body.action === "interface-translations") {
      if (typeof body.enabled !== "boolean") {
        return NextResponse.json(
          { ok: false, error: "Choose whether interface translations should be enabled." },
          { status: 400, headers: NO_STORE }
        );
      }
      await setInterfaceTranslationsEnabled(body.enabled, session.name);
      await audit(
        body.enabled ? "Enable interface translations" : "Disable interface translations",
        body.enabled
          ? "Tagalog and Iloko interface translations enabled"
          : "Tagalog and Iloko interface translations disabled"
      );
      return NextResponse.json(
        { ok: true, enabled: body.enabled },
        { headers: NO_STORE }
      );
    }

    return NextResponse.json(
      { ok: false, error: "Unknown configuration action." },
      { status: 400, headers: NO_STORE }
    );
  } catch (error) {
    console.error("Configuration write failed:", error);
    return NextResponse.json(
      { ok: false, error: "The change could not be saved. Please try again." },
      { status: 500, headers: NO_STORE }
    );
  }
}

export async function GET() {
  const guard = await requireSuperAdmin();
  if ("response" in guard) return guard.response;
  return NextResponse.json(
    {
      ok: true,
      categories: await getCategories(true),
      translationsEnabled: await getInterfaceTranslationsEnabled(),
    },
    { headers: NO_STORE }
  );
}
