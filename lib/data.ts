import { COMPLAINT_STATUSES } from "./types";
import type {
  AuditEntry,
  Barangay,
  Complaint,
  NotificationItem,
  Personnel,
  User,
} from "./types";

/* ------------------------------------------------------------------ */
/* Barangay reference fixture                                          */
/* ------------------------------------------------------------------ */
/* The IDs, names, and populations are the supplied reference roster. The
 * district groupings, captain names, phone numbers, and addresses are invented
 * demonstration details, not verified officials or official local districts. */
export const barangays: Barangay[] = [
  { id: "brgy-banucal", name: "Banucal", district: "Northern", captain: "Hon. Lira N. Dimaculangan", contact: "(077) 633-0113", address: "Barangay Hall, Banucal, Lidlidda", active: true, population: 705 },
  { id: "brgy-bequi-walin", name: "Bequi-Walin", district: "Northern", captain: "Hon. Tayo P. Mabunga", contact: "(077) 633-0114", address: "Barangay Hall, Bequi-Walin, Lidlidda", active: true, population: 591 },
  { id: "brgy-bugui", name: "Bugui", district: "Northern", captain: "Hon. Norma S. Domingo", contact: "(077) 633-0106", address: "Barangay Hall, Bugui, Lidlidda", active: true, population: 235 },
  { id: "brgy-calungbuyan", name: "Calungbuyan", district: "Northern", captain: "Hon. Delia R. Ramos", contact: "(077) 633-0104", address: "Barangay Hall, Calungbuyan, Lidlidda", active: true, population: 253 },
  { id: "brgy-carcarabasa", name: "Carcarabasa", district: "Eastern", captain: "Hon. Celeste A. Panganiban", contact: "(077) 633-0115", address: "Barangay Hall, Carcarabasa, Lidlidda", active: true, population: 413 },
  { id: "brgy-labut", name: "Labut", district: "Southern", captain: "Hon. Alfredo C. Yadao", contact: "(077) 633-0107", address: "Barangay Hall, Labut, Lidlidda", active: true, population: 303 },
  { id: "brgy-poblacion-norte", name: "Poblacion Norte", district: "Poblacion", captain: "Hon. Ferdinand T. SanJuan", contact: "(077) 633-0116", address: "Barangay Hall, Poblacion Norte, Lidlidda", active: true, population: 1004 },
  { id: "brgy-poblacion-sur", name: "Poblacion Sur", district: "Poblacion", captain: "Hon. Rosario M. Agtarap", contact: "(077) 633-0117", address: "Barangay Hall, Poblacion Sur, Lidlidda", active: true, population: 385 },
  { id: "brgy-san-vicente", name: "San Vicente", district: "Poblacion", captain: "Hon. Marites G. Agcaoili", contact: "(077) 633-0102", address: "Barangay Hall, San Vicente, Lidlidda", active: true, population: 458 },
  { id: "brgy-suysuyan", name: "Suysuyan", district: "Eastern", captain: "Hon. Manuel D. Baterina", contact: "(077) 633-0111", address: "Barangay Hall, Suysuyan, Lidlidda", active: true, population: 335 },
  { id: "brgy-tay-ac", name: "Tay-ac", district: "Southern", captain: "Hon. Gilberto R. Aggabao", contact: "(077) 633-0118", address: "Barangay Hall, Tay-ac, Lidlidda", active: true, population: 156 },
];

export function getBarangay(id: string): Barangay | undefined {
  return barangays.find((b) => b.id === id);
}

export function barangayName(id: string): string {
  return getBarangay(id)?.name ?? "Unassigned";
}

/* ------------------------------------------------------------------ */
/* Legacy fictional demonstration records                              */
/* ------------------------------------------------------------------ */
/* These arrays are retained only for targeted cleanup of the old sample
 * dataset and for bundled analytics. They are not seeded and are not genuine
 * records. Their old barangay IDs are intentionally preserved as historical
 * fixture identifiers; they are not current reference data and are never
 * used to reassign a live complaint or ordinance. */
