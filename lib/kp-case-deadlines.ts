import { kpDeadlines, type HolidayInput, type KpDeadline } from "@/lib/kp";
import type { Hearing } from "@/lib/hearings";
import type { KpCaseRecord, KpHolidayRecord } from "@/lib/kp-repository";

/**
 * Derive advisory anchors from explicit case events/hearings. A stage label
 * alone is not treated as proof that a legal event happened.
 */
export function deadlinesForKpCase(
  kpCase: KpCaseRecord,
  hearings: Hearing[],
  holidays: KpHolidayRecord[]
): KpDeadline[] {
  const caseHearings = hearings.filter((hearing) => hearing.kpCaseId === kpCase.id);
  const mediationHearing = caseHearings
    .filter((hearing) => hearing.kpStage === "Mediation")
    .sort((a, b) => a.hearingAt.localeCompare(b.hearingAt))[0];
  const mediationCompletion = kpCase.events.find((event) =>
    event.stage === "Mediation" && /fail|complete|concluded|ended/i.test(event.title)
  ) ?? kpCase.events.find((event) => event.stage === "Conciliation");
  const pangkatConstitution = kpCase.events.find((event) =>
    event.stage === "Conciliation" && /constitut/i.test(event.title)
  );
  const pangkatConveningHearing = caseHearings.find((hearing) =>
    hearing.kpStage === "Conciliation" && hearing.status === "Conducted"
  );
  const pangkatConveningEvent = kpCase.events.find((event) =>
    event.stage === "Conciliation" && /conven|hearing/i.test(event.title)
  );
  const arbitrationAgreement = kpCase.events.find((event) =>
    event.stage === "Arbitration" && /agree|arbitration/i.test(event.title)
  );
  const input: Parameters<typeof kpDeadlines>[0] = {
    filedDate: kpCase.filedDate,
    initialHearingDate: mediationHearing?.hearingAt,
    mediationCompletedDate: mediationCompletion?.eventDate,
    pangkatConstitutedDate: pangkatConstitution?.eventDate,
    pangkatConvenedDate: pangkatConveningHearing?.hearingAt ?? pangkatConveningEvent?.eventDate,
    settlementDate: kpCase.settlementDate,
    arbitrationAgreementDate: arbitrationAgreement?.eventDate,
    holidays: holidays as HolidayInput[],
  };
  return kpDeadlines(input);
}
