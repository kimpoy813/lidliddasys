import type { Ordinance, OrdinancePenalty } from "./types";
import { barangays as referenceBarangays } from "./data";

/**
 * Reference ordinances.
 *
 * This is the editable starting set the municipal office works from. The
 * numbers, dates, and amounts follow the pattern Philippine municipalities
 * actually write in — a municipal cap under RA 7160 §447(a)(1)(iii), a barangay
 * cap under §391(a)(14) — but they are **reference copies**, not certified
 * texts. The ordinance number, the effectivity date, and the exact penalty are
 * facts only the Office of the Sangguniang Bayan can certify, so the directory
 * labels every entry as a reference copy and the admin screen is where the real
 * values get entered.
 *
 * Nothing here is generated at runtime: a violation that happened in 2025 needs
 * the penalty that applied in 2025, not the one someone edited in today.
 */

/**
 * Fine amounts are written in pesos in the source because that is how an
 * ordinance is read; they are stored as centavos so arithmetic on them is
 * integer arithmetic. `pesos(300)` is ₱300.00.
 */
const pesos = (amount: number) => Math.round(amount * 100);

export const ordinanceLegalBasis = {
  municipal:
    "RA 7160 §447(a)(1)(iii): the Sangguniang Bayan may impose a fine not exceeding ₱2,500 or imprisonment not exceeding six months, or both, at the discretion of the court.",
  barangay:
    "RA 7160 §391(a)(14): the Sangguniang Barangay may prescribe fines not exceeding ₱1,000 for violation of a barangay ordinance. A barangay ordinance cannot exceed that cap; a heavier penalty must be enacted by the Sangguniang Bayan.",
} as const;

/** The ceilings the form checks against, in centavos and days. */
export const ordinanceCaps = {
  municipal: { fineCentavos: pesos(2500), imprisonmentDays: 180 },
  barangay: { fineCentavos: pesos(1000), imprisonmentDays: 30 },
} as const;

const penalty = (
  offense: 1 | 2 | 3,
  fine: number | null,
  imprisonmentDays: number | null,
  communityServiceHours: number | null = null,
  additional?: string
): OrdinancePenalty => ({
  offense,
  fineCentavos: fine === null ? null : pesos(fine),
  imprisonmentDays,
  communityServiceHours,
  additional,
});

