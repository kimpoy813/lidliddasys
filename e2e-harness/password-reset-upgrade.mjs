/**
 * An older deployment must be able to set a temporary password without a
 * manual database migration.
 *
 * The reset columns and session table were added after the first release, and
 * `createSchema()` is idempotent — so a live database that already has every
 * column the health check used to list never re-ran those migrations. The
 * office saw accounts, could sign in, and then every "Set temporary password"
 * failed with the generic retry message.
 *
 * Start the server with the legacy-reset fixture, then run this harness:
 *
 *   BARA_PGLITE_LEGACY_RESET=1 DATABASE_URL=postgresql://test:test@localhost/test \
 *     SETUP_TOKEN=harness-token npm run dev:pg
 *   node e2e-harness/password-reset-upgrade.mjs
 */
const BASE = process.argv[2] ?? "http://localhost:3000";

let pass = 0;
const failures = [];
const check = (label, ok, detail = "") => {
  if (ok) pass++;
  else failures.push(`${label}${detail ? ` — ${detail}` : ""}`);
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${detail ? ` — ${detail}` : ""}`);
};

async function call(path, { method = "GET", body, cookie } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(cookie ? { cookie } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = text;
  }
  const set = res.headers.getSetCookie?.() ?? [];
  return {
    status: res.status,
    json,
    cookie: set.map((s) => s.split(";")[0]).join("; "),
  };
}

// Health drives bootstrap, which must notice and apply the account-recovery
// migrations on a database that passes every older column check. No setup call
// is made here: an existing deployment already has its administrator.
const health = await call("/api/health");
check(
  "bootstrap upgrades a legacy database and reports it ready",
  health.status === 200 && health.json?.status === "ok" && health.json?.ready === true,
  `HTTP ${health.status} ${health.json?.status ?? ""} ${JSON.stringify(health.json?.missing ?? [])}`
);

const signIn = await call("/api/auth/sign-in", {
  method: "POST",
  body: { email: "admin@lidlida.gov.ph", password: "MunicipalPass987" },
});
const cookie = signIn.cookie;
check("the administrator can sign in", signIn.status === 200 && Boolean(cookie), String(signIn.json?.error ?? ""));

const barangays = await call("/api/barangays", { cookie });
const barangayId = barangays.json?.barangays?.[0]?.id;
const created = await call("/api/users", {
  method: "POST",
  cookie,
  body: {
    firstName: "Emmanuel",
    lastName: "Galano",
    email: "pobsur@lidlida.gov.ph",
    role: "barangay_admin",
    barangayId,
    password: "OriginalPass987",
  },
});
const targetId = created.json?.id;
check("a staff account exists to reset", created.status === 200 && Boolean(targetId), String(created.json?.error ?? ""));

const typed = await call("/api/admin/password-reset", {
  method: "POST",
  cookie,
  body: { userId: targetId, password: "ilovelidlida123" },
});
check(
  "the office can set a typed temporary password on the upgraded database",
  typed.status === 200 && typed.json?.ok === true && typed.json?.temporaryPassword === "ilovelidlida123",
  `HTTP ${typed.status} ${typed.json?.error ?? ""}`
);

const holder = await call("/api/auth/sign-in", {
  method: "POST",
  body: { email: "pobsur@lidlida.gov.ph", password: "ilovelidlida123" },
});
check(
  "the holder signs in with it and is sent to choose their own password",
  holder.status === 200 && holder.json?.redirectTo === "/set-password",
  `HTTP ${holder.status} ${holder.json?.error ?? ""}`
);

const generated = await call("/api/admin/password-reset", {
  method: "POST",
  cookie,
  body: { userId: targetId },
});
check(
  "the office can also generate one without typing it",
  generated.status === 200 &&
    generated.json?.ok === true &&
    typeof generated.json?.temporaryPassword === "string" &&
    generated.json.temporaryPassword.length === 12,
  `HTTP ${generated.status} ${generated.json?.error ?? ""}`
);

console.log(
  `\n${failures.length ? `${failures.length} failed, ${pass} passed` : `All ${pass} upgrade-reset checks passed`}`
);
process.exit(failures.length ? 1 : 0);
