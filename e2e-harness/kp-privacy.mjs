/**
 * Resident privacy checks for staff-only KP/IDR records and hearings.
 * Run against a fresh dev:pg server with SETUP_TOKEN=harness-token.
 */

// Hearings must be in the future, so their dates are worked out from today.
const daysAhead = (days) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
const HEARING_DAY = daysAhead(30);
const BASE = process.argv[2] ?? "http://localhost:3000";
const PASSWORD = "Kp-Privacy-2026!";
let passed = 0;
const failures = [];
function check(label, condition, detail = "") {
  if (condition) { passed++; console.log(`PASS  ${label}`); }
  else { failures.push(label); console.log(`FAIL  ${label}${detail ? ` — ${detail}` : ""}`); }
}
function jar() {
  const values = new Map();
  return {
    header: () => [...values].map(([key, value]) => `${key}=${value}`).join("; "),
    absorb(response) {
      for (const cookie of response.headers.getSetCookie?.() ?? []) {
        const pair = cookie.split(";")[0]; const index = pair.indexOf("=");
        values.set(pair.slice(0, index), pair.slice(index + 1));
      }
    },
  };
}
async function api(path, { method = "GET", body, cookies } = {}) {
  const response = await fetch(BASE + path, {
    method,
    headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(cookies ? { cookie: cookies.header() } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    redirect: "manual",
  });
  cookies?.absorb(response);
  const text = await response.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* HTML */ }
  return { status: response.status, json, text };
}
function ok(result, label, status = 200) {
  check(label, result.status === status && result.json?.ok !== false, `HTTP ${result.status}: ${result.json?.error ?? result.text.slice(0, 160)}`);
  if (result.status !== status || result.json?.ok === false) throw new Error(`${label} failed`);
  return result.json;
}

const admin = jar();
const setup = await api("/api/setup", { method: "POST", body: { token: "harness-token", name: "Privacy Test Admin", email: "privacy-admin@example.test", password: PASSWORD } });
check("fictional administrator is ready", setup.status === 200 || setup.status === 409, `HTTP ${setup.status}`);
ok(await api("/api/auth/sign-in", { method: "POST", cookies: admin, body: { email: "privacy-admin@example.test", password: PASSWORD } }), "administrator signs in");

const resident = jar();
ok(await api("/api/users", { method: "POST", body: { firstName: "Privacy", lastName: "Resident", email: "privacy-resident@example.test", password: PASSWORD } }), "fictional resident is registered");
ok(await api("/api/auth/sign-in", { method: "POST", cookies: resident, body: { email: "privacy-resident@example.test", password: PASSWORD } }), "resident signs in");
const filed = ok(await api("/api/complaints", { method: "POST", cookies: resident, body: {
  complainantName: "Fictional Privacy Resident", contact: "09170000000", address: "Fictional private address",
  category: "Noise and Nuisance", title: "Fictional privacy complaint", description: "Fictional resident-owned complaint.",
  incidentDate: "2026-12-01", barangayId: "brgy-bugui", location: "Fictional location", channel: "Online",
  involvesOthers: "Yes", persons: [{ name: "Fictional Privacy Respondent", involvement: "Person complained against" }],
} }), "resident files a fictional complaint");
const complaintId = filed.id;
const trackingNumber = filed.trackingNumber;
const before = ok(await api("/api/track", { method: "POST", body: { number: trackingNumber } }), "initial public tracking is available");
const initialUpdates = before.complaint.updates ?? [];

ok(await api(`/api/complaints/${complaintId}/kp/screen`, { method: "POST", cookies: admin, body: { staffAttested: true, conditions: {} } }), "staff attests to covered KP screening");
const kp = ok(await api(`/api/complaints/${complaintId}/kp/open`, { method: "POST", cookies: admin, body: {
  barangayCaseNo: "KP-PRIV-001", natureFor: "Fictional privacy dispute", disputeClass: "Civil",
  venueBasis: "Same barangay", venueAttested: true, respondents: [{ name: "Fictional Privacy Respondent" }],
} }), "staff opens a fictional KP case");
ok(await api(`/api/complaints/${complaintId}/idr`, { method: "POST", cookies: admin, body: {
  community: "Fictional Privacy Community", tribe: "Fictional Privacy Tribe", ancestralDomain: "Fictional Privacy Domain",
  venueBasis: "Same tribe and same ancestral domain: that domain's Council of Elders has exclusive jurisdiction.",
  hearingType: "tongtonganSapit", sameTribe: true, sameDomain: true, venueAttested: true,
  venueDetails: { sameTribe: true, sameDomain: true, location: "Fictional Private Council" },
} }), "staff opens a fictional IDR case", 201);
const idr = await api(`/api/complaints/${complaintId}/idr`, { cookies: admin });
const idrCaseId = idr.json.idrCase.id;

