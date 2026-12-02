/* BaraAction domain model — three-role architecture */

export type Role = "super_admin" | "barangay_admin" | "resident";

export type ComplaintStatus =
  | "Submitted"
  | "Under Review"
  | "Assigned"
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
}

export interface Complaint {
  id: string;
  trackingNumber: string;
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