export const personnel: Personnel[] = [
  { id: "per-001", name: "Engr. Danilo P. Ranchez", role: "Municipal Engineer (Detailed)", barangayId: "brgy-poblacion", contact: "0917-555-0101", active: true },
  { id: "per-002", name: "Gloria A. Bumanglag", role: "Barangay Health Worker", barangayId: "brgy-poblacion", contact: "0918-555-0102", active: true },
  { id: "per-003", name: "Ramon E. Tabios", role: "Barangay Tanod Coordinator", barangayId: "brgy-poblacion", contact: "0919-555-0103", active: true },
  { id: "per-004", name: "Nena S. Agustin", role: "Barangay Secretary", barangayId: "brgy-poblacion", contact: "0920-555-0104", active: true },
  { id: "per-005", name: "Pedro L. Baterina", role: "Utility and Maintenance Worker", barangayId: "brgy-san-vicente", contact: "0921-555-0105", active: true },
  { id: "per-006", name: "Ligaya M. Ramos", role: "Barangay Health Worker", barangayId: "brgy-san-vicente", contact: "0922-555-0106", active: true },
  { id: "per-007", name: "Domingo R. Coloma", role: "Barangay Tanod", barangayId: "brgy-santo-tomas", contact: "0923-555-0107", active: true },
  { id: "per-008", name: "Cresencia T. Bueno", role: "Barangay Secretary", barangayId: "brgy-santo-tomas", contact: "0924-555-0108", active: true },
  { id: "per-009", name: "Arturo G. Rifareal", role: "Maintenance Personnel", barangayId: "brgy-calungbuyan", contact: "0925-555-0109", active: true },
  { id: "per-010", name: "Milagros B. Yadao", role: "Barangay Health Worker", barangayId: "brgy-luquip", contact: "0926-555-0110", active: true },
];

export function getPersonnel(id?: string): Personnel | undefined {
  if (!id) return undefined;
  return personnel.find((p) => p.id === id);
}

/* ------------------------------------------------------------------ */
/* Users (three roles)                                                 */
/* ------------------------------------------------------------------ */
export const users: User[] = [
  { id: "usr-admin", name: "DILG Municipal Office", email: "admin@lidlidda.gov.ph", role: "super_admin", createdAt: "2025-01-15", active: true },
  { id: "usr-brgy-pob", name: "Nena S. Agustin", email: "poblacion@lidlidda.gov.ph", role: "barangay_admin", barangayId: "brgy-poblacion", contact: "0920-555-0104", createdAt: "2025-01-20", active: true },
  { id: "usr-brgy-sv", name: "Pedro L. Baterina", email: "sanvicente@lidlidda.gov.ph", role: "barangay_admin", barangayId: "brgy-san-vicente", contact: "0921-555-0105", createdAt: "2025-02-02", active: true },
  { id: "usr-res-001", name: "Juan Dela Cruz", email: "juan.delacruz@example.com", role: "resident", barangayId: "brgy-poblacion", contact: "0917-555-2001", address: "Purok 2, Poblacion, Lidlidda", createdAt: "2025-03-04", active: true },
  { id: "usr-res-002", name: "Maria Santos", email: "maria.santos@example.com", role: "resident", barangayId: "brgy-san-vicente", contact: "0918-555-2002", address: "Purok 4, San Vicente, Lidlidda", createdAt: "2025-03-11", active: true },
  { id: "usr-res-003", name: "Pedro Reyes", email: "pedro.reyes@example.com", role: "resident", barangayId: "brgy-luquip", contact: "0919-555-2003", address: "Purok 1, Luquip, Lidlidda", createdAt: "2025-04-02", active: true },
];

/* ------------------------------------------------------------------ */
/* Complaint records                                                   */
/* ------------------------------------------------------------------ */
function timeline(
  entries: Array<[string, Complaint["timeline"][number]["status"], string, string, string, string]>
): Complaint["timeline"] {
  return entries.map((e, i) => ({
    id: `tl-${i + 1}`,
    date: e[0],
    status: e[1],
    title: e[2],
    description: e[3],
    actor: e[4],
    actorRole: e[5],
  }));
}

