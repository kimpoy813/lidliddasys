/* BaraAction domain model: three-role architecture */

export type Role = "super_admin" | "barangay_admin" | "resident";

/**
 * The life cycle of a complaint. The order is the order they happen in, apart
 * from the three end states and `Reopened`.
 *
 * `Hearing Scheduled` is the meeting stage: the barangay has called both
 * parties to appear so the complaint can be settled in person. `Assigned` is
 * a legacy value kept to faithfully read existing complaints and timelines;
 * it cannot be selected for new status updates.
 */
/**
 * The complaint life cycle. Exactly four primary statuses, in the order they
 * happen: a record is received, reviewed, acted on, and closed out.
 *
 * Hearings are *not* statuses. A hearing is an event that happens while a
 * complaint is `In Progress`; making it a status forced every hearing-bound
 * complaint off the main four-stage path, which is why the previous model had
 * nine values. A complaint awaiting a hearing is still `In Progress` — it has a
 * hearing scheduled against it, which the tracking view shows separately.
 *
 * Values written by earlier releases (`Assigned`, `Hearing Scheduled`,
 * `Closed`, `Rejected`, `Reopened`) are still read so an existing database is
 * not corrupted, but they are never offered for a new update. `normalizeStatus`
 * maps each onto one of the four.
 */
export type ComplaintStatus = "Submitted" | "Under Review" | "In Progress" | "Resolved";

/**
 * How many notices one page of the feed shows.
 *
 * Shared by the server page, the API's default and the feed itself so the first
 * render, the first request and every later page agree on the same window.
 */
export const NOTIFICATION_PAGE_SIZE = 25;

/** The shipped statuses, in workflow order. The only values a form may offer. */
export const COMPLAINT_STATUSES: ComplaintStatus[] = [
  "Submitted",
  "Under Review",
  "In Progress",
  "Resolved",
];

/**
 * Statuses that earlier releases stored. Read-only: a database created before
 * this model still contains them, and a complaint must not vanish because its
 * status is no longer selectable.
 */
export type LegacyComplaintStatus =
  | "Assigned"
  | "Hearing Scheduled"
  | "Closed"
  | "Rejected"
  | "Reopened";

export type AnyComplaintStatus = ComplaintStatus | LegacyComplaintStatus;

/**
 * Maps any stored status onto the four-stage model.
 *
 * The legacy values are not noise to be dropped: each carried a real outcome.
 * `Rejected` and `Closed` both mean the case is finished, so they read as
 * `Resolved` in the four-stage bar, while the original wording survives in the
 * timeline entry that recorded it.
 */
export function normalizeStatus(status: string): ComplaintStatus {
  switch (status) {
    case "Under Review":
    case "Assigned":
      return "Under Review";
    case "In Progress":
    case "Hearing Scheduled":
    case "Reopened":
      return "In Progress";
    case "Resolved":
    case "Closed":
    case "Rejected":
      return "Resolved";
    default:
      return "Submitted";
  }
}

/** True when a stored status predates the four-stage model. */
export function isLegacyStatus(status: string): status is LegacyComplaintStatus {
  return !COMPLAINT_STATUSES.includes(status as ComplaintStatus);
}

export type Channel = "Online" | "Walk-in";

export type Category =
  | "Road and Drainage"
  | "Waste Management"
  | "Street Lighting"
  | "Water Supply"
  | "Public Safety"
  | "Noise and Nuisance"
  | "Sanitation"
  | "Public Infrastructure"
  | "Animal Control"
  | "Other";

export interface Barangay {
  id: string;
  name: string;
  district: string;
  captain: string;
  contact: string;
  address: string;
  active: boolean;
  population: number;
}

export interface Personnel {
  id: string;
  name: string;
  role: string;
  barangayId: string;
  contact: string;
  active: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  barangayId?: string;
  contact?: string;
  address?: string;
  createdAt: string;
  active: boolean;
  /**
   * When the account holder last asked the Municipal Office for a password
   * reset, in Manila time. Empty means no request is waiting. The request is
   * cleared when an administrator issues a reset link or dismisses it.
   */
  resetRequestedAt?: string;
  /** Optional note the account holder left for the office (a call-back number). */
  resetRequestNote?: string;
}

export interface TimelineEntry {
  id: string;
  date: string;
  /**
   * What was recorded at that moment, verbatim. This is where a legacy value
   * such as `Rejected` survives: the complaint's own status is normalised to
   * the four-stage model, but the history still says what was recorded.
   */
  status: AnyComplaintStatus;
  title: string;
  description: string;
  actor: string;
  actorRole: string;
  /** Optional linkage used to keep private hearing events out of public views. */
  hearingId?: string;
  /** Explicit staff-only marker; do not rely on free-text wording alone. */
  staffOnly?: boolean;
}

export interface ActionTaken {
  id: string;
  date: string;
  description: string;
  personnel: string;
  remarks?: string;
}

