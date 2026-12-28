import type { Complaint } from "./types";
import { getComplaints } from "./repository";
import { getKpCases, type KpCaseRecord } from "./kp-repository";
import { getHearingsInRange, type Hearing } from "./hearings";

/**
 * The Official Barangay Complaint Logbook (spec part 3).
 *
 * Every submitted complaint must have a corresponding official record, whether
 * it is pending, resolved, or referred to Katarungang Pambarangay. The logbook
 * is *derived* from the same records the workflow writes to — complaints,
 * hearings, and KP cases — so it can never drift from the live data or create a
 * duplicate row when a complaint moves between stages. One complaint, one
 * logbook row, updated in place as the case progresses.
 *
 * The store-of-record status is the four-stage model (Submitted, Under Review,
 * In Progress, Resolved) plus legacy values. The logbook presents a *derived*
 * workflow status that matches the fuller vocabulary a barangay clerk expects
 * (Pending Review, Under Initial Assessment, Hearing Completed, For Further
 * Proceedings, Referred to Katarungang Pambarangay, Settled, Not Settled,
 * Certification to File Action, Other Authorized Disposition, Resolved, Closed)
 * without rewriting the workflow engine that those stages drive.
 */

export type LogbookDisposition =
  | "PENDING REVIEW"
  | "UNDER INITIAL ASSESSMENT"
  | "HEARING COMPLETED"
  | "FOR FURTHER PROCEEDINGS"
  | "REFERRED TO KATARUNGANG PAMBARANGAY"
  | "UNDER MEDIATION"
  | "UNDER CONCILIATION"
  | "SETTLED"
  | "NOT SETTLED"
  | "CERTIFICATION TO FILE ACTION"
  | "OTHER AUTHORIZED DISPOSITION"
  | "RESOLVED"
  | "CLOSED";

export interface LogbookEntry {
  id: string;
  referenceNumber: string;
  dateReceived: string;
  complainantName: string;
  respondentName: string;
  natureOfComplaint: string;
  category: string;
  dateOfHearing?: string;
  hearingCount: number;
  /** Hearing and proceedings history condensed for the logbook line. */
  proceedings: string;
  /** Settlement details or referral summary. */
  dispositionDetail: string;
  finalStatus: LogbookDisposition;
  /** True once the case has left the barangay's active handling. */
  closed: boolean;
  dateResolved?: string;
  remarks: string;
  barangayId: string;
  barangayName?: string;
}

const FAR_PAST = "1900-01-01T00:00:00.000Z";
const FAR_FUTURE = "2999-12-31T23:59:59.999Z";

/** The person complained against, or the free-text field used before structured persons. */
export function respondentName(complaint: Complaint): string {
  const named =
    complaint.persons?.find((p) => p.involvement === "Person complained against")?.name;
  if (named) return named;
  return complaint.personsInvolved?.trim() || "—";
}

/**
 * The disposition the logbook prints: where the case actually ended up. A KP
 * case with an outcome wins, because referral to Katarungang Pambarangay is the
 * authoritative next step once it has been recorded.
 */
export function deriveDisposition(
  complaint: Complaint,
  kpCase?: KpCaseRecord
): { status: LogbookDisposition; closed: boolean } {
  if (kpCase) {
    switch (kpCase.outcome) {
      case "Settled":
        return { status: "SETTLED", closed: true };
      case "Repudiated":
      case "Dismissed":
        return { status: "NOT SETTLED", closed: true };
      case "Certified":
        return { status: "CERTIFICATION TO FILE ACTION", closed: true };
      case "Withdrawn":
        return { status: "OTHER AUTHORIZED DISPOSITION", closed: true };
      case "Referred":
        return { status: "REFERRED TO KATARUNGANG PAMBARANGAY", closed: false };
      default: {
        const stage = (kpCase.stage ?? "").toUpperCase();
        if (stage === "MEDIATION") return { status: "UNDER MEDIATION", closed: false };
        if (stage === "CONCILIATION") return { status: "UNDER CONCILIATION", closed: false };
        return { status: "REFERRED TO KATARUNGANG PAMBARANGAY", closed: false };
      }
    }
  }

  switch (complaint.status) {
    case "Resolved":
      return { status: "RESOLVED", closed: true };
    case "In Progress": {
      const conducted = complaint.timeline?.some(
        (t) => t.title.toLowerCase().includes("hearing")
      );
      return { status: conducted ? "HEARING COMPLETED" : "FOR FURTHER PROCEEDINGS", closed: false };
    }
    case "Under Review":
      return { status: "UNDER INITIAL ASSESSMENT", closed: false };
    case "Submitted":
    default:
      return { status: "PENDING REVIEW", closed: false };
  }
}

