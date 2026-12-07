/**
 * Preview seeder — one office with real-looking records.
 *
 * This is **not** part of the application. It exists so the standing preview
 * has something honest to display: twelve real barangays (seeded by the app),
 * a municipal administrator, a barangay administrator, a resident account, and
 * a spread of complaints in every life-cycle stage the system actually uses.
 *
 * It talks to the app through its own HTTP API — the same routes a person
 * clicks — so nothing here can create a state the interface could not.
 *
 *   node scripts/seed-preview.mjs [baseUrl]
 *
 * Safe to re-run: setup returns 409 once an administrator exists and the
 * script continues from there.
 */
const BASE = process.argv[2] ?? "http://localhost:3000";
const SETUP_TOKEN = process.env.SETUP_TOKEN ?? "harness-token-123";
const ADMIN = { email: "admin@lidlidda.gov.ph", password: "Civic-Office-2026!" };
const STAFF = { email: "poblacion@lidlidda.gov.ph", password: "Barangay-Office-26!" };
const RESIDENT = { email: "juana.santos@example.com", password: "Resident-Portal-26!" };

let cookie = "";
function setCookie(res) {
  const c = res.headers.getSetCookie?.() ?? [];
  if (c.length) cookie = c.map((x) => x.split(";")[0]).join("; ");
}
async function call(path, { body, method, useCookie = true } = {}) {
  const res = await fetch(BASE + path, {
    method: method ?? (body ? "POST" : "GET"),
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(useCookie && cookie ? { cookie } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    redirect: "manual",
  });
  setCookie(res);
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = undefined;
  }
  return { status: res.status, json, text };
}

const log = (label, ok, extra = "") =>
  console.log(`${ok ? "ok  " : "..  "} ${label}${extra ? ` — ${extra}` : ""}`);

// --- schema + first administrator -------------------------------------------
await call("/api/setup", { method: "GET", useCookie: false });
log("schema created", true);

const setup = await call("/api/setup", {
  useCookie: false,
  body: { token: SETUP_TOKEN, name: "Maria Villanueva", email: ADMIN.email, password: ADMIN.password },
});
log("municipal administrator", setup.status === 200 || setup.json?.error?.includes("already"), setup.json?.error ?? "");

const signIn = await call("/api/auth/sign-in", { body: ADMIN, useCookie: false });
if (!signIn.json?.ok) {
  console.error("Could not sign in as the administrator. Stop here rather than seeding a half office.");
  process.exit(1);
}
log("signed in as administrator", true);

// --- staff and residents ----------------------------------------------------
const people = [
  { firstName: "Ramon", lastName: "Bautista", email: STAFF.email, role: "barangay_admin", barangayId: "brgy-poblacion", password: STAFF.password },
  { firstName: "Juana", lastName: "Santos", email: RESIDENT.email, role: "resident", password: RESIDENT.password, contact: "0917 555 0142", address: "Poblacion, Lidlidda" },
];
const created = {};
for (const person of people) {
  const res = await call("/api/users", { body: person });
  created[person.email] = res;
  log(`account ${person.role}: ${person.firstName} ${person.lastName}`, res.json?.ok === true, res.json?.error ?? "");
}

// A staff account created by an administrator has no password until it accepts
// its invitation, so the barrier for this demo account is cleared the documented
// way: create it, read the invitation the API returns, and accept it with the
// password a barangay office would choose.
const invite = created[STAFF.email]?.json?.invite?.path;
if (invite) {
  const token = invite.split("/").pop();
  const accepted = await call("/api/auth/accept-invite", {
    useCookie: false,
    body: { token, password: STAFF.password, confirm: STAFF.password },
  });
  log("barangay administrator invitation accepted", accepted.json?.ok === true, accepted.json?.error ?? "");
} else if (
  /already exists|already administers/.test(created[STAFF.email]?.json?.error ?? "")
) {
  // The account exists but may never have set a password (the invitation was
  // issued once, to a screen nobody kept open). Re-issue, then accept, so the
  // preview always has a working barangay login.
  const list = await call("/api/users");
  const staff = (list.json?.users ?? []).find((u) => u.email === STAFF.email);
  if (staff) {
    const issued = await call("/api/auth/invite", { body: { userId: staff.id } });
    const path = issued.json?.path ?? issued.json?.invite?.path;
    if (path) {
      const accepted = await call("/api/auth/accept-invite", {
        useCookie: false,
        body: {
          token: path.split("/").pop(),
          password: STAFF.password,
          confirm: STAFF.password,
        },
      });
      log(
        "barangay administrator password set",
        accepted.json?.ok === true,
        accepted.json?.error ?? ""
      );
    }
  }
} else {
  log("barangay administrator already set up", true);
}

