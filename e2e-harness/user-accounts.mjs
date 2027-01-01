/**
 * Account creation: focus behaviour and barangay assignment.
 *
 * Two defects are guarded here, both reported from the Add User dialog.
 *
 *   1. Every keystroke re-ran the dialog's mount effect, because the effect
 *      depended on `onClose` — an inline arrow re-created on each render — and
 *      sent focus to the first focusable element in the panel, the X button.
 *      Typing therefore moved the caret to Close, and the next click
 *      dismissed the form. The effect must depend on `open` alone, and the
 *      landing target must be the first field, never the close control.
 *
 *   2. A barangay administrator was created with no barangay, so the account
 *      signed in to a workspace scoped to nothing. The role now requires an
 *      assignment, and the API enforces the same rule.
 *
 *   node e2e-harness/user-accounts.mjs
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

// --- 1. The dialog's focus effect runs once per opening ---------------------
const dialog = read("components/ui/dialog.tsx");

check(
  "the focus effect depends on `open` only",
  /\n  \}, \[open\]\);/.test(dialog) && !/\}, \[open, onClose\]\);/.test(dialog),
  "an `onClose` dependency restores the per-keystroke re-focus"
);

check(
  "the close handler is held in a ref, so a new arrow does not re-mount",
  /onCloseRef\.current = onClose/.test(dialog) && /onCloseRef\.current\(\)/.test(dialog)
);

check(
  "focus lands on the first field, not the close button",
  /input:not\(\[type='hidden'\]\), select, textarea/.test(dialog) &&
    /firstField \?\? panel/.test(dialog),
  "querying `button, …` first is what focused the X"
);

check(
  "the panel can hold focus for a dialog with no fields",
  /tabIndex=\{-1\}/.test(dialog) && /focus-visible:ring/.test(dialog),
  "a focus target needs a visible ring"
);

check(
  "focus is returned only when the dialog still owns it",
  /panel\?\.contains\(active\)/.test(dialog),
  "unconditionally restoring focus steals it from the next step"
);

// --- 2. A barangay administrator is tied to one barangay -------------------
const table = read("components/admin/users-table.tsx");

check(
  "the account form asks which barangay",
  /htmlFor="add-barangay"/.test(table) && /Assigned barangay/.test(table)
);

check(
  "the barangay is required for a barangay administrator",
  /barangayRequired\(form\.role\)/.test(table) && /required=\{barangayRequired/.test(table)
);

check(
  "the assignment is sent to the API",
  /barangayId: form\.barangayId \|\| undefined/.test(table) &&
    /barangayId: form\.barangayId,/.test(table)
);

check(
  "an existing assignment can be changed from the edit dialog",
  /htmlFor="edit-barangay"/.test(table) && /barangayId: user\.barangayId \?\? ""/.test(table)
);

check(
  "the one-time invitation link is presented, not buried in a notice line",
  /aria-label="Invitation link"/.test(table) && /Copy/.test(table)
);

const post = read("app/api/users/route.ts");

check(
  "the API refuses a barangay administrator with no barangay",
  /role === "barangay_admin" && !barangayId/.test(post),
  "the browser check alone can be bypassed with a direct POST"
);

check(
  "the API stores the assignment",
  /\$\{barangayId \|\| null\},/.test(post)
);

check(
  "the API rejects a barangay that does not exist",
  /const known = await get(?:Active)?Barangays\(\)/.test(post) && /does not exist/.test(post)
);

check(
  "one barangay has one administrator",
  /already administers that barangay/.test(post)
);

const patch = read("app/api/users/[id]/route.ts");

check(
  "only the municipal office may reassign a barangay",
  /body\.barangayId !== undefined && session\.role !== "super_admin"/.test(patch)
);

check(
  "an edit writes the assignment",
  /barangay_id = \$\{nextBarangay \|\| null\}/.test(patch)
);

check(
  "promoting an account to barangay administrator requires a barangay",
  /nextRole === "barangay_admin" && !nextBarangay/.test(patch)
);

check(
  "a super administrator is municipality-wide, not one barangay",
  /nextRole === "super_admin" && nextBarangay/.test(patch)
);

// --- 2b. A staff account can be given a password at creation ----------------
// The Add User dialog used to have no password field, and the route discarded
// any password sent for a staff role — so an administrator created from the
// office had no credential at all and could never sign in. The office now has
// both routes: type a password, or leave it blank for an invitation link.
check(
  "a password supplied for a staff account is stored, not discarded",
  /const hash = password \? await hashPassword\(password\) : null/.test(post)
);
check(
  "a staff password supplied by the office must be replaced at first sign-in",
  /mustChangePassword = role !== "resident" && Boolean\(password\)/.test(post) &&
    /must_change_password\)/.test(post)
);
check(
  "an invitation is issued only when no password was supplied",
  /if \(role !== "resident" && !password\)/.test(post)
);
check(
  "a password supplied for a staff account still has to meet the policy",
  /if \(role === "resident" \|\| password\)/.test(post) &&
    /passwordProblem\(password\)/.test(post)
);
check(
  "the add dialog offers a password field, required only for a resident",
  /id="add-password"/.test(table) && /required=\{form\.role === "resident"\}/.test(table)
);
check(
  "the add dialog sends the password only when one was typed",
  table.includes("...(form.password ? { password: form.password } : {}),")
);

// --- 3. The client module does not reach the server environment ------------
check(
  "the account table does not import the database-backed dataset module",
  !/from "@\/lib\/dataset"/.test(table),
  "a client import of lib/dataset pulls lib/db into the browser bundle"
);

console.log(`\n${failures.length ? `${failures.length} failed, ${pass} passed` : `All ${pass} account checks passed`}`);
process.exit(failures.length ? 1 : 0);
