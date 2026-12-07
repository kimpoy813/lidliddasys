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

// --- 7. The applied UI/UX rule set stays applied --------------------------
// These encode the ui-ux-pro-max review rules that this codebase now meets,
// so a refactor cannot quietly undo them. Each one names the rule it guards.
const read = (rel) => (existsSync(join(ROOT, rel)) ? readFileSync(join(ROOT, rel), "utf8") : "");

// `focus-on-route-change`: a client-side navigation must move focus into the
// new page, or a screen reader stays on the old one.
const shells = [
  ["app/(public)/layout.tsx", "main-content"],
  ["components/admin/admin-shell.tsx", "admin-main"],
  ["components/resident/resident-shell.tsx", "resident-main"],
  ["components/auth/auth-shell.tsx", "auth-main"],
];
const routeFocusGaps = shells
  .filter(([file, id]) => {
    const text = read(file);
    return !(/RouteFocus/.test(text) && text.includes(`targetId="${id}"`) && text.includes(`id="${id}"`));
  })
  .map(([file]) => file);
check("every shell moves focus to main on navigation", routeFocusGaps.length === 0, routeFocusGaps.join(", "));

// `focus-not-obscured`: a sticky element must clear the 64px sticky header.
// The header is h-16 = 4rem, so any sticky offset above 0 but under 5rem parks
// content behind it once the page scrolls.
const stickyGaps = [];
for (const file of sources) {
  const text = readFileSync(file, "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "");
  // Every class string that contains `sticky` plus a `top-*` utility.
  for (const m of text.matchAll(/className="([^"]*\bsticky\b[^"]*)"/g)) {
    for (const top of m[1].matchAll(/(?:^|\s)((?:sm|md|lg|xl|2xl):)?top-(\d+(?:\.\d+)?)/g)) {
      const rem = Number(top[2]) * 0.25;
      if (rem > 0 && rem < 5) {
        stickyGaps.push(`${file.replace(ROOT, "")} → ${top[0].trim()}`);
      }
    }
  }
}

check("no sticky panel hides under the header", stickyGaps.length === 0, stickyGaps.join(", "));

// `screen-reader-summary` / `data-table`: a chart without a stated conclusion is
// a picture of numbers, not information.
const chartPages = ["app/(admin)/admin/analytics/page.tsx", "app/(admin)/admin/barangay/page.tsx"];
const nakedCharts = [];
for (const rel of chartPages) {
  const text = read(rel);
  const panels = text.match(/<ChartPanel\b[\s\S]*?>/g) ?? [];
  for (const tag of panels) {
    if (!/summary=/.test(tag)) nakedCharts.push(`${rel} → ChartPanel without summary`);
  }
}
check("every chart states its conclusion in words", nakedCharts.length === 0, nakedCharts.join("; "));

// `aria-labels` / `heading-hierarchy`: one id per dialog, not a shared literal.
const dialogSource = read("components/ui/dialog.tsx");
const dialogUsesHook =
  /const titleId = useId\(\)/.test(dialogSource) &&
  /aria-labelledby=\{titleId\}/.test(dialogSource) &&
  /<h2 id=\{titleId\}/.test(dialogSource) &&
  !/aria-labelledby="[^"]+"/.test(dialogSource);
check(
  "dialogs label themselves with a unique id",
  dialogUsesHook,
  dialogUsesHook ? "" : "a literal aria-labelledby is back in dialog.tsx"
);

// `readable-font-size` / type roles: prose is not set at 13px.
// Scoped to a whole <p> paragraph: helper text under an input, table metadata
// and print footers are legitimately smaller and are not body copy.
const tinyProse = [];
for (const file of sources) {
  if (/app\/print\//.test(file)) continue;
  const text = readFileSync(file, "utf8");
  // Ledger's body floor is 13.5px and its caption floor is 12.5px; anything
  // below 12.5px set as a paragraph is body copy that got lost. The old 13px
  // floor was written for the Inter scale, where 13px was the small end.
  for (const m of text.matchAll(/<p\b[^>]*className="[^"]*text-\[(?:1[0-2](?:\.[0-9])?|[0-9])px\][^"]*leading-relaxed/g)) {
    // A helper line is one that sits inside a field's hint slot; those carry
    // an id ending in -hint or -error, or are aria-describedby targets.
    if (/-hint|-error|text-\[var\(--warning/.test(m[0])) continue;
    // A caption: an explanatory line directly under a bolded empty-state or
    // panel heading. Everything else at this size is body copy that got lost.
    const before = text.slice(Math.max(0, m.index - 400), m.index);
    const afterHeading = /<p className="([^"]*font-medium|[^"]*font-semibold)[^"]*"[^>]*>[\s\S]*?<\/p>\s*$/.test(before);
    if (afterHeading) continue;
    // Document footer (privacy letterhead, print sheets) is a colophon.
    if (/border-t border-border-tint pt-4/.test(m[0])) continue;
    tinyProse.push(`${file.replace(ROOT, "")} → ${m[0].match(/text-\[[^\]]+\]/)[0]}`);
  }
}
check("no prose paragraph is set below 12.5px", tinyProse.length === 0, tinyProse.join(", "));

// `reduced-motion`: already enforced globally, but the block must survive.
const css = read("app/globals.css");
const motionBlocks = (css.match(/prefers-reduced-motion/g) ?? []).length;
check("reduced motion is honoured in the stylesheet", motionBlocks > 0, `${motionBlocks} block(s)`);

console.log(`\n${pass}/${pass + fail} interface checks passed`);
process.exit(fail === 0 ? 0 : 1);
