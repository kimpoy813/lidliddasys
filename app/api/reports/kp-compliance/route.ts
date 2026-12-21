import { NextResponse } from "next/server";
import { getSession } from "@/lib/session-server";
import { isAllowed } from "@/lib/config";
import { kpComplianceCsv } from "@/lib/kp";
import { loadKpComplianceReport } from "@/lib/kp-report";
import { manilaYear } from "@/lib/manila-date";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store, private", "Referrer-Policy": "no-referrer" } as const;

function parameters(request: Request) {
  const url = new URL(request.url);
  const year = Number(url.searchParams.get("year") ?? manilaYear());
  const quarter = Number(url.searchParams.get("quarter") ?? 1);
  const rawSavings = url.searchParams.get("savings");
  const savings = rawSavings === null || rawSavings === "" ? null : Number(rawSavings);
  if (!Number.isInteger(year) || year < 2000 || year > 2100 || !Number.isInteger(quarter) || quarter < 1 || quarter > 4) {
    return { error: "Choose a valid year and quarter." } as const;
  }
  if (savings !== null && (!Number.isFinite(savings) || savings < 0)) return { error: "Estimated savings must be a non-negative manual number." } as const;
  return { year, quarter: quarter as 1 | 2 | 3 | 4, savings } as const;
}

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers: NO_STORE });
  if (session.role === "resident") return NextResponse.json({ error: "Staff access required." }, { status: 403, headers: NO_STORE });
  const parsed = parameters(request);
  if ("error" in parsed) return NextResponse.json({ error: parsed.error }, { status: 400, headers: NO_STORE });
  const format = new URL(request.url).searchParams.get("format");
  if (format === "csv" && !(await isAllowed(session.role, "export_reports"))) {
    return NextResponse.json({ error: "Report export is switched off for your role." }, { status: 403, headers: NO_STORE });
  }
  const result = await loadKpComplianceReport(session, parsed.year, parsed.quarter, parsed.savings);
  if (format === "csv") {
    const csv = kpComplianceCsv(result.report, { includeMunicipalRow: result.includeMunicipalRow });
    return new NextResponse(csv, {
      headers: {
        ...NO_STORE,
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="kp-compliance-${parsed.year}-q${parsed.quarter}.csv"`,
      },
    });
  }
  if (format && format !== "json") return NextResponse.json({ error: "Unknown export format." }, { status: 400, headers: NO_STORE });
  return NextResponse.json({ ok: true, ...result }, { headers: NO_STORE });
}
