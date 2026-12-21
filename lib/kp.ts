/*
 * Katarungang Pambarangay and Indigenous Dispute Resolution domain rules.
 *
 * This module is deliberately data-only. It contains no database connection and
 * no legal decision engine: the results are guidance for a barangay administrator
 * who records the facts and attests to the screening or venue choice.
 */

export const KP_STAGES = [
  "Filed",
  "Mediation",
  "Conciliation",
  "Arbitration",
  "Settlement",
  "Certification to File Action",
  "Court Transmittal",
  "Execution",
  "DILG/PNP Reporting",
  "Monitoring",
] as const;
export type KpStage = (typeof KP_STAGES)[number];

export const KP_DISPUTE_CLASSES = ["Criminal", "Civil", "Others"] as const;
export type KpDisputeClass = (typeof KP_DISPUTE_CLASSES)[number];

export const KP_SETTLEMENT_METHODS = ["Mediation", "Conciliation", "Arbitration"] as const;
export type KpSettlementMethod = (typeof KP_SETTLEMENT_METHODS)[number];

export const KP_OUTCOMES = [
  "Pending",
  "Settled",
  "Repudiated",
  "Withdrawn",
  "Dismissed",
  "Certified",
  "Referred",
] as const;
export type KpOutcome = (typeof KP_OUTCOMES)[number];

export const KP_VENUE_BASES = [
  "Same barangay",
  "Respondent's barangay at complainant's choice",
  "Property location or greater portion",
  "Workplace or school",
] as const;
export type KpVenueBasis = (typeof KP_VENUE_BASES)[number];

/** Named periods keep the legal anchors visible in code and in the UI. */
export const KP_DEADLINE_DAYS = {
  summonsNextWorkingDay: 1,
  mediationHearing: 5,
  mediationPeriod: 15,
  pangkatConstitutionAfterFailedMediation: 3,
  pangkatConveneAfterConstitution: 3,
  pangkatSettlementPeriod: 15,
  pangkatSettlementExtension: 15,
  arbitrationAgreementRepudiation: 5,
  arbitrationAwardAfterRepudiationPeriod: 10,
  settlementTransmittalEarliestDay: 11,
  settlementTransmittalLatestDay: 15,
  settlementRepudiation: 10,
  settlementTransmittalAfterRepudiationPeriod: 5,
  referralFollowUpWorkingDays: 20,
  prescriptionInterruptionMaximum: 60,
} as const;
export const KP_EXECUTION_LUPON_MONTHS = 6;

/**
 * Exclusions transcribed from the supplied comparison deck. `sensitive` means
 * that BaraAction must retain only a reason code and referral metadata, never a
 * narrative or mediation form for the exclusion.
 */
export const KP_EXCLUSIONS = [
  {
    id: "differentMunicipalities",
    label: "Parties actually reside in different cities or municipalities",
    sensitive: false,
    exception: "Adjoining barangays and the parties agree to an appropriate Lupon",
  },
  {
    id: "corporationOrJuridicalEntity",
    label: "A party is a corporation or juridical entity",
    sensitive: false,
  },
  {
    id: "higherPenalties",
    label: "Offense punishable by imprisonment exceeding one year or a fine exceeding PHP 5,000",
    sensitive: false,
  },
  {
    id: "realPropertyDifferentMunicipalities",
    label: "Real property is located in different cities or municipalities",
    sensitive: false,
    exception: "The parties agree to submit the dispute to an appropriate Lupon",
  },
  {
    id: "governmentEntity",
    label: "A party is the government, a subdivision, or an instrumentality",
    sensitive: false,
  },
  {
    id: "publicOfficer",
    label: "The dispute concerns a public officer or employee performing official functions",
    sensitive: false,
  },
  {
    id: "noPrivateOffendedParty",
    label: "There is no private offended party",
    sensitive: false,
  },
  {
    id: "urgentLegalAction",
    label: "Urgent legal action is needed, including preliminary injunction or habeas corpus",
    sensitive: false,
  },
  { id: "labor", label: "Labor dispute", sensitive: false },
  { id: "agrarian", label: "Agrarian dispute", sensitive: false },
  {
    id: "vawc",
    label: "Violence against women and children (RA 9262)",
    sensitive: true,
  },
  {
    id: "childAbuse",
    label: "Child abuse (RA 7610)",
    sensitive: true,
  },
  {
    id: "osaecCsaem",
    label: "OSAEC or CSAEM (RA 11930)",
    sensitive: true,
  },
  {
    id: "sexualAbuseStatutoryRape",
    label: "Sexual abuse or statutory rape (RA 11648)",
    sensitive: true,
  },
  {
    id: "safeSpacesAct",
    label: "Prohibited act under the Safe Spaces Act",
    sensitive: true,
  },
  {
    id: "antiSexualHarassment",
    label: "Anti-sexual harassment",
    sensitive: true,
  },
] as const;

