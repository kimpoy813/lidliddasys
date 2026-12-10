/**
 * Palette audit — the 60-30-10 rule, enforced.
 *
 * The system claims a 60-30-10 split: 60% neutral ground, 30% tinted civic
 * surfaces, 10% saturated accent. That claim is easy to write in a design
 * document and hard to keep, because every new panel is a local decision and
 * nobody is adding up the total. This gate adds it up.
 *
 * It checks four things a build cannot:
 *
 *   1. **One blue family.** Every blue token must sit in a single hue arc, so
 *      "lighter blue" never quietly means "a different blue".
 *   2. **A monotonic ramp.** Each next step of a ramp must be darker than the
 *      one before it. A ramp with an inversion produces two tokens that are
 *      supposed to differ and don't.
 *   3. **The mix.** Across the public pages, backgrounds must land near
 *      60/30/10. This is measured by counting painted backgrounds, not by
 *      reading class names in isolation, because the failure mode is always
 *      "one more tinted panel" repeated until the tint becomes the page.
 *   4. **No orphan blues.** A blue written as a raw hex in a component cannot
 *      be audited, themed, or changed in one place. The palette lives in
 *      `app/globals.css`; a component asks for a token.
 *
 *   node e2e-harness/palette.mjs [baseUrl]
 *
 * The mix check needs a running server; the token checks do not.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { createRequire } from "node:module";

const ROOT = new URL("..", import.meta.url).pathname;
let pass = 0;
let fail = 0;
const check = (label, ok, detail = "") => {
  ok ? pass++ : fail++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${detail ? ` — ${detail}` : ""}`);
};

const css = readFileSync(`${ROOT}app/globals.css`, "utf8");

// --- colour maths ---------------------------------------------------------
const rgb = (hex) => {
  const h = hex.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
};
const luminance = (hex) => {
  const lin = (v) => {
    v /= 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const [r, g, b] = rgb(hex).map(lin);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const hueOf = (hex) => {
  const [r, g, b] = rgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  if (d === 0) return 0;
  let h;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return ((h * 60) % 360 + 360) % 360;
};
const saturationOf = (hex) => {
  const [r, g, b] = rgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return 0;
  return l > 0.5 ? (max - min) / (2 - max - min) : (max - min) / (max + min);
};

/** Pull `--name: value;` pairs out of :root. */
const tokens = {};
for (const m of css.matchAll(/^\s*(--[a-z0-9-]+):\s*(#[0-9A-Fa-f]{6});/gim)) {
  tokens[m[1]] = m[2].toUpperCase();
}

// --- 1. One blue family ---------------------------------------------------
// Accent, info, navy and steel are all blue by intent. If one drifts into
// violet or teal it stops reading as "the same system" next to the others.
const blueFamilies = ["--accent-", "--info-", "--navy-", "--steel-"];
const offHue = [];
for (const [name, hex] of Object.entries(tokens)) {
  if (!blueFamilies.some((p) => name.startsWith(p))) continue;
  const hue = hueOf(hex);
  // Blues run ~195-250deg. 195 allows the cyan-leaning info family, 250 the
  // deepest navy. Anything outside is a different colour wearing a blue name.
  if (hue < 195 || hue > 250) offHue.push(`${name} ${hex} is ${Math.round(hue)}deg`);
}
check("every blue token is actually blue (hue 195-250)", offHue.length === 0, offHue.join("; "));

// --- 2. Ramps never invert ------------------------------------------------
const rampErrors = [];
const ramps = ["--accent-", "--info-", "--navy-", "--tint-"];
for (const prefix of ramps) {
  const steps = Object.keys(tokens)
    .filter((n) => n.startsWith(prefix))
    .sort((a, b) => parseInt(a.slice(prefix.length), 10) - parseInt(b.slice(prefix.length), 10));
  for (let i = 1; i < steps.length; i++) {
    const prev = tokens[steps[i - 1]];
    const next = tokens[steps[i]];
    if (luminance(next) >= luminance(prev)) {
      rampErrors.push(`${steps[i - 1]} ${prev} is not lighter than ${steps[i]} ${next}`);
    }
  }
}
check("every colour ramp gets darker step by step", rampErrors.length === 0, rampErrors.join("; "));

// --- 3. Structural fields are deliberate ----------------------------------
// The workspace sidebar is intentionally neutral; the footer is the one large
// saturated structural field and uses the institutional action-blue token.
const field = css.match(/--field:\s*var\((--[a-z0-9-]+)\)/)?.[1];
const sidebar = readFileSync(`${ROOT}components/admin/admin-shell.tsx`, "utf8");
const footer = readFileSync(`${ROOT}components/public/site-footer.tsx`, "utf8");
check(
  "workspace sidebar stays neutral and the footer owns the blue field",
  /--field:\s*var\(--accent-600\)/.test(css) &&
    /admin-sidebar[^\n]*bg-surface text-text-primary/.test(sidebar) &&
    !/admin-sidebar[^\n]*bg-primary/.test(sidebar) &&
    /bg-primary text-white/.test(footer),
  field ? `field is ${field}` : "no --field token"
);

// --- 4. No orphan blues in components -------------------------------------
// A raw blue hex in a component is a colour nobody can audit or theme. Neutrals
// and the print sheets are excluded: print deliberately uses absolute ink, and
// a grey is not a palette decision.
function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (entry === "node_modules" || entry.startsWith(".")) continue;
    if (statSync(full).isDirectory()) walk(full, out);
    else if (/\.(tsx|ts)$/.test(entry)) out.push(full);
  }
  return out;
}
const sources = [...walk(`${ROOT}app`), ...walk(`${ROOT}components`)];

