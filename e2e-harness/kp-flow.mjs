/**
 * Real route checks against the PGlite-backed app. Start a fresh server with:
 *   SETUP_TOKEN=harness-token BARA_PGLITE_DATA_DIR=/tmp/bara-kp-pglite \
 *     npm run dev:pg -- --hostname 0.0.0.0 --port 3000
 *   node e2e-harness/kp-flow.mjs
 * Use a fresh PGlite data directory; all names and records are fictional.
 */
const BASE = process.argv[2] ?? "http://localhost:3000";
const PASSWORD = "Kp-Test-2026!";

// Keep scheduling fixtures in the future in any sandbox or local timezone.
// The API still rejects past hearings; this only prevents the fixture aging out.
function futureManilaDate(days) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(Date.now() + days * 86_400_000));
  const part = (type) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}
const kpHearingDate = futureManilaDate(30);
const idrHearingDate = futureManilaDate(31);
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
async function api(path, { method = "GET", body, cookies, raw = false } = {}) {
  const response = await fetch(BASE + path, {
    method,
    headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(cookies ? { cookie: cookies.header() } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    redirect: "manual",
  });
  if (cookies) cookies.absorb(response);
  const text = await response.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* CSV or HTML */ }
  return { status: response.status, json, text, headers: response.headers, raw };
}
function ok(result, label, status = 200) {
  check(label, result.status === status && (result.json?.ok !== false), `HTTP ${result.status}: ${result.json?.error ?? result.text.slice(0, 180)}`);
  if (result.status !== status || result.json?.ok === false) throw new Error(`${label} failed`);
  return result.json;
}
const admin = jar();
const setup = await api("/api/setup", { method: "POST", body: { token: "harness-token", name: "KP Test Municipal Admin", email: "kp-admin@example.test", password: PASSWORD } });
check("fictional municipal administrator is ready", setup.status === 200 || setup.status === 409, `HTTP ${setup.status}`);
ok(await api("/api/auth/sign-in", { method: "POST", cookies: admin, body: { email: "kp-admin@example.test", password: PASSWORD } }), "municipal admin signs in");

async function makeStaff(barangayId, email, firstName) {
  const created = await api("/api/users", { method: "POST", cookies: admin, body: { firstName, lastName: "Tester", email, role: "barangay_admin", barangayId } });
  if (created.status === 409) throw new Error(`${email} already exists; use a fresh PGlite directory`);
  ok(created, `fictional ${barangayId} administrator created`, 200);
  const token = created.json.invite?.path?.split("/").pop();
  ok(await api("/api/auth/accept-invite", { method: "POST", body: { token, password: PASSWORD, confirm: PASSWORD } }), `${barangayId} invitation claimed`);
  const cookies = jar();
  ok(await api("/api/auth/sign-in", { method: "POST", cookies, body: { email, password: PASSWORD } }), `${barangayId} administrator signs in`);
  return cookies;
}
const bugui = await makeStaff("brgy-bugui", "kp-bugui@example.test", "Bugui");
const labut = await makeStaff("brgy-labut", "kp-labut@example.test", "Labut");

async function complaint(barangayId, title) {
  const result = await api("/api/complaints", { method: "POST", cookies: admin, body: {
    complainantName: `Fictional Complainant ${title}`, contact: "09170000000", address: "Fictional address",
    category: "Noise and Nuisance", title, description: "Fictional route-test complaint; not a real case.",
    incidentDate: "2026-12-01", barangayId, location: `Barangay ${barangayId}`, channel: "Walk-in",
    involvesOthers: "Yes", persons: [{ name: `Fictional Respondent ${title}`, involvement: "Person complained against" }],
  } });
  return ok(result, `fictional complaint ${title} filed`);
}
const first = await complaint("brgy-bugui", "KP scope one");
const second = await complaint("brgy-labut", "KP scope two");
check("cross-barangay screening is refused", (await api(`/api/complaints/${second.id}/kp/screen`, { method: "POST", cookies: bugui, body: { staffAttested: true, conditions: {} } })).status === 404);

