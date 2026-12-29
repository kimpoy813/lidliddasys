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

// The import-graph check below has to be able to reach the module that
// actually reads the environment. The first version of this file only collected
// .tsx under app/ and components/, so `lib/db.ts` — where every connection
// string is read — was invisible, and a client component importing it passed
// cleanly. `graphSources` covers what the UI checks must not, and is used only
// by the environment checks.
const graphSources = [];
const walkGraph = (dir) => {
  for (const entry of readdirSync(dir)) {
    if (["node_modules", ".next", ".git"].includes(entry)) continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walkGraph(full);
    else if (/\.(ts|tsx)$/.test(entry)) graphSources.push(full);
  }
};
walkGraph(join(ROOT, "app"));
walkGraph(join(ROOT, "components"));
walkGraph(join(ROOT, "lib"));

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
// `uppercase tracking-[…]` on a short label is the "tracked capitals" tell.
// The only exception is the exact public tracking-number input, where uppercase
// and letter spacing mirror the printed format. No file-level exemption: a
// label elsewhere on the tracking page must still pass this check.
const trackedCaps = [];
const formatCueFile = "components/public/track-client.tsx";
const formatCueMarkers = [];
for (const file of uiSources) {
  const text = strip(readFileSync(file, "utf8"));
  const rel = file.replace(ROOT, "");
  for (const marker of text.matchAll(/data-format-cue="tracking-number"/g)) {
    const start = text.lastIndexOf("<", marker.index);
    const end = text.indexOf(">", marker.index);
    const tag = start >= 0 && end >= 0 ? text.slice(start, end + 1) : "";
    formatCueMarkers.push({ rel, tag });
  }
  for (const m of text.matchAll(/className="([^"]*)"/g)) {
    const classes = m[1];
    if (!/\buppercase\b/.test(classes) || !/\btracking-[^\s]+/.test(classes)) continue;
    const start = text.lastIndexOf("<", m.index);
    const end = text.indexOf(">", m.index);
    const tag = start >= 0 && end >= 0 ? text.slice(start, end + 1) : "";
    const tagName = tag.match(/^<([A-Za-z][\w.]*)/)?.[1] ?? "";
    const isExactFormatCue =
      rel === formatCueFile &&
      tagName === "Input" &&
      /\bid="tracking"/.test(tag) &&
      /data-format-cue="tracking-number"/.test(tag);
    if (!isExactFormatCue) {
      const line = text.slice(0, m.index).split("\n").length;
      trackedCaps.push(`${rel}:${line}`);
    }
  }
}
const cue = formatCueMarkers[0];
const formatCueValid =
  formatCueMarkers.length === 1 &&
  cue.rel === formatCueFile &&
  /^<Input\b/.test(cue.tag) &&
  /\bid="tracking"/.test(cue.tag) &&
  /\buppercase\b/.test(cue.tag) &&
  /\btracking-[^\s"]+/.test(cue.tag);
check(
  "tracked capitals are limited to the marked tracking-number format input",
  trackedCaps.length === 0 && formatCueValid,
  [...trackedCaps, ...(formatCueValid ? [] : [`format cue markers: ${formatCueMarkers.length}`])].join(", ")
);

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

// --- 10. An illustration is drawn for the size it is displayed at ----------
// The editorial graphics were drawn at 640px and rendered at 170-280px, where
// fine detail turned to mush and the subject stopped being readable — the
// counter scene read as two dots behind a stripe. Two things cause that, and
// both are mechanical enough to check:
//
//   1. A `<text>` label wider than the box drawn around it. The docket's
//      "IN PROGRESS" stamp overflowed its own border by 9px.
//   2. A graphic whose shapes are all tiny strokes: at 200px a 1px rule is a
//      hairline of grey mush. Anything meant to be read needs a shape at least
//      ~18 units on its longest side, relative to the viewBox.
const smallShapes = [];
const overflowingLabels = [];
for (const file of uiSources) {
  const raw = strip(readFileSync(file, "utf8"));
  const rel = file.replace(ROOT, "");
  for (const svg of raw.matchAll(/<svg\b[\s\S]*?<\/svg>/g)) {
    const block = svg[0];
    const vb = block.match(/viewBox="0 0 (\d+) (\d+)"/);
    if (!vb) continue;
    const vbW = Number(vb[1]);
    const line0 = raw.slice(0, svg.index).split("\n").length;
    const at = `${rel}:${line0}`;

    // 1. A label must fit the rect drawn around it, when both are literal.
    //    The host is the smallest rect that contains the label's anchor point
    //    in *both* axes; the label's own extent must sit inside it.
    const rects = [...block.matchAll(
      /<rect[^>]*\bx="([\d.]+)"[^>]*\by="([\d.]+)"[^>]*width="([\d.]+)"[^>]*height="([\d.]+)"/g
    )].map((m) => ({ x: +m[1], y: +m[2], w: +m[3], h: +m[4] }));

    for (const el of block.matchAll(/<text\b([^>]*)>([\s\S]*?)<\/text>/g)) {
      const attrs = el[1];
      const body = el[2].replace(/\{[^}]*\}/g, "").trim();
      if (!body) continue;
      const fs = Number((attrs.match(/fontSize="([\d.]+)"/) ?? [])[1] ?? 0);
      const ls = Number((attrs.match(/letterSpacing="([\d.]+)"/) ?? [])[1] ?? 0);
      if (!fs) continue;
      // A label in a box is nearly always bold and often uppercase, and both
      // are wider per character than running text. Measured against a real sans:
      // "IN PROGRESS" at 12px is 82px (0.68em), not the 0.52em that prose
      // averages — that gap is exactly what hid the stamp overflow.
      const bold =
        /fontWeight="(?:[6-9]\d\d|bold)"/.test(attrs) || body === body.toUpperCase();
      const perChar = bold ? 0.68 : CHAR;
      const w = body.length * (fs * perChar + ls);

      const tx = Number((attrs.match(/\bx="([\d.]+)"/) ?? [])[1] ?? NaN);
      const ty = Number((attrs.match(/\by="([\d.]+)"/) ?? [])[1] ?? NaN);
      if (Number.isNaN(tx) || Number.isNaN(ty)) continue; // inside a rotated group
      const anchor = (attrs.match(/textAnchor="(\w+)"/) ?? [])[1] ?? "start";
      const left = anchor === "middle" ? tx - w / 2 : anchor === "end" ? tx - w : tx;
      const right = left + w;
      // Baseline to cap-height: the visual top is a little under one em.
      const top = ty - fs;
      const bottom = ty + fs * 0.25;

      const host = rects
        .filter((r) => r.x <= tx && r.x + r.w >= tx && r.y <= ty && r.y + r.h >= ty)
        .sort((a, b) => a.w * a.h - b.w * b.h)[0];
      if (!host) continue;
      const overL = host.x - left;
      const overR = right - (host.x + host.w);
      const overT = host.y - top;
      const overB = bottom - (host.y + host.h);
      const worst = Math.max(overL, overR, overT, overB);
      if (worst > 2) {
        overflowingLabels.push(
          `${at} → "${body.slice(0, 18)}" escapes its ${host.w}x${host.h} box by ${worst.toFixed(0)}u`
        );
      }
    }

    // 2. The graphic must have at least one large shape, or it is a texture.
    const sizes = [
      ...[...block.matchAll(/<(?:rect|circle)\b[^>]*?(?:width|r)="([\d.]+)"/g)].map((m) => Number(m[1])),
      ...[...block.matchAll(/\br="([\d.]+)"/g)].map((m) => Number(m[1]) * 2),
    ];
    const biggest = sizes.length ? Math.max(...sizes) : 0;
    // Decorative orphans (the footer texture) opt out by being aria-hidden.
    const decorative = /aria-hidden="true"/.test(block.slice(0, 400));
    if (!decorative && biggest > 0 && biggest < vbW * 0.18) {
      smallShapes.push(`${at} → largest shape ${biggest}u in a ${vbW}u box`);
    }
  }
}
check(
  "a label fits the box drawn around it",
  overflowingLabels.length === 0,
  overflowingLabels.join("; ")
);
check(
  "an illustration has a shape that survives a 200px render",
  smallShapes.length === 0,
  smallShapes.join("; ")
);