const orphanBlues = [];
for (const file of sources) {
  const rel = file.replace(ROOT, "");
  if (rel.startsWith("app/print/")) continue; // print uses absolute ink on purpose
  const text = readFileSync(file, "utf8");
  // A hex named in a comment is prose explaining a fix, not a colour the
  // interface paints. Strip comments before scanning, or the gate punishes the
  // comment that documents the correction.
  const code = text
    .replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, " "))
    .replace(/^\s*\/\/.*$/gm, (c) => " ".repeat(c.length));
  for (const m of code.matchAll(/#([0-9A-Fa-f]{6})\b/g)) {
    const hex = m[0].toUpperCase();
    const [r, g, b] = rgb(hex);
    // A blue-ish colour: blue clearly dominant and not a near-grey.
    const isBlue = b > r + 24 && b > g + 12 && saturationOf(hex) > 0.25;
    if (!isBlue) continue;
    const line = text.slice(0, m.index).split("\n").length;
    const sourceLine = code.split("\n")[line - 1] ?? "";
    // Browser/PWA theme-color metadata requires a literal CSS color; allow only
    // the two platform metadata keys, and only when they match --accent-600.
    const platformThemeColor =
      (rel === "app/layout.tsx" && /\bthemeColor\s*:/.test(sourceLine)) ||
      (rel === "app/manifest.ts" && /\btheme_color\s*:/.test(sourceLine));
    if (platformThemeColor && hex === tokens["--accent-600"]?.toUpperCase()) continue;
    orphanBlues.push(`${rel}:${line} → ${hex}`);
  }
}
check(
  "no component writes its own blue",
  orphanBlues.length === 0,
  orphanBlues.slice(0, 6).join("; ") + (orphanBlues.length > 6 ? ` (+${orphanBlues.length - 6} more)` : "")
);

// --- 5. The 60-30-10 mix, measured ----------------------------------------
const base = process.argv[2] || "http://localhost:3000";
let JSDOM = null;
try {
  ({ JSDOM } = createRequire(`${ROOT}e2e-harness/package.json`)("jsdom"));
} catch {
  JSDOM = null;
}

if (!JSDOM) {
  console.log("\nSKIP  the 60-30-10 mix check — jsdom is not installed.");
} else {
  const pages = ["/", "/ordinances", "/how-to-file", "/about", "/track"];
  let neutral = 0;
  let tint = 0;
  let accent = 0;
  let reachable = 0;

  for (const path of pages) {
    let html;
    try {
      html = await (await fetch(base + path)).text();
    } catch {
      continue;
    }
    reachable++;
    const doc = new JSDOM(html).window.document;
    for (const el of doc.querySelectorAll("*")) {
      const cls = el.getAttribute("class") || "";
      /* The shared hero's anchor utility now carries a canonical ButtonLink
       * palette class as well as its fixed, pixel-baselined hero class. Count
       * that component once in the hero-specific comparison, not again here;
       * otherwise the migration alone changes the content-class ratio despite
       * leaving the painted CTA unchanged. */
      if (/(?:^|\s)civic-ledger-hero__action(?:\s|$)/.test(cls)) continue;
      /*
       * Only backgrounds that are painted at rest. A `hover:` or `focus:`
       * variant is a state that exists for a moment when one element is under
       * the pointer; counting them made the tint share look worse than the page
       * is, and would have sent me changing hover states to fix a number.
       */
      const atRest = cls
        .split(/\s+/)
        .filter((c) => c.startsWith("bg-") && !/^(hover|focus|active|group-hover|md|lg|sm|dark):/.test(c))
        .join(" ");
      const m = atRest.match(
        /bg-(surface[\w-]*|background|tint-\d+|accent-\d+|primary|brand-\w+|white)\b/
      );
      if (!m) continue;
      const t = m[1];
      if (/^accent-\d+$/.test(t) || t === "primary" || /^brand-(blue|navy)$/.test(t)) accent++;
      else if (/^tint-\d+$/.test(t) || /^surface-(muted|tint|sunken)/.test(t)) tint++;
      else neutral++;
    }
  }

  if (reachable === 0) {
    console.log(`\nSKIP  the 60-30-10 mix check — no server at ${base}.`);
  } else {
    const total = neutral + tint + accent;
    const pct = (n) => (n / total) * 100;
    /*
     * The bands are deliberately generous. Counting painted backgrounds is a
     * proxy for painted area, not the thing itself, so a few points either way
     * mean nothing. What this catches is the real failure: the tint tier
     * swelling until it is the page, which is exactly what had happened here —
     * it was at 48% before the palette pass and is now near its 30% budget.
     */
    const bands = [
      ["neutral ground", pct(neutral), 45, 70],
      ["tinted civic", pct(tint), 20, 40],
      ["saturated accent", pct(accent), 3, 16],
    ];
    console.log("\n60-30-10 mix across the public pages (painted backgrounds):");
    for (const [label, value, lo, hi] of bands) {
      const ok = value >= lo && value <= hi;
      if (!ok) fail++;
      else pass++;
      console.log(
        `${ok ? "PASS" : "FAIL"}  ${value.toFixed(1).padStart(5)}%  (band ${lo}-${hi}%)  ${label}`
      );
    }
  }
}

console.log(`\n${pass}/${pass + fail} palette checks passed`);
process.exit(fail === 0 ? 0 : 1);
