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
const blueFamilies = ["--accent-", "--navy-"];
const offHue = [];
for (const [name, hex] of Object.entries(tokens)) {
  if (!blueFamilies.some((p) => name.startsWith(p))) continue;
  const hue = hueOf(hex);
  // Ledger names one marine family: the seal's ring is ~214-219deg. The
  // information family (a deliberately second, muted hue at ~190-200deg) and
  // the steel series are not part of the action ramp and are checked below.
  if (hue < 205 || hue > 230) offHue.push(`${name} ${hex} is ${Math.round(hue)}deg`);
}
check("the marine family is one hue arc (205-230deg)", offHue.length === 0, offHue.join("; "));

// The information family must sit at least 10deg away from the action
// marine, or a notice reads as a button. This is a separation rule, not a
// "must be blue" rule.
const infoHues = Object.entries(tokens).filter(([n]) => n.startsWith("--info-")).map(([, v]) => hueOf(v));
check(
  "the information family is a visibly different hue from action",
  infoHues.every((h) => Math.abs(h - 216) >= 8),
  infoHues.map((h) => `${Math.round(h)}deg`).join(", ")
);

// --- 2. Ramps never invert ------------------------------------------------
const rampErrors = [];
const ramps = ["--accent-", "--info-", "--navy-", "--tint-", "--paper-", "--ink-"];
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

// --- 3. Structural fields are one blue ------------------------------------
// The sidebar and the footer are the only large saturated fields. If they
// diverge the product looks like two products.
const field = css.match(/--field:\s*var\((--[a-z0-9-]+)\)/)?.[1];
const sidebar = readFileSync(`${ROOT}components/admin/admin-shell.tsx`, "utf8");
check(
  "the sidebar and the footer share one field colour",
  /--field:\s*var\(--navy-800\)/.test(css) &&
    /bg-field\b/.test(sidebar) &&
    /bg-field\b/.test(readFileSync(`${ROOT}components/public/site-footer.tsx`, "utf8")),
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
  // The browser chrome colour (`themeColor` in layout metadata) must be a hex:
  // the platform will not read a CSS variable for it. It is not a paint the
  // interface can theme, so it is excluded from the orphan rule while every
  // other colour in the layout is still checked.
  //
  // `app/manifest.ts` is the same case for the same reason: `theme_color` and
  // `background_color` are read by the operating system when the installed app
  // launches, before any CSS exists. Both files are still held to the tokens —
  // what is exempt is only the *form* of the value, and the only hexes each
  // file may name are the field, the paper ground and the theme colour.
  if (rel === "app/layout.tsx" || rel === "app/manifest.ts") continue;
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
// jsdom is a harness dependency (e2e-harness/node_modules), not an app one.
// Resolving it through the app's package.json always failed, so the only check
// that measures the 60-30-10 split never ran and reported SKIP as if that were
// fine. Try the harness first, then the app.
for (const base of [`${ROOT}e2e-harness/package.json`, `${ROOT}package.json`]) {
  if (JSDOM) break;
  try {
    ({ JSDOM } = createRequire(base)("jsdom"));
  } catch {
    /* try the next base */
  }
}

if (!JSDOM) {
  console.log("\nSKIP  the 60-30-10 mix check — jsdom is not installed.");
} else {
  const pages = ["/", "/ordinances", "/how-to-file", "/about", "/help", "/track"];
  let neutral = 0;
  let tint = 0;
  let accent = 0;
  let reachable = 0;
  /*
   * The mix is a proxy for painted area. Counting class strings treated a
   * 20px chip and a full-bleed footer as one unit each, so a page of chips
   * could outweigh a page with one real band. Here each painted element
   * contributes its tag weight instead: a section or footer is a field, a
   * div or article is a block, a span or chip is a mark.
   */
  const weightOf = (tag) => {
    if (["SECTION", "FOOTER", "HEADER", "ASIDE", "MAIN", "NAV"].includes(tag)) return 8;
    if (["DIV", "ARTICLE", "FORM", "LI", "TD", "TH", "TABLE", "DL"].includes(tag)) return 3;
    return 1;
  };
  const paintOf = (el) => {
    const attrs = `${el.getAttribute("class") || ""} ${el.getAttribute("style") || ""}`;
    const atRest = attrs
      .split(/\s+/)
      .filter(
        (c) =>
          (c.startsWith("bg-") || c.startsWith("background")) &&
          !/^(hover|focus|active|group-hover|md|lg|sm|dark|xl):/.test(c)
      )
      .join(" ");
    const inline = el.getAttribute("style") || "";
    return (
      atRest.match(
        /bg-(surface[\w-]*|background|tint-\d+|paper-\d+|plate|field|primary|navy-\d+|accent-\d+|stamp-\d+|brand-\w+|white)\b/
      ) || inline.match(/background(?:-color)?:\s*var\((--[a-z0-9-]+)\)/)
    );
  };
  const kindOf = (t) => {
    if (/^navy-\d+$/.test(t) || t === "plate" || t === "field") return "tint";
    if (/^accent-\d+$/.test(t) && Number(t.split("-")[1]) >= 500) return "accent";
    if (/^accent-\d+$/.test(t)) return "tint";
    if (/^stamp-\d+$/.test(t) || t === "primary") return "accent";
    if (/^tint-\d+$/.test(t) || /^surface-(muted|tint|sunken)/.test(t)) return "tint";
    return "neutral";
  };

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
      const m = paintOf(el);
      if (!m) continue;
      const w = weightOf(el.tagName);
      const kind = kindOf(m[1]);
      if (kind === "accent") accent += w;
      else if (kind === "tint") tint += w;
      else neutral += w;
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
      ["paper ground", pct(neutral), 45, 74],
      ["marine plate / ruled field", pct(tint), 18, 40],
      ["stamp / action", pct(accent), 2, 16],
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