export const complaints: Complaint[] = [
  {
    id: "cmp-001",
    trackingNumber: "BA-2026-0001",
    title: "Clogged drainage canal along Poblacion National Road",
    category: "Road and Drainage",
    status: "In Progress",
    channel: "Online",
    dateFiled: "2026-03-02",
    updatedAt: "2026-03-09",
    barangayId: "brgy-poblacion",
    complainantName: "Juan Dela Cruz",
    complainantContact: "0917-555-2001",
    complainantAddress: "Purok 2, Poblacion, Lidlidda",
    description:
      "The drainage canal along the national road in front of the public market has been clogged with soil and plastic waste. During heavy rain, water overflows onto the road and enters nearby houses. The blockage has been present for about three weeks and is getting worse.",
    incidentDate: "2026-02-27",
    incidentLocation: "Poblacion National Road, near Lidlidda Public Market",
    landmark: "In front of the public market gate",
    assignedTo: "Engr. Danilo P. Ranchez",
    assignedPersonnelId: "per-001",
    priority: "Urgent",
    evidence: [
      { id: "ev-001", name: "drainage-overflow.jpg", type: "image/jpeg", size: "1.2 MB", uploadedAt: "2026-03-02" },
      { id: "ev-002", name: "canal-blockage.jpg", type: "image/jpeg", size: "980 KB", uploadedAt: "2026-03-02" },
    ],
    actions: [
      { id: "act-001", date: "2026-03-05", description: "Conducted ocular inspection of the drainage canal and documented the extent of blockage.", personnel: "Engr. Danilo P. Ranchez", remarks: "Approximately 18 meters of canal affected." },
      { id: "act-002", date: "2026-03-09", description: "Coordinated with barangay utility workers for manual clearing. Scheduled declogging on March 12.", personnel: "Nena S. Agustin" },
    ],
    timeline: timeline([
      ["2026-03-02 09:14", "Submitted", "Complaint submitted online", "Complaint received through the BaraAction resident portal.", "Juan Dela Cruz", "Resident"],
      ["2026-03-03 08:40", "Under Review", "Reviewed by Barangay Administrator", "Complaint validated and categorized as Road and Drainage.", "Nena S. Agustin", "Barangay Administrator"],
      ["2026-03-04 14:05", "Assigned", "Assigned to municipal engineer", "Assigned to Engr. Danilo P. Ranchez for site assessment.", "Nena S. Agustin", "Barangay Administrator"],
      ["2026-03-05 10:22", "In Progress", "Site inspection conducted", "Ocular inspection completed. Declogging scheduled.", "Engr. Danilo P. Ranchez", "Personnel"],
    ]),
    isAnonymous: false,
  },
  {
    id: "cmp-002",
    trackingNumber: "BA-2026-0002",
    title: "Uncollected garbage near San Vicente covered court",
    category: "Waste Management",
    status: "Resolved",
    channel: "Walk-in",
    dateFiled: "2026-02-24",
    updatedAt: "2026-03-03",
    barangayId: "brgy-san-vicente",
    complainantName: "Maria Santos",
    complainantContact: "0918-555-2002",
    complainantAddress: "Purok 4, San Vicente, Lidlidda",
    description:
      "Garbage has not been collected in our area for two collection schedules. Piled waste near the covered court is producing odor and attracting stray animals.",
    incidentDate: "2026-02-22",
    incidentLocation: "San Vicente Covered Court vicinity",
    landmark: "Beside the covered court gate",
    assignedTo: "Pedro L. Baterina",
    assignedPersonnelId: "per-005",
    priority: "Normal",
    evidence: [
      { id: "ev-003", name: "garbage-pile.jpg", type: "image/jpeg", size: "1.5 MB", uploadedAt: "2026-02-24" },
    ],
    actions: [
      { id: "act-003", date: "2026-02-25", description: "Coordinated with the municipal waste collection team for a special pickup.", personnel: "Pedro L. Baterina" },
      { id: "act-004", date: "2026-02-27", description: "Special collection completed. Area cleaned and disinfected.", personnel: "Pedro L. Baterina", remarks: "Regular schedule resumed." },
    ],
    resolution: "Waste collected and the area sanitized. Collection schedule restored in coordination with the Municipal Environment and Natural Resources Office.",
    resolutionDate: "2026-03-03",
    timeline: timeline([
      ["2026-02-24 10:02", "Submitted", "Walk-in complaint recorded", "Complaint recorded at the barangay hall by the Barangay Administrator.", "Pedro L. Baterina", "Barangay Administrator"],
      ["2026-02-24 15:30", "Assigned", "Assigned for verification", "Assigned to utility personnel for coordination.", "Pedro L. Baterina", "Barangay Administrator"],
      ["2026-02-25 09:10", "In Progress", "Collection coordinated", "Special pickup scheduled with the municipal collection team.", "Pedro L. Baterina", "Personnel"],
      ["2026-03-03 16:45", "Resolved", "Complaint resolved", "Garbage collected and regular schedule restored.", "Pedro L. Baterina", "Barangay Administrator"],
    ]),
    isAnonymous: false,
  },
  {
    id: "cmp-003",
    trackingNumber: "BA-2026-0003",
    title: "Non-functional streetlight at Luquip junction",
    category: "Street Lighting",
    status: "Under Review",
    channel: "Online",
    dateFiled: "2026-03-05",
    updatedAt: "2026-03-06",
    barangayId: "brgy-luquip",
    complainantName: "Pedro Reyes",
    complainantContact: "0919-555-2003",
    complainantAddress: "Purok 1, Luquip, Lidlidda",
    description:
      "The streetlight at the junction going to the elementary school has not been working for two weeks. The area is very dark at night and residents are concerned about safety.",
    incidentDate: "2026-03-01",
    incidentLocation: "Luquip junction near Luquip Elementary School",
    landmark: "Across the barangay chapel",
    assignedTo: "Milagros B. Yadao",
    assignedPersonnelId: "per-010",
    priority: "Normal",
    evidence: [
      { id: "ev-004", name: "streetlight-night.jpg", type: "image/jpeg", size: "820 KB", uploadedAt: "2026-03-05" },
    ],
    actions: [],
    timeline: timeline([
      ["2026-03-05 19:21", "Submitted", "Complaint submitted online", "Complaint received through the BaraAction resident portal.", "Pedro Reyes", "Resident"],
      ["2026-03-06 08:15", "Under Review", "Reviewed by Barangay Administrator", "Complaint details verified through phone call to complainant.", "Rosalinda M. Tagorda", "Barangay Administrator"],
      ["2026-03-06 11:00", "Assigned", "Assigned for assessment", "Assigned to barangay health worker to coordinate with electric cooperative.", "Rosalinda M. Tagorda", "Barangay Administrator"],
    ]),
    isAnonymous: false,
  },
  {
    id: "cmp-004",
    trackingNumber: "BA-2026-0004",
    title: "Stray dogs roaming near Santo Tomas daycare center",
    category: "Animal Control",
    status: "Submitted",
    channel: "Online",
    dateFiled: "2026-03-10",
    updatedAt: "2026-03-10",
    barangayId: "brgy-santo-tomas",
    complainantName: "Anonymous Resident",
    complainantContact: "Not provided",
    complainantAddress: "Santo Tomas, Lidlidda",
    description:
      "A group of stray dogs has been staying near the daycare center. Children are afraid to pass by. We request assistance in addressing this concern.",
    incidentDate: "2026-03-09",
    incidentLocation: "Santo Tomas Daycare Center perimeter",
    assignedTo: undefined,
    priority: "Normal",
    evidence: [],
    actions: [],
    timeline: timeline([
      ["2026-03-10 07:48", "Submitted", "Complaint submitted online", "Complaint received through the BaraAction resident portal.", "Anonymous Resident", "Resident"],
    ]),
    isAnonymous: true,
  },
  {
    id: "cmp-005",
    trackingNumber: "BA-2026-0005",
    title: "Damaged road section with potholes in Calungbuyan",
    category: "Public Infrastructure",
    status: "Under Review",
    channel: "Walk-in",
    dateFiled: "2026-03-08",
    updatedAt: "2026-03-09",
    barangayId: "brgy-calungbuyan",
    complainantName: "Roberto Agcaoili",
    complainantContact: "0922-555-3001",
    complainantAddress: "Purok 3, Calungbuyan, Lidlidda",
    description:
      "Several large potholes have formed along the barangay road going to the rice fields. Tricycles and motorcycles have difficulty passing, especially during rainy days.",
    incidentDate: "2026-03-06",
    incidentLocation: "Calungbuyan farm-to-market road, Purok 3 section",
    assignedTo: undefined,
    priority: "Urgent",
    evidence: [
      { id: "ev-005", name: "road-potholes.jpg", type: "image/jpeg", size: "2.1 MB", uploadedAt: "2026-03-08" },
      { id: "ev-006", name: "road-section.jpg", type: "image/jpeg", size: "1.7 MB", uploadedAt: "2026-03-08" },
    ],
    actions: [],
    timeline: timeline([
      ["2026-03-08 13:30", "Submitted", "Walk-in complaint recorded", "Complaint recorded at the barangay hall.", "Delia R. Ramos", "Barangay Administrator"],
      ["2026-03-09 09:00", "Under Review", "Under initial assessment", "Forwarded to the Municipal Engineering Office for evaluation.", "Delia R. Ramos", "Barangay Administrator"],
    ]),
    isAnonymous: false,
  },
  {
    id: "cmp-006",
    trackingNumber: "BA-2026-0006",
    title: "Low water pressure in parts of Suysuyan",
    category: "Water Supply",
    status: "In Progress",
    channel: "Online",
    dateFiled: "2026-02-15",
    updatedAt: "2026-03-07",
    barangayId: "brgy-suysuyan",
    complainantName: "Elena Baterina",
    complainantContact: "0923-555-3002",
    complainantAddress: "Purok 5, Suysuyan, Lidlidda",
    description:
      "Water pressure in our purok has been very low for weeks. Water only reaches the elevated areas late at night. The issue was previously reported and marked resolved but the problem continues.",
    incidentDate: "2026-02-12",
    incidentLocation: "Purok 5, Suysuyan, Lidlidda",
    assignedTo: "Manuel D. Baterina",
    assignedPersonnelId: "per-010",
    priority: "Normal",
    evidence: [],
    actions: [
      { id: "act-005", date: "2026-02-18", description: "Inspected the communal water line and reported findings to the waterworks association.", personnel: "Manuel D. Baterina" },
      { id: "act-006", date: "2026-02-20", description: "Water rationing schedule implemented while line pressure issue is evaluated.", personnel: "Manuel D. Baterina" },
    ],
    resolution: "Initial line adjustment completed. Water pressure monitored for one week.",
    resolutionDate: "2026-02-26",
    timeline: timeline([
      ["2026-02-15 08:05", "Submitted", "Complaint submitted online", "Complaint received through the BaraAction resident portal.", "Elena Baterina", "Resident"],
      ["2026-02-16 10:00", "Assigned", "Assigned to barangay personnel", "Assigned for coordination with the waterworks association.", "Manuel D. Baterina", "Barangay Administrator"],
      ["2026-02-18 14:20", "In Progress", "Line inspection conducted", "Findings reported to the waterworks association.", "Manuel D. Baterina", "Personnel"],
      ["2026-02-26 17:00", "Resolved", "Marked as resolved", "Line adjustment completed and pressure monitored.", "Manuel D. Baterina", "Barangay Administrator"],
      ["2026-03-07 07:30", "Reopened", "Complaint reopened by resident", "Resident reported that low pressure persists in Purok 5.", "Elena Baterina", "Resident"],
    ]),
    isAnonymous: false,
  },
  {
    id: "cmp-007",
    trackingNumber: "BA-2026-0007",
    title: "Noise disturbance from videoke beyond permitted hours",
    category: "Noise and Nuisance",
    status: "Resolved",
    channel: "Walk-in",
    dateFiled: "2026-02-10",
    updatedAt: "2026-02-18",
    barangayId: "brgy-poblacion",
    complainantName: "Carlos Molina",
    complainantContact: "0924-555-3003",
    complainantAddress: "Purok 1, Poblacion, Lidlidda",
    description:
      "A neighbor operates a videoke machine past midnight on weekdays, disturbing rest and study of nearby households.",
    incidentDate: "2026-02-08",
    incidentLocation: "Purok 1, Poblacion, Lidlidda",
    landmark: "Near the barangay reading center",
    assignedTo: "Ramon E. Tabios",
    assignedPersonnelId: "per-003",
    priority: "Normal",
    evidence: [],
    actions: [
      { id: "act-007", date: "2026-02-11", description: "Barangay tanod conducted a visit and reminded the household of the noise ordinance.", personnel: "Ramon E. Tabios" },
      { id: "act-008", date: "2026-02-14", description: "Follow-up visit confirmed compliance with permitted hours.", personnel: "Ramon E. Tabios" },
    ],
    resolution: "Household complied after barangay reminder. No further disturbance reported.",
    resolutionDate: "2026-02-18",
    timeline: timeline([
      ["2026-02-10 16:40", "Submitted", "Walk-in complaint recorded", "Complaint recorded at the barangay hall.", "Nena S. Agustin", "Barangay Administrator"],
      ["2026-02-10 17:05", "Assigned", "Assigned to tanod coordinator", "Assigned for community visit.", "Nena S. Agustin", "Barangay Administrator"],
      ["2026-02-11 20:15", "In Progress", "Reminder issued", "Household reminded of the noise ordinance.", "Ramon E. Tabios", "Personnel"],
      ["2026-02-18 10:00", "Closed", "Complaint closed", "Compliance confirmed after follow-up.", "Nena S. Agustin", "Barangay Administrator"],
    ]),
    isAnonymous: false,
  },
  {
    id: "cmp-008",
    trackingNumber: "BA-2026-0008",
    title: "Unsanitary stagnant water near Carasi waiting shed",
    category: "Sanitation",
    status: "Submitted",
    channel: "Online",
    dateFiled: "2026-03-11",
    updatedAt: "2026-03-11",
    barangayId: "brgy-carasi",
    complainantName: "Luisa Coloma",
    complainantContact: "0925-555-3004",
    complainantAddress: "Purok 2, Carasi, Lidlidda",
    description:
      "Stagnant water has accumulated behind the waiting shed. It is becoming a breeding ground for mosquitoes and has a foul smell.",
    incidentDate: "2026-03-10",
    incidentLocation: "Carasi waiting shed, Purok 2",
    priority: "Normal",
    evidence: [
      { id: "ev-007", name: "stagnant-water.jpg", type: "image/jpeg", size: "1.1 MB", uploadedAt: "2026-03-11" },
    ],
    actions: [],
    timeline: timeline([
      ["2026-03-11 06:55", "Submitted", "Complaint submitted online", "Complaint received through the BaraAction resident portal.", "Luisa Coloma", "Resident"],
    ]),
    isAnonymous: false,
  },
  {
    id: "cmp-009",
    trackingNumber: "BA-2026-0009",
    title: "Request for streetlight repair in Namatting proper",
    category: "Street Lighting",
    status: "Resolved",
    channel: "Walk-in",
    dateFiled: "2026-02-20",
    updatedAt: "2026-03-01",
    barangayId: "brgy-namatting",
    complainantName: "Antonio Balbin",
    complainantContact: "0926-555-3005",
    complainantAddress: "Purok 1, Namatting, Lidlidda",
    description:
      "Two streetlights along the barangay road have been flickering and one is now completely out. Request repair for the safety of residents walking at night.",
    incidentDate: "2026-02-18",
    incidentLocation: "Namatting proper, along barangay road",
    assignedTo: "Corazon L. Balbin",
    priority: "Normal",
    evidence: [],
    actions: [
      { id: "act-009", date: "2026-02-22", description: "Submitted request to the electric cooperative for bulb replacement.", personnel: "Corazon L. Balbin" },
      { id: "act-010", date: "2026-02-28", description: "Electric cooperative replaced both bulbs and checked wiring.", personnel: "Corazon L. Balbin", remarks: "Both streetlights operational." },
    ],
    resolution: "Both streetlights repaired by the electric cooperative. Verified operational on February 28.",
    resolutionDate: "2026-03-01",
    timeline: timeline([
      ["2026-02-20 09:12", "Submitted", "Walk-in complaint recorded", "Complaint recorded at the barangay hall.", "Corazon L. Balbin", "Barangay Administrator"],
      ["2026-02-21 08:30", "Assigned", "Coordination assigned", "Assigned for coordination with the electric cooperative.", "Corazon L. Balbin", "Barangay Administrator"],
      ["2026-02-28 15:00", "In Progress", "Repair completed on site", "Bulbs replaced and wiring checked.", "Corazon L. Balbin", "Personnel"],
      ["2026-03-01 09:30", "Resolved", "Complaint resolved", "Streetlights verified operational.", "Corazon L. Balbin", "Barangay Administrator"],
    ]),
    isAnonymous: false,
  },
  {
    id: "cmp-010",
    trackingNumber: "BA-2026-0010",
    title: "Illegal dumping along Angad creek",
    category: "Waste Management",
    status: "Resolved",
    channel: "Online",
    dateFiled: "2026-03-01",
    updatedAt: "2026-03-02",
    barangayId: "brgy-angad",
    complainantName: "Anonymous Resident",
    complainantContact: "Not provided",
    complainantAddress: "Angad, Lidlidda",
    description:
      "Someone has been dumping construction debris near the creek. It may block water flow during the rainy season.",
    incidentDate: "2026-02-28",
    incidentLocation: "Angad creek, near the hanging bridge",
    priority: "Normal",
    evidence: [],
    actions: [],
    rejectionReason: "The reported location falls outside the territorial jurisdiction of Barangay Angad. Referred to the Municipal Environment and Natural Resources Office for appropriate action.",
    timeline: timeline([
      ["2026-03-01 11:20", "Submitted", "Complaint submitted online", "Complaint received through the BaraAction resident portal.", "Anonymous Resident", "Resident"],
      ["2026-03-02 08:45", "Under Review", "Jurisdiction review", "Location verified against barangay boundary records.", "Teresita V. Rifareal", "Barangay Administrator"],
      ["2026-03-02 15:10", "Rejected", "Outside barangay jurisdiction", "Referred to the Municipal Environment and Natural Resources Office.", "Teresita V. Rifareal", "Barangay Administrator"],
    ]),
    isAnonymous: true,
  },
  {
    id: "cmp-011",
    trackingNumber: "BA-2026-0011",
    title: "Broken waiting shed roof in Bugui",
    category: "Public Infrastructure",
    status: "Under Review",
    channel: "Online",
    dateFiled: "2026-03-04",
    updatedAt: "2026-03-06",
    barangayId: "brgy-bugui",
    complainantName: "Maricel Domingo",
    complainantContact: "0927-555-3006",
    complainantAddress: "Purok 2, Bugui, Lidlidda",
    description:
      "The roof of the waiting shed near the barangay hall was damaged by strong winds. Sheets are loose and may fall on commuters.",
    incidentDate: "2026-03-03",
    incidentLocation: "Bugui waiting shed near the barangay hall",
    assignedTo: "Norma S. Domingo",
    priority: "Urgent",
    evidence: [
      { id: "ev-008", name: "waiting-shed.jpg", type: "image/jpeg", size: "1.3 MB", uploadedAt: "2026-03-04" },
    ],
    actions: [],
    timeline: timeline([
      ["2026-03-04 14:02", "Submitted", "Complaint submitted online", "Complaint received through the BaraAction resident portal.", "Maricel Domingo", "Resident"],
      ["2026-03-05 08:20", "Under Review", "Validated by Barangay Administrator", "Verified through site visit.", "Norma S. Domingo", "Barangay Administrator"],
      ["2026-03-06 10:40", "Assigned", "Assigned for repair assessment", "Assigned for materials estimate and temporary safety measures.", "Norma S. Domingo", "Barangay Administrator"],
    ]),
    isAnonymous: false,
  },
  {
    id: "cmp-012",
    trackingNumber: "BA-2026-0012",
    title: "Overflowing septic concern at Labut multi-purpose hall",
    category: "Sanitation",
    status: "In Progress",
    channel: "Walk-in",
    dateFiled: "2026-03-03",
    updatedAt: "2026-03-08",
    barangayId: "brgy-labut",
    complainantName: "Fernando Yadao",
    complainantContact: "0928-555-3007",
    complainantAddress: "Purok 1, Labut, Lidlidda",
    description:
      "The septic tank of the multi-purpose hall appears to be full. Wastewater is surfacing near the side of the building during gatherings.",
    incidentDate: "2026-03-02",
    incidentLocation: "Labut Multi-Purpose Hall",
    assignedTo: "Alfredo C. Yadao",
    priority: "Normal",
    evidence: [
      { id: "ev-009", name: "septic-area.jpg", type: "image/jpeg", size: "940 KB", uploadedAt: "2026-03-03" },
    ],
    actions: [
      { id: "act-011", date: "2026-03-05", description: "Coordinated with a private desludging service provider for inspection.", personnel: "Alfredo C. Yadao" },
      { id: "act-012", date: "2026-03-08", description: "Desludging scheduled. Temporary closure of the side area implemented.", personnel: "Alfredo C. Yadao", remarks: "Safety notice posted." },
    ],
    timeline: timeline([
      ["2026-03-03 10:15", "Submitted", "Walk-in complaint recorded", "Complaint recorded at the barangay hall.", "Alfredo C. Yadao", "Barangay Administrator"],
      ["2026-03-04 09:00", "Assigned", "Assigned for coordination", "Assigned to arrange inspection and desludging.", "Alfredo C. Yadao", "Barangay Administrator"],
      ["2026-03-05 13:30", "In Progress", "Service provider coordinated", "Desludging scheduled and safety measures applied.", "Alfredo C. Yadao", "Personnel"],
    ]),
    isAnonymous: false,
  },
];