export type KpExclusionId = (typeof KP_EXCLUSIONS)[number]["id"];
export type KpScreeningConditions = Partial<Record<KpExclusionId, boolean>>;

export interface KpScreeningInput {
  /** False when the parties do not actually reside in the same municipality. */
  sameMunicipality?: boolean;
  conditions?: KpScreeningConditions;
  /** Staff-attested exceptions permitted by RA 7160 §408(e) and §408(f). */
  exceptions?: Partial<Record<"differentMunicipalities" | "realPropertyDifferentMunicipalities", boolean>>;
  /** The staff member has read and attested to the complete checklist. */
  staffAttested?: boolean;
}

export interface KpScreeningResult {
  excluded: boolean;
  covered: boolean;
  canOpen: boolean;
  attestationRequired: boolean;
  sensitive: boolean;
  exclusions: Array<{
    id: KpExclusionId;
    label: string;
    sensitive: boolean;
    exception?: string;
  }>;
  referralRequired: boolean;
  /** True when an exception needs a separate staff attestation. */
  exceptionAttestationRequired: boolean;
}

/**
 * Evaluate a checklist without deciding the legal outcome. A sensitive match is
 * returned as a reason code only; callers must not persist complaint narrative
 * or generate mediation forms for that result.
 */
export function evaluateKpScreening(input: KpScreeningInput = {}): KpScreeningResult {
  const conditions: KpScreeningConditions = { ...(input.conditions ?? {}) };
  if (input.sameMunicipality === false) conditions.differentMunicipalities = true;
  const exceptions = input.exceptions ?? {};
  const exclusions = KP_EXCLUSIONS.flatMap((rule) => {
    if (!conditions[rule.id]) return [];
    if (exceptions[rule.id as "differentMunicipalities" | "realPropertyDifferentMunicipalities"]) {
      return [];
    }
    return [{
      id: rule.id,
      label: rule.label,
      sensitive: rule.sensitive,
      exception: "exception" in rule ? rule.exception : undefined,
    }];
  });
  const sensitive = exclusions.some((rule) => rule.sensitive);
  const exceptionAttestationRequired = Boolean(
    (conditions.differentMunicipalities && !exceptions.differentMunicipalities) ||
      (conditions.realPropertyDifferentMunicipalities && !exceptions.realPropertyDifferentMunicipalities)
  );
  const excluded = exclusions.length > 0;
  return {
    excluded,
    covered: !excluded,
    canOpen: !excluded && Boolean(input.staffAttested),
    attestationRequired: !input.staffAttested,
    sensitive,
    exclusions,
    referralRequired: excluded,
    exceptionAttestationRequired,
  };
}

export const KP_VENUE_RULES = [
  "Disputes between persons actually residing in the same barangay go before that barangay's Lupon.",
  "For actual residents of different barangays in the same city or municipality, use the respondent's or any respondent's barangay at the complainant's choice.",
  "For real property or an interest in it, use the barangay where the property or the larger portion is situated.",
  "For disputes arising at a workplace or school, use the barangay where that workplace or institution is located.",
] as const;

export interface KpVenueInput {
  sameBarangay?: boolean;
  respondentBarangays?: string[];
  propertyBarangays?: string[];
  greaterPortionBarangay?: string;
  workplaceOrSchoolBarangay?: string;
}