const kpHearing = ok(await api(`/api/complaints/${complaintId}/hearings`, { method: "POST", cookies: admin, body: {
  action: "schedule", hearingAt: `${HEARING_DAY}T09:00:00+08:00`, durationMinutes: 60,
  venue: "Fictional KP Private Venue", purpose: "KP mediation", kpCaseId: kp.kpCaseId, kpStage: "Mediation",
} }), "staff schedules a KP-linked hearing");
ok(await api(`/api/complaints/${complaintId}/hearings`, { method: "POST", cookies: admin, body: {
  action: "schedule", hearingAt: `${HEARING_DAY}T10:00:00+08:00`, durationMinutes: 60,
  venue: "Fictional IDR Private Venue", purpose: "IDR hearing", idrCaseId,
} }), "staff schedules an IDR-linked hearing");
const staffLinkedNotices = await api("/api/notifications", { cookies: admin });
check("staff receive linked-hearing notices", staffLinkedNotices.text.includes("Fictional KP Private Venue") && staffLinkedNotices.text.includes("Fictional IDR Private Venue"));
const linkedPrint = await api(`/print/complaint?id=${complaintId}`, { cookies: resident });
check("resident print hides linked hearing dates and venues", linkedPrint.status === 200 && !/Fictional KP Private Venue|Fictional IDR Private Venue|KP mediation|IDR hearing/.test(linkedPrint.text));

const residentPage = await api(`/resident/complaints/${complaintId}`, { cookies: resident });
check("resident detail remains available", residentPage.status === 200);
check("resident detail hides KP identifiers and hearing details", !/KP-PRIV-001|Fictional KP Private Venue|KP mediation/.test(residentPage.text));
check("resident detail hides IDR identifiers and hearing details", !/Fictional IDR Private Venue|IDR hearing|Fictional Private Council/.test(residentPage.text));
const residentDashboard = await api("/resident", { cookies: resident });
check("resident dashboard hides staff-only timeline titles", residentDashboard.status === 200 && !/KP hearing scheduled|IDR hearing scheduled|KP case opened|IDR case opened/.test(residentDashboard.text));
const notices = await api("/api/notifications", { cookies: resident });
check("resident notifications hide linked hearing details", !/Fictional KP Private Venue|Fictional IDR Private Venue|KP mediation|IDR hearing/.test(notices.text));
const after = ok(await api("/api/track", { method: "POST", body: { number: trackingNumber } }), "public tracking remains available after staff-only events");
check("public status/date history excludes KP and IDR events", JSON.stringify(after.complaint.updates ?? []) === JSON.stringify(initialUpdates), JSON.stringify(after.complaint.updates));

const rescheduledKp = ok(await api(`/api/complaints/${complaintId}/hearings`, { method: "POST", cookies: admin, body: {
  action: "reschedule", hearingId: kpHearing.hearingId, hearingAt: `${HEARING_DAY}T12:00:00+08:00`, durationMinutes: 60,
  venue: "Fictional KP Rescheduled Venue", purpose: "Private discussion",
} }), "staff reschedules a KP-linked hearing without repeating its link");
const rescheduledHearings = await api(`/api/complaints/${complaintId}/hearings`, { cookies: admin });
check("rescheduling preserves the KP link and stage", rescheduledHearings.json?.hearings?.some((hearing) => hearing.id === rescheduledKp.hearingId && hearing.kpCaseId === kp.kpCaseId && hearing.kpStage === "Mediation"));
const afterReschedule = ok(await api("/api/track", { method: "POST", body: { number: trackingNumber } }), "public tracking remains available after rescheduling");
check("generic wording on a rescheduled private hearing stays private", JSON.stringify(afterReschedule.complaint.updates ?? []) === JSON.stringify(initialUpdates), JSON.stringify(afterReschedule.complaint.updates));

