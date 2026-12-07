/**
 * Schema upgrade diagnostics.
 *
 * Two different broken deployments look identical from the outside: one has not
 * been upgraded yet (fixed by running setup again), and one whose upgrade
 * statement was rejected by the database (retrying can never fix it). Both show
 * the same missing columns, so a report that lists only the columns sends the
 * reader to retry forever.
 *
 * Live checks, against a server started with the failure simulated:
 *
 *   BARA_PGLITE_LEGACY=1 BARA_PGLITE_FAIL_MIGRATION=1 \
 *     DATABASE_URL=postgres://localhost/lidlidda SETUP_TOKEN=harness-token \
 *     npm run dev:pg
 *   node e2e-harness/schema-upgrade.mjs
 *
 * The driver patch is in e2e-harness/pglite-driver.cjs: one migration statement
 * throws "permission denied", which is the shape of a failure a deployment's
 * owner cannot click their way out of.
 */
const BASE = process.argv[2] ?? "http://localhost:3000";

let pass = 0;
const failures = [];
const check = (label, ok, detail = "") => {
  if (ok) pass++;
  else failures.push(`${label}${detail ? ` — ${detail}` : ""}`);
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${detail ? ` — ${detail}` : ""}`);
};

const health = await fetch(`${BASE}/api/health`);
const report = await health.json();

check(
  "a failed upgrade is reported as a failure, not as a pending upgrade",
  health.status === 503 && report.status === "schema_upgrade_failed",
  `status ${health.status} ${report.status}`
);
check(
  "the report names the statement that failed",
  report.failedStatement ===
    "ALTER TABLE complaints ADD COLUMN IF NOT EXISTS persons_involved TEXT",
  String(report.failedStatement)
);
check(
  "the report carries the driver's own message",
  /permission denied/.test(report.upgradeError ?? ""),
  String(report.upgradeError)
);
check(
  "the missing columns are still listed, so the symptom is not hidden",
  Array.isArray(report.missing) && report.missing.includes("complaints.persons_involved")
);
check(
  "the advice does not tell the reader to retry a statement that cannot succeed",
  !/Run the setup endpoint again/.test(report.setup ?? ""),
  String(report.setup)
);
check(
  "the health check drives the upgrade rather than only reading the schema",
  /ensureDatabaseReady/.test(
    (await import("node:fs")).readFileSync(
      new URL("../app/api/health/route.ts", import.meta.url),
      "utf8"
    )
  ),
  "a server whose first request is /api/health never attempted the upgrade"
);

const setup = await fetch(`${BASE}/api/setup`, { headers: { "X-Setup-Token": "harness-token" } });
const setupBody = await setup.json();
check(
  "re-running setup reports the same failure, not a generic error",
  setup.status === 500 &&
    setupBody.status === "schema_upgrade_failed" &&
    /permission denied/.test(setupBody.error ?? ""),
  `status ${setup.status} ${String(setupBody.error).slice(0, 80)}`
);

console.log(
  `\n${failures.length ? `${failures.length} failed, ${pass} passed` : `All ${pass} upgrade-diagnostic checks passed`}`
);
process.exit(failures.length ? 1 : 0);
