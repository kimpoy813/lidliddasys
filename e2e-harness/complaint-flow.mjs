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
    attachments: ["photo.jpg"],
  },
});
check(
  "a walk-in complaint is accepted",
  filing.status === 200 && filing.json?.ok === true,
  `/api/complaints → ${filing.status} ${filing.json?.error ?? ""}`
);

const id = filing.json?.id;
const tracking = filing.json?.trackingNumber;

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

console.log(
  `\n${failures.length ? `${failures.length} failed, ${pass} passed` : `All ${pass} flow checks passed`}`
);
process.exit(failures.length ? 1 : 0);
