import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/session-server";
import { getBarangays, getComplaintById } from "@/lib/repository";
import { getKpCaseById } from "@/lib/kp-repository";
import { getKpFormDefinition } from "@/lib/kp-forms";
import { InsetNotice } from "@/components/ui/surface";
import { KpFormPrintControls } from "./print-controls";

export const metadata: Metadata = { title: "KP Form | BaraAction" };
export const dynamic = "force-dynamic";

export default async function KpFormPrintPage({
  searchParams,
}: {
  searchParams: Promise<{ form?: string; caseId?: string }>;
}) {
  const { form = "", caseId = "" } = await searchParams;
  const session = await getSession();
  if (!session) redirect(`/sign-in?next=/admin/kp`);
  if (session.role === "resident") redirect("/resident");
  if (!caseId) notFound();
  const kpCase = await getKpCaseById(caseId);
  if (!kpCase) notFound();
  const [complaint, barangays] = await Promise.all([getComplaintById(kpCase.complaintId), getBarangays()]);
  if (!complaint || (session.role === "barangay_admin" && session.barangayId !== complaint.barangayId)) notFound();
  const definition = getKpFormDefinition(form);
  const barangay = barangays.find((entry) => entry.id === kpCase.barangayId);

  return (
    <div className="min-h-screen bg-[#ECEEF2] py-8 print:bg-white print:py-0">
      <KpFormPrintControls />
      {definition.status !== "verbatim" && (
        <div className="mx-auto mb-4 max-w-[794px] print:hidden">
          <InsetNotice tone={definition.status === "letterhead-only" ? "info" : "warning"} className="px-4 py-3">
            <p className="text-[13px] text-text-secondary">{definition.reason}</p>
          </InsetNotice>
        </div>
      )}
      <article className="print-document mx-auto max-w-[794px] border border-border bg-white px-12 py-10 print:border-0 print:max-w-none print:px-0 print:py-0">
        <header className="text-center">
          <p className="text-[12px] font-semibold uppercase tracking-wide">KP Form No. {definition.number}</p>
          <p className="mt-4 text-[12px]">Republic of the Philippines</p>
          <p className="mt-1 text-[12px]">Province of Ilocos Sur</p>
          <p className="mt-1 text-[13px] font-semibold">CITY/MUNICIPALITY OF LIDLIDDA</p>
          <p className="mt-1 text-[13px]">Barangay {barangay?.name ?? kpCase.barangayId}</p>
          <p className="mt-3 text-[13px] font-semibold uppercase">OFFICE OF THE {definition.office}</p>
          <div className="mx-auto mt-5 h-px w-24 bg-brand-gold" aria-hidden="true" />
        </header>

        {definition.status === "verbatim" && (
          <p className="mt-5 border border-[var(--warning-200)] bg-[var(--warning-50)] px-3 py-2 text-[11px] font-semibold text-[var(--warning-700)]">
            PROVISIONAL TRANSCRIPTION — CONTROLLED-SOURCE VERIFICATION AND ISSUING-OFFICE APPROVAL REQUIRED BEFORE OFFICIAL USE
          </p>
        )}

        <section className="mt-6 border-b border-border pb-4 text-[12px]">
          <p><strong>Barangay Case No.:</strong> {kpCase.barangayCaseNo}</p>
          <p className="mt-1"><strong>For:</strong> {kpCase.natureFor}</p>
        </section>

        {definition.status === "verbatim" ? (
          <section className="mt-6 space-y-3 text-[13px] leading-relaxed">
            {definition.body?.map((paragraph, index) => <p key={`${index}-${paragraph.slice(0, 20)}`}>{paragraph}</p>)}
          </section>
        ) : (
          <section className="mt-10 min-h-[180px]" aria-label="Letterhead-only form stub">
            {/* Deliberately empty: no body wording is invented for a stub or a blocked form. */}
          </section>
        )}
        <footer className="mt-10 border-t border-border pt-3 text-[10px] text-text-muted">
          <p>BaraAction · Provisional KP form transcription — source verification required</p>
        </footer>
      </article>
    </div>
  );
}
