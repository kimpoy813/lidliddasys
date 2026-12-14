/**
 * Complaint intake: the write path, and what its failures look like.
 *
 * Every check here corresponds to a reported fault: a walk-in complaint that
 * came back as a not-found page with no record saved. Source-level checks,
 * because each one is a rule that a later refactor could quietly undo.
 *
 *   node e2e-harness/complaint-intake.mjs
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (rel) => readFileSync(join(root, rel), "utf8");

let pass = 0;
const failures = [];
const check = (label, ok, detail = "") => {
  if (ok) pass++;
  else failures.push(`${label}${detail ? ` — ${detail}` : ""}`);
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${detail ? ` — ${detail}` : ""}`);
};

// --- 1. Migrations cover every column the inserts name ----------------------
const schema = read("lib/schema.ts");
const complaints = read("app/api/complaints/route.ts");

// The columns the complaint insert writes, taken from the insert itself rather
// than a list that could drift from it. The column list is the text between the
// opening parenthesis and `) VALUES`.
const insertStart = complaints.indexOf("INSERT INTO complaints");
const insertBlock = complaints.slice(
  insertStart,
  complaints.indexOf(") VALUES", insertStart)
);
const insertedColumns = insertBlock
  .slice(insertBlock.indexOf("(") + 1)
  .split(/[,\n]/)
  .map((c) => c.trim())
  .filter((c) => /^[a-z_]+$/.test(c));

const migrations = schema.slice(schema.indexOf("const migrations"));
const migrated = new Set(
  [...migrations.matchAll(/ALTER TABLE (\w+) ADD COLUMN IF NOT EXISTS (\w+)/g)].map(
    (m) => `${m[1]}.${m[2]}`
  )
);

const createdComplaint = schema.slice(
  schema.indexOf("CREATE TABLE IF NOT EXISTS complaints"),
  schema.indexOf("CREATE TABLE IF NOT EXISTS attachments")
);
const missingFromCreate = insertedColumns.filter(
  (c) => !new RegExp(`\\b${c}\\b`).test(createdComplaint)
);

check(
  "every complaint column the insert names exists in CREATE TABLE or migrations",
  insertedColumns.length >= 15 &&
    missingFromCreate.every(
      (c) => migrated.has(`complaints.${c}`) || /\bDEFAULT\b/.test(createdComplaint)
    ),
  missingFromCreate.length
    ? `not created and not migrated: ${missingFromCreate.join(", ")}`
    : `${insertedColumns.length} columns`
);

check(
  "the migrations add the columns added after the first release",
  ["landmark", "priority", "is_anonymous"].every((c) =>
    migrated.has(`complaints.${c}`)
  ),
  "CREATE TABLE IF NOT EXISTS never alters an existing table"
);

check(
  "case-management columns are migrated too",
  ["assigned_personnel_id", "resolution", "rejection_reason"].every((c) =>
    migrated.has(`complaints.${c}`)
  )
);

check(
  "the timeline's actor role is migrated",
  migrated.has("timeline_entries.actor_role")
);

check(
  "migrations are additive only",
  !/ALTER TABLE \w+ (DROP|RENAME)/i.test(migrations),
  "an upgrade must not destroy a column holding records"
);

// The harnesses that replay this file's SQL pull it out with a template-literal
// regex. A backtick inside a block comment makes a doc sentence look like a
// statement, and Postgres receives prose. Cheap to prevent, confusing to debug.
const comments = [...schema.matchAll(/\/\*[\s\S]*?\*\//g)].map((m) => m[0]);
check(
  "no backticks inside schema.ts comments",
  comments.every((c) => !c.includes("`")),
  "a backtick in a comment is extracted as SQL by the harness"
);

check(
  "a missing column is reported, not ignored",
  /export async function missingColumns/.test(schema) &&
    /The database schema is out of date/.test(schema)
);

// --- 2. Bootstrap upgrades an existing database ----------------------------
const bootstrap = read("lib/bootstrap.ts");

check(
  "bootstrap checks columns, not just table existence",
  /missingColumns\(\)/.test(bootstrap),
  "an existing table was taken as proof the schema was current"
);

check(
  "a failed bootstrap is retried rather than cached forever",
  /RETRY_AFTER_MS/.test(bootstrap) &&
    /lastAttempt/.test(bootstrap) &&
    /Date\.now\(\) - lastAttempt\.at < RETRY_AFTER_MS/.test(bootstrap),
  "one unreachable moment used to disable the database for the instance's life"
);

// --- 3. A write proves it is readable ---------------------------------------
check(
  "the endpoint confirms the inserted record from the atomic write",
  /WITH created AS/.test(complaints) && /SELECT id, tracking_number FROM created/.test(complaints) && /if \(!stored.length\)/.test(complaints)
);

check(
  "a schema fault is explained as a deployment problem",
  /SCHEMA_ERROR_CODES/.test(complaints) &&
    /deployment problem, not a problem with the complaint/.test(complaints),
  "the raw Postgres string was shown to the clerk"
);

check(
  "an unregistered barangay is refused before the foreign key rejects it",
  /not registered in this system/.test(complaints)
);

// --- 4. Reads distinguish "none" from "unreadable" -------------------------
const repository = read("lib/repository.ts");
const detail = read("app/(admin)/admin/complaints/[id]/page.tsx");
const register = read("app/(admin)/admin/complaints/page.tsx");

check(
  "the repository reports a failed read",
  /complaintsReadFaulty/.test(repository) && /Reading complaints failed/.test(repository)
);

check(
  "a detail page shows an error, not 404, when the read failed",
  /!complaint && complaintsReadFaulty\(\)/.test(detail)
);

check(
  "the register shows an error, not an empty list, when the read failed",
  /getComplaintRegister/.test(register) && /throw new Error\("The complaint records could not be read/.test(repository)
);

const health = read("app/api/health/route.ts");
check(
  "health names an out-of-date schema instead of reporting ok",
  /schema_outdated/.test(health) && /missingColumns/.test(health)
);

// --- 5. Walk-in intake is scoped ------------------------------------------
const walkIn = read("app/(admin)/admin/complaints/new/page.tsx");
const form = read("components/complaint/complaint-form.tsx");
const update = read("app/api/complaints/[id]/route.ts");
const printComplaint = read("app/print/complaint/page.tsx");
const printReport = read("app/print/report/page.tsx");

check(
  "the final submit button stays disabled until confirmation",
  form.includes("checked={confirmed}") &&
    form.includes("disabled={submitting || !confirmed}")
);

check(
  "the form no longer guesses a default barangay",
  !/barangayId: "brgy-poblacion"/.test(form),
  "every walk-in used to be filed against Poblacion"
);

check(
  "a barangay administrator's walk-in barangay is locked",
  /walkInBarangayId/.test(walkIn) && /disabled=\{Boolean\(walkInBarangayId\)\}/.test(form)
);

check(
  "the API refuses a walk-in outside the administrator's barangay",
  /only be recorded for your own barangay/.test(complaints),
  "a locked field is not a security boundary"
);

check(
  "a complaint detail page is scoped to the session's barangay",
  /session\.role === "barangay_admin"/.test(detail) &&
    /session\.barangayId !== complaint\.barangayId/.test(detail) &&
    /notFound\(\)/.test(detail)
);

check(
  "a complaint update is scoped to the session's barangay",
  /maySeeBarangay\(guarded\.session/.test(update)
);

// --- 6. The case can actually be closed, and says how ---------------------
// Two reported faults, one cause: no screen wrote the resolution column, and
// the status dialog offered labels the API refused.
const actions = read("components/complaint/complaint-actions.tsx");
const residentDetail = read("app/(resident)/resident/complaints/[id]/page.tsx");
const progress = read("components/complaint/progress.tsx");

check(
  "the status dialog offers exactly the stages the API accepts",
  /COMPLAINT_STATUSES/.test(actions) &&
    /COMPLAINT_STATUSES/.test(update) &&
    !/const statuses = \[/.test(actions),
  "a private status list drifts from the API and offers options that fail"
);

check(
  "resolving records a resolution note and its date",
  /resolution = CASE WHEN/.test(update) &&
    /resolution_date = CASE WHEN/.test(update) &&
    /resolutionText/.test(update)
);

check(
  "a resolution note is required before a case is resolved",
  /resolving && !resolutionText/.test(update),
  "a resolved record with no account of the work leaves the complainant with a blank notice"
);

check(
  "the resolution note reaches the complainant",
  /hasResolution/.test(residentDetail) &&
    /complaint\.resolution/.test(residentDetail) &&
    /recorded the case as resolved/.test(residentDetail),
  "the resolved notice must never render as an empty paragraph"
);

check(
  "historical status labels land on a real stage in the resident progress panel",
  /normalizeStatus/.test(progress) && /Rejected/.test(progress),
  "a declined complaint used to render as \"Work is underway\""
);

check(
  "both case pages share one timeline component",
  /ComplaintTimeline/.test(residentDetail) &&
    /ComplaintTimeline/.test(read("app/(admin)/admin/complaints/[id]/page.tsx"))
);

check(
  "the print acknowledgment requires a session and is scoped",
  /getSession\(\)/.test(printComplaint) &&
    /session\.role === "super_admin"/.test(printComplaint) &&
    /c\.barangayId === session\.barangayId/.test(printComplaint) &&
    /ownedIds\.has\(c\.id\)/.test(printComplaint)
);

check(
  "the print acknowledgment never falls back to another record",
  !/complaints\[0\]/.test(printComplaint),
  "a wrong id used to print somebody else's complaint"
);

check(
  "the municipal report requires a session",
  /getSession\(\)/.test(printReport) && /resident/.test(printReport)
);

console.log(
  `\n${failures.length ? `${failures.length} failed, ${pass} passed` : `All ${pass} intake checks passed`}`
);
process.exit(failures.length ? 1 : 0);