function condenseProceedings(complaint: Complaint, hearings: Hearing[]): string {
  const parts: string[] = [];
  if (hearings.length) {
    const first = hearings[0];
    const when = new Date(first.hearingAt).toLocaleDateString("en-PH", {
      timeZone: "Asia/Manila",
      year: "numeric",
      month: "short",
      day: "numeric",
    });
    parts.push(`${hearings.length} hearing(s); first on ${when}`);
  }
  const lastAction = [...(complaint.actions ?? [])].pop();
  if (lastAction) parts.push(`Last action: ${lastAction.description}`);
  const lastTimeline = [...(complaint.timeline ?? [])].pop();
  if (lastTimeline) parts.push(`Last entry: ${lastTimeline.title}`);
  return parts.join(". ") || "No proceedings recorded yet.";
}

function dispositionDetail(complaint: Complaint, kpCase?: KpCaseRecord): string {
  if (kpCase) {
    const bits = [`Referred to Katarungang Pambarangay (Case ${kpCase.barangayCaseNo})`];
    if (kpCase.outcome && kpCase.outcome !== "Pending") bits.push(`Outcome: ${kpCase.outcome}`);
    if (kpCase.settlementDate) bits.push(`Settled: ${kpCase.settlementDate}`);
    if (kpCase.finalOutcomeDate) bits.push(`Disposed: ${kpCase.finalOutcomeDate}`);
    return bits.join("; ");
  }
  if (complaint.resolution) {
    const resolved = complaint.resolutionDate ? ` (${complaint.resolutionDate})` : "";
    return `Settled at barangay${resolved}: ${complaint.resolution}`;
  }
  if (complaint.rejectionReason) return `Closed: ${complaint.rejectionReason}`;
  return "—";
}

function resolutionDate(complaint: Complaint, kpCase?: KpCaseRecord): string | undefined {
  if (kpCase?.finalOutcomeDate) return kpCase.finalOutcomeDate;
  if (kpCase?.settlementDate && kpCase.outcome === "Settled") return kpCase.settlementDate;
  if (complaint.resolutionDate) return complaint.resolutionDate;
  return undefined;
}

/**
 * Build the official logbook rows for a scope.
 *
 * @param barangayId when set, only that barangay's records are read
 * @param barangayName optional name used for the consolidated (municipal) view
 */
export async function buildLogbook(
  barangayId?: string,
  barangayName?: string
): Promise<LogbookEntry[]> {
  const [complaints, kpCases, hearings] = await Promise.all([
    getComplaints(barangayId ? { barangayId } : {}),
    getKpCases(barangayId),
    getHearingsInRange(FAR_PAST, FAR_FUTURE, barangayId),
  ]);

  const kpByComplaint = new Map(kpCases.map((k) => [k.complaintId, k]));
  const hearingsByComplaint = new Map<string, Hearing[]>();
  for (const h of hearings) {
    const list = hearingsByComplaint.get(h.complaintId) ?? [];
    list.push(h);
    hearingsByComplaint.set(h.complaintId, list);
  }

  return complaints
    .map((complaint) => {
      const kp = kpByComplaint.get(complaint.id);
      const hearingList = (hearingsByComplaint.get(complaint.id) ?? [])
        .slice()
        .sort((a, b) => a.hearingAt.localeCompare(b.hearingAt));
      const { status, closed } = deriveDisposition(complaint, kp);
      const firstHearing = hearingList[0];
      return {
        id: complaint.id,
        referenceNumber: complaint.trackingNumber,
        dateReceived: complaint.dateFiled,
        complainantName: complaint.complainantName || "—",
        respondentName: respondentName(complaint),
        natureOfComplaint: complaint.title,
        category: complaint.category,
        dateOfHearing: firstHearing
          ? new Date(firstHearing.hearingAt).toLocaleDateString("en-PH", {
              timeZone: "Asia/Manila",
              year: "numeric",
              month: "short",
              day: "numeric",
            })
          : undefined,
        hearingCount: hearingList.length,
        proceedings: condenseProceedings(complaint, hearingList),
        dispositionDetail: dispositionDetail(complaint, kp),
        finalStatus: status,
        closed,
        dateResolved: resolutionDate(complaint, kp),
        remarks: complaint.landmark || complaint.incidentLocation || "—",
        barangayId: complaint.barangayId,
        barangayName: barangayName,
      } satisfies LogbookEntry;
    })
    .sort((a, b) => b.dateReceived.localeCompare(a.dateReceived) || a.referenceNumber.localeCompare(b.referenceNumber));
}