/** Return applicable source rules; the staff member still selects and attests the basis. */
export function kpVenueGuidance(input: KpVenueInput = {}): string[] {
  const rules: string[] = [];
  if (input.sameBarangay) rules.push(KP_VENUE_RULES[0]);
  if ((input.respondentBarangays?.length ?? 0) > 0) rules.push(KP_VENUE_RULES[1]);
  if ((input.propertyBarangays?.length ?? 0) > 0) {
    rules.push(
      input.greaterPortionBarangay
        ? `${KP_VENUE_RULES[2]} Greater portion recorded: ${input.greaterPortionBarangay}.`
        : KP_VENUE_RULES[2]
    );
  }
  if (input.workplaceOrSchoolBarangay) {
    rules.push(`${KP_VENUE_RULES[3]} Workplace or school barangay recorded: ${input.workplaceOrSchoolBarangay}.`);
  }
  return rules.length ? rules : [...KP_VENUE_RULES];
}

export const IDR_VENUE_RULES = [
  "Same tribe and same ancestral domain: that domain's Council of Elders has exclusive jurisdiction.",
  "Same tribe but different domains: Elders of both domains may convene a Joint Council.",
  "Different tribes: traditionally at the boundary or a neutral site agreed by both Councils.",
] as const;
export const IDR_VENUE_BASES = IDR_VENUE_RULES;
export type IdrVenueBasis = (typeof IDR_VENUE_RULES)[number];

/** Select the deck rule from facts; never infer a different jurisdiction. */
export function idrVenueRuleForFacts(sameTribe: boolean, sameDomain: boolean): IdrVenueBasis {
  if (!sameTribe) return IDR_VENUE_RULES[2];
  return sameDomain ? IDR_VENUE_RULES[0] : IDR_VENUE_RULES[1];
}

export function isIdrVenueBasis(value: string): value is IdrVenueBasis {
  return (IDR_VENUE_RULES as readonly string[]).includes(value);
}

const IDR_LEGACY_VENUE_BASES: Record<string, IdrVenueBasis> = {
  "Same tribe and same ancestral domain": IDR_VENUE_RULES[0],
  "Same tribe but different domains": IDR_VENUE_RULES[1],
  "Different tribes": IDR_VENUE_RULES[2],
};

export function normalizeIdrVenueBasis(value: string): string {
  return IDR_LEGACY_VENUE_BASES[value] ?? value;
}

export function idrVenueGuidance(input: {
  sameTribe?: boolean;
  sameDomain?: boolean;
} = {}): string[] {
  if (input.sameTribe && input.sameDomain) return [IDR_VENUE_RULES[0]];
  if (input.sameTribe && input.sameDomain === false) return [IDR_VENUE_RULES[1]];
  if (input.sameTribe === false) return [IDR_VENUE_RULES[2]];
  return [...IDR_VENUE_RULES];
}

/** Provisional hearing terms transcribed from the supplied deck. Spelling and
 * capitalization are preserved for review; controlled-source approval is still
 * required before official reliance. */
export const IDR_HEARING_TERMS = {
  tongtonganSapit: [
    "Sapo (Kararag)",
    "Panakailatag/Panakaipresentar ti Gapo",
    "Panagsaludsod/Panakabinsa-binsa",
    "Heart-to-Heart Talk",
    "Pammagbaga",
    "Agreement (Katulagan)",
    "Symbolic gesture (e.g. verbal commitment, handshake)",
    "Monitoring compliance",
  ],
  samo: [
    "Panakailawlawag",
    "Panagsaludsod/Panakabinsa-binsa",
    "Panakatingiting",
    "Panagdesisyon ti Panglakayen (Caucus)",
    "Panakaidatag ti Panusa",
    "Pammagbaga",
    "Symbolic gesture (e.g. dinnakulap, beso-beso)",
    "Closing",
    "Monitoring compliance",
  ],
} as const;
export type IdrHearingType = keyof typeof IDR_HEARING_TERMS;

