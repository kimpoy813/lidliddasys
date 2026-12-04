/**
 * Interface completeness audit.
 *
 * Catches the three kinds of defect found in the full-system UI review, so
 * none of them can quietly return:
 *
 *  1. Missing failure and loading boundaries per route group.
 *  2. Decorative controls — a select or search box that changes nothing.
 *  3. Menus that open but cannot be dismissed with Escape.
 *
 * Static, source-based, and deliberately conservative: it reports a problem
 * only when the pattern is unambiguous, because a noisy check gets ignored.
 *
 *   node e2e-harness/ux.mjs
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
let pass = 0;
let fail = 0;
const check = (label, ok, detail = "") => {
  ok ? pass++ : fail++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${detail ? ` — ${detail}` : ""}`);
};

// --- 1. Every route group can fail and can load gracefully -----------------
// A group without error.tsx shows Next's raw error page; without loading.tsx
// the screen freezes on the previous page with no feedback.
const groups = ["(public)", "(resident)", "(admin)", "(auth)"];
const boundaryGaps = [];
for (const group of groups) {
  for (const file of ["error.tsx", "loading.tsx"]) {
    if (!existsSync(join(ROOT, "app", group, file))) {
      boundaryGaps.push(`${group}/${file}`);
    }
  }
}
check("every route group has error + loading boundaries", boundaryGaps.length === 0, boundaryGaps.join(", "));
check("a root global-error boundary exists", existsSync(join(ROOT, "app", "global-error.tsx")));

// --- 2. No decorative controls --------------------------------------------
// A control is "live" if it is bound to state (value/onChange/defaultValue) or
// lives inside a <form> that can submit. The municipal overview previously had
// two <Select> elements with hard-coded options and no handler at all.
const sources = [];
const walk = (dir) => {
  for (const entry of readdirSync(dir)) {
    if (["node_modules", ".next", ".git"].includes(entry)) continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full);
    else if (/\.tsx$/.test(entry)) sources.push(full);
  }
};
walk(join(ROOT, "app"));
walk(join(ROOT, "components"));

const deadControls = [];
for (const file of sources) {
  // Strip comments first: prose that mentions <Select> is not a control.
  const text = readFileSync(file, "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "");
  const rel = file.replace(ROOT, "");

  // Every <Select ...> opening tag must carry a handler or be bound to a value.
  for (const match of text.matchAll(/<Select\b[\s\S]{0,400}?>/g)) {
    const tag = match[0];
    const live = /onChange|onInput|value=|defaultValue=/.test(tag);
    if (!live) deadControls.push(`${rel} → <Select> with no handler`);
  }

  // A search input must be reachable by a form or controlled by state.
  for (const match of text.matchAll(/<input\b[\s\S]{0,600}?\/?>/g)) {
    const tag = match[0];
    if (!/type="search"/.test(tag)) continue;
    const around = text.slice(Math.max(0, match.index - 600), match.index);
    const inForm = /<form\b/.test(around);
    const controlled = /onChange|onInput|value=|ref=/.test(tag);
    if (!inForm && !controlled) {
      deadControls.push(`${rel} → search input with no form or handler`);
    }
  }
}
check("no select or search control is decorative", deadControls.length === 0, deadControls.join("; "));

// --- 3. Menus can be dismissed --------------------------------------------
// Anything that advertises aria-expanded must be closable by Escape, either
// through the shared hook or an explicit key handler in the same file.
const unclosable = [];
for (const file of sources) {
  const text = readFileSync(file, "utf8");
  if (!/aria-expanded/.test(text)) continue;
  const dismissable =
    /useDismissable/.test(text) || /"Escape"/.test(text) || /key === ['"]Escape['"]/.test(text);
  if (!dismissable) {
    unclosable.push(file.replace(ROOT, ""));
  }
}
check("every expandable menu closes on Escape", unclosable.length === 0, unclosable.join(", "));

// --- 4. Visible focus is never removed ------------------------------------
// An outline:none without a replacement ring strands keyboard users.
const focusStripped = [];
for (const file of sources) {
  const text = readFileSync(file, "utf8");
  if (/outline-none|outline:\s*none/.test(text) && !/focus:ring|focus-visible|ring-\[/.test(text)) {
    focusStripped.push(file.replace(ROOT, ""));
  }
}
check("no focus outline removed without a replacement", focusStripped.length === 0, focusStripped.join(", "));

console.log(`\n${pass}/${pass + fail} interface checks passed`);
process.exit(fail === 0 ? 0 : 1);