const sensitive = await api(`/api/complaints/${first.id}/kp/screen`, { method: "POST", cookies: bugui, body: { staffAttested: true, conditions: { vawc: true } } });
ok(sensitive, "sensitive screening is recorded", 200);
check("sensitive screening blocks KP opening", sensitive.json.canOpen === false && sensitive.json.screening?.sensitive === true);
check("sensitive screening cannot be opened as a KP case", (await api(`/api/complaints/${first.id}/kp/open`, { method: "POST", cookies: bugui, body: { barangayCaseNo: "NO", natureFor: "No", disputeClass: "Civil", venueBasis: "Same barangay", respondents: [{ name: "No" }] } })).status === 409);
ok(await api(`/api/complaints/${first.id}/kp/screen`, { method: "POST", cookies: bugui, body: { staffAttested: true, conditions: {} } }), "covered screening can be attested after review");
check("invalid KP filing date is refused instead of defaulting", (await api(`/api/complaints/${first.id}/kp/open`, { method: "POST", cookies: bugui, body: { barangayCaseNo: "BAD-DATE", natureFor: "Invalid date", disputeClass: "Civil", venueBasis: "Same barangay", venueAttested: true, filedDate: "not-a-date", respondents: [{ name: "Fictional Respondent" }] } })).status === 400);
const opened = await api(`/api/complaints/${first.id}/kp/open`, { method: "POST", cookies: bugui, body: {
  barangayCaseNo: "KP-TEST-001", natureFor: "Fictional neighbor dispute", disputeClass: "Civil", venueBasis: "Same barangay",
  filedDate: "2026-12-01", venueAttested: true, respondents: [{ name: "Fictional Respondent One" }],
} });
ok(opened, "scoped KP case opens", 200);
const kpId = opened.json.kpCaseId;
check("opening KP keeps complaint In Progress", (await api(`/api/complaints`, { cookies: bugui })).json.complaints.find((item) => item.id === first.id)?.status === "In Progress");
check("cross-barangay KP update is refused", (await api(`/api/kp/cases/${kpId}`, { method: "PATCH", cookies: labut, body: { stage: "Mediation" } })).status === 404);

const hearing = await api(`/api/complaints/${first.id}/hearings`, { method: "POST", cookies: bugui, body: {
  action: "schedule", hearingAt: `${kpHearingDate}T09:00:00+08:00`, durationMinutes: 60,
  venue: "Fictional Barangay Hall", purpose: "KP mediation", kpCaseId: kpId, kpStage: "Mediation",
} });
ok(hearing, "KP hearing is scheduled as an event", 200);
const hearingId = hearing.json.hearingId;
const hearings = await api(`/api/complaints/${first.id}/hearings`, { cookies: bugui });
check("KP hearing link is persisted", hearings.json.hearings.some((item) => item.id === hearingId && item.kpCaseId === kpId));
ok(await api(`/api/kp/cases/${kpId}`, { method: "PATCH", cookies: bugui, body: { staffAttested: true, stage: "Mediation", outcome: "Pending", event: { eventDate: kpHearingDate, title: "Fictional mediation", stage: "Mediation", hearingId } } }), "KP stage event updates");

const secondScreen = await api(`/api/complaints/${second.id}/kp/screen`, { method: "POST", cookies: labut, body: { staffAttested: true, conditions: {} } });
ok(secondScreen, "second barangay screening");
const secondOpen = await api(`/api/complaints/${second.id}/kp/open`, { method: "POST", cookies: labut, body: { barangayCaseNo: "KP-TEST-002", natureFor: "Fictional second dispute", disputeClass: "Criminal", venueBasis: "Same barangay", filedDate: "2026-12-02", venueAttested: true, respondents: [{ name: "Fictional Respondent Two" }] } });
ok(secondOpen, "second barangay KP case opens");

