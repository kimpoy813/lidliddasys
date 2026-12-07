/* BaraAction domain model: three-role architecture */

export type Role = "super_admin" | "barangay_admin" | "resident";

/**
 * The life cycle of a complaint. The order is the order they happen in, apart
 * from the three end states and `Reopened`.
 *
 * `Hearing Scheduled` is the meeting stage: the barangay has called both
 * parties to appear so the complaint can be settled in person. It sits after
 * assignment because the assigned personnel is who convenes the parties, and a
 * hearing that produces a settlement is what usually leads to `Resolved`.
 */
export type ComplaintStatus =
  | "Submitted"
  | "Under Review"
  | "Assigned"
  | "Hearing Scheduled"
  | "In Progress"
  | "Resolved"
  | "Closed"
  | "Rejected"
  | "Reopened";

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
}

export interface TimelineEntry {
  id: string;
  date: string;
  status: ComplaintStatus;
  title: string;
  description: string;
  actor: string;
  actorRole: string;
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
  type: "status" | "assignment" | "system" | "feedback";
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