const linkableHearing = ok(await api(`/api/complaints/${complaintId}/hearings`, { method: "POST", cookies: admin, body: {
  action: "schedule", hearingAt: `${HEARING_DAY}T13:00:00+08:00`, durationMinutes: 60,
  venue: "Fictional Linkable Venue", purpose: "Ordinary before case linkage",
} }), "an ordinary hearing is available before case linkage");
const beforeLinkage = ok(await api("/api/track", { method: "POST", body: { number: trackingNumber } }), "ordinary hearing is public before linkage");
check("ordinary hearing appears in public history before linkage", (beforeLinkage.complaint.updates?.length ?? 0) > initialUpdates.length);
ok(await api(`/api/kp/cases/${kp.kpCaseId}`, { method: "PATCH", cookies: admin, body: {
  staffAttested: true, stage: "Mediation", outcome: "Pending",
  event: { eventDate: HEARING_DAY, title: "Link existing hearing", stage: "Mediation", hearingId: linkableHearing.hearingId },
} }), "staff links an existing ordinary hearing to a KP case");
const afterLinkage = ok(await api("/api/track", { method: "POST", body: { number: trackingNumber } }), "public tracking remains available after linkage");
check("linking an existing hearing retroactively hides it publicly", JSON.stringify(afterLinkage.complaint.updates ?? []) === JSON.stringify(initialUpdates), JSON.stringify(afterLinkage.complaint.updates));
const linkedStaffRegister = await api("/api/complaints", { cookies: admin });
check("retroactive linkage stores explicit staff-only timeline metadata", linkedStaffRegister.json?.complaints?.find((item) => item.id === complaintId)?.timeline?.some((entry) => entry.hearingId === linkableHearing.hearingId && entry.staffOnly === true));
const linkedResidentPage = await api(`/resident/complaints/${complaintId}`, { cookies: resident });
check("retroactively linked hearing is hidden from the resident", !linkedResidentPage.text.includes("Fictional Linkable Venue"));
const linkedResidentNotices = await api("/api/notifications", { cookies: resident });
check("retroactive linkage hides the earlier resident hearing notice", !linkedResidentNotices.text.includes("Fictional Linkable Venue"));
const linkedStaffNotices = await api("/api/notifications", { cookies: admin });
check("retroactive linkage retains the staff notice", linkedStaffNotices.text.includes("Fictional Linkable Venue"));

// Once linkage has made the old event private, rescheduling it must inherit
// that privacy instead of creating a public ordinary replacement.
const rescheduledLinked = ok(await api(`/api/complaints/${complaintId}/hearings`, { method: "POST", cookies: admin, body: {
  action: "reschedule", hearingId: linkableHearing.hearingId, hearingAt: `${HEARING_DAY}T15:00:00+08:00`, durationMinutes: 60,
  venue: "Fictional KP Rescheduled Linkable Venue", purpose: "Private follow-up",
} }), "staff reschedules a hearing after retroactive linkage");
const rescheduledLinkedHearings = await api(`/api/complaints/${complaintId}/hearings`, { cookies: admin });
check("post-linkage reschedule inherits the KP link and stage", rescheduledLinkedHearings.json?.hearings?.some((hearing) => hearing.id === rescheduledLinked.hearingId && hearing.kpCaseId === kp.kpCaseId && hearing.kpStage === "Mediation"));
const afterLinkedReschedule = ok(await api("/api/track", { method: "POST", body: { number: trackingNumber } }), "public tracking remains available after linked reschedule");
check("linked reschedule does not republish the old ordinary event", JSON.stringify(afterLinkedReschedule.complaint.updates ?? []) === JSON.stringify(initialUpdates), JSON.stringify(afterLinkedReschedule.complaint.updates));
const linkedReschedulePage = await api(`/resident/complaints/${complaintId}`, { cookies: resident });
check("linked reschedule hides both old and new private venues", !linkedReschedulePage.text.includes("Fictional Linkable Venue") && !linkedReschedulePage.text.includes("Fictional KP Rescheduled Linkable Venue"));
const linkedRescheduleNotices = await api("/api/notifications", { cookies: resident });
check("linked reschedule does not recreate a resident private notice", !linkedRescheduleNotices.text.includes("Fictional KP Rescheduled Linkable Venue"));

const idrLinkableHearing = ok(await api(`/api/complaints/${complaintId}/hearings`, { method: "POST", cookies: admin, body: {
  action: "schedule", hearingAt: `${HEARING_DAY}T14:00:00+08:00`, durationMinutes: 60,
  venue: "Fictional IDR Linkable Venue", purpose: "Ordinary before IDR linkage",
} }), "an ordinary hearing is available before IDR linkage");
ok(await api(`/api/idr/cases/${idrCaseId}`, { method: "PATCH", cookies: admin, body: {
  event: { eventDate: HEARING_DAY, term: "Sapo (Kararag)", hearingId: idrLinkableHearing.hearingId },
} }), "staff links an existing ordinary hearing to an IDR case");
const afterIdrLinkage = ok(await api("/api/track", { method: "POST", body: { number: trackingNumber } }), "public tracking remains available after IDR linkage");
check("IDR linkage also hides the original hearing publicly", JSON.stringify(afterIdrLinkage.complaint.updates ?? []) === JSON.stringify(initialUpdates), JSON.stringify(afterIdrLinkage.complaint.updates));
const idrLinkedResidentPage = await api(`/resident/complaints/${complaintId}`, { cookies: resident });
check("IDR-linked hearing is hidden from the resident", !idrLinkedResidentPage.text.includes("Fictional IDR Linkable Venue"));
const idrLinkedResidentNotices = await api("/api/notifications", { cookies: resident });
check("IDR linkage hides the earlier resident hearing notice", !idrLinkedResidentNotices.text.includes("Fictional IDR Linkable Venue"));