const rosterIds = [];
for (let index = 0; index < 4; index += 1) {
  const roster = await api("/api/kp/lupon", { method: "POST", cookies: bugui, body: {
    barangayId: "brgy-bugui", name: `Fictional Lupon Member ${index + 1}`,
    appointmentDate: "2026-01-15",
  } });
  ok(roster, `fictional Lupon roster member ${index + 1} is recorded`);
  rosterIds.push(roster.json.id);
}
for (let index = 0; index < 3; index += 1) {
  ok(await api("/api/kp/pangkat", { method: "POST", cookies: bugui, body: {
    kpCaseId: kpId, luponMemberId: rosterIds[index], role: index === 0 ? "Chairman" : index === 1 ? "Secretary" : "Member",
    selectionDate: "2026-12-03",
  } }), `Pangkat member ${index + 1} is selected`);
}
check("a fourth Pangkat member is refused", (await api("/api/kp/pangkat", { method: "POST", cookies: bugui, body: {
  kpCaseId: kpId, luponMemberId: rosterIds[3], role: "Member", selectionDate: "2026-12-03",
} })).status === 409);
ok(await api("/api/kp/lupon", { method: "POST", cookies: bugui, body: {
  id: rosterIds[3], barangayId: "brgy-bugui", name: "Fictional Lupon Member 4",
  appointmentDate: "2026-01-15", action: "withdraw", withdrawalDate: "2026-12-04", withdrawalGrounds: "Fictional roster review",
} }), "fictional Lupon withdrawal is recorded");
check("an inactive roster member cannot join a Pangkat", (await api("/api/kp/pangkat", { method: "POST", cookies: bugui, body: {
  kpCaseId: kpId, luponMemberId: rosterIds[3], role: "Member", selectionDate: "2026-12-05",
} })).status === 409);

check("invalid IDR filing date is refused instead of defaulting", (await api(`/api/complaints/${second.id}/idr`, { method: "POST", cookies: labut, body: { community: "Fictional Community", tribe: "Fictional Tribe", ancestralDomain: "Fictional Domain", venueBasis: "Same tribe and same ancestral domain: that domain's Council of Elders has exclusive jurisdiction.", hearingType: "tongtonganSapit", sameTribe: true, sameDomain: true, venueAttested: true, filedDate: "not-a-date" } })).status === 400);
const idrOpen = await api(`/api/complaints/${second.id}/idr`, { method: "POST", cookies: labut, body: {
  community: "Fictional Community", tribe: "Fictional Tribe", ancestralDomain: "Fictional Domain",
  tribalLeader: "Fictional Leader", documenter: "Fictional Documenter", elders: ["Fictional Elder"],
  venueBasis: "Same tribe and same ancestral domain: that domain's Council of Elders has exclusive jurisdiction.",
  hearingType: "tongtonganSapit", sameTribe: true, sameDomain: true, venueAttested: true,
  venueDetails: { sameTribe: true, sameDomain: true, location: "Fictional Council Chambers" },
} });
ok(idrOpen, "IDR case opens with structured community data", 201);
const idrId = idrOpen.json.idrCase.id;
check("invalid IDR term is refused", (await api(`/api/idr/cases/${idrId}`, { method: "PATCH", cookies: labut, body: { event: { eventDate: idrHearingDate, term: "Invented term" } } })).status === 400);
check("IDR venue rule must match tribe and domain facts", (await api(`/api/idr/cases/${idrId}`, { method: "PATCH", cookies: labut, body: { venueBasis: "Different tribes: traditionally at the boundary or a neutral site agreed by both Councils.", sameTribe: true, sameDomain: true, venueAttested: true } })).status === 400);
check("IDR disposition requires elder attestation", (await api(`/api/idr/cases/${idrId}`, { method: "PATCH", cookies: labut, body: { event: { eventDate: idrHearingDate, term: "Sapo (Kararag)", dispositionType: "Gift", dispositionNotes: "Not attested" } } })).status === 400);
check("IDR venue facts are persisted", idrOpen.json.idrCase.venueDetails?.location === "Fictional Council Chambers");
const idrHearing = await api(`/api/complaints/${second.id}/hearings`, { method: "POST", cookies: labut, body: { action: "schedule", hearingAt: `${idrHearingDate}T09:00:00+08:00`, venue: "Fictional Community Hall", purpose: "IDR hearing", idrCaseId: idrId } });
ok(idrHearing, "IDR hearing reuses hearing events", 200);
ok(await api(`/api/idr/cases/${idrId}`, { method: "PATCH", cookies: labut, body: { stage: "Hearing", outcome: "Pending", event: { eventDate: idrHearingDate, term: "Sapo (Kararag)", hearingId: idrHearing.json.hearingId, dispositionType: "Gift", dispositionNotes: "Fictional elder-decided gift", elderAttested: true } } }), "exact IDR term and elder-attested disposition save");