/* ------------------------------------------------------------------ */
/* Notifications                                                       */
/* ------------------------------------------------------------------ */
export const notifications: NotificationItem[] = [
  { id: "ntf-001", title: "Complaint status updated", message: "BA-2026-0001 is now In Progress. Declogging has been scheduled.", date: "2026-03-09 10:22", read: false, type: "status", complaintId: "cmp-001" },
  { id: "ntf-002", title: "New complaint assigned", message: "BA-2026-0003 has been assigned to Milagros B. Yadao.", date: "2026-03-06 11:00", read: false, type: "assignment", complaintId: "cmp-003" },
  { id: "ntf-003", title: "Complaint resolved", message: "BA-2026-0002 has been marked as Resolved. Please confirm the resolution.", date: "2026-03-03 16:45", read: true, type: "feedback", complaintId: "cmp-002" },
  { id: "ntf-004", title: "System advisory", message: "Scheduled system maintenance on March 15, 2026, 1:00–3:00 AM.", date: "2026-03-08 08:00", read: true, type: "system" },
  { id: "ntf-005", title: "New complaint submitted", message: "BA-2026-0012 was recorded as a walk-in complaint in Barangay Labut.", date: "2026-03-03 10:15", read: false, type: "status", complaintId: "cmp-012" },
];

