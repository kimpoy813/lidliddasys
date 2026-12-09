/**
 * Complaint intake, end to end, against a real PostgreSQL engine.
 *
 * This is the flow the reported fault went through: sign in, record a walk-in
 * complaint, then open the pages the confirmation screen links to. It covers
 * the two things that made that fault hard to see:
 *
 *   - a deployment whose tables predate a release. `CREATE TABLE IF NOT EXISTS`
 *     never alters an existing table, so `complaints` could be missing the
 *     columns the insert names. Every filing was rejected, and the missing row
 *     showed up afterwards as a not-found page. The schema now upgrades itself
 *     on boot, and /api/health reports the condition instead of "ok".
 *
 *   - a read that failed being presented as "no records" or "not found". The
 *     register and the detail page now distinguish an empty result from an
 *     unreadable one.
 *
 * Run it with:
 *   npm run dev:pg        (in one terminal: BARA_PGLITE_LEGACY=1 for the
 *                          upgrade case, plain for the fresh case)
 *   node e2e-harness/complaint-flow.mjs
 *
 * It needs the harness dependencies (npm install in e2e-harness/).
 */
import { readFileSync } from "node:fs";

const BASE = process.argv[2] ?? "http://localhost:3000";
const adminEmail = "admin@lidlidda.gov.ph";
const SETUP_TOKEN = process.env.SETUP_TOKEN ?? "harness-token";

