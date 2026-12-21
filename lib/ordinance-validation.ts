import { ordinanceCaps, ordinanceLegalBasis } from "./ordinances";
import { isValidDateOnly } from "./manila-date";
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
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Send the ordinance details as one entry." };
  }
  // Text arrives as text or not at all: a number where a title belongs must
  // be refused, not trimmed into shape or stored as "[object Object]".
  const field = (
    value: unknown,
    label: string,
    maxLength: number
  ): { value: string } | { error: string } => {
    if (value === undefined) return { value: "" };
    if (typeof value !== "string") return { error: `${label} must be text.` };
    const trimmed = value.trim();
    return trimmed.length > maxLength
      ? { error: `${label} cannot exceed ${maxLength} characters.` }
      : { value: trimmed };
  };
  const numberF = field(body.number, "Ordinance number", 120);
  if ("error" in numberF) return { ok: false, error: numberF.error };
  const titleF = field(body.title, "Title", 300);
  if ("error" in titleF) return { ok: false, error: titleF.error };
  const summaryF = field(body.summary, "Summary", 5000);
  if ("error" in summaryF) return { ok: false, error: summaryF.error };
  const enforcementF = field(body.enforcement, "Enforcement", 5000);
  if ("error" in enforcementF) return { ok: false, error: enforcementF.error };
  const dateEnactedF = field(body.dateEnacted, "Date enacted", 20);
  if ("error" in dateEnactedF) return { ok: false, error: dateEnactedF.error };
  const effectivityF = field(body.effectivityDate, "Effectivity date", 20);
  if ("error" in effectivityF) return { ok: false, error: effectivityF.error };
  const number = numberF.value;
  const title = titleF.value;
  const summary = summaryF.value;
  const enforcement = enforcementF.value;
  const enactingBody = body.enactingBody;
  const category = body.category;
  const status = body.status;
  const dateEnacted = dateEnactedF.value;
  const effectivityDate = effectivityF.value;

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
  // Real calendar days only: 2026-02-30 matches the shape but would fail in
  // the DATE column (or worse, roll over) after the form was filled in.
  if (!isValidDateOnly(dateEnacted)) {
    return { ok: false, error: "Enter the date the ordinance was enacted." };
  }
  if (!isValidDateOnly(effectivityDate)) {
    return { ok: false, error: "Enter the effectivity date." };
  }
  if (effectivityDate < dateEnacted) {
    return {
      ok: false,
      error: "The effectivity date cannot fall before the date of enactment.",
    };
  }

  if (body.barangayId !== undefined && body.barangayId !== null && typeof body.barangayId !== "string") {
    return { ok: false, error: "The barangay must be chosen from the list." };
  }
  const barangayId = typeof body.barangayId === "string" && body.barangayId.trim() ? body.barangayId.trim() : null;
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

  if (body.penalties !== undefined && !Array.isArray(body.penalties)) {
    return { ok: false, error: "Penalties must be listed one offense level at a time." };
  }
  const rawPenalties = Array.isArray(body.penalties) ? body.penalties : [];
  const seen = new Set<number>();
  const penalties: OrdinancePenalty[] = [];
  const cap =
    enactingBody === "Sangguniang Barangay"
      ? ordinanceCaps.barangay
      : ordinanceCaps.municipal;

  for (const entry of rawPenalties) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      return { ok: false, error: "Each penalty must be an offense level with its fine, imprisonment, or service." };
    }
    if (entry.offense !== undefined && typeof entry.offense !== "number") {
      return { ok: false, error: "Offense levels are first, second, and third or later." };
    }
    const offense = Number(entry.offense);
    if (![1, 2, 3].includes(offense)) {
      return { ok: false, error: "Offense levels are first, second, and third or later." };
    }
    if (seen.has(offense)) {
      return { ok: false, error: "Each offense level may appear only once." };
    }
    seen.add(offense);

    // Penalty figures must be numbers as sent. Number("500") would silently
    // accept a string the form never produces, and Number(null) tricks are
    // exactly how a missing fine becomes a ₱0 fine on a citation.
    for (const figure of [entry.fineCentavos, entry.imprisonmentDays, entry.communityServiceHours]) {
      if (figure !== null && figure !== undefined && typeof figure !== "number") {
        return { ok: false, error: "Penalty figures must be numbers." };
      }
    }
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

    if (
      entry.additional !== undefined &&
      (typeof entry.additional !== "string" || entry.additional.trim().length > 1000)
    ) {
      return { ok: false, error: "Additional penalty notes must be text within 1000 characters." };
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

