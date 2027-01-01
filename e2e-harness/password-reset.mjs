/**
 * Account recovery: the request, the notice, and the temporary password.
 *
 * A person who forgets a password cannot sign in, so the flow has to work
 * without one. What it must not do is leave a password the office chose as the
 * password that keeps working, or turn a public form into a directory of who is
 * registered. These checks pin the properties that make that true, at the
 * source, because a browser test cannot see them:
 *
 *   1. The public endpoint answers identically for a known address, an unknown
 *      one, and a deactivated account — the sentence is one constant.
 *   2. A repeat request inside the cooldown adds nothing to the office's feed,
 *      so the form cannot be used to bury it.
 *   3. The notice goes to active municipal administrators and is marked
 *      staff-only, so a resident's feed never shows another account's request.
 *   4. Only the municipal office may set a temporary password, and only while
 *      "Manage accounts" is switched on.
 *   5. Setting one replaces the hash, forces a change at next sign-in, signs
 *      out every open session, and is shown once.
 *   6. The holder cannot skip the change: sign-in, the set-password page, both
 *      workspace layouts and every guarded API hold the account closed.
 *   7. The office sees waiting requests in User Management, with a way to close
 *      one without setting a password.
 *
 *   node e2e-harness/password-reset.mjs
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

const requestRoute = read("app/api/auth/password-reset-request/route.ts");
const adminRoute = read("app/api/admin/password-reset/route.ts");
const accounts = read("lib/accounts.ts");
const schema = read("lib/schema.ts");
const table = read("components/admin/users-table.tsx");
const signIn = read("app/api/auth/sign-in/route.ts");
const session = read("lib/session-server.ts");
const guard = read("lib/api-guard.ts");
const setPasswordPage = read("app/set-password/page.tsx");
const adminLayout = read("app/(admin)/layout.tsx");
const residentLayout = read("app/(resident)/layout.tsx");
const form = read("components/auth/forgot-password-form.tsx");
const repository = read("lib/repository.ts");
const manilaDate = read("lib/manila-date.ts");
const schemaUpgrade = read("lib/schema.ts");

// --- 1. One answer, whatever the address -----------------------------------
check(
  "the public endpoint answers the same for a known, unknown, and inactive address",
  /const ACKNOWLEDGEMENT =/.test(requestRoute) &&
    /return NextResponse\.json\(\{ ok: true, message: ACKNOWLEDGEMENT \}/.test(requestRoute) &&
    // The lookup happens in the helper; the route never branches on it.
    !/matched|found|exists/i.test(requestRoute) &&
    /WHERE LOWER\(email\) = \$\{email\} AND active = TRUE/.test(accounts) &&
    /if \(!account\) return;/.test(accounts),
  "a branch on whether the account exists is what turns the form into a directory"
);

// --- 2. A repeat request adds nothing --------------------------------------
check(
  "a repeat request inside the cooldown is ignored",
  /RESET_REQUEST_COOLDOWN_MINUTES = 15/.test(accounts) &&
    /Date\.now\(\) - lastRequest\.getTime\(\) < cooldownMs\) return;/.test(accounts)
);

// --- 3. The notice reaches the office, and only the office ------------------
check(
  "the notice goes to active municipal administrators and is staff-only",
  /FROM users u\s+WHERE u\.active = TRUE AND u\.role = 'super_admin'/.test(accounts) &&
    /'Password reset requested'/.test(accounts) &&
    /FALSE, 'system', TRUE/.test(accounts)
);

// --- 4. Only the municipal office sets a password ---------------------------
check(
  "setting and dismissing are municipal-office actions behind the accounts capability",
  /session\.role !== "super_admin"/.test(adminRoute) &&
    /isAllowed\("super_admin", "manage_users"\)/.test(adminRoute) &&
    /export async function POST/.test(adminRoute) &&
    /export async function DELETE/.test(adminRoute)
);

// --- 5. The temporary password is replaced, forced, and shown once ----------
check(
  "setting a temporary password replaces the hash, forces a change and signs out every device",
  /password_hash = \$\{hash\},\s*\n\s*must_change_password = TRUE/.test(accounts) &&
    /DELETE FROM user_sessions WHERE user_id = \$\{userId\}/.test(accounts) &&
    /reset_requested_at = NULL/.test(accounts),
  "a password that is not replaced, or a session that outlives it, is a second way in"
);

check(
  "the temporary password is generated server-side and returned once",
  /generateTemporaryPassword/.test(accounts) &&
    /randomBytes/.test(accounts) &&
    /temporaryPassword/.test(adminRoute) &&
    /headers: NO_STORE/.test(adminRoute) &&
    !/SELECT password_hash/.test(adminRoute),
  "a value the office can read back from the screen is a value that outlives the reset"
);

check(
  "a password the office types still meets the password policy",
  /passwordProblem\(typed\)/.test(adminRoute) &&
    /The temporary password must be text/.test(adminRoute)
);

// --- 6. The holder cannot skip the change ----------------------------------
check(
  "the account stays closed until the temporary password is replaced",
  /must_change_password/.test(session) &&
    /mustChangePassword/.test(session) &&
    /must_change_password \? "\/set-password"/.test(signIn) &&
    /session\.mustChangePassword\) redirect\("\/set-password"\)/.test(adminLayout) &&
    /session\.mustChangePassword\) redirect\("\/set-password"\)/.test(residentLayout) &&
    /session\.mustChangePassword\) return \{ response: mustChangePassword\(\) \}/.test(guard) &&
    /must_change_password = FALSE/.test(read("app/api/account/password/route.ts")),
  "a gate that lives in one place is a gate a bookmark can walk past"
);

check(
  "the set-password page refuses anyone who has already chosen their own password",
  /if \(!session\.mustChangePassword\) redirect\(workspaceFor\(session\.role\)\)/.test(setPasswordPage) &&
    /robots: \{ index: false, follow: false \}/.test(setPasswordPage)
);

// --- 7. The office can see and close a waiting request ----------------------
check(
  "User Management lists waiting requests and can set a password or dismiss one",
  /resetRequests/.test(table) &&
    /Set temporary password/.test(table) &&
    /Dismiss/.test(table) &&
    /api\/admin\/password-reset/.test(table) &&
    /resetRequestedAt/.test(table)
);

// A page with nothing pending must still say what the feature is and where to
// act. The section used to render only when a request existed, so the office
// had no sign of it until somebody asked for help and had to be found.
check(
  "the reset section is always on the page, and says what happens when nothing is waiting",
  /resetRequests\.length > 0/.test(table) &&
    /No pending requests/.test(table) &&
    /key action in the Actions column/.test(table) &&
    /t\("Password reset requests"\)/.test(table)
);

// The queue is built from a timestamptz column, and Postgres prints those as
// `2026-12-29 08:00:00+00`. A parser that refuses a two-digit offset turns a
// recorded request into "no pending requests" while the office has already been
// notified — which is exactly how this shipped broken.
check(
  "a stored timestamp the formatter cannot read still surfaces the request",
  /String\(r\.reset_requested_at\)/.test(repository)
);
check(
  "the date parser accepts Postgres's two-digit offset spelling",
  manilaDate.includes("[+-]\\d{2}(?::?\\d{2})?")
);

// --- 8. The request is stored without a credential --------------------------
check(
  "the schema carries the request, and nothing that could be a password",
  /ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_requested_at TIMESTAMPTZ/.test(schema) &&
    /ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_request_note TEXT/.test(schema) &&
    !/reset_password|reset_hash/i.test(schema)
);

// A database created before office-assisted password recovery must be upgraded
// automatically, not just reported healthy because the older columns pass. The
// required-columns list is what tells bootstrap to run the migrations, and the
// endpoint cannot rely on the User Management page having been opened first.
check(
  "bootstrap checks the columns and session table that setting a temporary password writes",
  /\{ table: "users", column: "must_change_password" \}/.test(schemaUpgrade) &&
    /\{ table: "users", column: "reset_requested_at" \}/.test(schemaUpgrade) &&
    /\{ table: "users", column: "reset_request_note" \}/.test(schemaUpgrade) &&
    /\{ table: "user_sessions", column: "token_hash" \}/.test(schemaUpgrade) &&
    /\{ table: "user_sessions", column: "user_id" \}/.test(schemaUpgrade),
  "a required column missing from this list leaves an old deployment passing /api/health while every reset fails"
);
check(
  "the password-reset endpoint upgrades the schema before reading or writing",
  /ensureDatabaseReady\(\)/.test(adminRoute),
  "a direct POST must not depend on the admin page having run bootstrap first"
);
check(
  "a failed write leaves the real cause in the server logs",
  /console\.error\([^\n]*failed:[^\n]*error\)/.test(accounts)
);

// --- 9. The form says what happened, not what it hopes ----------------------
/** Comments are stripped: prose that names a forbidden claim is not the claim. */
const strip = (text) =>
  text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
check(
  "the form shows the server's sentence and never claims an account was found",
  /json\.message/.test(form) &&
    /type="email"/.test(form) &&
    !/account found|we found|registered account|no such account/i.test(strip(form))
);

const total = pass + failures.length;
console.log(`\n${total - failures.length}/${total} password-reset checks passed`);
if (failures.length) {
  console.log(`\n${failures.length} check(s) failed:`);
  for (const failure of failures) console.log(`  - ${failure}`);
}
process.exit(failures.length ? 1 : 0);