// --- complaints -------------------------------------------------------------
const complaints = [
  {
    title: "Clogged canal along Rizal Street is flooding the crossing",
    category: "Road and Drainage",
    barangayId: "brgy-poblacion",
    channel: "Online",
    description:
      "The canal in front of the market entrance has been blocked by silt and plastic for three weeks. Every afternoon rain floods the crossing and vehicles cannot pass. Two tricycle drivers have already slipped.",
    incidentDate: "2026-11-18",
    location: "Rizal Street, in front of the public market",
    complainantName: "Juana Santos",
    contact: "0917 555 0142",
    address: "Poblacion, Lidlidda",
    status: "In Progress",
    priority: "Urgent",
  },
  {
    title: "Streetlight out at the barangay hall approach",
    category: "Street Lighting",
    barangayId: "brgy-poblacion",
    channel: "Walk-in",
    description:
      "The lamp post at the corner before the barangay hall has not lit for over a week. The approach is dark by six in the evening and residents walking home from the market cannot see the drainage gap.",
    incidentDate: "2026-11-24",
    location: "Approach to the Poblacion barangay hall",
    complainantName: "Andres Dela Cruz",
    contact: "0918 220 7710",
    address: "Poblacion, Lidlidda",
    status: "Under Review",
    priority: "Normal",
  },
  {
    title: "Uncollected garbage behind the elementary school",
    category: "Waste Management",
    barangayId: "brgy-angad",
    channel: "Online",
    description:
      "Household waste has been dumped behind the school fence since the collection schedule changed. The pile is now attracting dogs and flies, and the smell reaches the classrooms.",
    incidentDate: "2026-11-20",
    location: "Rear fence of Angad Elementary School",
    complainantName: "Elena Ramos",
    contact: "0920 114 3390",
    address: "Angad, Lidlidda",
    status: "Hearing Scheduled",
    priority: "Normal",
  },
  {
    title: "Stray dogs near the waiting shed",
    category: "Animal Control",
    barangayId: "brgy-angad",
    channel: "Walk-in",
    description:
      "Four stray dogs have been staying under the waiting shed on the highway. Schoolchildren wait there in the morning and one child was chased last week.",
    incidentDate: "2026-11-27",
    location: "Highway waiting shed, Angad",
    complainantName: "Pedro Aquino",
    contact: "0921 330 8812",
    address: "Angad, Lidlidda",
    status: "Resolved",
    priority: "Urgent",
  },
  {
    title: "Damaged box culvert on the farm-to-market road",
    category: "Public Infrastructure",
    barangayId: "brgy-labut",
    channel: "Online",
    description:
      "The culvert cover has cracked and one side has collapsed into the channel. It is wide enough that a motorcycle wheel could drop into it after dark.",
    incidentDate: "2026-11-11",
    location: "Farm-to-market road, Labut",
    complainantName: "Rosario Lim",
    contact: "0917 884 0021",
    address: "Labut, Lidlidda",
    status: "Closed",
    priority: "Normal",
  },
  {
    title: "Karaoke noise past permitted hours",
    category: "Noise and Nuisance",
    barangayId: "brgy-carasi",
    channel: "Online",
    description:
      "A neighbour runs a videoke machine until two in the morning on weekdays. Requests to lower the volume have been ignored and the sound carries to three houses.",
    incidentDate: "2026-11-29",
    location: "Sitio Centro, Carasi",
    complainantName: "Anonymous",
    contact: "",
    address: "",
    status: "Submitted",
    priority: "Normal",
    anonymous: true,
  },
  {
    title: "Low water pressure in the upper sitios",
    category: "Water Supply",
    barangayId: "brgy-suysuyan",
    channel: "Walk-in",
    description:
      "Water reaches the upper sitios only between one and four in the morning. Households have been storing water since the second week of November.",
    incidentDate: "2026-11-08",
    location: "Upper sitios, Suysuyan",
    complainantName: "Tomas Rivera",
    contact: "0935 220 1187",
    address: "Suysuyan, Lidlidda",
    status: "Rejected",
    priority: "Normal",
  },
  {
    title: "Stagnant water beside the health centre",
    category: "Sanitation",
    barangayId: "brgy-poblacion",
    channel: "Walk-in",
    description:
      "Water has been standing in the lot beside the health centre since the last typhoon. Mosquito breeding is the worry; the staff have asked twice for it to be drained.",
    incidentDate: "2026-11-15",
    location: "Lot beside the rural health centre",
    complainantName: "Dr. Lourdes Bello",
    contact: "0917 660 4432",
    address: "Poblacion, Lidlidda",
    status: "Reopened",
    priority: "Urgent",
  },
];

