import { ordinanceCaps, ordinanceLegalBasis } from "./ordinances";
import type { Category, OrdinancePenalty, OrdinanceStatus } from "./types";

/**
 * Ordinance validation.
 *
 * Kept out of the route handler so it can be exercised directly by the test
 * harness: the cap check is the one rule in this feature that has legal
 * consequences, and it must be provable without a running server.
 */

const CATEGORIES: Category[] = [
  "Road and Drainage",
  "Waste Management",
  "Street Lighting",
  "Water Supply",
  "Public Safety",
  "Noise and Nuisance",
  "Sanitation",
  "Public Infrastructure",
  "Animal Control",
  "Other",
];

const STATUSES: OrdinanceStatus[] = ["Draft", "Approved", "In force", "Repealed"];

export interface OrdinancePayload {
  id?: string;
  number: string;
  title: string;
  category: Category;
  enactingBody: "Sangguniang Bayan" | "Sangguniang Barangay";
  barangayId?: string | null;
  dateEnacted: string;
  effectivityDate: string;
  status: OrdinanceStatus;
  summary: string;
  penalties: OrdinancePenalty[];
  enforcement: string;
  legalBasis?: string;
}

export interface ValidationResult {
  ok: boolean;
  error?: string;
  value?: OrdinancePayload;
}

/**
 * Everything a written ordinance must contain, checked before it is stored.
 *
 * The cap check is the important one: a barangay penalty above the §391(a)(14)
 * ceiling is void, and a system that stores it and then prints it on a citation
 * is worse than one that refuses it. The message states the cap rather than
 * just rejecting the number.
 */
export function validateOrdinanceInput(body: Partial<OrdinancePayload>): ValidationResult {
  const number = (body.number ?? "").trim();
  const title = (body.title ?? "").trim();
  const summary = (body.summary ?? "").trim();
  const enforcement = (body.enforcement ?? "").trim();
  const enactingBody = body.enactingBody;
  const category = body.category;
  const status = body.status;
  const dateEnacted = (body.dateEnacted ?? "").trim();
  const effectivityDate = (body.effectivityDate ?? "").trim();

  if (!number) return { ok: false, error: "An ordinance number is required." };
  if (!title) return { ok: false, error: "A title is required." };
  if (!summary) return { ok: false, error: "A plain-language summary is required." };
  if (!enforcement) {
    return { ok: false, error: "Describe how the ordinance is enforced." };
  }
  if (enactingBody !== "Sangguniang Bayan" && enactingBody !== "Sangguniang Barangay") {
    return { ok: false, error: "Choose who enacted the ordinance." };
  }
  if (!category || !CATEGORIES.includes(category)) {
    return { ok: false, error: "Choose a subject area." };
  }
  if (!status || !STATUSES.includes(status)) {
    return { ok: false, error: "Choose a status." };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateEnacted)) {
    return { ok: false, error: "Enter the date the ordinance was enacted." };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(effectivityDate)) {
    return { ok: false, error: "Enter the effectivity date." };
  }
  if (effectivityDate < dateEnacted) {
    return {
      ok: false,
      error: "The effectivity date cannot fall before the date of enactment.",
    };
  }

  const barangayId = body.barangayId ?? null;
  if (enactingBody === "Sangguniang Barangay" && !barangayId) {
    return {
      ok: false,
      error: "A barangay ordinance must name the barangay that enacted it.",
    };
  }
  if (enactingBody === "Sangguniang Bayan" && barangayId) {
    return {
      ok: false,
      error:
        "A municipal ordinance applies to every barangay; it is not attached to one.",
    };
  }

  const rawPenalties = Array.isArray(body.penalties) ? body.penalties : [];
  const seen = new Set<number>();
  const penalties: OrdinancePenalty[] = [];
  const cap =
    enactingBody === "Sangguniang Barangay"
      ? ordinanceCaps.barangay
      : ordinanceCaps.municipal;

  for (const entry of rawPenalties) {
    const offense = Number(entry.offense);
    if (![1, 2, 3].includes(offense)) {
      return { ok: false, error: "Offense levels are first, second, and third or later." };
    }
    if (seen.has(offense)) {
      return { ok: false, error: "Each offense level may appear only once." };
    }
    seen.add(offense);

    const fineCentavos =
      entry.fineCentavos === null || entry.fineCentavos === undefined
        ? null
        : Math.round(Number(entry.fineCentavos));
    const imprisonmentDays =
      entry.imprisonmentDays === null || entry.imprisonmentDays === undefined
        ? null
        : Math.round(Number(entry.imprisonmentDays));
    const communityServiceHours =
      entry.communityServiceHours === null || entry.communityServiceHours === undefined
        ? null
        : Math.round(Number(entry.communityServiceHours));

    for (const [label, value] of [
      ["fine", fineCentavos],
      ["imprisonment", imprisonmentDays],
      ["community service", communityServiceHours],
    ] as const) {
      if (value !== null && (!Number.isFinite(value) || value < 0)) {
        return { ok: false, error: `The ${label} for offense ${offense} is not a valid number.` };
      }
    }

    if (fineCentavos !== null && fineCentavos > cap.fineCentavos) {
      return {
        ok: false,
        error:
          enactingBody === "Sangguniang Barangay"
            ? "A barangay ordinance cannot impose a fine above ₱1,000 (RA 7160 §391(a)(14)). Enact higher penalties through the Sangguniang Bayan."
            : "A municipal ordinance cannot impose a fine above ₱2,500 (RA 7160 §447(a)(1)(iii)).",
      };
    }
    if (imprisonmentDays !== null && imprisonmentDays > cap.imprisonmentDays) {
      return {
        ok: false,
        error:
          enactingBody === "Sangguniang Barangay"
            ? "Imprisonment under a barangay ordinance may not exceed 30 days. Enact higher penalties through the Sangguniang Bayan."
            : "Imprisonment under a municipal ordinance may not exceed six months (180 days).",
      };
    }

    penalties.push({
      offense: offense as 1 | 2 | 3,
      fineCentavos,
      imprisonmentDays,
      communityServiceHours,
      additional: (entry.additional ?? "").trim() || undefined,
    });
  }

  if (!penalties.length) {
    return {
      ok: false,
      error:
        "Add at least one offense level. An ordinance with no penalty clause cannot be enforced.",
    };
  }

  penalties.sort((a, b) => a.offense - b.offense);

  return {
    ok: true,
    value: {
      id: body.id,
      number,
      title,
      category,
      enactingBody,
      barangayId,
      dateEnacted,
      effectivityDate,
      status,
      summary,
      penalties,
      enforcement,
      legalBasis: enactingBody === "Sangguniang Barangay"
        ? ordinanceLegalBasis.barangay
        : ordinanceLegalBasis.municipal,
    },
  };
}