export const IDR_STAGES = [
  "Filed",
  "Hearing",
  "Settlement",
  "Certification of Non-Settlement",
  "Court Transmittal",
  "Monitoring",
] as const;
export type IdrStage = (typeof IDR_STAGES)[number];
export const IDR_OUTCOMES = ["Pending", "Settled", "Non-Settlement", "Referred"] as const;
export type IdrOutcome = (typeof IDR_OUTCOMES)[number];

export const IDR_DISPOSITION_TYPES = ["Sanction", "Gift", "Restitution", "Other elder-decided disposition"] as const;
export type IdrDispositionType = (typeof IDR_DISPOSITION_TYPES)[number];

/* ------------------------------- dates ---------------------------------- */

export type HolidayInput = string | { date: string; name?: string };

function validDay(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : date;
}

/** Convert a date or timestamp to a date-only key without local-time drift. */
export function dayKey(value: string | Date): string {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return "";
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Manila",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(value);
  }
  // Database DATE values are already calendar dates and must not be shifted.
  // A timestamp, on the other hand, is an instant: derive its date in Manila,
  // not from the UTC prefix (which can be the previous or next day locally).
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return validDay(value) ? value : "";
  if (/^\d{4}-\d{2}-\d{2}[T ]/.test(value)) {
    const prefix = value.slice(0, 10);
    if (!validDay(prefix)) return "";
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : dayKey(date);
}

function holidayDays(holidays: HolidayInput[]): Set<string> {
  return new Set(
    holidays.map((holiday) => dayKey(typeof holiday === "string" ? holiday : holiday.date)).filter(Boolean)
  );
}

export function isWorkingDay(value: string | Date, holidays: HolidayInput[] = []): boolean {
  const key = dayKey(value);
  const date = validDay(key);
  if (!date) return false;
  const weekday = date.getUTCDay();
  return weekday !== 0 && weekday !== 6 && !holidayDays(holidays).has(key);
}

export function addCalendarDays(value: string | Date, days: number): string {
  const key = dayKey(value);
  const date = validDay(key);
  if (!date || !Number.isFinite(days)) return "";
  date.setUTCDate(date.getUTCDate() + Math.trunc(days));
  return date.toISOString().slice(0, 10);
}

/** Positive days mean days after the anchor; zero returns the anchor itself. */
export function addWorkingDays(
  value: string | Date,
  days: number,
  holidays: HolidayInput[] = []
): string {
  let key = dayKey(value);
  const date = validDay(key);
  if (!date || !Number.isFinite(days)) return "";
  const remaining = Math.trunc(days);
  if (remaining === 0) return key;
  const direction = remaining > 0 ? 1 : -1;
  let left = Math.abs(remaining);
  while (left > 0) {
    date.setUTCDate(date.getUTCDate() + direction);
    key = date.toISOString().slice(0, 10);
    if (isWorkingDay(key, holidays)) left -= 1;
  }
  return key;
}

/** The next working day after filing, not the filing day itself. */
export function nextWorkingDay(value: string | Date, holidays: HolidayInput[] = []): string {
  return addWorkingDays(value, 1, holidays);
}

export function addMonths(value: string | Date, months: number): string {
  const key = dayKey(value);
  const date = validDay(key);
  if (!date || !Number.isFinite(months)) return "";
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + Math.trunc(months));
  const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(day, lastDay));
  return date.toISOString().slice(0, 10);
}

export interface KpDeadlineInput {
  filedDate: string;
  initialHearingDate?: string;
  mediationCompletedDate?: string;
  pangkatConstitutedDate?: string;
  pangkatConvenedDate?: string;
  settlementDate?: string;
  arbitrationAgreementDate?: string;
  arbitrationAwardDate?: string;
  referralReleasedDate?: string;
  holidays?: HolidayInput[];
}

export interface KpDeadline {
  key: string;
  label: string;
  anchor: string;
  dueDate: string;
  rule: string;
  source: string;
  discrepancy?: string;
}