check("invalid referral release date is refused instead of defaulting", (await api(`/api/complaints/${first.id}/referrals`, { method: "POST", cookies: bugui, body: { destination: "Fictional agency", clientType: "WC", releasedDate: "not-a-date" } })).status === 400);
check("invalid referral client type is refused instead of defaulting", (await api(`/api/complaints/${first.id}/referrals`, { method: "POST", cookies: bugui, body: { destination: "Fictional agency", clientType: "XX", releasedDate: "2026-12-01" } })).status === 400);
const referral = await api(`/api/complaints/${first.id}/referrals`, { method: "POST", cookies: bugui, body: { destination: "Fictional agency", clientType: "WC", trackingReference: first.trackingNumber, releasedDate: "2026-12-01", walkInName: "Fictional Walk-in" } });
ok(referral, "referral record is created", 201);
check("referral follow-up is 20 working days after release", referral.json.referral.followUpDate === "2026-12-29", referral.json.referral.followUpDate);
check("cross-barangay referral read is refused", (await api(`/api/complaints/${second.id}/referrals`, { cookies: bugui })).status === 404);

const holiday = await api("/api/kp/holidays", { method: "POST", cookies: admin, body: { date: "2026-12-25", name: "Fictional holiday" } });
ok(holiday, "super admin configures a holiday", 200);
check("barangay admin cannot configure holidays", (await api("/api/kp/holidays", { method: "POST", cookies: bugui, body: { date: "2026-12-26", name: "Not allowed" } })).status === 403);
check("referral update refuses an invalid release date", (await api(`/api/referrals/${referral.json.referral.id}`, { method: "PATCH", cookies: bugui, body: { releasedDate: "2026-02-30" } })).status === 400);
check("referral update refuses an invalid client type", (await api(`/api/referrals/${referral.json.referral.id}`, { method: "PATCH", cookies: bugui, body: { clientType: "XX" } })).status === 400);
const referralWithHoliday = await api(`/api/referrals/${referral.json.referral.id}`, { method: "PATCH", cookies: bugui, body: { releasedDate: "2026-12-01" } });
ok(referralWithHoliday, "referral release and follow-up can be updated");
check("referral follow-up uses configured working-day holidays", referralWithHoliday.json.referral.followUpDate === "2026-12-30", referralWithHoliday.json.referral.followUpDate);
check("referral letter remains pending source verification", referralWithHoliday.json.referral.letterTemplateStatus === "pending-source-verification");

const year = new Date().getUTCFullYear(); const quarter = Math.floor(new Date().getUTCMonth() / 3) + 1;
const municipalCsv = await api(`/api/reports/kp-compliance?year=${year}&quarter=${quarter}&format=csv`, { cookies: admin });
check("municipal CSV includes both fictional barangays", municipalCsv.status === 200 && municipalCsv.text.includes("Bugui") && municipalCsv.text.includes("Labut"), `HTTP ${municipalCsv.status}`);
const scopedCsv = await api(`/api/reports/kp-compliance?year=${year}&quarter=${quarter}&format=csv`, { cookies: bugui });
check("barangay CSV excludes the other barangay", scopedCsv.status === 200 && scopedCsv.text.includes("Bugui") && !scopedCsv.text.includes("Labut"), `HTTP ${scopedCsv.status}`);
check("resident cannot export KP report", (await api(`/api/reports/kp-compliance?format=csv`, { cookies: jar() })).status === 401);

await api("/api/admin/config", { method: "POST", cookies: admin, body: { action: "permission", role: "barangay_admin", capability: "manage_kp_cases", allowed: false } });
check("withdrawn KP capability is enforced", (await api(`/api/complaints/${first.id}/kp/screen`, { method: "POST", cookies: bugui, body: { staffAttested: true, conditions: {} } })).status === 403);
await api("/api/admin/config", { method: "POST", cookies: admin, body: { action: "permission", role: "barangay_admin", capability: "manage_kp_cases", allowed: true } });

console.log(`\n${passed} route checks passed; ${failures.length} failed`);
if (failures.length) process.exitCode = 1;