let pass = 0;
const failures = [];
const check = (label, ok, detail = "") => {
  if (ok) pass++;
  else failures.push(`${label}${detail ? ` — ${detail}` : ""}`);
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${detail ? ` — ${detail}` : ""}`);
};

/** A cookie jar just large enough for this: one session at a time. */
function jar() {
  const store = new Map();
  return {
    header: () =>
      Array.from(store, ([k, v]) => `${k}=${v}`).join("; "),
    absorb: (response) => {
      for (const cookie of response.headers.getSetCookie?.() ?? []) {
        const [pair] = cookie.split(";");
        const index = pair.indexOf("=");
        store.set(pair.slice(0, index), pair.slice(index + 1));
      }
    },
  };
}

async function api(path, { method = "GET", body, cookies } = {}) {
  const response = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(cookies ? { cookie: cookies.header() } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    redirect: "manual",
  });
  const text = await response.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* html */
  }
  if (cookies) cookies.absorb(response);
  return { status: response.status, json, text };
}

async function page(path, cookies) {
  const response = await fetch(`${BASE}${path}`, {
    headers: cookies ? { cookie: cookies.header() } : {},
    redirect: "manual",
  });
  const text = await response.text();
  if (cookies) cookies.absorb(response);
  return { status: response.status, text };
}

async function verifyComplaint(cookies, trackingNumber) {
  return api("/api/complaints/verify", {
    method: "POST",
    cookies,
    body: { trackingNumber, purpose: "manage" },
  });
}

const has = (text, needle) => text.includes(needle);

/**
 * Whether a page actually rendered the record.
 *
 * Asserting on the tracking number alone is not enough: the app's error pages
 * embed their own metadata, and in development Next serves the 404 component's
 * copy alongside the real page. The complainant's name and the incident
 * location only appear when the record itself was rendered, so those are what
 * the scoping checks look for.
 */
const showsRecord = (text, complaint) =>
  has(text, complaint.complainantName) && has(text, complaint.incidentLocation);

// --- 1. A fresh deployment can be set up and signed into -------------------
const admin = jar();
const setup = await api("/api/setup", {
  method: "POST",
  body: {
    name: "Municipal Admin",
    email: adminEmail,
    password: "Lidlidda-2026!",
    token: SETUP_TOKEN,
  },
  cookies: admin,
});
// 409 is the expected answer when an administrator already exists — the setup
// endpoint refusing a second one is correct, not a failure of this check.
check(
  "an administrator exists (setup created one, or refused to overwrite it)",
  (setup.status === 200 && setup.json?.ok === true) ||
    (setup.status === 409 && /already exists/i.test(setup.json?.error ?? "")),
  `status ${setup.status}`
);

const signIn = await api("/api/auth/sign-in", {
  method: "POST",
  body: { email: "admin@lidlidda.gov.ph", password: "Lidlidda-2026!" },
  cookies: admin,
});
check("the administrator can sign in", signIn.json?.ok === true);

// --- 2. Health reports a state, not just connectivity ----------------------
const health = await api("/api/health");
check(
  "health reports the schema as current",
  health.json?.status === "ok",
  `${health.json?.status}${health.json?.missing ? ` missing ${health.json.missing.join(",")}` : ""}`
);

// --- 3. A walk-in complaint is recorded and readable -----------------------
const filing = await api("/api/complaints", {
  method: "POST",
  cookies: admin,
  body: {
    complainantName: "Maria Santos",
    contact: "09171112222",
    address: "Poblacion, Lidlidda",
    anonymous: false,
    category: "Street Lighting",
    title: "Street lamp out for a week",
    description:
      "The lamp on the corner has been out for a week and the road is dark at night.",
    incidentDate: "2026-12-01",
    barangayId: "brgy-poblacion",
    location: "Main Street corner",
    landmark: "Near the chapel",
    priority: "Normal",
    channel: "Walk-in",
  },
});
check(
  "a walk-in complaint is accepted",
  filing.status === 200 && filing.json?.ok === true,
  `/api/complaints → ${filing.status} ${filing.json?.error ?? ""}`
);

const id = filing.json?.id;
const tracking = filing.json?.trackingNumber;
const initialVerification = tracking
  ? await verifyComplaint(admin, tracking)
  : { status: 0, json: null };
check(
  "the municipal administrator verifies the tracking number before opening the case",
  initialVerification.status === 200 && initialVerification.json?.ok === true,
  `status ${initialVerification.status}`
);

const filed = {
  complainantName: "Maria Santos",
  incidentLocation: "Main Street corner",
};

if (id) {
  const detail = await page(`/admin/complaints/${id}`, admin);
  check(
    "the detail page the confirmation links to shows the record",
    showsRecord(detail.text, filed),
    `status ${detail.status}`
  );

  const print = await page(`/print/complaint?id=${id}`, admin);
  check(
    "the acknowledgment prints that same record",
    print.status === 200 && showsRecord(print.text, filed),
    `status ${print.status}`
  );
} else {
  check("the detail page the confirmation links to shows the record", false, "no id returned");
  check("the acknowledgment prints that same record", false, "no id returned");
}

const list = await page("/admin/complaints", admin);
check(
  "the register lists it",
  has(list.text, tracking ?? "\u0000") && !has(list.text, "No complaint records found")
);

// --- 4. Staff-only, barangay-scoped ---------------------------------------
const anonymousPrint = await page(`/print/complaint?id=${id ?? "x"}`);
check(
  "an anonymous visitor cannot print a complaint",
  anonymousPrint.status === 307 || !has(anonymousPrint.text, "Complainant"),
  `status ${anonymousPrint.status}`
);
const anonymousReport = await page("/print/report");
check(
  "an anonymous visitor cannot print a municipal report",
  anonymousReport.status === 307,
  `status ${anonymousReport.status}`
);

// Re-runnable. A barangay has one administrator, and the second run finds the
// account from the first: that refusal is correct, so the test reuses the
// account rather than treating it as a failure. `?confirm=<email>` removes it,
// so each run starts from a known state.
const staffEmail = "flow.ana@lidlidda.gov.ph";
const existing = await api("/api/users", { cookies: admin });
// Remove the first run's account, and any barangay administrator already
// holding Angad — a barangay has one administrator, and the POST below would
// otherwise be refused for the right reason and read as a failure.
for (const account of existing.json?.users ?? []) {
  const isStaff =
    account.role === "barangay_admin" &&
    (account.email === staffEmail || account.barangayId === "brgy-angad");
  if (!isStaff) continue;
  const removed = await fetch(
    `${BASE}/api/users/${account.id}?confirm=${encodeURIComponent(account.email)}`,
    { method: "DELETE", headers: { cookie: admin.header() } }
  );
  check(`the previous run's account is removed (${account.email})`, removed.status === 200, `status ${removed.status}`);
}
const created = await api("/api/users", {
  method: "POST",
  cookies: admin,
  body: {
    firstName: "Ana",
    lastName: "Reyes",
    email: staffEmail,
    role: "barangay_admin",
    barangayId: "brgy-angad",
  },
});
const inviteToken =
  created.json?.invite?.path?.split("/").pop() ??
  (await api("/api/auth/invite", {
    method: "POST",
    cookies: admin,
    body: { userId: created.json?.id ?? "" },
  })).json?.path?.split("/").pop();