/**
 * Advisory dates only. The two known source differences are retained explicitly:
 * §410(d) anchors Pangkat convening to constitution, and §413 gives arbitration
 * agreement its own five-day repudiation period.
 */
export function kpDeadlines(input: KpDeadlineInput): KpDeadline[] {
  const holidays = input.holidays ?? [];
  const out: KpDeadline[] = [];
  const add = (item: KpDeadline) => {
    if (item.dueDate) out.push(item);
  };
  add({
    key: "summons",
    label: "Summons and notice",
    anchor: input.filedDate,
    dueDate: nextWorkingDay(input.filedDate, holidays),
    rule: "Next working day after filing",
    source: "RA 7160 §410(b); deck flowchart",
  });
  add({
    key: "mediation-hearing",
    label: "Mediation hearing",
    anchor: input.filedDate,
    dueDate: addCalendarDays(input.filedDate, KP_DEADLINE_DAYS.mediationHearing),
    rule: "Not later than 5 days",
    source: "Deck flowchart; staff confirms the actual date",
    discrepancy: "The requested five-day mediation rule is advisory; the authoritative current KP IRR has not been verified.",
  });
  if (input.initialHearingDate) {
    add({
      key: "mediation-period",
      label: "Mediation period",
      anchor: input.initialHearingDate,
      dueDate: addCalendarDays(input.initialHearingDate, KP_DEADLINE_DAYS.mediationPeriod),
      rule: "Within 15 days from the initial hearing",
      source: "RA 7160 §410(b)",
    });
  }
  if (input.mediationCompletedDate) {
    add({
      key: "pangkat-constitution",
      label: "Constitute Pangkat (deck advisory)",
      anchor: input.mediationCompletedDate,
      dueDate: addCalendarDays(input.mediationCompletedDate, KP_DEADLINE_DAYS.pangkatConstitutionAfterFailedMediation),
      rule: "Not later than 3 days after failed mediation (requested/deck wording)",
      source: "Deck flowchart",
      discrepancy: "RA 7160 §410(d) instead requires the Pangkat to convene within 3 days from its constitution.",
    });
  }
  if (input.pangkatConstitutedDate) {
    add({
      key: "pangkat-convening",
      label: "Pangkat convening",
      anchor: input.pangkatConstitutedDate,
      dueDate: addCalendarDays(input.pangkatConstitutedDate, KP_DEADLINE_DAYS.pangkatConveneAfterConstitution),
      rule: "Not later than 3 days from constitution",
      source: "RA 7160 §410(d)",
    });
  }
  if (input.pangkatConvenedDate) {
    add({
      key: "pangkat-settlement",
      label: "Pangkat settlement period",
      anchor: input.pangkatConvenedDate,
      dueDate: addCalendarDays(input.pangkatConvenedDate, KP_DEADLINE_DAYS.pangkatSettlementPeriod),
      rule: "Within 15 days from convening; a meritorious extension of up to 15 days may be recorded",
      source: "RA 7160 §410(e)",
    });
  }
  if (input.settlementDate) {
    add({
      key: "settlement-transmittal-start",
      label: "Court settlement copy window opens",
      anchor: input.settlementDate,
      dueDate: addCalendarDays(input.settlementDate, KP_DEADLINE_DAYS.settlementTransmittalEarliestDay),
      rule: "Not earlier than day 11 from settlement",
      source: "Deck flowchart; RA 7160 §419",
      discrepancy: "RA 7160 §419 anchors transmittal to the lapse of the repudiation period; the day 11–15 window is the deck advisory.",
    });
    add({
      key: "settlement-transmittal-end",
      label: "Court settlement copy window closes",
      anchor: input.settlementDate,
      dueDate: addCalendarDays(input.settlementDate, KP_DEADLINE_DAYS.settlementTransmittalLatestDay),
      rule: "Not later than day 15 from settlement",
      source: "Deck flowchart; RA 7160 §419",
    });
    add({
      key: "settlement-repudiation",
      label: "Settlement repudiation window",
      anchor: input.settlementDate,
      dueDate: addCalendarDays(input.settlementDate, KP_DEADLINE_DAYS.settlementRepudiation),
      rule: "10 days on fraud, threat/violence, or intimidation",
      source: "RA 7160 §418; deck flowchart",
    });
    add({
      key: "lupon-execution",
      label: "Lupon execution period",
      anchor: input.settlementDate,
      dueDate: addMonths(input.settlementDate, KP_EXECUTION_LUPON_MONTHS),
      rule: "Execution by Lupon within 6 months; afterward by the appropriate court",
      source: "RA 7160 §417",
    });
  }
  if (input.arbitrationAgreementDate) {
    add({
      key: "arbitration-repudiation",
      label: "Arbitration agreement repudiation",
      anchor: input.arbitrationAgreementDate,
      dueDate: addCalendarDays(input.arbitrationAgreementDate, KP_DEADLINE_DAYS.arbitrationAgreementRepudiation),
      rule: "5 days from the arbitration agreement",
      source: "RA 7160 §413(a)",
      discrepancy: "This is distinct from the 10-day settlement repudiation window.",
    });
  }
  if (input.arbitrationAgreementDate) {
    const repudiationEnds = addCalendarDays(
      input.arbitrationAgreementDate,
      KP_DEADLINE_DAYS.arbitrationAgreementRepudiation
    );
    add({
      key: "arbitration-award",
      label: "Arbitration award",
      anchor: repudiationEnds,
      dueDate: addCalendarDays(
        repudiationEnds,
        KP_DEADLINE_DAYS.arbitrationAwardAfterRepudiationPeriod
      ),
      rule: "Within 10 days after the five-day arbitration-agreement repudiation period lapses",
      source: "RA 7160 §413(a)",
    });
  }
  if (input.referralReleasedDate) {
    add({
      key: "referral-follow-up",
      label: "Referral follow-up",
      anchor: input.referralReleasedDate,
      dueDate: addWorkingDays(input.referralReleasedDate, KP_DEADLINE_DAYS.referralFollowUpWorkingDays, holidays),
      rule: "20 working days after release if no response is received",
      source: "Controlled DILG workflow summary; no approval routing",
    });
  }
  return out;
}

