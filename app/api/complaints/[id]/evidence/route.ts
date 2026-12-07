import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { currentSessionHash, getSession } from "@/lib/session-server";
import { getSql } from "@/lib/db";
import { mayAccessEvidence } from "@/lib/evidence-access";

export const dynamic = "force-dynamic";
const MAX_FILE = 2 * 1024 * 1024;
const MAX_BODY = MAX_FILE + 64 * 1024;

/** Read a bounded body even when Content-Length is missing or misleading. */
async function boundedBody(request: Request): Promise<Uint8Array> {
  const reader = request.body?.getReader();
  if (!reader) throw new Error("No file was provided.");
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > MAX_BODY) { await reader.cancel(); throw new Error("File is too large. The maximum is 2 MB."); }
    chunks.push(value);
  }
  return new Uint8Array(Buffer.concat(chunks));
}
function contentType(data: Uint8Array): string | null {
  if (data.length >= 8 && [137, 80, 78, 71, 13, 10, 26, 10].every((byte, i) => data[i] === byte)) return "image/png";
  if (data.length >= 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) return "image/jpeg";
  if (data.length >= 5 && Buffer.from(data.slice(0, 5)).toString("ascii") === "%PDF-") return "application/pdf";
  return null;
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ ok: false, error: "Sign in required." }, { status: 401 });
  const { id } = await params;
  const sql = getSql();
  if (!sql) return NextResponse.json({ ok: false, error: "Database unavailable." }, { status: 503 });
  try {
    if (!(await mayAccessEvidence(session, id, await currentSessionHash()))) return NextResponse.json({ ok: false, error: "Complaint not found." }, { status: 404 });
    if (!request.headers.get("content-type")?.toLowerCase().startsWith("multipart/form-data;")) {
      return NextResponse.json({ ok: false, error: "Choose a file to upload." }, { status: 400 });
    }
    const bytes = await boundedBody(request);
    const form = await new Response(Uint8Array.from(bytes).buffer, { headers: { "Content-Type": request.headers.get("content-type")! } }).formData();
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0 || file.size > MAX_FILE) {
      return NextResponse.json({ ok: false, error: "Choose a file up to 2 MB." }, { status: 400 });
    }
    const data = new Uint8Array(await file.arrayBuffer());
    const type = contentType(data);
    if (!type) return NextResponse.json({ ok: false, error: "Only JPEG, PNG, or PDF files are allowed." }, { status: 400 });
    const name = file.name.replace(/[\u0000-\u001f\u007f/\\]/g, "_").slice(0, 150) || "evidence";
    const fileId = `ev-${randomUUID()}`;
    const now = new Date();
    const date = now.toISOString().slice(0, 10);
    const stamp = now.toISOString().slice(0, 16).replace("T", " ");
    const rows = await sql`
      WITH inserted AS (
        INSERT INTO attachments (id, complaint_id, name, type, size, content, slot, uploaded_at)
        SELECT ${fileId}, c.id, ${name}, ${type}, ${`${Math.ceil(file.size / 1024)} KB`}, decode(${Buffer.from(data).toString("base64")}, 'base64'), slots.slot, ${date}
        FROM complaints c CROSS JOIN generate_series(1, 5) AS slots(slot)
        WHERE c.id = ${id} AND (
          ${session.role} = 'super_admin' OR
          (${session.role} = 'barangay_admin' AND c.barangay_id = ${session.barangayId ?? null}) OR
          (${session.role} = 'resident' AND c.resident_user_id = ${session.userId})
        ) AND NOT EXISTS (SELECT 1 FROM attachments a WHERE a.complaint_id = c.id AND a.slot = slots.slot)
        ORDER BY slots.slot LIMIT 1 ON CONFLICT DO NOTHING
        RETURNING id, complaint_id
      ), audit AS (
        INSERT INTO audit_trail (id, timestamp, actor, role, action, target, ip_address, details)
        SELECT ${`aud-${randomUUID()}`}, ${stamp}, ${session.role === "resident" ? "Resident" : session.name}, ${session.role},
          'Upload evidence', complaint_id, 'server', 'Evidence file added' FROM inserted RETURNING id
      ), notices AS (
        INSERT INTO notifications (id, recipient_user_id, title, message, date, read, type, complaint_id)
        SELECT ${`ntf-${randomUUID()}-`} || u.id, u.id, 'Evidence added',
          'A file was added to a complaint.', ${stamp}, FALSE, 'status', c.id
        FROM inserted i JOIN complaints c ON c.id = i.complaint_id
        JOIN users u ON u.active = TRUE AND u.id <> ${session.userId} AND (
          (${session.role} = 'resident' AND (u.role = 'super_admin' OR (u.role = 'barangay_admin' AND u.barangay_id = c.barangay_id))) OR
          (${session.role} <> 'resident' AND u.id = c.resident_user_id)
        ) RETURNING id
      ) SELECT id FROM inserted`;
    if (!rows.length) return NextResponse.json({ ok: false, error: "No free upload slots are available, or another upload is in progress. A complaint can hold up to five files." }, { status: 409 });
    return NextResponse.json({ ok: true, id: fileId }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const tooLarge = error instanceof Error && error.message.startsWith("File is too large");
    return NextResponse.json({ ok: false, error: tooLarge ? "File is too large. The maximum is 2 MB." : "The file could not be uploaded. Please try again." }, { status: tooLarge ? 413 : 500 });
  }
}