export const ordinances: Ordinance[] = [
  {
    id: "ord-m-2024-06",
    number: "Municipal Ordinance No. 2024-06",
    title:
      "Anti-Littering and Solid Waste Segregation Ordinance of the Municipality of Lidlidda",
    category: "Waste Management",
    enactingBody: "Sangguniang Bayan",
    barangayId: null,
    dateEnacted: "2024-03-18",
    effectivityDate: "2024-05-01",
    status: "In force",
    summary:
      "Requires every household and establishment to segregate biodegradable from non-biodegradable waste and to set it out only on the collection day for its purok. Throwing waste on roads, canals, rivers, and vacant lots is prohibited, as is burning waste within the barangay.",
    penalties: [
      penalty(1, 500, null, 8, "Written warning recorded by the barangay"),
      penalty(2, 1000, null, 16),
      penalty(3, 2500, 180, null, "Court action; waste collection may be withheld until settled"),
    ],
    legalBasis: ordinanceLegalBasis.municipal,
    enforcement:
      "Barangay tanods issue a citation on the spot and record it in the barangay blotter. The barangay secretary forwards repeated violations to the Municipal Environment and Natural Resources Office, which files the case with the Municipal Trial Court.",
    updatedAt: "2024-05-02",
  },
  {
    id: "ord-m-2023-11",
    number: "Municipal Ordinance No. 2023-11",
    title:
      "Regulating Noise and Public Disturbance within the Municipality of Lidlidda",
    category: "Noise and Nuisance",
    enactingBody: "Sangguniang Bayan",
    barangayId: null,
    dateEnacted: "2023-10-09",
    effectivityDate: "2023-11-15",
    status: "In force",
    summary:
      "Prohibits amplified sound from videoke, karaoke, and sound systems between 10:00 PM and 6:00 AM, and any excessive noise that disturbs a neighborhood at any hour. Permits are required for public gatherings that use amplified sound.",
    penalties: [
      penalty(1, 1000, null, 8, "Equipment switched off and a written warning issued"),
      penalty(2, 2000, null, 16, "Sound equipment may be impounded"),
      penalty(3, 2500, 90, null),
    ],
    legalBasis: ordinanceLegalBasis.municipal,
    enforcement:
      "The complaint is verified by the barangay tanod on duty, who records the time, the address, and the equipment involved. The Barangay Administrator issues a notice of violation; the Municipal Trial Court hears contested cases.",
    updatedAt: "2023-11-15",
  },
  {
    id: "ord-m-2025-02",
    number: "Municipal Ordinance No. 2025-02",
    title:
      "Animal Control and Responsible Pet Ownership Ordinance of the Municipality of Lidlidda",
    category: "Animal Control",
    enactingBody: "Sangguniang Bayan",
    barangayId: null,
    dateEnacted: "2025-01-20",
    effectivityDate: "2025-03-01",
    status: "In force",
    summary:
      "Requires dogs to be leashed in public and vaccinated against rabies each year. Prohibits allowing animals to roam freely, and holds the owner liable when a dog bites or chases a resident.",
    penalties: [
      penalty(1, 500, null, 4, "Owner attends a responsible-pet-ownership briefing"),
      penalty(2, 1500, null, 8, "Impounding of the animal until the fine is paid"),
      penalty(3, 2500, 180, null),
    ],
    legalBasis: ordinanceLegalBasis.municipal,
    enforcement:
      "The Municipal Agriculture Office and the barangay tanod catch stray animals and hold them for the reglementary period. Bite incidents are referred to the Rural Health Unit and to the police for filing.",
    updatedAt: "2025-03-01",
  },
  {
    id: "ord-m-2022-08",
    number: "Municipal Ordinance No. 2022-08",
    title:
      "Prohibiting the Discharge of Untreated Wastewater into Canals and Waterways",
    category: "Sanitation",
    enactingBody: "Sangguniang Bayan",
    barangayId: null,
    dateEnacted: "2022-07-12",
    effectivityDate: "2022-09-01",
    status: "In force",
    summary:
      "Prohibits discharging septic effluent, piggery waste, or kitchen wastewater into public canals, drainage lines, and the Lidlidda river system. Establishments must maintain grease traps and connect to approved septic systems.",
    penalties: [
      penalty(1, 1000, null, null, "Cease-and-desist order until the connection is corrected"),
      penalty(2, 2500, 180, null),
      penalty(3, 2500, 180, null, "Closure of the establishment after notice and hearing"),
    ],
    legalBasis: ordinanceLegalBasis.municipal,
    enforcement:
      "Inspected by the Municipal Health Office with the barangay sanitary inspector. The cease-and-desist order is issued by the Municipal Mayor on the office's recommendation.",
    updatedAt: "2024-01-10",
  },
  {
    id: "ord-b-pob-2024-03",
    number: "Barangay Ordinance No. 2024-03",
    title:
      "Barangay Poblacion Ordinance on Drains, Sidewalks, and Roadside Encroachment",
    category: "Road and Drainage",
    enactingBody: "Sangguniang Barangay",
    barangayId: "brgy-poblacion",
    dateEnacted: "2024-06-10",
    effectivityDate: "2024-07-22",
    status: "In force",
    summary:
      "Prohibits covering barangay drains with concrete, asphalt, or debris, and prohibits using the sidewalk for the permanent display of goods or for any structure that blocks pedestrian passage.",
    penalties: [
      penalty(1, 300, null, 4, "Seven days to clear the obstruction"),
      penalty(2, 600, null, 8),
      penalty(3, 1000, null, 16, "Barangay clears the obstruction at the owner's expense"),
    ],
    legalBasis: ordinanceLegalBasis.barangay,
    enforcement:
      "The barangay tanod issues the notice of violation; the Barangay Administrator records it and monitors the seven-day period. Clearing at the owner's expense requires a prior written demand.",
    updatedAt: "2024-07-22",
  },
  {
    id: "ord-b-sv-2024-01",
    number: "Barangay Ordinance No. 2024-01",
    title:
      "Barangay San Vicente Ordinance on Waste Collection and Segregation",
    category: "Waste Management",
    enactingBody: "Sangguniang Barangay",
    barangayId: "brgy-san-vicente",
    dateEnacted: "2024-02-05",
    effectivityDate: "2024-03-18",
    status: "In force",
    summary:
      "Sets the collection days for Barangay San Vicente as Tuesday and Friday, and requires waste to be placed in labelled containers at the frontage only. Stray animals and scattered waste at the covered court are addressed by the barangay's cleaning team.",
    penalties: [
      penalty(1, 200, null, 4),
      penalty(2, 500, null, 8),
      penalty(3, 1000, null, 16),
    ],
    legalBasis: ordinanceLegalBasis.barangay,
    enforcement:
      "Enforced by the barangay tanod and the barangay health worker during the collection rounds. A citation is recorded in the barangay's ordinance docket.",
    updatedAt: "2024-03-18",
  },
  {
    id: "ord-b-luq-2023-04",
    number: "Barangay Ordinance No. 2023-04",
    title:
      "Barangay Luquip Ordinance on Streetlight Maintenance and the Illegal Tapping of Power",
    category: "Street Lighting",
    enactingBody: "Sangguniang Barangay",
    barangayId: "brgy-luquip",
    dateEnacted: "2023-08-14",
    effectivityDate: "2023-09-25",
    status: "In force",
    summary:
      "Requires residents to report a broken streetlight within three days and prohibits tapping the barangay line for household supply. Each purok leader keeps a log of streetlights and their condition.",
    penalties: [
      penalty(1, 500, null, null, "Disconnection and a written warning"),
      penalty(2, 1000, null, null),
      penalty(3, 1000, null, null, "Referral to the electric cooperative for formal disconnection"),
    ],
    legalBasis: ordinanceLegalBasis.barangay,
    enforcement:
      "Reported by the purok leader to the barangay office; the illegal tapping cases are referred to the Ilocos Sur Electric Cooperative for investigation before any disconnection.",
    updatedAt: "2023-09-25",
  },
  {
    id: "ord-b-suy-2022-02",
    number: "Barangay Ordinance No. 2022-02",
    title:
      "Barangay Suysuyan Ordinance Prohibiting the Use of Nylon Mesh and Fine-Net Fishing in Barangay Waters",
    category: "Other",
    enactingBody: "Sangguniang Barangay",
    barangayId: "brgy-suysuyan",
    dateEnacted: "2022-11-08",
    effectivityDate: "2022-12-20",
    status: "Repealed",
    summary:
      "Prohibited mesh smaller than three centimeters in the rivers within Barangay Suysuyan. Repealed on 15 April 2024 and replaced by Municipal Ordinance No. 2024-09, which applies uniform limits to the whole municipality.",
    penalties: [
      penalty(1, 300, null, null, "Confiscation of the net, which is not returned"),
      penalty(2, 700, null, null, "Confiscation of the net"),
      penalty(3, 1000, null, null, "Confiscation of the net and referral to the Municipal Agriculture Office"),
    ],
    legalBasis: ordinanceLegalBasis.barangay,
    enforcement:
      "Enforced by the barangay tanod in coordination with the Bantay Ilog volunteers. Repealed; keep this record only to answer what applied before 15 April 2024.",
    updatedAt: "2024-04-15",
  },
  {
    id: "ord-b-ang-2025-01",
    number: "Barangay Ordinance No. 2025-01",
    title:
      "Barangay Angad Ordinance on the Curfew for Minors and Public Drinking",
    category: "Public Safety",
    enactingBody: "Sangguniang Barangay",
    barangayId: "brgy-angad",
    dateEnacted: "2025-02-17",
    effectivityDate: "2025-04-01",
    status: "Approved",
    summary:
      "Sets a curfew for minors from 10:00 PM to 5:00 AM and prohibits drinking alcohol in public places within the barangay. The sanggunian has passed it; a violation can only be cited from its effectivity date.",
    penalties: [
      penalty(1, 300, null, 8, "Minor released to a parent or guardian with a written reminder"),
      penalty(2, 700, null, 16),
      penalty(3, 1000, null, 24),
    ],
    legalBasis: ordinanceLegalBasis.barangay,
    enforcement:
      "The barangay tanod escorts the minor to the barangay hall and calls the parent or guardian. A curfew citation is not a criminal charge and cannot be used to detain a minor overnight.",
    updatedAt: "2025-02-17",
  },
];