const ordinaryHearing = ok(await api(`/api/complaints/${complaintId}/hearings`, { method: "POST", cookies: admin, body: {
  action: "schedule", hearingAt: `${HEARING_DAY}T11:00:00+08:00`, durationMinutes: 60,
  venue: "Fictional Public Venue", purpose: "Ordinary complaint hearing",
} }), "staff schedules an ordinary complaint hearing");
const ordinaryPage = await api(`/resident/complaints/${complaintId}`, { cookies: resident });
check("ordinary hearing remains visible to its resident", ordinaryPage.text.includes("Fictional Public Venue"));
check("resident hearing date uses the Philippine display contract", ordinaryPage.text.includes(new Date(`${HEARING_DAY}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" })) && /11:00 AM/.test(ordinaryPage.text));
check("mixed ordinary and private hearings do not expose the private venue", !ordinaryPage.text.includes("Fictional KP Rescheduled Venue") && !ordinaryPage.text.includes("Fictional IDR Private Venue"));
const ordinaryDashboard = await api("/resident", { cookies: resident });
check("resident dashboard keeps ordinary updates and hides private updates", ordinaryDashboard.text.includes("Hearing scheduled") && !/KP hearing scheduled|IDR hearing scheduled|KP case opened|IDR case opened/.test(ordinaryDashboard.text));
const beforeRejectedConversion = ok(await api("/api/track", { method: "POST", body: { number: trackingNumber } }), "ordinary hearing is public before a conversion attempt");
const rejectedConversion = await api(`/api/complaints/${complaintId}/hearings`, { method: "POST", cookies: admin, body: {
  action: "reschedule", hearingId: ordinaryHearing.hearingId, hearingAt: `${HEARING_DAY}T16:00:00+08:00`, durationMinutes: 60,
  venue: "Fictional Must Not Leak Venue", purpose: "Private conversion", kpCaseId: kp.kpCaseId, kpStage: "Mediation",
} });
check("ordinary-to-linked reschedule is refused instead of leaving a public old event", rejectedConversion.status === 409, `HTTP ${rejectedConversion.status}: ${rejectedConversion.json?.error ?? ""}`);
const afterRejectedConversion = ok(await api("/api/track", { method: "POST", body: { number: trackingNumber } }), "public tracking remains available after refused conversion");
check("refused conversion does not add or hide public hearing history", JSON.stringify(afterRejectedConversion.complaint.updates ?? []) === JSON.stringify(beforeRejectedConversion.complaint.updates ?? []));
const afterRejectedPage = await api(`/resident/complaints/${complaintId}`, { cookies: resident });
check("refused conversion leaves the ordinary hearing visible", afterRejectedPage.text.includes("Fictional Public Venue") && !afterRejectedPage.text.includes("Fictional Must Not Leak Venue"));
const ordinaryNotices = await api("/api/notifications", { cookies: resident });
check("ordinary hearing notification remains visible", ordinaryNotices.text.includes("Fictional Public Venue"));
check("ordinary hearing notice does not include private hearing venues", !ordinaryNotices.text.includes("Fictional KP Rescheduled Venue") && !ordinaryNotices.text.includes("Fictional IDR Private Venue"));
const ordinaryPrint = await api(`/print/complaint?id=${complaintId}`, { cookies: resident });
check("resident print includes the ordinary hearing but not private hearings", ordinaryPrint.status === 200 && ordinaryPrint.text.includes("Fictional Public Venue") && !ordinaryPrint.text.includes("Fictional KP Rescheduled Venue") && !ordinaryPrint.text.includes("Fictional IDR Private Venue") && !ordinaryPrint.text.includes("Fictional Linkable Venue") && !ordinaryPrint.text.includes("Fictional IDR Linkable Venue"));

console.log(`\n${passed} privacy checks passed; ${failures.length} failed`);
if (failures.length) process.exitCode = 1;
