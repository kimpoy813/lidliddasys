/**
 * Runtime validation checks ("the API must not trust TypeScript types").
 *
 * Every payload below is the kind a hand-written request produces and the
 * form never does: strings where booleans belong, a number where a title
 * belongs, an impossible calendar date, free text where a datetime belongs.
 * Before the validation pass, several of these were silently coerced
 * (Boolean("false") === true filed an anonymous complaint; Number("500")
 * became a ₱500 fine; "2026-02-30" reached a DATE column) or failed deep in
 * the database with an internal error. Each must now be a clean 400 that
 * names the field, and the valid control filings must still succeed.
 *
 *   DATABASE_URL=postgresql://test:test@localhost/test SETUP_TOKEN=harness-token \
 *     npm run dev:pg
 *   node e2e-harness/api-validation.mjs
 */

// Hearings must be in the future, so their dates are worked out from today.
const daysAhead = (days) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
const HEARING_DAY = daysAhead(30);
const BASE = process.argv[2] ?? "http://localhost:3000";

let pass = 0;
let fail = 0;
const check = (label, ok, detail = "") => {
  ok ? pass++ : fail++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${detail ? ` — ${detail}` : ""}`);
};

let cookie = "";
async function call(path, { method = "POST", body, rawBody, auth = true } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(auth && cookie ? { cookie } : {}),
    },
    body: rawBody !== undefined ? rawBody : body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (path === "/api/auth/sign-in") {
    const set = res.headers.getSetCookie?.() ?? [];
    if (set.length) cookie = set.map((s) => s.split(";")[0]).join("; ");
  }
  let json = null;
  try {
    json = await res.json();
  } catch {
    /* non-JSON error body */
  }
  return { status: res.status, json };
}

const expect400 = (label) => async (promise) => {
  const r = await promise;
  // Some routes answer { ok: false, error }, older account routes answer
  // { error } alone; both are the same refusal. What must never appear is a
  // success body or a missing explanation.
  check(label, r.status === 400 && r.json?.ok !== true && typeof r.json?.error === "string" && r.json.error.length > 0, `HTTP ${r.status} ${r.json?.error ?? ""}`);
};

// --- setup: first administrator, signed in ---------------------------------
await call("/api/setup", {
  body: { token: "harness-token", name: "Admin", email: "admin@lidlidda.gov.ph", password: "Lidlidda-2026!" },
});
const signIn = await call("/api/auth/sign-in", {
  body: { email: "admin@lidlidda.gov.ph", password: "Lidlidda-2026!" },
});
check("control: admin signs in", signIn.status === 200 && signIn.json?.ok === true, `HTTP ${signIn.status}`);

// --- complaint filing --------------------------------------------------------
const validFiling = {
  complainantName: "Validation Tester",
  contact: "09171234567",
  address: "Purok 1, Lidlidda",
  anonymous: false,
  category: "Sanitation",
  title: "Validation control record",
  description: "Control filing that must keep working after strict validation.",
  incidentDate: "2026-12-01",
  barangayId: "brgy-bugui",
  location: "Barangay Bugui, Purok 1",
  involvesOthers: "Yes",
  persons: [{ name: "Subject Person", involvement: "Person complained against", details: "Control person" }],
  priority: "Normal",
  channel: "Walk-in",
};
const control = await call("/api/complaints", { body: validFiling });
check("control: a fully valid walk-in filing is accepted", control.status === 200 && control.json?.ok === true, `HTTP ${control.status} ${control.json?.error ?? ""}`);
const controlId = control.json?.id;

const bad = (label, patch) => expect400(label)(call("/api/complaints", { body: { ...validFiling, ...patch } }));
await bad("complaint: anonymous as the string 'false' is not coerced", { anonymous: "false" });
await bad("complaint: anonymous as a number is refused", { anonymous: 1 });
await bad("complaint: an involvement outside the three offered is refused", { persons: [{ name: "X", involvement: "Mastermind", details: "" }] });
await bad("complaint: 2026-02-30 is not a real day", { incidentDate: "2026-02-30" });
await bad("complaint: 'next week' is not a date", { incidentDate: "next week" });
await bad("complaint: a numeric title is refused", { title: 12345 });
await bad("complaint: a blank title is refused", { title: "   " });
await bad("complaint: an over-long title is refused, not truncated", { title: "x".repeat(301) });
await bad("complaint: an unknown channel is refused", { channel: "Pigeon" });
await bad("complaint: an unknown priority is refused", { priority: "Whenever" });
await bad("complaint: involvesOthers outside Yes/No/Unknown is refused", { involvesOthers: "Perhaps" });
await bad("complaint: persons as an object is refused", { persons: { name: "X" } });
await bad("complaint: a numeric person name is refused", { persons: [{ name: 42, involvement: "Witness", details: "" }] });
await bad("complaint: a category the office does not offer is refused", { category: "Underwater Basket Weaving" });
await bad("complaint: an unregistered barangay is refused", { barangayId: "brgy-atlantis" });
await bad("complaint: filenames claiming to be attachments are refused", { attachments: ["photo.png"] });
await expect400("complaint: malformed JSON is a 400, not a 500")(call("/api/complaints", { rawBody: "{not json" }));
await expect400("complaint: an array body is a 400")(call("/api/complaints", { rawBody: "[]" }));

// --- hearings ----------------------------------------------------------------
if (controlId) {
  const hearing = (label, patch) =>
    expect400(label)(
      call(`/api/complaints/${controlId}/hearings`, {
        body: { action: "schedule", hearingAt: `${HEARING_DAY}T09:00:00+08:00`, venue: "Barangay Hall", purpose: "Mediation", ...patch },
      })
    );
  await hearing("hearing: a string duration is refused, not parsed", { durationMinutes: "60" });
  await hearing("hearing: a duration below the offered range is refused, not clamped", { durationMinutes: 7 });
  await hearing("hearing: free-text 'tomorrow morning' is refused", { hearingAt: "tomorrow morning" });
  await hearing("hearing: a numeric hearingAt is refused", { hearingAt: 20261228 });
  const okHearing = await call(`/api/complaints/${controlId}/hearings`, {
    body: { action: "schedule", hearingAt: `${HEARING_DAY}T09:00:00+08:00`, durationMinutes: 60, venue: "Barangay Hall", purpose: "Mediation" },
  });
  check("hearing control: a valid schedule still works", okHearing.status === 200 && okHearing.json?.ok === true, `HTTP ${okHearing.status} ${okHearing.json?.error ?? ""}`);
} else {
  check("hearing checks ran (control filing existed)", false, "skipped — no control complaint");
}

// --- notifications -------------------------------------------------------------
await expect400("notifications: all as a string is refused")(call("/api/notifications", { method: "PATCH", body: { all: "yes" } }));
await expect400("notifications: a numeric id in the list is refused")(call("/api/notifications", { method: "PATCH", body: { ids: [123] } }));
await expect400("notifications: an unbounded id list is refused")(call("/api/notifications", { method: "PATCH", body: { ids: Array.from({ length: 201 }, (_, i) => `n${i}`) } }));

// --- account and users ---------------------------------------------------------
await expect400("users: an unknown role is refused")(call("/api/users", { body: { firstName: "Eve", lastName: "Il", email: "eve@example.com", role: "emperor" } }));
await expect400("users: a numeric first name is refused")(call("/api/users", { body: { firstName: 42, lastName: "Il", email: "eve2@example.com", role: "resident" } }));
await expect400("profile: a numeric name is refused")(call("/api/account/profile", { body: { name: 42 } }));
await expect400("password: a numeric new password is refused")(call("/api/account/password", { body: { current: "Lidlidda-2026!", password: 12345678901, confirm: 12345678901 } }));
await expect400("sign-in: a numeric email is refused")(call("/api/auth/sign-in", { body: { email: 5, password: "x" }, auth: false }));
await expect400("sign-in: remember as a string is refused")(call("/api/auth/sign-in", { body: { email: "admin@lidlidda.gov.ph", password: "Lidlidda-2026!", remember: "yes" }, auth: false }));

// --- ordinances and lupon --------------------------------------------------------
const ordinance = {
  number: "MV-2026-99",
  title: "Validation ordinance",
  summary: "Control",
  enforcement: "Barangay officials.",
  enactingBody: "Sangguniang Bayan",
  category: "Noise and Nuisance",
  status: "In force",
  dateEnacted: "2026-01-15",
  effectivityDate: "2026-02-01",
  penalties: [{ offense: 1, fineCentavos: 50000, imprisonmentDays: null, communityServiceHours: null }],
};
await expect400("ordinance: a string fine is refused, not parsed")(
  call("/api/ordinances", { body: { ...ordinance, penalties: [{ offense: 1, fineCentavos: "50000", imprisonmentDays: null, communityServiceHours: null }] } })
);
await expect400("ordinance: a string offense level is refused")(
  call("/api/ordinances", { body: { ...ordinance, penalties: [{ offense: "1", fineCentavos: 50000, imprisonmentDays: null, communityServiceHours: null }] } })
);
await expect400("ordinance: 2026-02-30 enactment is refused")(
  call("/api/ordinances", { body: { ...ordinance, dateEnacted: "2026-02-30" } })
);
const okOrdinance = await call("/api/ordinances", { body: ordinance });
check("ordinance control: a valid ordinance still works", okOrdinance.status === 200 && okOrdinance.json?.ok === true, `HTTP ${okOrdinance.status} ${okOrdinance.json?.error ?? ""}`);

await expect400("lupon: active as a string is refused")(
  call("/api/kp/lupon", { body: { barangayId: "brgy-bugui", name: "Validation Member", active: "yes" } })
);

// Account recovery is public, so it is the endpoint a stranger can reach
// without a session. A number where an address belongs must be refused as a
// client error, not stringified into a lookup that matches nothing and reads
// as "no such account".
await expect400("password reset: a numeric email is refused")(
  call("/api/auth/password-reset-request", { body: { email: 42, note: "hello" }, auth: false })
);
await expect400("password reset: a numeric note is refused")(
  call("/api/auth/password-reset-request", { body: { email: "someone@example.com", note: 7 }, auth: false })
);
await expect400("password reset: an over-long note is refused")(
  call("/api/auth/password-reset-request", { body: { email: "someone@example.com", note: "x".repeat(301) }, auth: false })
);
await expect400("password reset: a missing address is refused")(
  call("/api/auth/password-reset-request", { body: {}, auth: false })
);
const resetAck = await call("/api/auth/password-reset-request", {
  body: { email: "someone@example.com" },
  auth: false,
});
check(
  "password reset: an unknown address gets the same acknowledgement as a known one",
  resetAck.status === 200 && resetAck.json?.ok === true && /If an account uses that email address/.test(resetAck.json?.message ?? ""),
  `HTTP ${resetAck.status} ${resetAck.json?.message ?? ""}`
);

// The office half: a temporary password the office types must be text and must
// meet the same policy as one a resident chooses.
await expect400("password reset: a numeric temporary password is refused")(
  call("/api/admin/password-reset", { body: { userId: "usr-does-not-exist", password: 12345678901 } })
);
await expect400("password reset: a weak temporary password is refused")(
  call("/api/admin/password-reset", { body: { userId: "usr-does-not-exist", password: "password123" } })
);
const unknownTarget = await call("/api/admin/password-reset", { body: { userId: "usr-does-not-exist" } });
check(
  "password reset: an unknown account is refused",
  unknownTarget.status === 404 && unknownTarget.json?.ok !== true,
  `HTTP ${unknownTarget.status} ${unknownTarget.json?.error ?? ""}`
);
const anonymousTemp = await call("/api/admin/password-reset", {
  body: { userId: "usr-does-not-exist" },
  auth: false,
});
check(
  "password reset: an anonymous request cannot set a password",
  anonymousTemp.status === 401 && anonymousTemp.json?.ok !== true,
  `HTTP ${anonymousTemp.status} ${anonymousTemp.json?.error ?? ""}`
);

console.log(`\n${pass}/${pass + fail} validation checks passed`);
process.exit(fail === 0 ? 0 : 1);