/* ------------------------------------------------------------------ */
/* Audit trail                                                         */
/* ------------------------------------------------------------------ */
export const auditTrail: AuditEntry[] = [
  { id: "aud-001", timestamp: "2026-03-11 08:02:11", actor: "Nena S. Agustin", role: "Barangay Administrator", action: "Sign in", target: "Poblacion workspace", ipAddress: "192.168.10.24", details: "Successful authentication" },
  { id: "aud-002", timestamp: "2026-03-11 07:55:40", actor: "Luisa Coloma", role: "Resident", action: "File complaint", target: "BA-2026-0008", ipAddress: "203.177.45.12", details: "Online complaint submitted under Sanitation" },
  { id: "aud-003", timestamp: "2026-03-10 16:31:09", actor: "DILG Municipal Office", role: "Super Administrator", action: "Export report", target: "Municipal Complaint Summary: February 2026", ipAddress: "192.168.10.10", details: "PDF report generated" },
  { id: "aud-004", timestamp: "2026-03-10 14:12:55", actor: "Rosalinda M. Tagorda", role: "Barangay Administrator", action: "Update status", target: "BA-2026-0003", ipAddress: "192.168.10.31", details: "Status changed from Under Review to Assigned" },
  { id: "aud-005", timestamp: "2026-03-09 10:22:31", actor: "Engr. Danilo P. Ranchez", role: "Personnel", action: "Add action", target: "BA-2026-0001", ipAddress: "192.168.10.42", details: "Documented declogging schedule" },
  { id: "aud-006", timestamp: "2026-03-08 09:04:17", actor: "Delia R. Ramos", role: "Barangay Administrator", action: "Record walk-in complaint", target: "BA-2026-0005", ipAddress: "192.168.10.35", details: "Walk-in complaint recorded under Public Infrastructure" },
  { id: "aud-007", timestamp: "2026-03-07 07:30:02", actor: "Elena Baterina", role: "Resident", action: "Reopen complaint", target: "BA-2026-0006", ipAddress: "203.177.45.88", details: "Resident reopened a resolved complaint" },
  { id: "aud-008", timestamp: "2026-03-06 11:00:44", actor: "Rosalinda M. Tagorda", role: "Barangay Administrator", action: "Assign personnel", target: "BA-2026-0003", ipAddress: "192.168.10.31", details: "Assigned to Milagros B. Yadao" },
  { id: "aud-009", timestamp: "2026-03-05 08:15:20", actor: "Nena S. Agustin", role: "Barangay Administrator", action: "Review complaint", target: "BA-2026-0004", ipAddress: "192.168.10.24", details: "Complaint validated and queued for assignment" },
  { id: "aud-010", timestamp: "2026-03-03 16:45:10", actor: "Pedro L. Baterina", role: "Barangay Administrator", action: "Resolve complaint", target: "BA-2026-0002", ipAddress: "192.168.10.28", details: "Resolution documented and complainant notified" },
];

