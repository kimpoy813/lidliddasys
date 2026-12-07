import { NextResponse } from "next/server";
import { currentSessionHash, getSession } from "@/lib/session-server";
import { getSql } from "@/lib/db";
import { mayAccessEvidence } from "@/lib/evidence-access";

export const dynamic = "force-dynamic";
export async function GET(_request: Request, { params }: { params: Promise<{ id: string; attachmentId: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const { id, attachmentId } = await params;
  const sql = getSql();
  if (!sql) return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  try {
    if (!(await mayAccessEvidence(session, id, await currentSessionHash()))) return NextResponse.json({ error: "File not found." }, { status: 404 });
    const rows = await sql`SELECT name, encode(content, 'base64') AS data FROM attachments WHERE id = ${attachmentId} AND complaint_id = ${id} AND content IS NOT NULL`;
    if (!rows.length) return NextResponse.json({ error: "File not found." }, { status: 404 });
    const filename = String(rows[0].name).replace(/[\u0000-\u001f\u007f/\\]/g, "_").slice(0, 150);
    return new NextResponse(new Uint8Array(Buffer.from(String(rows[0].data), "base64")), {
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store, private",
      },
    });
  } catch {
    return NextResponse.json({ error: "File could not be retrieved." }, { status: 500 });
  }
}