// --- 13. A client component must not read the server environment -----------
// The admin and resident workspaces each rendered `<StorageNotice />` from a
// "use client" shell. `process.env.DATABASE_URL` does not exist in the browser,
// so on a correctly configured production deployment the notice evaluated to
// "no database" and told every administrator their records were not being
// saved — while the page beneath it displayed live rows from Neon. The warning
// appeared precisely where storage worked.
//
// A project variable is only visible on the server (Next inlines NEXT_PUBLIC_*
// and nothing else), so any `process.env` read in a client module is either
// dead code or a lie. This check fails on both.
// Reading `process.env` in a client file is the direct form. The form that
// actually shipped was two hops away: the client imported the storage notice,
// which imported `lib/db`, whose `isDatabaseConfigured()` reads the environment.
// So this walks the import graph from each client module and reports any module
// in that closure that touches a server-only variable.
const fileForSpecifier = (spec, fromFile) => {
  let base;
  if (spec.startsWith("@/")) base = join(ROOT, spec.slice(2));
  else if (spec.startsWith(".")) base = join(fromFile, "..", spec);
  else return null;
  base = base.replace(/\.[tj]sx?$/, "");
  for (const ext of [".ts", ".tsx"]) {
    if (graphSources.includes(base + ext)) return base + ext;
    // Directory imports resolve to index.*
    if (graphSources.includes(join(base, "index" + ext))) return join(base, "index" + ext);
  }
  return null;
};