/* ------------------------------ reports --------------------------------- */

export interface KpReportCase {
  id: string;
  barangayId: string;
  barangayName: string;
  filedDate: string;
  disputeClass: KpDisputeClass;
  outcome: KpOutcome;
  settlementMethod?: KpSettlementMethod;
}

export interface KpComplianceFigures {
  criminal: number;
  civil: number;
  others: number;
  totalDisputes: number;
  mediation: number;
  conciliation: number;
  arbitration: number;
  totalSettled: number;
  repudiated: number;
  withdrawn: number;
  pending: number;
  dismissed: number;
  certified: number;
  referred: number;
  totalUnsettled: number;
  estimatedSavings: number | null;
  barangays: string;
  barangayCount: number;
  validation: number;
}

export interface KpComplianceRow extends KpComplianceFigures {
  id: string;
  label: string;
}

export interface KpComplianceReport {
  year: number;
  quarter: 1 | 2 | 3 | 4;
  municipalRow: KpComplianceRow;
  barangayRows: KpComplianceRow[];
  validations: Array<{ key: string; label: string; actual: number; expected: number; valid: boolean }>;
  issues: string[];
  valid: boolean;
}

export const KP_REPORT_COLUMNS = [
  "LGU",
  "Criminal (2a.1)",
  "Civil (2a.2)",
  "Others (2a.3)",
  "Total (2a.4)",
  "Mediation (2b.1)",
  "Conciliation (2b.2)",
  "Arbitration (2b.3)",
  "Total (2b.4)",
  "Repudiated (2c.1)",
  "Withdrawn (2c.2)",
  "Pending (2c.3)",
  "Dismissed (2c.4)",
  "Certified (2c.5)",
  "Referred to Concerned Agencies (2c.6)",
  "TOTAL (2c.7)",
  "Estimated Government Savings (In PhP)",
  "Enumerate the name of barangays with KP cases",
  "Validation",
  "Number of barangays with KP cases",
] as const;

