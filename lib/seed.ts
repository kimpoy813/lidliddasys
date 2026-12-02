import { getSql } from "./db";
import {
  auditTrail,
  barangays,
  complaints,
  notifications,
  personnel,
  users,
} from "./data";

/**
 * Idempotent seed: inserts the reference dataset only when tables are empty.
 * Safe to run multiple times.
 */
export async function seedDatabase(): Promise<{
  seeded: boolean;
  counts: Record<string, number>;
}> {
  const sql = getSql();
  if (!sql) throw new Error("DATABASE_URL is not configured");

  const [{ count }] = (await sql`SELECT COUNT(*)::int AS count FROM barangays`) as [
    { count: number },
  ];

  if (count > 0) {
    return {
      seeded: false,
      counts: await getCounts(),
    };
  }

  for (const b of barangays) {
    await sql`
      INSERT INTO barangays (id, name, district, captain, contact, address, active, population)
      VALUES (${b.id}, ${b.name}, ${b.district}, ${b.captain}, ${b.contact}, ${b.address}, ${b.active}, ${b.population})
      ON CONFLICT (id) DO NOTHING`;
  }

  for (const p of personnel) {
    await sql`
      INSERT INTO personnel (id, name, role, barangay_id, contact, active)
      VALUES (${p.id}, ${p.name}, ${p.role}, ${p.barangayId}, ${p.contact}, ${p.active})
      ON CONFLICT (id) DO NOTHING`;
  }

  for (const u of users) {
    await sql`
      INSERT INTO users (id, name, email, role, barangay_id, contact, address, active)
      VALUES (${u.id}, ${u.name}, ${u.email}, ${u.role}, ${u.barangayId ?? null}, ${u.contact ?? null}, ${u.address ?? null}, ${u.active})
      ON CONFLICT (id) DO NOTHING`;
  }

  for (const c of complaints) {
    await sql`
      INSERT INTO complaints (
        id, tracking_number, title, category, status, channel, date_filed,
        updated_at, barangay_id, complainant_name, complainant_contact,
        complainant_address, description, incident_date, incident_location,
        landmark, assigned_to, assigned_personnel_id, priority, resolution,
        resolution_date, rejection_reason, is_anonymous
      ) VALUES (
        ${c.id}, ${c.trackingNumber}, ${c.title}, ${c.category}, ${c.status},
        ${c.channel}, ${c.dateFiled}, ${c.updatedAt}, ${c.barangayId},
        ${c.complainantName}, ${c.complainantContact}, ${c.complainantAddress},
        ${c.description}, ${c.incidentDate || null}, ${c.incidentLocation},
        ${c.landmark ?? null}, ${c.assignedTo ?? null},
        ${c.assignedPersonnelId ?? null}, ${c.priority}, ${c.resolution ?? null},
        ${c.resolutionDate ?? null}, ${c.rejectionReason ?? null}, ${c.isAnonymous}
      )
      ON CONFLICT (id) DO NOTHING`;

    for (const e of c.evidence) {
      await sql`
        INSERT INTO attachments (id, complaint_id, name, type, size, uploaded_at)
        VALUES (${e.id}, ${c.id}, ${e.name}, ${e.type}, ${e.size}, ${e.uploadedAt})
        ON CONFLICT (id) DO NOTHING`;
    }

    for (const a of c.actions) {
      await sql`
        INSERT INTO actions_taken (id, complaint_id, date, description, personnel, remarks)
        VALUES (${a.id}, ${c.id}, ${a.date}, ${a.description}, ${a.personnel}, ${a.remarks ?? null})
        ON CONFLICT (id) DO NOTHING`;
    }

    for (const t of c.timeline) {
      await sql`
        INSERT INTO timeline_entries (id, complaint_id, date, status, title, description, actor, actor_role)
        VALUES (${`${c.id}-${t.id}`}, ${c.id}, ${t.date}, ${t.status}, ${t.title}, ${t.description}, ${t.actor}, ${t.actorRole})
        ON CONFLICT (id) DO NOTHING`;
    }
  }

  for (const n of notifications) {
    await sql`
      INSERT INTO notifications (id, title, message, date, read, type, complaint_id)
      VALUES (${n.id}, ${n.title}, ${n.message}, ${n.date}, ${n.read}, ${n.type}, ${n.complaintId ?? null})
      ON CONFLICT (id) DO NOTHING`;
  }

  for (const a of auditTrail) {
    await sql`
      INSERT INTO audit_trail (id, timestamp, actor, role, action, target, ip_address, details)
      VALUES (${a.id}, ${a.timestamp}, ${a.actor}, ${a.role}, ${a.action}, ${a.target}, ${a.ipAddress}, ${a.details})
      ON CONFLICT (id) DO NOTHING`;
  }

  return { seeded: true, counts: await getCounts() };
}

async function getCounts(): Promise<Record<string, number>> {
  const sql = getSql();
  if (!sql) throw new Error("DATABASE_URL is not configured");
  const tables = [
    "barangays",
    "personnel",
    "users",
    "complaints",
    "attachments",
    "actions_taken",
    "timeline_entries",
    "notifications",
    "audit_trail",
  ];
  const counts: Record<string, number> = {};
  for (const table of tables) {
    const rows = (await sql.query(`SELECT COUNT(*)::int AS count FROM ${table}`)) as [
      { count: number },
    ];
    counts[table] = rows[0].count;
  }
  return counts;
}