check(
  "a barangay administrator is created with a barangay",
  Boolean(inviteToken),
  created.json?.error ?? ""
);

if (inviteToken) {
  await api("/api/auth/accept-invite", {
    method: "POST",
    body: {
      token: inviteToken,
      password: "Barangay-2026!",
      confirm: "Barangay-2026!",
    },
  });
  const barangayAdmin = jar();
  await api("/api/auth/sign-in", {
    method: "POST",
    body: { email: staffEmail, password: "Barangay-2026!" },
    cookies: barangayAdmin,
  });

  for (const restricted of ["/admin/municipal", "/admin/users", "/admin/barangays", "/admin/audit", "/print/report?report=audit-trail"]) {
    const result = await page(restricted, barangayAdmin);
    check(`barangay staff cannot access ${restricted}`, (result.status >= 300 && result.status < 400) || (result.text.includes("/admin/barangay") && /NEXT_REDIRECT|http-equiv="refresh"/.test(result.text)), `status ${result.status}`);
  }
  check("barangay staff cannot list all users", (await api("/api/users", { cookies: barangayAdmin })).status === 403);
  check("barangay staff cannot promote themselves", (await api(`/api/users/${created.json.id}`, { method: "PATCH", cookies: barangayAdmin, body: { role: "super_admin" } })).status === 403);
  check("barangay staff cannot delete an account", (await api(`/api/users/${created.json.id}`, { method: "DELETE", cookies: barangayAdmin })).status === 403);
  check("barangay staff cannot issue password invitations", (await api("/api/auth/invite", { method: "POST", cookies: barangayAdmin, body: { userId: created.json.id } })).status === 401);

  const foreign = await page(`/admin/complaints/${id}`, barangayAdmin);
  check(
    "a barangay administrator cannot open another barangay's complaint",
    !showsRecord(foreign.text, filed),
    "complainant details must not cross barangay lines"
  );

  const foreignPrint = await page(`/print/complaint?id=${id}`, barangayAdmin);
  check(
    "a barangay administrator cannot print another barangay's acknowledgment",
    !showsRecord(foreignPrint.text, filed),
    `status ${foreignPrint.status}`
  );

  const foreignUpdate = await api(`/api/complaints/${id}`, {
    method: "POST",
    cookies: barangayAdmin,
    body: { action: "status", status: "Resolved" },
  });
  check(
    "a barangay administrator cannot act on another barangay's complaint",
    foreignUpdate.status === 403,
    `status ${foreignUpdate.status}`
  );

  const ownBarangay = await api("/api/complaints", {
    method: "POST",
    cookies: barangayAdmin,
    body: {
      complainantName: "Pedro Cruz",
      contact: "0918",
      address: "Angad",
      category: "Waste Management",
      title: "Uncollected garbage near the plaza",
      description: "Garbage has not been collected for four days near the plaza.",
      incidentDate: "2026-12-02",
      barangayId: "brgy-poblacion",
      location: "Plaza",
      channel: "Walk-in",
    },
  });
  check(
    "a walk-in outside their barangay is refused",
    ownBarangay.status === 403,
    `status ${ownBarangay.status}`
  );

  // The clerk types only the place. The barangay they are signed in to is the
  // first half of the location, added by the server so it cannot be missing or
  // wrong — and re-stating it by hand must not double it.
  const bare = await api("/api/complaints", {
    method: "POST",
    cookies: barangayAdmin,
    body: {
      complainantName: "Nena Agustin",
      contact: "09193334444",
      address: "Angad",
      category: "Road and Drainage",
      title: "Broken culvert flooding the farm road",
      description:
        "The culvert under the farm road has collapsed and the road floods after every rain.",
      incidentDate: "2026-12-03",
      barangayId: "brgy-angad",
      location: "Purok 2, near the irrigation ditch",
      channel: "Walk-in",
    },
  });
  check(
    "a walk-in location is written as the administrator's own barangay",
    bare.status === 200 && bare.json?.ok === true,
    `status ${bare.status} ${bare.json?.error ?? ""}`
  );
  if (bare.json?.id) {
    const ownVerification = await verifyComplaint(barangayAdmin, bare.json.trackingNumber);
    check(
      "the barangay administrator verifies the walk-in before opening its record",
      ownVerification.status === 200 && ownVerification.json?.ok === true,
      `status ${ownVerification.status}`
    );
    const ownPage = await page(`/admin/complaints/${bare.json.id}`, barangayAdmin);
    check(
      "the stored location names the barangay, then the place",
      has(ownPage.text, "Barangay Angad, Purok 2, near the irrigation ditch"),
      "the clerk typed only the purok"
    );
  }

  const restated = await api("/api/complaints", {
    method: "POST",
    cookies: barangayAdmin,
    body: {
      complainantName: "Nena Agustin",
      contact: "09193334444",
      address: "Angad",
      category: "Road and Drainage",
      title: "Standing water after the culvert repair",
      description:
        "Water still stands on the farm road two days after the culvert was repaired.",
      incidentDate: "2026-12-03",
      barangayId: "brgy-angad",
      location: "Barangay Angad, Purok 4",
      channel: "Walk-in",
    },
  });
  if (restated.json?.id) {
    const restatedVerification = await verifyComplaint(barangayAdmin, restated.json.trackingNumber);
    check(
      "the barangay administrator verifies the restated location record",
      restatedVerification.status === 200 && restatedVerification.json?.ok === true,
      `status ${restatedVerification.status}`
    );
    const restatedPage = await page(
      `/admin/complaints/${restated.json.id}`,
      barangayAdmin
    );
    check(
      "a location that already names the barangay is not prefixed twice",
      has(restatedPage.text, "Barangay Angad, Purok 4") &&
        !has(restatedPage.text, "Barangay Angad, Barangay Angad")
    );
  }
}

