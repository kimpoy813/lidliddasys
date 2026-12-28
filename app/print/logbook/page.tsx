import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session-server";
import { MunicipalSeal } from "@/components/brand/seal";
import { BrandArtwork } from "@/components/brand/artwork";
import { buildLogbook } from "@/lib/logbook";
import { getBarangays } from "@/lib/repository";
import { scopeFor, scopeBarangayName } from "@/lib/scope";
import { LogbookPrintControls } from "./logbook-controls";
import { LocalizedText } from "@/components/i18n/language-provider";
import { manilaToday } from "@/lib/manila-date";

export const metadata: Metadata = { title: "Complaint Logbook | BaraAction" };
export const dynamic = "force-dynamic";

export default async function PrintLogbookPage({
  searchParams,
}: {
  searchParams: Promise<{ barangay?: string }>;
}) {
  const { barangay } = await searchParams;
  const session = await getSession();
  if (!session) redirect("/sign-in?next=/admin/logbook");
  if (session.role === "resident") redirect("/resident");

  const scope = scopeFor(session);
  const allBarangays = await getBarangays();
  const isMunicipal = scope.kind === "municipal";

  // A barangay administrator prints only their own barangay regardless of the
  // URL; the municipal office prints either every barangay or one it chose.
  let barangayId: string | undefined;
  let barangayName: string | null = null;
  if (scope.kind === "barangay") {
    barangayId = scope.barangayId;
    barangayName = scopeBarangayName(scope, allBarangays);
  } else if (barangay) {
    const match = allBarangays.find((b) => b.name === barangay);
    if (match) {
      barangayId = match.id;
      barangayName = match.name;
    }
  }

  const entries = await buildLogbook(barangayId, barangayName ?? undefined);

  return (
    <div className="min-h-screen bg-[#ECEEF2] py-8 print:bg-white print:py-0">
      <LogbookPrintControls />
      <article className="print-document mx-auto max-w-[794px] border border-border bg-white px-12 py-10 print:border-0 print:max-w-none print:px-0 print:py-0">
        <header className="mb-6 flex items-start gap-4 border-b border-border pb-4">
          <MunicipalSeal size={58} className="shrink-0 rounded-full bg-white" />
          <div>
            <p className="text-[11px] text-[#526071]"><LocalizedText>Republic of the Philippines</LocalizedText></p>
            <p className="text-[13px] font-semibold text-brand-navy"><LocalizedText>Municipality of Lidlidda, Ilocos Sur</LocalizedText></p>
            <p className="text-[11px] text-[#526071]"><LocalizedText>DILG Municipal Office</LocalizedText></p>
            <BrandArtwork variant="horizontal" alt="BaraAction" className="mt-2 w-[140px]" />
          </div>
          <div className="ml-auto text-right text-[11px] text-[#526071]">
            <p className="font-semibold text-text-primary"><LocalizedText>Complaint Logbook</LocalizedText></p>
            <p>{barangayName ?? "All Participating Barangays"}</p>
            <p>Generated: {manilaToday()}</p>
          </div>
        </header>

        <table className="w-full border-collapse text-[11.5px]">
          <thead>
            <tr className="bg-[#F1F4F8] text-left text-[10.5px] uppercase tracking-wide text-[#526071]">
              <th className="border border-border px-2 py-1.5 font-semibold">Ref. No.</th>
              <th className="border border-border px-2 py-1.5 font-semibold">Date Rec.</th>
              <th className="border border-border px-2 py-1.5 font-semibold">Complainant</th>
              <th className="border border-border px-2 py-1.5 font-semibold">Respondent</th>
              <th className="border border-border px-2 py-1.5 font-semibold">Nature</th>
              <th className="border border-border px-2 py-1.5 font-semibold">Hearing</th>
              <th className="border border-border px-2 py-1.5 font-semibold">Disposition</th>
              <th className="border border-border px-2 py-1.5 font-semibold">Status</th>
              <th className="border border-border px-2 py-1.5 font-semibold">Resolved</th>
              {isMunicipal && barangayName === null && <th className="border border-border px-2 py-1.5 font-semibold">Barangay</th>}
            </tr>
          </thead>
          <tbody>
            {entries.map((e) => (
              <tr key={e.id} className="align-top">
                <td className="border border-border px-2 py-1.5 font-medium">{e.referenceNumber}</td>
                <td className="border border-border px-2 py-1.5">{e.dateReceived}</td>
                <td className="border border-border px-2 py-1.5">{e.complainantName}</td>
                <td className="border border-border px-2 py-1.5">{e.respondentName}</td>
                <td className="border border-border px-2 py-1.5">
                  <div className="font-medium">{e.natureOfComplaint}</div>
                  <div className="text-[10.5px] text-[#6b7688]">{e.category}</div>
                </td>
                <td className="border border-border px-2 py-1.5">{e.dateOfHearing ?? "—"}</td>
                <td className="border border-border px-2 py-1.5">{e.dispositionDetail}</td>
                <td className="border border-border px-2 py-1.5">{e.finalStatus}</td>
                <td className="border border-border px-2 py-1.5">{e.dateResolved ?? "—"}</td>
                {isMunicipal && barangayName === null && <td className="border border-border px-2 py-1.5">{e.barangayName ?? "—"}</td>}
              </tr>
            ))}
            {entries.length === 0 && (
              <tr>
                <td colSpan={isMunicipal && barangayName === null ? 10 : 9} className="border border-border px-2 py-4 text-center text-[#6b7688]">
                  <LocalizedText>No complaints recorded.</LocalizedText>
                </td>
              </tr>
            )}
          </tbody>
        </table>

        <p className="mt-4 text-[10.5px] text-[#6b7688]">
          <LocalizedText>This logbook is generated from the official complaint records and reflects the current disposition of each case.</LocalizedText>
        </p>
      </article>
    </div>
  );
}
