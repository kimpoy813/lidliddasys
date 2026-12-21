import { KP_VERBATIM_FORMS, type KpFormDefinition } from "@/lib/kp-form-source";

const verbatimTitles: Record<string, string> = {
  "07": "Complaint",
  "08": "Notice of Hearing (Mediation Proceedings)",
  "09": "Summons and Officer's Return",
};

const letterheadOnly = new Set(["18", "20", "21", "22", "25"]);
const missing = new Set(["14", "15", "16", "17", "19", "23", "24"]);
const blocked = new Set(["01", "02", "05", "06", "10", "11", "12", "13"]);

/**
 * The printable registry is intentionally conservative. A form is not made
 * available because a transcript happens to contain words: its section mapping
 * and wording must also be clear enough to reproduce without guessing. Even a
 * verbatim transcription remains provisional until the controlled source and
 * the issuing office approve it.
 */
export const KP_FORM_NUMBERS = Array.from({ length: 25 }, (_, index) => String(index + 1).padStart(2, "0"));

export function getKpFormDefinition(number: string): KpFormDefinition {
  const normalized = number.padStart(2, "0");
  if (KP_VERBATIM_FORMS[normalized]) {
    return {
      number: normalized,
      title: verbatimTitles[normalized] ?? `KP Form No. ${normalized}`,
      office: "Lupong Tagapamayapa",
      status: "verbatim",
      body: KP_VERBATIM_FORMS[normalized],
    };
  }
  if (letterheadOnly.has(normalized)) {
    return {
      number: normalized,
      title: `KP Form No. ${normalized}`,
      office: "Lupong Tagapamayapa",
      status: "letterhead-only",
      reason: "Letterhead-only stub; body text is intentionally not reproduced.",
    };
  }
  if (missing.has(normalized)) {
    return {
      number: normalized,
      title: `KP Form No. ${normalized}`,
      office: "Lupong Tagapamayapa",
      status: "missing",
      reason: "Form is absent from the supplied source; original-source verification is pending.",
    };
  }
  return {
    number: normalized,
    title: `KP Form No. ${normalized}`,
    office: blocked.has(normalized) ? "Lupong Tagapamayapa" : "Punong Barangay",
    status: "blocked",
    reason: blocked.has(normalized)
      ? "Source section mapping or wording requires verification; this form is not printable yet."
      : "No verified source form is registered; original-source verification is pending.",
  };
}

export type { KpFormDefinition } from "@/lib/kp-form-source";