/** Does this file read a server-only environment variable, directly? */
const readsServerEnv = (file) => {
  const raw = readFileSync(file, "utf8");
  return raw
    .split("\n")
    .some(
      (line) =>
        !/^\s*(\/\/|\*|\/\*)/.test(line) &&
        !/NEXT_PUBLIC_/.test(line) &&
        /process\.env\.(?!NODE_ENV)[A-Z_]/.test(line)
    );
};

/** Every module reachable from `entry` through local imports. */
const importClosure = (entry) => {
  const seen = new Set([entry]);
  const queue = [entry];
  while (queue.length) {
    const file = queue.shift();
    const raw = readFileSync(file, "utf8");
    // `import type { X } from "…"` is erased at compile time and creates no
    // runtime edge, so it must not count. (track-client type-imports a route
    // handler's response type; following that edge produced a false positive.)
    const withoutTypeImports = raw.replace(/^\s*import\s+type\s[^;]*;/gm, "");
    for (const m of withoutTypeImports.matchAll(/from\s+["']([^"']+)["']/g)) {
      const hit = fileForSpecifier(m[1], file);
      if (!hit || seen.has(hit)) continue;
      seen.add(hit);
      queue.push(hit);
    }
  }
  return seen;
};

const clientEnvReads = [];
for (const file of sources) {
  const raw = readFileSync(file, "utf8");
  if (!/^["']use client["']/m.test(raw)) continue;
  const rel = file.replace(ROOT, "");

  // Direct read in the client module itself.
  raw.split("\n").forEach((line, i) => {
    if (/NEXT_PUBLIC_/.test(line)) return;
    if (/^\s*(\/\/|\*|\/\*)/.test(line)) return;
    if (/process\.env\.(?!NODE_ENV)[A-Z_]/.test(line)) {
      clientEnvReads.push(`${rel}:${i + 1} → ${line.trim().slice(0, 64)}`);
    }
  });

  // Indirect: a module this client imports (at any depth) reads it.
  for (const dep of importClosure(file)) {
    if (dep === file) continue;
    if (readsServerEnv(dep)) {
      clientEnvReads.push(
        `${rel} → reaches ${dep.replace(ROOT, "")}, which reads the server environment`
      );
    }
  }
}
check(
  "no client component reads a server-only environment variable",
  clientEnvReads.length === 0,
  clientEnvReads.join("; ")
);

// --- 14. The storage notice is rendered from the server -------------------
// The check above catches the general mistake; this one names the specific
// component, because it is the one whose failure is silent and misleading.
const noticeCallers = [];
for (const file of sources) {
  const raw = readFileSync(file, "utf8");
  if (!raw.includes("<StorageNotice")) continue;
  if (!/from ["']@\/components\/ui\/storage-notice["']/.test(raw)) continue;
  const rel = file.replace(ROOT, "");
  if (/^["']use client["']/m.test(raw)) {
    noticeCallers.push(`${rel} → rendered from a client component`);
    continue;
  }
  // The decision must be made on the server and passed in.
  if (!/configured=\{/.test(raw)) {
    noticeCallers.push(`${rel} → <StorageNotice> without an explicit configured= prop`);
  }
}
check(
  "the storage notice is decided on the server, never in the browser",
  noticeCallers.length === 0,
  noticeCallers.join("; ")
);

// --- 15. A table's action column is icons, not text ------------------------
// "Use icons on the actions in every table" was asked for once, half-done, and
// then had to be asked for again. Reviewing by eye missed three tables: the
// municipal overview's barangay monitoring and recent-records tables, and the
// resident portal's complaint list. So the rule is mechanical now: if a <td>
// contains a link or a button, that control is an icon. A cell whose only
// content is words like "Details" or "View records" fails.
//
// The check reads the source rather than the DOM because it must run without a
// server or a database. It looks only inside <td>…</td>, so header links,
// in-paragraph links and the skip link are untouched.
const textActionCells = [];
for (const file of sources) {
  const raw = readFileSync(file, "utf8");
  const rel = file.replace(ROOT, "");
  for (const cell of raw.matchAll(/<td[^>]*>([\s\S]{0,800}?)<\/td>/g)) {
    const block = cell[1];
    // An empty-state cell holds a message and a "clear the filters" button; the
    // button is not the row's action. It is recognisable by spanning the table
    // (colSpan) — a real action cell never does.
    if (/colSpan=/.test(cell[0])) continue;
    if (!/<(Link|button)\b/.test(block)) continue;
    // Words that are not in braces and not inside a tag = the visible label.
    const visible = block
      .replace(/<[^>]+>/g, " ")
      .replace(/\{[^}]*\}/g, " ")
      .split(/\s+/)
      .filter((w) => /^[A-Za-z][A-Za-z]{2,}$/.test(w));
    // An icon-only control leaves no bare words behind. Allow the handful of
    // words that legitimately sit beside an icon in a cell.
    const allowed = new Set(["Unassigned", "Not", "set", "No"]);
    const offending = visible.filter((w) => !allowed.has(w));
    if (offending.length) {
      const line = raw.slice(0, cell.index).split("\n").length;
      textActionCells.push(`${rel}:${line} → "${offending.slice(0, 3).join(" ")}"`);
    }
  }
}
check(
  "a table's action column uses icons, not text links",
  textActionCells.length === 0,
  textActionCells.join("; ")
);

// --- 16. The notification dot is conditional -----------------------------
// Both workspace shells carried an unconditional red dot. A dot that is always
// lit cannot be distinguished from a broken one, and it told every reader they
// had unread work when the database held nothing. The dot must be guarded by a
// count.
const unconditionalDots = [];
for (const file of sources) {
  const raw = readFileSync(file, "utf8");
  const lines = raw.split("\n");
  const rel = file.replace(ROOT, "");
  lines.forEach((line, i) => {
    // The target is the notification indicator specifically: a small round
    // marker sitting next to a Bell. A password-strength pip or a static error
    // disc is not a notification and is not this check's business.
    if (!/rounded-full/.test(line)) return;
    if (!/bg-brand-red|bg-danger/.test(line)) return;
    const window = lines.slice(Math.max(0, i - 14), i + 2).join("\n");
    if (!/<Bell\b/.test(window)) return;
    // An unconditional dot sits directly in the markup. A conditional one is
    // either inside a {count > 0 && (…)} block or a sibling of the same
    // ternary that renders the count.
    const conditional =
      /\{[^}]*>\s*0\s*&&/.test(window) ||
      /\{unread[^}]*&&/.test(window) ||
      /\?\s*\(?\s*<span/.test(window) ||
      /unread[\s\S]{0,80}\?\s*\(/.test(window);
    if (!conditional) unconditionalDots.push(`${rel}:${i + 1}`);
  });
}
check(
  "a notification badge is guarded by a count, not always on",
  unconditionalDots.length === 0,
  unconditionalDots.join("; ")
);

// --- 17. A server component must not hand a component to a client one ----
// The companion check: catch it at the call site. If a server page passes an
// icon-looking prop, the receiving component must not be a client module.
const serverIconProps = [];
const clientFiles = new Set(
  graphSources.filter((f) => /^["']use client["']/m.test(readFileSync(f, "utf8")))
);
for (const file of graphSources) {
  const raw = readFileSync(file, "utf8");
  if (/^["']use client["']/m.test(raw)) continue; // server (or neutral) module
  const rel = file.replace(ROOT, "");
  for (const m of raw.matchAll(/icon=\{\s*([A-Z][\w$]*)\s*\}/g)) {
    // Which component is this attribute inside? Walk back to the nearest <Tag.
    const before = raw.slice(0, m.index);
    const tag = [...before.matchAll(/<([A-Z][\w$]*)\b/g)].pop();
    if (!tag) continue;
    // Resolve the tag to a file to see if it is a client boundary.
    for (const spec of raw.matchAll(/import\s*\{([^}]*)\}\s*from\s*["']([^"']+)["']/g)) {
      const names = spec[1].split(",").map((s) => s.trim().split(/\s+as\s+/).pop());
      if (!names.includes(tag[1])) continue;
      const target = fileForSpecifier(spec[2], file);
      if (target && clientFiles.has(target)) {
        const line = before.split("\n").length;
        serverIconProps.push(
          `${rel}:${line} → <${tag[1]}> is a client component, given icon={${m[1]}}`
        );
      }
    }
  }
}
check(
  "a server component does not hand a component reference to a client one",
  serverIconProps.length === 0,
  serverIconProps.join("; ")
);

// --- 18. An icon-only control must carry an accessible name ---------------
// A bare glyph is not a control: a screen reader announces "button". Every
// button and link whose only content is an icon must have `aria-label` (or
// `aria-labelledby`). This is the floor; #19 raises it to sighted users.
const lucideNames = (raw) => {
  const names = new Set();
  for (const m of raw.matchAll(/import\s*\{([^}]*)\}\s*from\s*["']lucide-react["']/g)) {
    for (const part of m[1].split(",")) {
      const n = part.trim().split(/\s+as\s+/).pop();
      if (n) names.add(n);
    }
  }
  return names;
};

/** The content of a tag with its icons and JSX comments removed. */
const withoutIcons = (body, icons) => {
  let b = body.replace(/\{\/\*[\s\S]*?\*\/\}/g, "").replace(/<svg[\s\S]*?<\/svg>/g, "");
  for (const icon of icons) {
    b = b
      .replace(new RegExp(`<${icon}\\b[^>]*?/>`, "g"), "")
      .replace(new RegExp(`<${icon}\\b[^>]*?>[\\s\\S]*?</${icon}>`, "g"), "");
  }
  return b.trim();
};

const namelessIcons = [];
const untippedIcons = [];
for (const file of sources) {
  const raw = readFileSync(file, "utf8");
  const icons = lucideNames(raw);
  if (icons.size === 0) continue;
  const rel = file.replace(ROOT, "");
  for (const tag of ["button", "Link"]) {
    const re = new RegExp(`<${tag}\\b([^>]*?)>([\\s\\S]{0,600}?)</${tag}>`, "g");
    for (const m of raw.matchAll(re)) {
      const attrs = m[1];
      if (attrs.includes(">")) continue; // nested markup; not a flat control
      if (withoutIcons(m[2], icons)) continue; // has real content
      const line = raw.slice(0, m.index).split("\n").length;
      if (!/aria-label(ledby)?=/.test(attrs)) namelessIcons.push(`${rel}:${line}`);
      // A tooltip must be the immediate wrapper: the six preceding lines.
      const context = raw.slice(0, m.index).split("\n").slice(-6);
      if (!context.some((l) => l.includes("<Tooltip"))) untippedIcons.push(`${rel}:${line}`);
    }
  }
}

check(
  "every icon-only control has an accessible name",
  namelessIcons.length === 0,
  namelessIcons.join("; ")
);
check(
  "every icon-only control shows a tooltip (not just aria-label)",
  untippedIcons.length === 0,
  untippedIcons.join("; ")
);

// --- 20. A tooltip above a control in the top bar is off-screen -----------
// A bubble placed above a control that sits ~14px below the viewport's top edge
// renders at a negative offset and is cut off by the window: a tooltip you
// cannot read. Controls inside the sticky header must place their bubble below.
// This was a real defect — the bell's label was also too wide to centre near
// the right edge, so it needs the right-aligned variant as well.
const headerTools = [];
for (const file of sources) {
  const raw = readFileSync(file, "utf8");
  const rel = file.replace(ROOT, "");
  for (const m of raw.matchAll(/<header\b([\s\S]{0,240}?)>/g)) {
    if (!m[1].includes("sticky") && !m[1].includes("fixed")) continue;
    // The tooltips inside this header: up to the header's closing tag.
    const after = raw.slice(m.index);
    const end = after.indexOf("</header>");
    const region = end === -1 ? after.slice(0, 4000) : after.slice(0, end);
    // Attribute values can contain `>` inside a JSX expression, so a naive
    // [^>]* stops inside `{unreadNotifications > 0}`. Skip balanced braces
    // when scanning for the end of the opening tag.
    for (const open of region.matchAll(/<Tooltip\b/g)) {
      const startAt = open.index + "<Tooltip".length;
      let i = startAt;
      let depth = 0;
      for (; i < region.length; i++) {
        const ch = region[i];
        if (ch === "{") depth++;
        else if (ch === "}") depth--;
        else if (ch === ">" && depth === 0) break;
      }
      const attrs = region.slice(startAt, i);
      if (region[i - 1] === "/") continue; // self-closing, wraps nothing
      const label = (attrs.match(/label="([^"]*)"/) || [])[1] || "dynamic label";
      const line = raw.slice(0, m.index + open.index).split("\n").length;
      if (!/side="bottom/.test(attrs)) {
        headerTools.push(`${rel}:${line} "${label}" sits in the header without side="bottom*"`);
      }
    }
  }
}
check(
  "a tooltip inside the sticky top bar opens below, not off-screen",
  headerTools.length === 0,
  headerTools.join("; ")
);

// --- 21. Shipped type and the design guide describe the same system --------
const layoutSource = readFileSync(join(ROOT, "app/layout.tsx"), "utf8");
const cssSource = readFileSync(join(ROOT, "app/globals.css"), "utf8");
const designSource = readFileSync(join(ROOT, "DESIGN.md"), "utf8");
const publicSansContract =
  /@fontsource-variable\/plus-jakarta-sans/.test(layoutSource) &&
  /--font-sans:\s*[\s\S]{0,140}["']Plus Jakarta Sans Variable["']/.test(cssSource) &&
  /--font-heading:\s*var\(--font-sans\)/.test(cssSource) &&
  /body\s*\{[\s\S]*?font-family:\s*var\(--font-sans\)/.test(cssSource) &&
  /Plus Jakarta Sans variable/i.test(designSource) &&
  !/Inter Tight for headings|Inter body/i.test(designSource);
check(
  "layout, CSS tokens, and design guide use the shipped Plus Jakarta Sans family",
  publicSansContract
);

// --- 22. Civic Ledger home actions lead into the service directory ---------
const homeSource = readFileSync(join(ROOT, "app/(public)/page.tsx"), "utf8");
const heroSource = readFileSync(join(ROOT, "components/public/civic-ledger-hero.tsx"), "utf8");
const publicHeader = readFileSync(join(ROOT, "components/public/site-header.tsx"), "utf8");
const heroAt = homeSource.indexOf("<CivicLedgerHero />");
const directorySectionAt = homeSource.indexOf('id="services"');
const directoryAt = homeSource.indexOf("<ServiceDirectory />");
const processAt = homeSource.indexOf("<ProcessDiagram />");
const trackDestinations = [...publicHeader.matchAll(/href\s*:\s*["']\/track["']|href\s*=\s*["']\/track["']/g)];
check(
  "Civic Ledger hero leads with real filing/tracking actions and limited-copy scope",
  heroAt >= 0 &&
    directorySectionAt > heroAt &&
    directoryAt > directorySectionAt &&
    processAt > directoryAt &&
    /href="\/sign-in"/.test(heroSource) &&
    /href="\/track"/.test(heroSource) &&
    /Public tracking shows a limited status summary when enabled for a record/.test(heroSource) &&
    /alt=""/.test(heroSource)
);
check(
  "public header contains one tracking destination",
  trackDestinations.length === 1,
  `found ${trackDestinations.length}`
);
const serviceSource = readFileSync(join(ROOT, "components/public/service-directory.tsx"), "utf8");
const serviceEntries = serviceSource
  .split("const services: ServiceItem[] = [")[1]
  ?.split("\n];")[0]
  ?.match(/^\s+title:/gm) ?? [];
const draftTranslations = readFileSync(join(ROOT, "lib/i18n-drafts.ts"), "utf8");
const homeCopy = [
  "Services",
  "Find a service",
  "Search by task or concern.",
  "File and follow community complaints",
  "Report a concern in Lidlidda, check its status, and learn what happens after filing.",
  "Public tracking shows a limited status summary when enabled for a record.",
];
const missingHomeTranslations = homeCopy.filter((message) => !draftTranslations.includes(`["${message}"`));
check(
  "home keeps six searchable services and drafts translations for all new copy",
  serviceEntries.length === 6 && missingHomeTranslations.length === 0,
  `${serviceEntries.length} service entries; missing copy: ${missingHomeTranslations.join(", ") || "none"}`
);

// The shared design uses 8/10/16px radius tokens for controls and panels, with full
// rounding reserved for circular marks. Catch Tailwind's larger panel radius.
const oversizedRadii = [];
for (const file of sources) {
  const text = strip(readFileSync(file, "utf8"));
  const rel = file.replace(ROOT, "");
  for (const match of text.matchAll(/\brounded-(?:xl|2xl|3xl)\b/g)) {
    oversizedRadii.push(`${rel}:${text.slice(0, match.index).split("\n").length}`);
  }
}
check(
  "panels and controls stay within the shared radius tokens",
  oversizedRadii.length === 0,
  oversizedRadii.join(", ")
);

// --- 23. Empty states distinguish no data from no matches ------------------
const complaintsSource = readFileSync(join(ROOT, "components/admin/complaints-client.tsx"), "utf8");
check(
  "complaint register empty states distinguish no records from no matches",
  /No complaint records yet/.test(complaintsSource) &&
    /No records match these filters/.test(complaintsSource) &&
    /Record a walk-in complaint/.test(complaintsSource) &&
    /Clear filters/.test(complaintsSource)
);
check(
  "service no-match state is neutral and offers a clear-search action",
  /No matching services/.test(serviceSource) &&
    /Clear search/.test(serviceSource) &&
    !/warning-|danger-/.test(serviceSource)
);

const trackingSource = readFileSync(join(ROOT, "components/public/track-client.tsx"), "utf8");
check(
  "tracking no-result copy does not claim that the complaint does not exist",
  /No public tracking result/.test(trackingSource) &&
    /missing\s+result does not confirm that no complaint exists/.test(trackingSource)
);
const trackingRoute = readFileSync(join(ROOT, "app/api/track/route.ts"), "utf8");
const trackingFormat = readFileSync(join(ROOT, "lib/tracking-format.ts"), "utf8");
check(
  "public lookup accepts supported legacy formats only for enabled records",
  /LEGACY_TRACKING_PATTERN/.test(trackingFormat) &&
    /isValidAnyTrackingNumber/.test(trackingRoute) &&
    /public_tracking_enabled\s*=\s*TRUE/.test(trackingRoute)
);
const statusFlowSource = readFileSync(join(ROOT, "components/graphics/status-flow.tsx"), "utf8");
const processDiagramSource = readFileSync(join(ROOT, "components/graphics/process-diagram.tsx"), "utf8");
check(
  "public status guidance avoids promises of notification or complete actor history",
  /Resolution recorded/.test(statusFlowSource) &&
    /Public tracking shows available status\/date entries, not actor names or case notes/.test(statusFlowSource) &&
    !/You are notified|with a written reason|person who took it/.test(statusFlowSource)
);
check(
  "the four-stage diagram describes active work and resident response accurately",
  /Case marked in progress/.test(processDiagramSource) &&
    /A linked resident can confirm or reopen/.test(processDiagramSource) &&
    !/Work is done|You close it, or reopen it/.test(processDiagramSource)
);
const auditPage = readFileSync(join(ROOT, "app/(admin)/admin/audit/page.tsx"), "utf8");
const auditClient = readFileSync(join(ROOT, "components/admin/audit-client.tsx"), "utf8");
const verificationPage = readFileSync(join(ROOT, "app/(admin)/admin/complaints/verify/page.tsx"), "utf8");
check(
  "audit copy limits completeness and the old verification URL no longer gates access",
  /Selected administrative actions/.test(auditPage) &&
    /not a complete history/.test(auditPage) &&
    /Selected actions, including status changes, hearings/.test(auditClient) &&
    /Not every system action is logged/.test(auditClient) &&
    /Compatibility route for old staff links/.test(verificationPage) &&
    /redirect\(destination\)/.test(verificationPage) &&
    !/VerifyForm/.test(verificationPage)
);
const legacyAccessRoute = readFileSync(join(ROOT, "app/api/complaints/[id]/legacy-access/route.ts"), "utf8");
const legacyAccessClient = readFileSync(join(ROOT, "components/admin/legacy-access.tsx"), "utf8");
check(
  "tracking-number reissue leaves existing public-tracking privacy unchanged",
  /UPDATE complaints SET previous_tracking_number/.test(legacyAccessRoute) &&
    /tracking_number = \$\{number\}/.test(legacyAccessRoute) &&
    !/public_tracking_enabled\s*=/.test(legacyAccessRoute) &&
    /public-tracking setting unchanged/.test(legacyAccessClient)
);
// The row owns the link now: the feed, the bell panel and the page all render
// the same component, so the rule is checked where it lives.
const notificationList = [
  readFileSync(join(ROOT, "components/notifications/notification-feed.tsx"), "utf8"),
  readFileSync(join(ROOT, "components/notifications/notification-row.tsx"), "utf8"),
].join("\n");
check(
  "complaint notifications link directly to role-appropriate case pages",
  notificationList.includes("`/resident/complaints/${notification.complaintId}`") &&
    notificationList.includes("`/admin/complaints/${notification.complaintId}`") &&
    !/verify\?next=/.test(notificationList)
);
const notificationPage = readFileSync(join(ROOT, "app/(admin)/admin/notifications/page.tsx"), "utf8");
const residentNotifications = readFileSync(join(ROOT, "app/(resident)/resident/notifications/page.tsx"), "utf8");
const registrationForm = readFileSync(join(ROOT, "components/auth/register-form.tsx"), "utf8");
check(
  "notification copy distinguishes in-system notices from delivery channels",
  /selected case events/.test(notificationPage) &&
    /selected events/.test(residentNotifications) &&
    /email, SMS, and browser push alerts are not sent/.test(residentNotifications) &&
    /no SMS alerts are sent/.test(registrationForm) &&
    !/Used for complaint status notifications/.test(registrationForm)
);
const recoveryPage = readFileSync(join(ROOT, "app/(auth)/forgot-password/page.tsx"), "utf8");
const recoveryForm = readFileSync(join(ROOT, "components/auth/forgot-password-form.tsx"), "utf8");
const setPasswordPage = readFileSync(join(ROOT, "app/set-password/page.tsx"), "utf8");
check(
  "account recovery asks the office for a reset without claiming a password was sent",
  // The form records a request; it does not pretend an email went out.
  /ForgotPasswordForm/.test(recoveryPage) &&
    /fetch\("\/api\/auth\/password-reset-request"/.test(recoveryForm) &&
    // The server's sentence is rendered as written. Rewriting it here is the
    // one place "if an account uses that address" could quietly become
    // "we found your account".
    /json\.message/.test(recoveryForm) &&
    !/no such account|account not found|not registered/i.test(recoveryForm) &&
    /href="tel:\+63776330100"/.test(recoveryForm) &&
    // A temporary password the office set holds the account closed until the
    // holder replaces it, and the gate lives on the server.
    /mustChangePassword/.test(setPasswordPage) &&
    /redirect\(workspaceFor\(session\.role\)\)/.test(setPasswordPage)
);
const deletionCopy = readFileSync(join(ROOT, "components/admin/delete-complaint.tsx"), "utf8");
const privacyNotice = readFileSync(join(ROOT, "app/(public)/privacy/page.tsx"), "utf8");
check(
  "deletion copy distinguishes active records, audit entries, notices, and backups",
  /deletion\s+audit entry is written/.test(deletionCopy) &&
    /Complaints with a hearing, recorded actions,\s+evidence, or a concluded status are not eligible for deletion/.test(deletionCopy) &&
    /notifications may remain without a complaint link/.test(deletionCopy) &&
    /deployment backups, if configured, are handled\s+separately/.test(deletionCopy) &&
    /writes a deletion audit entry/.test(privacyNotice) &&
    /those notices lose their complaint link/.test(privacyNotice)
);
const complaintForm = readFileSync(join(ROOT, "components/complaint/complaint-form.tsx"), "utf8");
check(
  "filing form distinguishes home from incident location without asking for the barangay twice",
  /Complainant&apos;s home address/.test(complaintForm) &&
    /residence, not necessarily where the\s+incident happened/.test(complaintForm) &&
    /incident location is entered in\s+Step 2/.test(complaintForm) &&
    /Label htmlFor="location" required>/.test(complaintForm) &&
    /may differ from the complainant[’']s home address in Step 1/.test(complaintForm) &&
    /The selected barangay is included in the record/.test(complaintForm) &&
    /const composedLocation = selectedBarangay/.test(complaintForm) &&
    /placeholder="Street, purok, or sitio"/.test(complaintForm) &&
    !/Barangay, street, purok, or specific place/.test(complaintForm) &&
    /if \(!form\.location\.trim\(\)\)/.test(complaintForm)
);

// --- 24. About uses the supplied civic-records hero without replacing the other scenes ---
// Keep the original brand assets and authored isometric ratio, select this
// artwork only for About, preserve the mobile identity strip, and back the
// scene with one plain white card (it sits on the navy hero) with no gradient.
const aboutArtworkSource = readFileSync(
  join(ROOT, "components/public/about-hero-artwork.tsx"),
  "utf8"
);
const publicPageHeroSource = readFileSync(
  join(ROOT, "components/public/public-page-hero.tsx"),
  "utf8"
);
const aboutSceneCss = cssSource.match(/\.public-page-hero__scene\s*\{([^}]+)\}/)?.[1] ?? "";
const mobileBrandCss = cssSource.match(/\.public-page-hero__mobile-institution\s*\{([^}]+)\}/)?.[1] ?? "";
const tabletHeroCss = [...cssSource.matchAll(/@media\s*\(min-width:\s*768px\)\s*\{([\s\S]*?)^\}/gm)]
  .map((match) => match[1])
  .find((block) => block.includes(".public-page-hero__scene")) ?? "";
const artworkUsesOriginalAssets =
  /viewBox="0 0 640 410"/.test(aboutArtworkSource) &&
  /<image\s+href="\/images\/baraaction-horizontal\.png"[^>]*\/>/.test(aboutArtworkSource) &&
  /<image\s+href="\/images\/lidlidda-seal\.png"[^>]*\/>/.test(aboutArtworkSource);
check(
  "About civic-records artwork keeps its isometric ratio and both original branding PNGs",
  artworkUsesOriginalAssets
);
const aboutOnlyArtworkBranch =
  /\{artwork === "about" \? \([\s\S]*?<AboutHeroArtwork\s*\/>[\s\S]*?\) : \([\s\S]*?<CivicHeroArtwork variant=\{artwork\} \/>[\s\S]*?\)\}/.test(publicPageHeroSource);
check(
  "the About hero is dedicated while other public-page illustrations keep their renderer",
  aboutOnlyArtworkBranch
);
const artworkSurfaceClasses = [...aboutArtworkSource.matchAll(/className="([^"]+)"/g)]
  .flatMap((match) => match[1].split(/\s+/));
const noExtraArtworkSurface =
  !artworkSurfaceClasses.some((name) => /^(?:bg-|rounded-|shadow-)/.test(name)) &&
  !/gradient|background-image/.test(aboutSceneCss) &&
  /background:\s*#FFFFFF/.test(aboutSceneCss);
check(
  "About artwork sits on one plain white card with no gradient",
  noExtraArtworkSurface
);
const mobileArtworkSwitch =
  /artwork === "about" && \([\s\S]*?<div className="public-page-hero__mobile-institution">[\s\S]*?<BrandArtwork[\s\S]*?<MunicipalSeal/.test(publicPageHeroSource) &&
  /display:\s*flex/.test(mobileBrandCss) &&
  /\.public-page-hero__scene\s*\{\s*display:\s*block;/.test(tabletHeroCss) &&
  /\.public-page-hero__mobile-institution\s*\{\s*display:\s*none;/.test(tabletHeroCss);
check(
  "mobile About branding remains visible below the shared hero-art breakpoint",
  mobileArtworkSwitch
);

console.log(`\n${pass}/${pass + fail} craft checks passed`);
process.exit(fail === 0 ? 0 : 1);
