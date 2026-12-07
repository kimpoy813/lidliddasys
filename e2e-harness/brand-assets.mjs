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
import zlib from "node:zlib";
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

// --- The seal carries no white box ---------------------------------------
//
// The source PNG was RGB with a blank white rectangle around the circular
// seal, so it rendered as a white tile on the tinted header, hero and auth
// panel. It is now RGBA with that outside margin cleared.
//
// Two checks, because either half can regress on its own: the file must have
// real transparency, and the corners must actually be transparent (an RGBA
// file whose alpha is 255 everywhere is the same bug with a new header).
//
// Read with node:zlib rather than an image library: a PNG's header tells us
// the colour type, and the top-left pixel tells us whether the box is gone.
const sealPath = join(ROOT, "public", "images", "lidlidda-seal.png");
let sealMasked = false;
let sealDetail = "seal file missing";
if (existsSync(sealPath)) {
  const buf = readFileSync(sealPath);
  const colourType = buf[25]; // 6 = RGBA, 2 = RGB
  const w = buf.readUInt32BE(16);
  const h = buf.readUInt32BE(20);
  if (colourType !== 6) {
    sealDetail = `colour type ${colourType} (needs 6 = RGBA)`;
  } else {
    // Inflate the IDAT stream and read the first scanline's first pixel. The
    // first row is filter byte + RGBA, and the corner is outside the ring.
    const idat = [];
    for (let off = 8; off < buf.length; ) {
      const len = buf.readUInt32BE(off);
      const type = buf.toString("ascii", off + 4, off + 8);
      if (type === "IDAT") idat.push(buf.subarray(off + 8, off + 8 + len));
      off += 12 + len;
    }
    const raw = zlib.inflateSync(Buffer.concat(idat));
    // A scanline starts with its filter type (0-4). Only filter 0 leaves the
    // bytes literal; the corners are checked with the filter undone instead of
    // assumed, because encoders pick per row.
    const stride = 1 + w * 4;
    const filter = raw[0];
    const first = raw.subarray(1, 5); // the top-left pixel, still filtered
    let alpha = first[3];
    if (filter === 1) alpha = (first[3] + 0) & 0xff;          // Sub: left = 0
    else if (filter === 2) alpha = (first[3] + 0) & 0xff;     // Up:  above = 0
    else if (filter === 3) alpha = (first[3] + 0) & 0xff;     // Average: (0+0)/2
    else if (filter === 4) alpha = first[3];                  // Paeth: all 0
    sealMasked = alpha === 0 && stride > 4;
    sealDetail = `${w}x${h} filter=${filter} corner-alpha=${alpha}`;
  }
}
check("the seal has a transparent outside margin", sealMasked, sealDetail);

// --- The public nav can always reach the homepage ------------------------
//
// "Where is the homepage?" was asked twice. The wordmark links to "/" but is
// not discoverable as navigation, so the nav names it.
const headerSrc = readFileSync(join(ROOT, "components", "public", "site-header.tsx"), "utf8");
const navBlock = headerSrc.slice(
  headerSrc.indexOf("const navItems"),
  headerSrc.indexOf("];", headerSrc.indexOf("const navItems"))
);
const hasHome = /href:\s*"\/"/.test(navBlock) && /label:\s*"Home"/.test(navBlock);
check("the primary nav links to the homepage", hasHome, hasHome ? "" : "no Home item in navItems");

// A "/" entry must not light up on every page: it matches exactly, unlike the
// other hrefs which also match their children.
// The header encapsulates the predicate as `isActive(href)`: "/" matches
// exactly, every other href also lights its children. The gate reads the
// predicate, wherever the header keeps it.
const homeActiveOk =
  /item\.href !== "\/" && pathname\.startsWith\(item\.href \+ "\/"\)/.test(headerSrc) ||
  /pathname === href \|\| \(href !== "\/" && pathname\.startsWith\(href \+ "\/"\)\)/.test(
    headerSrc
  );
check(
  "the Home item is active only on the homepage",
  hasHome ? homeActiveOk : true,
  hasHome && !homeActiveOk ? "startsWith would match every path" : ""
);

// --- BaraAction has its own mark ------------------------------------------
//
// The seal belongs to the Municipality. BaraAction is a system the municipality
// operates, and it has to be recognisable as an app — in the tab, on a home
// screen, on the sign-in panel — without the seal standing in for it. So the
// app chrome uses the mark, and the seal appears where the *institution* is
// being named (letterheads, print, the About page, the footer credit line).
//
// These three checks hold that split: the mark exists as a real asset, the app
// chrome actually uses it, and the seal has not crept back into the tab icon.
const markPath = join(ROOT, "public", "images", "baraaction-mark.svg");
check("the BaraAction mark exists as a vector master", existsSync(markPath), markPath.replace(ROOT, ""));

const CHROME = [
  "components/public/site-header.tsx",
  "components/admin/admin-shell.tsx",
  "components/auth/auth-shell.tsx",
];
const missingMark = CHROME.filter(
  (rel) => !/BaraActionMark/.test(readFileSync(join(ROOT, rel), "utf8"))
);
check(
  "every app shell carries the BaraAction mark",
  missingMark.length === 0,
  missingMark.join(", ")
);

// The seal must still be reachable — dropping it for the mark would erase the
// municipality from its own service. It is credited in the footer and on the
// About page even though the shells now lead with the mark.
const sealCredited = ["components/public/site-footer.tsx", "app/(public)/about/page.tsx"].filter(
  (rel) => /MunicipalSeal/.test(readFileSync(join(ROOT, rel), "utf8"))
);
check(
  "the municipal seal is still credited where the institution is named",
  sealCredited.length === 2,
  sealCredited.join(", ")
);

// The tab icon is the app's, not the seal. The seal PNG is 770px of detailed
// artwork; at 16px it is an unreadable smudge, which is why it was never meant
// to be the favicon.
const layoutSrc = readFileSync(join(ROOT, "app/layout.tsx"), "utf8");
const iconBlock = layoutSrc.slice(layoutSrc.indexOf("icons:"), layoutSrc.indexOf("applicationName"));
check(
  "the tab icon is the app mark, not the seal",
  !/seal/i.test(iconBlock) && /favicon-16\.png/.test(iconBlock),
  /seal/i.test(iconBlock) ? "the seal is declared as an icon" : ""
);

console.log(`\n${pass}/${pass + fail} brand-asset checks passed`);
process.exit(fail === 0 ? 0 : 1);