// --- 5. A write failure is explained, not dumped ---------------------------
const unknownBarangay = await api("/api/complaints", {
  method: "POST",
  cookies: admin,
  body: {
    complainantName: "X",
    contact: "1",
    address: "Y",
    category: "Other",
    title: "Something that is not there",
    description: "A long enough description for the validation to pass.",
    incidentDate: "2026-12-01",
    barangayId: "brgy-does-not-exist",
    location: "Z",
    channel: "Walk-in",
  },
});
check(
  "an unregistered barangay is refused before writing",
  unknownBarangay.status === 400 && /not registered/i.test(unknownBarangay.json?.error ?? ""),
  `status ${unknownBarangay.status}`
);

// --- 6. Persons involved, and a hearing that both parties can see ---------
// Live, against the running deployment: the two new fields have to survive the
// whole trip (write → case page → print → public tracking), and a hearing has
// to be callable on a real record.
if (id) {
  const named = await api("/api/complaints", {
    method: "POST",
    cookies: admin,
    body: {
      complainantName: "Rosario Bautista",
      contact: "09172223333",
      address: "San Vicente, Lidlidda",
      category: "Noise and Nuisance",
      title: "Karaoke past midnight at the corner house",
      description:
        "The neighbour holds karaoke past midnight on weeknights, and the households beside them cannot sleep.",
      incidentDate: "2026-12-04",
      barangayId: "brgy-poblacion",
      location: "Barangay Poblacion, Purok 3",
      involvesOthers: "Yes",
      persons: [
        {
          name: "Eduardo Salazar",
          involvement: "Owner of the karaoke set",
          details: "Owner of the karaoke set",
        },
        { name: "Liza Manalo", involvement: "Witness" },
      ],
      channel: "Walk-in",
    },
  });
  const namedId = named.json?.id;
  check(
    "a complaint with structured persons involved is accepted",
    named.status === 200 && named.json?.ok === true,
    `status ${named.status} ${named.json?.error ?? ""}`
  );

  if (namedId) {
    const namedVerification = await verifyComplaint(admin, named.json?.trackingNumber);
    check(
      "the municipal administrator verifies the named complaint before opening it",
      namedVerification.status === 200 && namedVerification.json?.ok === true,
      `status ${namedVerification.status}`
    );
    const casePage = await page(`/admin/complaints/${namedId}`, admin);
    check(
      "the case page lists the persons named for the investigation",
      has(casePage.text, "Eduardo Salazar") && has(casePage.text, "Liza Manalo")
    );

    const namedPrint = await page(`/print/complaint?id=${namedId}`, admin);
    check(
      "the printed acknowledgment carries the persons involved",
      has(namedPrint.text, "Persons Involved") && has(namedPrint.text, "Eduardo Salazar")
    );

    // Keep reruns independent: a fixed slot would correctly conflict with a
    // hearing written by the preceding run. Pick a future date in a broad
    // window, and derive the calendar month/date assertions from that value.
    const scheduledHearingAt = new Date(
      Date.now() + (60 + Math.floor(Math.random() * 30)) * 24 * 60 * 60 * 1000
    );
    const hearingDateText = new Intl.DateTimeFormat("en-PH", {
      timeZone: "Asia/Manila",
      month: "long",
      day: "numeric",
      year: "numeric",
    }).format(scheduledHearingAt);
    const hearingMonthParts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Manila",
      year: "numeric",
      month: "2-digit",
    }).formatToParts(scheduledHearingAt);
    const hearingMonth = `${hearingMonthParts.find((part) => part.type === "year")?.value}-${hearingMonthParts.find((part) => part.type === "month")?.value}`;

    const hearing = await api(`/api/complaints/${namedId}/hearings`, {
      method: "POST",
      cookies: admin,
      body: {
        action: "schedule",
        hearingAt: scheduledHearingAt.toISOString(),
        durationMinutes: 60,
        venue: "Barangay Hall, Session Room",
        purpose: "First mediation conference",
        attendees: "Rosario Bautista, Eduardo Salazar, Liza Manalo",
      },
    });
    check(
      "a hearing can be scheduled with a date, purpose, and venue",
      hearing.status === 200 && hearing.json?.ok === true && hearing.json?.status === "Scheduled",
      `status ${hearing.status} ${hearing.json?.error ?? ""}`
    );

    const afterHearing = await page(`/admin/complaints/${namedId}`, admin);
    check(
      "the case workspace shows the scheduled hearing, date, purpose, and venue",
      has(afterHearing.text, "Next hearing:") &&
        has(afterHearing.text, hearingDateText) &&
        has(afterHearing.text, "First mediation conference") &&
        has(afterHearing.text, "Barangay Hall, Session Room") &&
        has(afterHearing.text, "Scheduled")
    );

    const calendar = await page(`/admin/hearings?month=${hearingMonth}`, admin);
    check(
      "the hearing calendar lists the event in the selected month",
      has(calendar.text, "Karaoke past midnight at the corner house") &&
        has(calendar.text, "Barangay Hall, Session Room") &&
        has(calendar.text, hearingDateText)
    );

    const tracked = await api(
      "/api/track", { method: "POST", body: { number: named.json?.trackingNumber ?? "" } }
    );
    check(
      "public tracking limits the hearing update to status and date",
      tracked.json?.complaint?.status === "In Progress" &&
        !tracked.json?.complaint?.hearing &&
        !/First mediation conference|Barangay Hall, Session Room|Eduardo Salazar/.test(tracked.text)
    );
    check(
      "the tracking payload still carries no complainant identity",
      !/Rosario|Eduardo|09172/.test(tracked.text)
    );

    const bogus = await api(`/api/complaints/${namedId}`, {
      method: "POST",
      cookies: admin,
      body: { action: "status", status: "Pending Forever" },
    });
    check(
      "a status that is not a real stage is refused",
      bogus.status === 400,
      `status ${bogus.status}`
    );

    // The scheduled event remains on the same verified case record; it does
    // not create a new complaint status or a second case.
    const own = await page(`/admin/complaints/${namedId}`, admin);
    check(
      "the scheduled hearing remains attached to its complaint",
      has(own.text, named.json?.trackingNumber ?? "\u0000") &&
        has(own.text, "First mediation conference") &&
        has(own.text, "Barangay Hall, Session Room")
    );
  }
}