// Re-running must not double-file the office. Read the register once and skip
// any title it already holds.
const existing = await call("/api/complaints");
const knownTitles = new Set((existing.json?.complaints ?? []).map((c) => c.title));

const filed = [];
for (const item of complaints) {
  if (knownTitles.has(item.title)) {
    const match = (existing.json?.complaints ?? []).find((c) => c.title === item.title);
    filed.push({ ...item, id: match.id, trackingNumber: match.trackingNumber });
    log(`already filed: ${item.title.slice(0, 50)}`, true);
    continue;
  }
  const body = {
    complainantName: item.complainantName,
    contact: item.contact,
    address: item.address,
    category: item.category,
    title: item.title,
    description: item.description,
    incidentDate: item.incidentDate,
    barangayId: item.barangayId,
    location: item.location,
    channel: item.channel,
    priority: item.priority,
    isAnonymous: item.anonymous === true,
  };
  const res = await call("/api/complaints", { body });
  if (res.json?.ok && res.json.id) {
    filed.push({ ...item, id: res.json.id, trackingNumber: res.json.trackingNumber });
    log(`filed: ${item.title.slice(0, 52)}`, true);
  } else {
    log(`filed: ${item.title.slice(0, 52)}`, false, res.json?.error ?? `HTTP ${res.status}`);
  }
}

// --- move the records through their stages ---------------------------------
// Every transition below is one the interface offers, in the order it offers
// them, so the timelines read as real office work rather than as edits.
const stages = [
  ["is flooding the crossing", [
    { status: "Under Review", remarks: "Reviewed at the counter. Referred to the engineering aide." },
    { status: "In Progress", remarks: "Declogging scheduled with the barangay maintenance team." },
  ]],
  ["barangay hall approach", [
    { status: "Under Review", remarks: "Logged for the electrician's next round." },
  ]],
  ["behind the elementary school", [
    { status: "Under Review", remarks: "Verified on site with the barangay health worker." },
    { hearing: true, hearingAt: "2026-12-12 09:00", hearingWhere: "Angad Barangay Hall" },
  ]],
  ["waiting shed", [
    { status: "Under Review", remarks: "Confirmed with the waiting shed caretaker." },
    { status: "In Progress", remarks: "City veterinarian contacted for impounding." },
    { status: "Resolved", remarks: "Four dogs impounded and the shed cleaned." },
  ]],
  ["farm-to-market road", [
    { status: "Under Review", remarks: "Measured and photographed for the works request." },
    { status: "In Progress", remarks: "Culvert cover replaced with reinforced slab." },
    { status: "Resolved", remarks: "Repair finished and inspected." },
    { status: "Closed", remarks: "Complainant confirmed the repair on site." },
  ]],
  ["Stagnant water", [
    { status: "Under Review", remarks: "Health centre request endorsed to the sanitary inspector." },
    { status: "In Progress", remarks: "Drainage channel cleared and treated." },
    { status: "Resolved", remarks: "Standing water drained." },
    { status: "Reopened", remarks: "Complainant reports water returning after rain." },
  ]],
];