/**
 * Ordinances that can be inserted into a fresh reference database.
 *
 * `ordinances` remains the complete historical reference archive, including
 * entries for barangays removed by the directory correction. Those entries are
 * not reassigned to another barangay: a legal record must keep the barangay
 * that actually enacted it. The fresh seed uses only entries whose barangay is
 * still in the canonical reference list. The offline directory and live archive
 * retain the complete reference set; stored rows are never deleted by this
 * filtering.
 */
export const currentOrdinances = ordinances.filter(
  (ordinance) =>
    !ordinance.barangayId ||
    referenceBarangays.some((barangay) => barangay.id === ordinance.barangayId)
);

/** Repealed records are still listed, but marked so nobody cites them. */
export function ordinanceAppliesToBarangay(
  ordinance: Ordinance,
  barangayId: string | null | undefined
): boolean {
  if (ordinance.enactingBody === "Sangguniang Bayan") return true;
  if (!barangayId) return false;
  return ordinance.barangayId === barangayId;
}

/** "₱1,500" or "—" when no fine is imposed. */
export function formatFine(centavos: number | null): string {
  if (centavos === null) return "No fine";
  return `₱${(centavos / 100).toLocaleString("en-PH", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

export const offenseLabels = {
  1: "First offense",
  2: "Second offense",
  3: "Third and subsequent offenses",
} as const;

/** "30 days" / "6 months" / "—". */
export function formatImprisonment(days: number | null): string {
  if (days === null || days === 0) return "—";
  if (days >= 30 && days % 30 === 0) {
    const months = days / 30;
    return months === 1 ? "1 month" : `${months} months`;
  }
  return days === 1 ? "1 day" : `${days} days`;
}

/** "16 hours" / "—". */
export function formatCommunityService(hours: number | null): string {
  if (hours === null || hours === 0) return "—";
  return hours === 1 ? "1 hour" : `${hours} hours`;
}

/**
 * Who an ordinance binds, in one line: "All barangays" for a municipal
 * ordinance, the barangay's name for a barangay ordinance.
 */
export function ordinanceScope(
  ordinance: Ordinance,
  barangayName: (id: string) => string
): string {
  return ordinance.enactingBody === "Sangguniang Bayan"
    ? "All barangays"
    : ordinance.barangayId
      ? `Barangay ${barangayName(ordinance.barangayId)}`
      : "Barangay not set";
}
