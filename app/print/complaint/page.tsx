import type { Metadata } from "next";
import { getBarangays, getComplaints, getResidentComplaintIds } from "@/lib/repository";
import { MunicipalSeal } from "@/components/brand/seal";
import { PrintControls } from "./print-controls";
import { getSession } from "@/lib/session-server";
import { notFound, redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Complaint Acknowledgment | BaraAction",
};

export const dynamic = "force-dynamic";

export default async function PrintComplaintPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const { id } = await searchParams;

  // This page prints a complainant's name, address, and contact number, so it
  // sits behind the same session as the workspace. It used to render for an
  // anonymous visitor who knew a complaint id.
  const session = await getSession();
  if (!session) redirect("/sign-in?next=/admin/complaints");

  const [complaints, barangays] = await Promise.all([
    getComplaints({ id: id ?? "", strict: true }),
    getBarangays(),
  ]);

  const ownedIds = session.role === "resident" ? await getResidentComplaintIds(session.userId) : new Set<string>();

  // Scoped to the office that owns the complaint, like the register and the
  // detail page.
  const visible = complaints.filter(
    (c) =>
      session.role === "super_admin" ||
      (session.role === "barangay_admin" && c.barangayId === session.barangayId) ||
      (session.role === "resident" && ownedIds.has(c.id))
  );

  // Never fall back to an arbitrary record: printing somebody else's complaint
  // because the id was wrong is worse than printing nothing.
  const complaint = id ? visible.find((c) => c.id === id) : undefined;
  if (!complaint) notFound();
  const barangay = barangays.find((b) => b.id === complaint.barangayId);

  return (
    <div className="min-h-screen bg-tint-100 py-8 print:bg-white print:py-0">
      <PrintControls />

      <article className="mx-auto max-w-[794px] bg-white px-12 py-10 print:shadow-none print:max-w-none print:px-0 print:py-0">
        {/* Institutional letterhead */}
        <header className="text-center">
          <div className="flex items-center justify-center gap-4">
            <MunicipalSeal size={66} className="shrink-0 rounded-[2px] bg-white" />
            <div className="text-left">
              <p className="text-[12.5px] text-text-secondary">Republic of the Philippines</p>
              <p className="text-[13px] font-semibold text-field">
                Municipality of Lidlidda, Ilocos Sur
              </p>
              <p className="text-[11px] text-text-secondary">
                Under the supervision of the DILG Municipal Office
              </p>
            </div>
          </div>
          <div className="mt-4 h-[2px] bg-[var(--gold-500)]" aria-hidden="true" />
          <h1 className="mt-5 text-[18px] font-bold tracking-wide text-field uppercase">
            Complaint Acknowledgment
          </h1>
          <p className="mt-1 text-[12.5px] text-text-secondary">
            BaraAction | Community Complaint Handling System
          </p>
        </header>

        <section className="mt-7">
          <div className="flex items-center justify-between border border-[var(--border)] bg-tint-25 px-4 py-3">
            <div>
              <p className="text-[10.5px] uppercase tracking-wider text-text-muted">
                Tracking Number
              </p>
              <p className="tnum break-all text-[16px] font-bold text-accent-700">
                {complaint.trackingNumber}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[10.5px] uppercase tracking-wider text-text-muted">
                Date Filed
              </p>
              <p className="tnum text-[13px] font-medium text-text-primary">
                {complaint.dateFiled}
              </p>
            </div>
          </div>

          <p className="mt-5 text-[12.5px] leading-relaxed text-text-primary">
            This is to acknowledge receipt of the complaint described below,
            filed through the BaraAction Community Complaint Handling System.
            The complaint has been recorded and will be reviewed by the
            concerned barangay.
          </p>

          <table className="mt-5 w-full border-collapse text-[12.5px]">
            <tbody>
              {[
                ["Complaint Title", complaint.title],
                ["Category", complaint.category],
                ["Submission Channel", complaint.channel],
                ["Complainant", complaint.isAnonymous ? "Anonymous" : complaint.complainantName],
                ["Contact Number", complaint.isAnonymous ? "Not provided" : complaint.complainantContact],
                ["Barangay", barangay?.name ?? "Not set"],
                ["Date of Incident", complaint.incidentDate],
                ["Incident Location", complaint.incidentLocation],
                // Printed only when somebody was named. An acknowledgment for
                // a broken street lamp should not carry an empty row that says
                // the complainant failed to fill something in.
                ...(complaint.personsInvolved
                  ? [["Persons Involved", complaint.personsInvolved]]
                  : []),
                ["Current Status", complaint.status],
                ...(complaint.status === "Hearing Scheduled" && complaint.hearingAt
                  ? [
                      ["Hearing", complaint.hearingAt],
                      ["Venue", complaint.hearingWhere ?? "Barangay Hall"],
                    ]
                  : []),
              ].map(([label, value], i) => (
                <tr key={label} className={i % 2 === 0 ? "bg-tint-25" : ""}>
                  <th className="w-[170px] border border-[var(--border)] px-3 py-2 text-left font-semibold text-text-secondary align-top">
                    {label}
                  </th>
                  <td className="border border-[var(--border)] px-3 py-2 text-text-primary">
                    {value}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-text-muted">
              Complaint Description
            </p>
            <p className="mt-1.5 border border-[var(--border)] px-3 py-2.5 text-[12.5px] leading-relaxed text-text-primary">
              {complaint.description}
            </p>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-8 text-[11px]">
            <div>
              <p className="text-text-secondary">Received by:</p>
              <div className="mt-8 border-t border-ink-800 pt-1.5">
                <p className="font-semibold text-text-primary">
                  {barangay?.captain ?? "Barangay Administrator"}
                </p>
                <p className="text-text-muted">Barangay {barangay?.name}</p>
              </div>
            </div>
            <div>
              <p className="text-text-secondary">Complainant signature:</p>
              <div className="mt-8 border-t border-ink-800 pt-1.5">
                <p className="font-semibold text-text-primary">
                  {complaint.isAnonymous ? "Anonymous" : complaint.complainantName}
                </p>
                <p className="text-text-muted">Signature over printed name</p>
              </div>
            </div>
          </div>

          <div className="mt-7 border-t border-[var(--border)] pt-3 text-[10.5px] leading-relaxed text-text-muted">
            <p>
              Please keep this acknowledgment for your records. Present the
              tracking number when following up on your complaint. For inquiries,
              contact Barangay {barangay?.name} at {barangay?.contact} or the
              Municipal Office at (077) 633-0100.
            </p>
            <div className="mt-2 flex justify-between">
              <span>BaraAction v1.0 · Generated {new Date().toISOString().slice(0, 10)}</span>
              <span>Page 1 of 1</span>
            </div>
          </div>
        </section>
      </article>
    </div>
  );
}