for (const [needle, moves] of stages) {
  const record = filed.find((f) => f.title.includes(needle));
  if (!record) continue;
  for (const move of moves) {
    const body = move.hearing
      ? { action: "hearing", hearingAt: move.hearingAt, hearingWhere: move.hearingWhere }
      : { action: "status", status: move.status, remarks: move.remarks };
    const res = await call(`/api/complaints/${record.id}`, { body });
    if (!res.json?.ok) log(`stage ${record.title.slice(0, 40)} → ${move.status ?? "hearing"}`, false, res.json?.error ?? `HTTP ${res.status}`);
  }
  log(`stages: ${record.title.slice(0, 52)}`, true, moves.map((m) => m.status ?? "hearing").join(" → "));
}

const rejectTarget = filed.find((f) => f.title.includes("Low water pressure"));
if (rejectTarget) {
  const res = await call(`/api/complaints/${rejectTarget.id}`, {
    body: { action: "status", status: "Rejected", remarks: "The concern belongs to the water district, not the barangay. Referred and closed." },
  });
  log("rejection recorded with its reason", res.json?.ok === true, res.json?.error ?? "");
}

// --- the resident's own filings ---------------------------------------------
// A resident portal with no records of its own is a dead screen. These are
// filed through the resident session, so they belong to that account, and one
// is moved forward by staff so the resident view shows real progress.
{
  const residentCookie = cookie;
  const mine = [
    {
      title: "Broken street light outside our gate on Mabini Street",
      category: "Street Lighting",
      incidentDate: "2026-12-01",
      location: "Mabini Street, Poblacion",
      description:
        "The lamp outside our gate has been out for over a week. The stretch is completely dark after six in the evening and the children walk home along it.",
    },
    {
      title: "Trash piling up at the corner sari-sari store",
      category: "Waste Management",
      incidentDate: "2026-12-03",
      location: "Corner of Mabini and Bonifacio Streets",
      description:
        "Bags of household waste have been left at the corner since the last collection was missed. It has started to smell and the sacks are torn open.",
    },
  ];
  const signedIn = await call("/api/auth/sign-in", { body: RESIDENT, useCookie: false });
  // Re-running the seeder must not file the same report twice, so ask the
  // resident's own dashboard what it already shows.
  const dashboard = signedIn.json?.ok
    ? await call("/resident", { useCookie: true })
    : { text: "" };
  const alreadyReported = mine.filter((item) => dashboard.text.includes(item.title));
  if (signedIn.json?.ok) {
    for (const item of alreadyReported) log(`resident already reported: ${item.title.slice(0, 40)}`, true);
    for (const item of mine.filter((m) => !alreadyReported.includes(m))) {
      const res = await call("/api/complaints", {
        body: {
          ...item,
          barangayId: "brgy-poblacion",
          channel: "Online",
          complainantName: "Juana Santos",
          contact: "0917 555 0142",
          address: "Poblacion, Lidlidda",
        },
      });
      log(`resident filed: ${item.title.slice(0, 48)}`, res.json?.ok === true, res.json?.error ?? "");
      if (res.json?.ok && res.json.id) filed.push({ ...item, id: res.json.id });
    }
  }
  cookie = residentCookie;

  // Staff move one resident filing forward so the portal shows a record that
  // has actually been looked at. Resolve ids from the dashboard, so a re-run
  // finds the same records instead of filing them again.
  const backToStaff = await call("/api/auth/sign-in", { body: ADMIN, useCookie: false });
  if (backToStaff.json?.ok) {
    const residentIds = [...dashboard.text.matchAll(/\/resident\/complaints\/(cmp-[\w-]+)/g)].map((m) => m[1]);
    const uniqueIds = [...new Set(residentIds)].reverse(); // oldest first
    if (uniqueIds[0]) {
      await call(`/api/complaints/${uniqueIds[0]}`, {
        body: { action: "status", status: "Under Review", remarks: "Logged for the electrician's next round." },
      });
      log("staff reviewed a resident report", true);
    }
    if (uniqueIds[1]) {
      await call(`/api/complaints/${uniqueIds[1]}`, {
        body: { action: "status", status: "In Progress", remarks: "Collection crew asked to clear the corner." },
      });
      log("staff moved a resident report forward", true);
    }
  }
}

console.log(`\n${filed.length} records in the office.`);
console.log(`  administrator  ${ADMIN.email} / ${ADMIN.password}`);
console.log(`  barangay staff ${STAFF.email} / ${STAFF.password}`);
console.log(`  resident       ${RESIDENT.email} / ${RESIDENT.password}`);
