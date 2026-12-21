/* Provisional KP form text transcribed from the supplied kp-forms.docx.
 * The transcription is available for review and printing with a visible
 * source-verification warning; it is not approved for official issuance.
 * Other forms remain blocked or letterhead-only; no wording is inferred. */

export interface KpFormDefinition {
  number: string;
  title: string;
  office: "Punong Barangay" | "Lupong Tagapamayapa";
  status: "verbatim" | "letterhead-only" | "missing" | "blocked";
  reason?: string;
  body?: string[];
}

export const KP_VERBATIM_FORMS: Record<string, string[]> = {
  "07": [
    "Complainant/s",
    "— against —",
    "Barangay Case No. For:",
    "Respondent/s",
    "C O M P L A I N T",
    "I/WE hereby complain against above named respondent/s for violating my/our rights and interests in the following manner:",
    "THEREFORE, I/WE pray that the following relief/s be granted to me/us in accordance with law and/or equity:",
    "_",
    "Made this day of , 20.",
    "Complainant/s",
    "Received and filed this day of _, 20.",
    "Punong Barangay/Lupon Chairman"
  ],
  "08": [
    "NOTICE OF HEARING (MEDIATION PROCEEDINGS)",
    "TO:",
    "Complainant/s",
    "You are hereby required to appear before me on the day of , 20 at o’clock in the morning/afternoon for the hearing of your complaint.",
    "This day of , 20.",
    "Punong Barangay/Lupon Chairman Notified this day of , 20.",
    "Complainant/s:"
  ],
  "09": [
    "Complainant/s",
    "— against —",
    "Barangay Case No. For:",
    "Respondent/s",
    "S U M M O N S",
    "TO:",
    "Respondents",
    "You are hereby summoned to appear before me in person, together with your witnesses, on the day of , 20 at o’clock in the morning/afternoon, then and there to answer to a complaint made before me, copy of which is attached hereto, for mediation/conciliation of your dispute with complainant/s.",
    "You are hereby warned that if you refuse or wilfully fail to appear in obedience to this summons, you may be barred from filing any counterclaim arising from said complaint.",
    "FAIL NOT or else faces punishment as for contempt of court. This day of , 20.",
    "Punong Barangay/Pangkat Chairman",
    "OFFICER’S RETURN",
    "I served this summons upon respondent on the day of , 20 , and upon respondent on the day of , 20 , by:",
    "(Write name/s of respondent/s before mode by which he/they was/were served.) Respondent/s",
    "handing to him/them said summons in person, or",
    "handing to him/them said summons and he/they refused to receive it, or",
    "leaving said summons at his/their dwelling with",
    "(name) a person of suitable age and discretion residing therein, or",
    "leaving said summons at his/their office/place of business with , (name) a competent person in charge thereof.",
    "Officer",
    "Received by Respondent/s representative/s:",
    "SignatureDate",
    "SignatureDate"
  ],
};
