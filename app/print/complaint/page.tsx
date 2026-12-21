import type { Metadata } from "next";
import {
  getBarangays,
  getComplaintById,
  getComplaints,
  getResidentComplaintIds,
} from "@/lib/repository";
import { MunicipalSeal } from "@/components/brand/seal";
import { BrandArtwork } from "@/components/brand/artwork";
import { PrintControls } from "./print-controls";
import { getSession } from "@/lib/session-server";
import { notFound, redirect } from "next/navigation";
import { LocalizedText } from "@/components/i18n/language-provider";
import { getHearingsForComplaint } from "@/lib/hearings";
import { getIdrCaseForComplaint, getKpCaseForComplaint } from "@/lib/kp-repository";
import { manilaToday } from "@/lib/manila-date";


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
  const listed = id ? visible.find((c) => c.id === id) : undefined;
  if (!listed) notFound();

  // Re-read through the single-record query, which also loads the structured
  // persons list. The printed form names the people involved, and the list is
  // not joined into the register query.
  const complaint = (await getComplaintById(listed.id)) ?? listed;

  // Printing is authorized by the same server-side account ownership or
  // staff role-and-barangay scope check used to select `listed` above.
  const barangay = barangays.find((b) => b.id === complaint.barangayId);

  // A complaint acknowledgment must not turn a staff-only KP/IDR hearing into
  // a resident-facing venue or appointment. Ordinary hearing events remain
  // printable; the legacy scalar fields are used only for a non-KP/IDR case.
  const [hearings, kpCase, idrCase] = await Promise.all([
    getHearingsForComplaint(complaint.id),
    getKpCaseForComplaint(complaint.id),
    getIdrCaseForComplaint(complaint.id),
  ]);
  const ordinaryHearings = hearings.filter((hearing) => !hearing.kpCaseId && !hearing.idrCaseId);
  const ordinaryHearing = ordinaryHearings
    .filter((hearing) => hearing.status === "Scheduled" || hearing.status === "Rescheduled")
    .sort((a, b) => a.hearingAt.localeCompare(b.hearingAt))[0] ?? ordinaryHearings[0];
  const hasLinkedHearing = hearings.some((hearing) => hearing.kpCaseId || hearing.idrCaseId);
  const canUseLegacyHearing = !kpCase && !idrCase && !hasLinkedHearing && hearings.length === 0;
  const ordinaryHearingAt = ordinaryHearing?.hearingAt ??
    (canUseLegacyHearing ? complaint.hearingAt : undefined);
  const ordinaryHearingWhere = ordinaryHearing?.venue ??
    (canUseLegacyHearing ? complaint.hearingWhere : undefined);

  // One line per person: name, involvement, and any detail the complainant
  // added. Falls back to the legacy free-text field for older records.
  const printablePersons =
    complaint.persons && complaint.persons.length > 0
      ? complaint.persons
          .map((person) => {
            const head = [person.name, person.address].filter(Boolean).join(" — ");
            const tail = [person.involvement, person.details].filter(Boolean).join("; ");
            return `• ${head || "Person not named"} (${tail})`;
          })
          .join("\n")
      : complaint.personsInvolved;

  return (
    <div className="min-h-screen bg-[#ECEEF2] py-8 print:bg-white print:py-0">
      <PrintControls />

      <article className="print-document print-acknowledgment mx-auto max-w-[794px] border border-border bg-white px-12 py-10 print:border-0 print:max-w-none print:px-0 print:py-0">
        {/* Institutional letterhead */}
        <header className="text-center">
          <div className="flex items-center justify-center gap-4">
            <MunicipalSeal size={66} className="shrink-0 rounded-full bg-white" />
            <div className="text-left">
              <p className="text-[12.5px] text-[#526071]"><LocalizedText>Republic of the Philippines</LocalizedText></p>
              <p className="text-[13px] font-semibold text-brand-navy">
                <LocalizedText>Municipality of Lidlidda, Ilocos Sur
              </LocalizedText></p>
              <p className="text-[11px] text-[#526071]">
                <LocalizedText>Under the supervision of the DILG Municipal Office
              </LocalizedText></p>
              <BrandArtwork
                variant="horizontal"
                alt="BaraAction — Community Complaint Management"
                className="mt-2 w-[148px]"
              />
            </div>
          </div>
          <div className="mt-4 h-[2px] bg-brand-gold" aria-hidden="true" />
          <h1 className="mt-5 text-[18px] font-bold tracking-wide text-brand-navy uppercase">
            <LocalizedText>Complaint Acknowledgment
          </LocalizedText></h1>
        </header>

        <section className="mt-7">
          <div className="flex items-center justify-between border border-[#E4E7EC] bg-[#F9FAFB] px-4 py-3">
            <div>
              <p className="text-[10.5px] uppercase tracking-wider text-[#64748B]">
                <LocalizedText>Tracking Number
              </LocalizedText></p>
              <p className="tnum break-all text-[16px] font-bold text-brand-blue">
                {complaint.trackingNumber}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[10.5px] uppercase tracking-wider text-[#64748B]">
                <LocalizedText>Date Filed
              </LocalizedText></p>
              <p className="tnum text-[13px] font-medium text-[#182230]">
                {complaint.dateFiled}
              </p>
            </div>
          </div>

          <p className="mt-5 text-[12.5px] leading-relaxed text-[#182230]">
            <LocalizedText>This is to acknowledge receipt of the complaint described below,
            filed through the BaraAction Community Complaint Handling System.
            The complaint has been recorded and will be reviewed by the
            concerned barangay.
          </LocalizedText></p>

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
                ...(printablePersons
                  ? [["Persons Involved", printablePersons]]
                  : []),
                ["Current Status", complaint.status],
                ...(ordinaryHearingAt
                  ? [
                      ["Hearing", ordinaryHearingAt],
                      ["Venue", ordinaryHearingWhere ?? "Barangay Hall"],
                    ]
                  : []),
              ].map(([label, value], i) => (
                <tr key={label} className={i % 2 === 0 ? "bg-[#F9FAFB]" : ""}>
                  <th className="w-[170px] border border-[#E4E7EC] px-3 py-2 text-left font-semibold text-[#526071] align-top">
                    {label}
                  </th>
                  <td className="border border-[#E4E7EC] px-3 py-2 text-[#182230]">
                    {value}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-4">
            <p className="print-keep-next text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
              <LocalizedText>Complaint Description
            </LocalizedText></p>
            <p className="mt-1.5 border border-[#E4E7EC] px-3 py-2.5 text-[12.5px] leading-relaxed text-[#182230]">
              {complaint.description}
            </p>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-8 break-inside-avoid text-[11px]">
            <div>
              <p className="text-[#526071]"><LocalizedText>Received by:</LocalizedText></p>
              <div className="mt-8 border-t border-[#182230] pt-1.5">
                <p className="font-semibold text-[#182230]">
                  {barangay?.captain ?? <LocalizedText>Barangay Administrator</LocalizedText>}
                </p>
                <p className="text-[#64748B]"><LocalizedText>Barangay </LocalizedText>{barangay?.name}</p>
              </div>
            </div>
            <div>
              <p className="text-[#526071]"><LocalizedText>Complainant signature:</LocalizedText></p>
              <div className="mt-8 border-t border-[#182230] pt-1.5">
                <p className="font-semibold text-[#182230]">
                  {complaint.isAnonymous ? <LocalizedText>Anonymous</LocalizedText> : complaint.complainantName}
                </p>
                <p className="text-[#64748B]"><LocalizedText>Signature over printed name</LocalizedText></p>
              </div>
            </div>
          </div>

          <div className="mt-7 break-inside-avoid border-t border-[#E4E7EC] pt-3 text-[10.5px] leading-relaxed text-[#64748B]">
            <p>
              <LocalizedText
                message="Please keep this acknowledgment for your records. Present the tracking number when following up on your complaint. For inquiries, contact Barangay {barangay} at {contact} or the Municipal Office at (077) 633-0100."
                values={{ barangay: barangay?.name ?? "", contact: barangay?.contact ?? "" }}
              />
            </p>
            <div className="mt-2">
              <span><LocalizedText>BaraAction v1.0 · Generated </LocalizedText>{manilaToday()}</span>
            </div>
          </div>
        </section>
      </article>
    </div>
  );
}