/**
 * Brand-asset rule check.
 *
 * The municipality seal must be served as PNG everywhere it appears. That is a
 * standing requirement, so it is enforced here rather than remembered: any
 * reference to a seal/logo asset that is not a `.png` fails the run, and so
 * does a leftover non-PNG copy of the seal sitting in `public/`.
 *
 * This reads source, not rendered HTML, because the failure it guards against
 * is someone adding a new reference in a new component.
 *
 *   node e2e-harness/brand-assets.mjs
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

let pass = 0;
let fail = 0;
const check = (label, ok, detail = "") => {
  ok ? pass++ : fail++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${detail ? ` — ${detail}` : ""}`);
};

const ROOT = new URL("..", import.meta.url).pathname;
const SOURCE_DIRS = ["app", "components", "lib"];
const SKIP = new Set(["node_modules", ".next", ".git"]);

const sources = [];
const walk = (dir) => {
  for (const entry of readdirSync(dir)) {
    if (SKIP.has(entry)) continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full);
    else if (/\.(tsx?|css|mjs)$/.test(entry)) sources.push(full);
  }
};
for (const dir of SOURCE_DIRS) {
  try {
    walk(join(ROOT, dir));
  } catch {
    // A missing directory is not a brand-asset failure.
  }
}

// Any string that looks like an image path mentioning the seal or logo.
const ASSET = /["'`(]([^"'`)\s]*?(?:seal|logo)[^"'`)\s]*?\.(png|webp|jpe?g|svg|gif|avif))["'`)]/gi;

const offenders = [];
for (const file of sources) {
  const text = readFileSync(file, "utf8");
  for (const match of text.matchAll(ASSET)) {
    const asset = match[1];
    if (!asset.toLowerCase().endsWith(".png")) {
      offenders.push(`${file.replace(ROOT, "")} → ${asset}`);
    }
  }
}

check(
  "every seal/logo reference is a PNG",
  offenders.length === 0,
  offenders.join("; ")
);

// Count the good references so the check cannot pass vacuously.
const pngRefs = sources.reduce(
  (n, file) =>
    n +
    [...readFileSync(file, "utf8").matchAll(ASSET)].filter((m) =>
      m[1].toLowerCase().endsWith(".png")
    ).length,
  0
);
check("at least one PNG seal reference exists", pngRefs > 0, `${pngRefs} reference(s)`);

// A stray non-PNG copy of the seal in public/ is how a wrong format gets used
// by accident later, so its absence is part of the rule.
let strayAssets = [];
try {
  strayAssets = readdirSync(join(ROOT, "public", "images")).filter(
    (f) => /seal|logo/i.test(f) && !f.toLowerCase().endsWith(".png")
  );
} catch {
  // No public/images directory; nothing to police.
}
check(
  "no non-PNG seal copy in public/images",
  strayAssets.length === 0,
  strayAssets.join(", ")
);

// The app icons are PNG too.
//
// This check used to only look at `public/`, and its comment carried a
// carve-out for favicon.ico — which is exactly how an ICO survived: Next treats
// `app/favicon.ico` as a file convention and emits it first in the icon list,
// ahead of the PNGs, so it became the icon a browser actually picked. The check
// now scans both directories and reads the real bytes, so a PNG renamed to
// `.ico` cannot slip through either.
const ICON_DIRS = ["public", "app"];
const iconFiles = [];
for (const dir of ICON_DIRS) {
  try {
    for (const entry of readdirSync(join(ROOT, dir))) {
      const full = join(ROOT, dir, entry);
      if (!statSync(full).isFile()) continue;
      if (!/\.(png|ico|svg|jpe?g|webp|gif|avif)$/i.test(entry)) continue;
      // Only icon-shaped assets: the seal is covered by its own checks.
      if (!/favicon|icon|logo|mark/i.test(entry)) continue;
      iconFiles.push({ rel: `${dir}/${entry}`, full });
    }
  } catch {
    // A missing directory is not a brand-asset failure.
  }
}

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const wrongIcons = iconFiles.filter(({ full, rel }) => {
  if (!rel.toLowerCase().endsWith(".png")) return true;      // wrong extension
  const head = readFileSync(full).subarray(0, 8);            // or wrong bytes
  return !head.equals(PNG_MAGIC);
});
check(
  "every app icon is a real PNG",
  wrongIcons.length === 0,
  wrongIcons.length
    ? wrongIcons.map((i) => i.rel).join(", ")
    : `${iconFiles.length} icon(s) checked`
);

// An ICO anywhere is the specific regression that shipped: it outranks the PNGs
// in the emitted <head>.
const icoIcons = iconFiles.filter(({ rel }) => rel.toLowerCase().endsWith(".ico"));
check(
  "no .ico icon ships",
  icoIcons.length === 0,
  icoIcons.map((i) => i.rel).join(", ")
);

// Every icon a page declares must resolve to a file that exists and is PNG, so
// a rename cannot leave a dead or wrong-format reference in the head.
const declared = [...readFileSync(join(ROOT, "app/layout.tsx"), "utf8").matchAll(
  /url:\s*"(\/[^"]+)"[^}]*type:\s*"([^"]+)"/g
)].map((m) => ({ url: m[1], type: m[2] }));
const brokenIcons = declared.filter(({ url, type }) => {
  if (type !== "image/png") return true;
  const disk = join(ROOT, "public", url.replace(/^\//, ""));
  return !existsSync(disk);
});
check(
  "declared icons are PNG files that exist",
  declared.length > 0 && brokenIcons.length === 0,
  brokenIcons.length
    ? brokenIcons.map((i) => i.url).join(", ")
    : `${declared.length} declared`
);

console.log(`\n${pass}/${pass + fail} brand-asset checks passed`);
process.exit(fail === 0 ? 0 : 1);
