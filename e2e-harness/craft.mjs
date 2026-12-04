/**
 * Craft audit — the slop tells that are cheap to reintroduce.
 *
 * Every check here corresponds to a defect that was actually present in this
 * codebase and was fixed. None of them break the app, which is exactly why
 * they came back before: a gradient wash behind a hero and a card that floats
 * 2px on hover all build and pass every functional test. They just make the
 * interface read as generated rather than designed.
 *
 * The tell list is drawn from unslop (Damir Sokolovsky, CC BY 4.0) and
 * Hallmark's sloplint; the values below are this project's, not theirs.
 *
 * Rules of the gate:
 *   - Source-based and static. No server needed.
 *   - `app/print/**` is exempt from the type rules: an uppercase letterhead is
 *     a document convention, not a tracked label on a screen.
 *   - A check only fires on an unambiguous pattern. A noisy gate gets ignored,
 *     and an ignored gate is worse than none.
 *
 *   node e2e-harness/craft.mjs
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
let pass = 0;
let fail = 0;
const check = (label, ok, detail = "") => {
  ok ? pass++ : fail++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${detail ? ` — ${detail}` : ""}`);
};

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

/** Strip comments so prose that names a tell is not reported as the tell. */
const strip = (text) =>
  text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

/** Blank out string literals so a copy string is not read as a class name. */
const blankStrings = (text) => text.replace(/"[^"\n]*"/g, '""').replace(/`[^`]*`/g, "``");