export function quarterBounds(year: number, quarter: 1 | 2 | 3 | 4): { from: string; to: string } {
  const startMonth = (quarter - 1) * 3;
  const from = `${year}-${String(startMonth + 1).padStart(2, "0")}-01`;
  const end = new Date(Date.UTC(year, startMonth + 3, 1));
  return { from, to: end.toISOString().slice(0, 10) };
}

function emptyFigures(label: string, id: string, savings: number | null = null): KpComplianceRow {
  return {
    id,
    label,
    criminal: 0,
    civil: 0,
    others: 0,
    totalDisputes: 0,
    mediation: 0,
    conciliation: 0,
    arbitration: 0,
    totalSettled: 0,
    repudiated: 0,
    withdrawn: 0,
    pending: 0,
    dismissed: 0,
    certified: 0,
    referred: 0,
    totalUnsettled: 0,
    estimatedSavings: savings,
    barangays: "",
    barangayCount: 0,
    validation: 0,
  };
}

function addCase(row: KpComplianceRow, item: KpReportCase, issues: string[]): void {
  if (item.disputeClass === "Criminal") row.criminal += 1;
  else if (item.disputeClass === "Civil") row.civil += 1;
  else if (item.disputeClass === "Others") row.others += 1;
  else issues.push(`${item.id}: missing or invalid nature of dispute`);
  row.totalDisputes = row.criminal + row.civil + row.others;

  if (item.outcome === "Settled") {
    if (item.settlementMethod === "Mediation") row.mediation += 1;
    else if (item.settlementMethod === "Conciliation") row.conciliation += 1;
    else if (item.settlementMethod === "Arbitration") row.arbitration += 1;
    else issues.push(`${item.id}: settled case has no recorded settlement method`);
  } else if (item.outcome === "Repudiated") row.repudiated += 1;
  else if (item.outcome === "Withdrawn") row.withdrawn += 1;
  else if (item.outcome === "Pending") row.pending += 1;
  else if (item.outcome === "Dismissed") row.dismissed += 1;
  else if (item.outcome === "Certified") row.certified += 1;
  else if (item.outcome === "Referred") row.referred += 1;
  else issues.push(`${item.id}: missing or invalid outcome`);
  row.totalSettled = row.mediation + row.conciliation + row.arbitration;
  row.totalUnsettled = row.repudiated + row.withdrawn + row.pending + row.dismissed + row.certified + row.referred;
  row.validation = row.totalDisputes - (row.totalSettled + row.totalUnsettled);
}

/**
 * Build only from case records. No savings formula or invented count is applied.
 * `scopedBarangayId` is applied before any aggregation, providing the second
 * line of defense behind the API's barangay scope.
 */