export interface Attachment {
  id: string;
  name: string;
  type: string;
  size: string;
  uploadedAt: string;
  available?: boolean;
}

/**
 * One person named in a complaint. Every field except the involvement role is
 * optional: the spec forbids requiring identification, and a witness is often
 * a description ("the man who sells fruit outside the market") rather than a
 * name.
 */
export interface PersonInvolved {
  id: string;
  name?: string;
  address?: string;
  involvement: "Person complained against" | "Witness" | "Other involved person";
  details?: string;
}

export interface Complaint {
  id: string;
  trackingNumber: string;
  previousTrackingNumber?: string;
  title: string;
  category: Category;
  status: ComplaintStatus;
  channel: Channel;
  dateFiled: string;
  updatedAt: string;
  barangayId: string;
  complainantName: string;
  complainantContact: string;
  complainantAddress: string;
  description: string;
  incidentDate: string;
  incidentLocation: string;
  landmark?: string;
  /**
   * The other people named in the complaint: the person complained about, and
   * any witnesses. Optional everywhere, because most infrastructure complaints
   * (a clogged canal, a broken lamp) involve nobody but the complainant, while
   * an investigation of a person needs to know who is being complained about.
   * A single free-text field rather than a list of people, because the office
   * records names as written on the blotter, not as structured identities.
   */
  personsInvolved?: string;
  /**
   * The answer to "does this complaint involve another person or group?".
   * `undefined` on records filed before the question existed.
   */
  involvesOthers?: "Yes" | "No" | "Unknown";
  /** The structured list, when the answer was Yes. */
  persons?: PersonInvolved[];
  /** Set when a hearing is called: the date, time, and place on the notice. */
  hearingAt?: string;
  hearingWhere?: string;
  assignedTo?: string;
  assignedPersonnelId?: string;
  priority: "Normal" | "Urgent";
  evidence: Attachment[];
  actions: ActionTaken[];
  timeline: TimelineEntry[];
  resolution?: string;
  resolutionDate?: string;
  rejectionReason?: string;
  isAnonymous: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  date: string;
  read: boolean;
  type: "status" | "assignment" | "system" | "feedback" | "hearing";
  complaintId?: string;
}

/* ------------------------------------------------------------------ */
/* Ordinances                                                          */
/* ------------------------------------------------------------------ */

/**
 * Who enacted the ordinance. A municipal ordinance is passed by the
 * Sangguniang Bayan and binds every barangay; a barangay ordinance is passed by
 * one Sangguniang Barangay and binds only that barangay.
 */
export type OrdinanceEnactingBody = "Sangguniang Bayan" | "Sangguniang Barangay";

/**
 * Approval state in the workflow the Local Government Code sets: passed by the
 * sanggunian, then posted and reviewed, then in force. `Repealed` records are
 * kept rather than deleted, because a repealed ordinance still explains what
 * applied on the date a violation happened.
 */
export type OrdinanceStatus = "Draft" | "Approved" | "In force" | "Repealed";

/**
 * One penal clause, as most ordinances are actually written: a different
 * consequence for the first, second, and later offenses.
 *
 * Amounts are stored in centavos (integers) so a fine is never a float and the
 * peso sign is applied at render time. `null` means that consequence is not
 * imposed at this level — most barangay ordinances, for example, impose no
 * imprisonment.
 */
export interface OrdinancePenalty {
  /** 1 = first offense, 2 = second, 3 = third and every later offense. */
  offense: 1 | 2 | 3;
  fineCentavos: number | null;
  /** Imprisonment in days, at the court's discretion. */
  imprisonmentDays: number | null;
  /** Community service in hours, when the ordinance offers it. */
  communityServiceHours: number | null;
  /** Anything that qualifies this level: suspension of a permit, restitution. */
  additional?: string;
}

export interface Ordinance {
  id: string;
  /** Ordinance number as printed in the record, e.g. "Municipal Ordinance No. 2024-06". */
  number: string;
  title: string;
  /** The subject it governs, in the same vocabulary the complaint form uses. */
  category: Category;
  enactingBody: OrdinanceEnactingBody;
  /**
   * The barangay that enacted a barangay ordinance. `null` for a municipal
   * ordinance, which applies to every barangay.
   */
  barangayId: string | null;
  dateEnacted: string;
  /** Last day of the required posting, or the date fixed in the ordinance. */
  effectivityDate: string;
  status: OrdinanceStatus;
  /** What the ordinance requires or prohibits, in plain language. */
  summary: string;
  penalties: OrdinancePenalty[];
  /** The cap on what the sanggunian may impose, and where it comes from. */
  legalBasis: string;
  /** What barangay personnel do when they see a violation. */
  enforcement: string;
  /** The municipal office keeps ordinances current; this is the last edit. */
  updatedAt: string;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  role: string;
  action: string;
  target: string;
  ipAddress: string;
  details: string;
}