const uiSources = sources.filter((f) => !/\/app\/print\//.test(f.replace(ROOT, "/")));

// --- 1. No colour wash or decorative gradient behind content ---------------
// A radial gradient is the single most reliable tell of a generated hero: it
// adds light that means nothing. The token layer may define gradients for
// print; a component may not paint one.
const washes = [];
for (const file of sources) {
  const text = strip(readFileSync(file, "utf8"));
  const rel = file.replace(ROOT, "");
  for (const m of text.matchAll(/radial-gradient|bg-gradient-to-|bg-clip-text/g)) {
    const line = text.slice(0, m.index).split("\n").length;
    washes.push(`${rel}:${line} → ${m[0]}`);
  }
}
check("no colour wash or gradient painted by a component", washes.length === 0, washes.join("; "));

// --- 2. No `transition-all` ------------------------------------------------
// It animates layout properties too, so it stutters on a low-end phone and
// makes every small state change feel imprecise.
const broadTransitions = [];
for (const file of sources) {
  const text = strip(readFileSync(file, "utf8"));
  const rel = file.replace(ROOT, "");
  for (const m of text.matchAll(/transition-all\b/g)) {
    const line = text.slice(0, m.index).split("\n").length;
    broadTransitions.push(`${rel}:${line}`);
  }
}
check("no component uses transition-all", broadTransitions.length === 0, broadTransitions.join(", "));

// --- 3. Nothing decorative lifts or scales under the pointer --------------
// A card that floats is motion without meaning. Border, surface and shadow may
// change; the element's position may not.
const floaters = [];
for (const file of sources) {
  const text = strip(readFileSync(file, "utf8"));
  const rel = file.replace(ROOT, "");
  for (const m of text.matchAll(/hover:-translate-y[\w./\[\]-]*|hover:scale-[\w./\[\]-]*/g)) {
    const line = text.slice(0, m.index).split("\n").length;
    floaters.push(`${rel}:${line} → ${m[0]}`);
  }
}
check("no card or control moves on hover", floaters.length === 0, floaters.join("; "));

// --- 4. Tracked capitals are not used as a label style --------------------
// `uppercase tracking-[…]` on a short label is the "tracked capitals" tell:
// it shouts words that were written in sentence case. The one legitimate use
// is an input that mirrors the format the user must type (a tracking number).
const trackedCaps = [];
const capsAllow = /track-client\.tsx/; // the tracking-number field is a format cue
for (const file of uiSources) {
  const text = strip(readFileSync(file, "utf8"));
  const rel = file.replace(ROOT, "");
  if (capsAllow.test(rel)) continue;
  for (const m of text.matchAll(
    /className="[^"]*\buppercase\b[^"]*tracking-[^"]*"|className="[^"]*tracking-[^"]*\buppercase\b[^"]*"/g
  )) {
    const line = text.slice(0, m.index).split("\n").length;
    trackedCaps.push(`${rel}:${line}`);
  }
}
check("no tracked-capitals label outside a format cue", trackedCaps.length === 0, trackedCaps.join(", "));

// --- 5. No looping ambient animation on something that is not live --------
// `animate-pulse` is right for a skeleton and wrong for a seal, a badge or a
// glow. Loading boundaries are the only sanctioned home for it.
const loops = [];
for (const file of sources) {
  const text = strip(readFileSync(file, "utf8"));
  const rel = file.replace(ROOT, "");
  const isSkeleton = /\/loading\.tsx$/.test(rel);
  for (const m of text.matchAll(/animate-(pulse|ping|bounce)\b/g)) {
    if (isSkeleton) continue;
    const line = text.slice(0, m.index).split("\n").length;
    loops.push(`${rel}:${line} → ${m[0]}`);
  }
}
check("looping animation appears only in loading skeletons", loops.length === 0, loops.join("; "));

// --- 6. No emoji stands in for an icon ------------------------------------
const emoji = [];
const emojiRe = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/u;
for (const file of uiSources) {
  const lines = strip(readFileSync(file, "utf8")).split("\n");
  lines.forEach((line, i) => {
    if (emojiRe.test(line)) emoji.push(`${file.replace(ROOT, "")}:${i + 1}`);
  });
}
check("no emoji used as an icon or a label", emoji.length === 0, emoji.join(", "));

// --- 7. Icon strokes come from a small, named set -------------------------
// One icon set at one weight. The count is fixed per site because lucide's
// default (2) and a heavier tick (3) are both intentional; the failure mode is
// drifting values like 1.9 and 4 sneaking back in beside them.
const strokes = new Map();
for (const file of sources) {
  const text = strip(readFileSync(file, "utf8"));
  for (const m of text.matchAll(/strokeWidth=\{([\d.]+)\}/g)) {
    strokes.set(m[1], (strokes.get(m[1]) ?? 0) + 1);
  }
}
const allowed = new Set(["1.75", "2", "3"]);
const strays = [...strokes.keys()].filter((v) => !allowed.has(v));
check(
  "icon stroke weights come from the set {1.75, 2, 3}",
  strays.length === 0,
  strays.map((v) => `${v} ×${strokes.get(v)}`).join(", ")
);

// --- 8. Short interface strings end without a period ---------------------
// A field hint is a label, not a sentence. Paragraphs of several sentences
// keep their full stops; these do not. Matched one line at a time on purpose:
// a multi-line pattern happily spans a <p> and reports prose as a label.
const trailingDots = [];
for (const file of uiSources) {
  const rel = file.replace(ROOT, "");
  const lines = strip(readFileSync(file, "utf8")).split("\n");
  lines.forEach((line, i) => {
    const m = line.match(/<(FieldHint|Button)\b[^>]*>([^<{]+)<\/\1>/);
    if (!m) return;
    const text = m[2].trim();
    if (text.length > 1 && /\.$/.test(text)) trailingDots.push(`${rel}:${i + 1} → ${text}`);
  });
}
check("field hints and button labels end without a period", trailingDots.length === 0, trailingDots.join("; "));

// --- 9. No SVG text is cut off by its own viewBox, or shrunk to nothing ---
// The reported bug. Two diagrams centred each label on its node, and the first
// and last nodes sat on the drawing's edge, so the end labels ran past the
// viewBox and were cropped ("Online, or at the barangay hall" lost its opening
// words, "You close it, or reopen it" its ending). A `min-w-[…px]` floor does
// not save it: the box shrinks, so the type shrinks with it, down to ~6px.
//
// Text inside an illustration is exempt: it depicts a document, and the
// accessible name carries the meaning. What is checked is text that is the
// content — measured against the box it has to live in.
const clippedText = [];
const shrunkText = [];
// Rough advance width per character for the neutral sans at 1em.
const CHAR = 0.52;
for (const file of sources) {
  const raw = strip(readFileSync(file, "utf8"));
  const rel = file.replace(ROOT, "");
  for (const svg of raw.matchAll(/<svg\b[\s\S]*?<\/svg>/g)) {
    const block = svg[0];
    const vb = block.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
    if (!vb) continue;
    const vbW = Number(vb[1]);
    const floorM = block.match(/min-w-\[(\d+)px\]/);
    const floor = floorM ? Number(floorM[1]) : null;
    const line0 = raw.slice(0, svg.index).split("\n").length;

    for (const el of block.matchAll(/<text\b([^>]*)>([\s\S]*?)<\/text>/g)) {
      const attrs = el[1];
      const body = el[2].replace(/\{["'`]?|["'`]?\}/g, "").replace(/<[^>]*>/g, "").trim();
      if (!body) continue; // dynamic content: cannot measure statically
      const x = Number((attrs.match(/\bx="([\d.]+)"/) ?? [])[1] ?? 0);
      const fs = Number((attrs.match(/fontSize="([\d.]+)"/) ?? [])[1] ?? 0);
      if (!fs) continue;
      const anchor = (attrs.match(/textAnchor="(\w+)"/) ?? [])[1] ?? "start";
      const w = Math.min(...body.split("\n").map((s) => s.trim().length)) * fs * CHAR;
      const left = anchor === "middle" ? x - w / 2 : anchor === "end" ? x - w : x;
      const right = left + w;
      if (left < -1 || right > vbW + 1) {
        clippedText.push(`${rel}:${line0} → "${body.slice(0, 34)}" spans ${left.toFixed(0)}…${right.toFixed(0)} of 0…${vbW}`);
      }
      // If the drawing declares a floor width, that floor is the narrowest it
      // will ever be drawn: the type scales by floor / viewBox.
      if (floor) {
        const rendered = fs * (floor / vbW);
        if (rendered < 9) shrunkText.push(`${rel}:${line0} → ${fs}px at ${floor}/${vbW} = ${rendered.toFixed(1)}px`);
      }
    }
  }
}
check("no SVG text is cut off by its viewBox", clippedText.length === 0, clippedText.join("; "));
check("no diagram shrinks its type below 9px at its floor width", shrunkText.length === 0, shrunkText.join("; "));

console.log(`\n${pass}/${pass + fail} craft checks passed`);
process.exit(fail === 0 ? 0 : 1);