export function buildKpComplianceReport(
  cases: KpReportCase[],
  options: {
    year: number;
    quarter: 1 | 2 | 3 | 4;
    scopedBarangayId?: string;
    scopedBarangayName?: string;
    estimatedSavings?: number | null;
  }
): KpComplianceReport {
  const { year, quarter, scopedBarangayId, scopedBarangayName, estimatedSavings = null } = options;
  const bounds = quarterBounds(year, quarter);
  const scoped = cases.filter((item) => {
    if (scopedBarangayId && item.barangayId !== scopedBarangayId) return false;
    const filed = dayKey(item.filedDate);
    return filed >= bounds.from && filed < bounds.to;
  });
  const issues: string[] = [];
  const municipalRow = emptyFigures("Lidlidda", "lidlidda", estimatedSavings);
  const byBarangay = new Map<string, { name: string; row: KpComplianceRow }>();
  for (const item of scoped) {
    addCase(municipalRow, item, issues);
    if (!byBarangay.has(item.barangayId)) {
      byBarangay.set(item.barangayId, {
        name: item.barangayName || item.barangayId,
        row: emptyFigures(item.barangayName || item.barangayId, item.barangayId, scopedBarangayId ? estimatedSavings : null),
      });
    }
    addCase(byBarangay.get(item.barangayId)!.row, item, issues);
  }
  if (scopedBarangayId && !byBarangay.has(scopedBarangayId)) {
    byBarangay.set(scopedBarangayId, {
      name: scopedBarangayName || scopedBarangayId,
      row: emptyFigures(scopedBarangayName || scopedBarangayId, scopedBarangayId, estimatedSavings),
    });
  }
  const barangayRows = [...byBarangay.values()]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(({ name, row }) => ({ ...row, label: name }));
  for (const row of [municipalRow, ...barangayRows]) {
    const names = scoped
      .filter((item) => row.id === "lidlidda" || item.barangayId === row.id)
      .map((item) => item.barangayName || item.barangayId);
    row.barangays = [...new Set(names)].sort((a, b) => a.localeCompare(b)).join(", ");
    row.barangayCount = row.barangays ? row.barangays.split(",").length : 0;
  }
  const validations = [
    {
      key: "2a.4",
      label: "2a.4 = 2a.1 + 2a.2 + 2a.3",
      actual: municipalRow.totalDisputes,
      expected: municipalRow.criminal + municipalRow.civil + municipalRow.others,
      valid: municipalRow.totalDisputes === municipalRow.criminal + municipalRow.civil + municipalRow.others,
    },
    {
      key: "2b.4",
      label: "2b.4 = 2b.1 + 2b.2 + 2b.3",
      actual: municipalRow.totalSettled,
      expected: municipalRow.mediation + municipalRow.conciliation + municipalRow.arbitration,
      valid: municipalRow.totalSettled === municipalRow.mediation + municipalRow.conciliation + municipalRow.arbitration,
    },
    {
      key: "2c.7",
      label: "2c.7 = sum 2c.1–2c.6",
      actual: municipalRow.totalUnsettled,
      expected:
        municipalRow.repudiated + municipalRow.withdrawn + municipalRow.pending + municipalRow.dismissed + municipalRow.certified + municipalRow.referred,
      valid:
        municipalRow.totalUnsettled ===
        municipalRow.repudiated + municipalRow.withdrawn + municipalRow.pending + municipalRow.dismissed + municipalRow.certified + municipalRow.referred,
    },
    {
      key: "2a.4=2b.4+2c.7",
      label: "2a.4 = 2b.4 + 2c.7",
      actual: municipalRow.totalDisputes,
      expected: municipalRow.totalSettled + municipalRow.totalUnsettled,
      valid: municipalRow.totalDisputes === municipalRow.totalSettled + municipalRow.totalUnsettled,
    },
  ];
  for (const validation of validations) {
    if (!validation.valid) issues.push(`${validation.label}: ${validation.actual} does not equal ${validation.expected}`);
  }
  return {
    year,
    quarter,
    municipalRow,
    barangayRows,
    validations,
    issues: [...new Set(issues)],
    valid: validations.every((validation) => validation.valid) && issues.length === 0,
  };
}

/** CSV follows the workbook's physical A–T order, including Validation before count. */
export function kpComplianceCsv(
  report: KpComplianceReport,
  options: { includeMunicipalRow?: boolean } = {}
): string {
  const quarterNames = ["1st", "2nd", "3rd", "4th"] as const;
  const rows: Array<Array<string | number>> = [
    [`KP Compliance Report`, `${quarterNames[report.quarter - 1]} Quarter ${report.year}`],
    [...KP_REPORT_COLUMNS],
  ];
  const values = (row: KpComplianceRow): Array<string | number> => [
    row.label,
    row.criminal,
    row.civil,
    row.others,
    row.totalDisputes,
    row.mediation,
    row.conciliation,
    row.arbitration,
    row.totalSettled,
    row.repudiated,
    row.withdrawn,
    row.pending,
    row.dismissed,
    row.certified,
    row.referred,
    row.totalUnsettled,
    row.estimatedSavings ?? "",
    row.barangays,
    row.validation,
    row.barangayCount,
  ];
  rows.push(
    ...(options.includeMunicipalRow === false ? [] : [values(report.municipalRow)]),
    ...report.barangayRows.map(values)
  );
  return rows
    .map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(","))
    .join("\r\n");
}