// --- 7. The meeting stage, and the people it convenes ----------------------
// Read from the source: these are the rules a later refactor would undo, and
// every one of them has to hold together. A hearing is only reachable if the
// status exists everywhere a status is listed, and a persons-involved field is
// only useful if it survives the trip from the form to the printed page.
const source = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");

const typesSource = source("lib/types.ts");
const badgeSource = source("components/ui/status-badge.tsx");
const actionsSource = source("components/complaint/complaint-actions.tsx");
const registerSource = source("components/admin/complaints-client.tsx");
const formSource = source("components/complaint/complaint-form.tsx");
const updateSource = source("app/api/complaints/[id]/route.ts");
const hearingApiSource = source("app/api/complaints/[id]/hearings/route.ts");
const complaintApiSource = source("app/api/complaints/route.ts");
const detailSource = source("app/(admin)/admin/complaints/[id]/page.tsx");
const ackSource = source("app/print/complaint/page.tsx");
const trackSource = source("components/public/track-client.tsx");

check(
  "the lifecycle has a hearing stage, and it is a status the badge styles",
  /"Hearing Scheduled"/.test(typesSource) &&
    /"Hearing Scheduled":/.test(badgeSource) &&
    /"Hearing Scheduled":/.test(badgeSource.slice(badgeSource.indexOf("STATUS_CHART_COLORS")))
);
check(
  "the hearing stage is offered in both places a status can be set",
  /"Hearing Scheduled"/.test(actionsSource) && /"Hearing Scheduled"/.test(registerSource)
);
check(
  "hearing workflows persist the scheduled date, venue, and purpose",
  /action === "hearing"/.test(updateSource) &&
    /hearing_at/.test(updateSource) &&
    /hearing_where/.test(updateSource) &&
    /hearingAt\?: string/.test(updateSource) &&
    /action === "schedule"/.test(hearingApiSource) &&
    /INSERT INTO hearings/.test(hearingApiSource) &&
    /hearing_at/.test(hearingApiSource) &&
    /venue/.test(hearingApiSource) &&
    /purpose/.test(hearingApiSource)
);
check(
  "a status that is not a real state is refused",
  /STATUSES\.includes/.test(updateSource),
  "an arbitrary string could be written into status"
);
check(
  "public tracking does not expose hearing details",
  !/hearingAt/.test(source("app/api/track/route.ts")) && !/result\.hearing/.test(trackSource)
);

