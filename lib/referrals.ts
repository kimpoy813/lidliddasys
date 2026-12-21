import { addWorkingDays, KP_DEADLINE_DAYS, type HolidayInput } from "@/lib/kp";

export const REFERRAL_CLIENT_TYPES = ["WC", "LC", "PC", "OC"] as const;
export type ReferralClientType = (typeof REFERRAL_CLIENT_TYPES)[number];
export const REFERRAL_RESPONSE_STATUSES = [
  "Awaiting response",
  "Response received",
  "No response",
  "Closed",
] as const;

/** Prefixes are display metadata only; the BaraAction reference remains the key. */
export function referralClientTypeForChannel(channel: string): ReferralClientType {
  return channel === "Walk-in" ? "WC" : channel === "Online" ? "OC" : "LC";
}

export function referralFollowUpDate(releasedDate: string, holidays: HolidayInput[] = []): string {
  return addWorkingDays(releasedDate, KP_DEADLINE_DAYS.referralFollowUpWorkingDays, holidays);
}

export function referralDisplayReference(
  trackingReference: string,
  clientType?: ReferralClientType,
  showPrefix = false
): string {
  const reference = trackingReference.trim();
  return showPrefix && clientType ? `${clientType}-${reference}` : reference;
}