/* ------------------------------------------------------------------ */
/* Derived analytics (descriptive only, from actual records)          */
/* ------------------------------------------------------------------ */
export const statusOrder: Complaint["status"][] = [...COMPLAINT_STATUSES];

export function countByStatus(list: Complaint[] = complaints) {
  return statusOrder.map((status) => ({
    status,
    count: list.filter((c) => c.status === status).length,
  }));
}

export function countByCategory(list: Complaint[] = complaints) {
  const map = new Map<string, number>();
  list.forEach((c) => map.set(c.category, (map.get(c.category) ?? 0) + 1));
  return Array.from(map.entries())
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count);
}

export function countByBarangay(list: Complaint[] = complaints) {
  return barangays.map((b) => {
    const rows = list.filter((c) => c.barangayId === b.id);
    return {
      barangay: b.name,
      total: rows.length,
      pending: rows.filter((c) => ["Submitted", "Under Review"].includes(c.status)).length,
      inProgress: rows.filter((c) => c.status === "In Progress").length,
      resolved: rows.filter((c) => c.status === "Resolved").length,
      // The four-stage model has no separate "closed" state, so nothing is
      // double-counted: resolved is resolved.
      closed: 0,
      latest: rows.map((r) => r.updatedAt).sort().reverse()[0] ?? "Not set",
    };
  });
}

export const monthlyFrequency = [
  { month: "Oct 2025", online: 4, walkIn: 3 },
  { month: "Nov 2025", online: 6, walkIn: 4 },
  { month: "Dec 2025", online: 5, walkIn: 5 },
  { month: "Jan 2026", online: 8, walkIn: 4 },
  { month: "Feb 2026", online: 9, walkIn: 6 },
  { month: "Mar 2026", online: 7, walkIn: 4 },
];