// Persons involved: optional in the form, stored, and printed.
check(
  "persons involved is optional, structured in the form, and stored by the API",
  /involvesOthers === "Yes"/.test(formSource) &&
    /persons:\s*involvesOthers === "Yes"[\s\S]{0,180}persons\.map/.test(formSource) &&
    /persons_involved/.test(complaintApiSource) &&
    /INSERT INTO complaint_persons/.test(complaintApiSource)
);
check(
  "persons involved appears on the case page and the printed acknowledgment",
  /personsInvolved/.test(detailSource) && /personsInvolved/.test(ackSource)
);

// The walk-in location is composed from the account's own barangay.
check(
  "walk-in locations combine the selected barangay and typed place exactly once",
  /const composedLocation = selectedBarangay[\s\S]{0,180}Barangay \$\{selectedBarangay\.name\}/.test(formSource) &&
    /location: composedLocation/.test(formSource) &&
    /const prefix = barangay \? `Barangay \$\{barangay\.name\}`/.test(complaintApiSource) &&
    /incidentLocation = `\$\{prefix\}, \$\{incidentLocation\}`/.test(complaintApiSource),
  "a walk-in place could be omitted from or duplicated with its barangay"
);

console.log(
  `\n${failures.length ? `${failures.length} failed, ${pass} passed` : `All ${pass} flow checks passed`}`
);
process.exit(failures.length ? 1 : 0);
