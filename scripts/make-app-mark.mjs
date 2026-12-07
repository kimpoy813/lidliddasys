/**
 * Generates the BaraAction application mark and every raster icon that ships
 * with it, from one geometry definition.
 *
 * BaraAction is not the Municipality. The municipal seal is the *institution's*
 * mark: it identifies Lidlidda on letterheads and the About page, and it is
 * somebody else's artwork. The system needed its own mark — this one — so the
 * app can be recognised as an app (browser tab, home screen, sidebar, sign-in)
 * without borrowing the seal for a job it was not drawn for.
 *
 * The mark is a docket row taking an impression:
 *
 *   - a vermilion stamp block, the one red thing on the sheet;
 *   - the ruled lines of the record it was stamped onto, in paper;
 *   - the whole thing set on the ink field, square-cornered like every other
 *     surface in the Ledger system.
 *
 * It is built from the same three tokens the interface uses (`--field`,
 * `--paper-50`, `--stamp-500`) and drawn with rectangles only, so it stays
 * legible at 16px and survives being reproduced in one colour.
 *
 * Run after changing the geometry:
 *
 *   node scripts/make-app-mark.mjs
 */
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);

// sharp ships as a transitive dependency of Next's image pipeline, not a
// dependency of this project. Resolve it through Next's own resolution so this
// script does not quietly start working only on machines that happen to have
// sharp at the root.
let sharp;
try {
  sharp = require("sharp");
} catch {
  sharp = require(require.resolve("sharp", { paths: [require.resolve("next/package.json")] }));
}

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC = join(ROOT, "public");

// The interface tokens, repeated here because this script rasterises outside
// the browser and cannot read a CSS custom property.
const FIELD = "#0F1C31"; // --field
const PAPER = "#FAF8F3"; // --paper-50
const STAMP = "#B23A22"; // --stamp-500

/**
 * The mark, drawn on a 64x64 grid.
 *
 * Two levels of detail, because one drawing cannot do both jobs. The full mark
 * has five elements and reads from 40px up. Below that the two faint rules
 * (4.5 units tall, so barely a pixel at 16px) turn to grey mush, so the small
 * variant keeps the impression and only two solid rules — which is what a
 * favicon actually has room for, and still reads at 16px.
 */
function markSvg({ size = 64, field = FIELD, ink = PAPER, stamp = STAMP, radius = 2, small = false } = {}) {
  const body = small
    ? `  <rect x="12" y="12" width="16" height="16" fill="${stamp}"/>
  <rect x="12" y="33" width="40" height="6" fill="${ink}"/>
  <rect x="12" y="45" width="27" height="6" fill="${ink}"/>`
    : `  <rect x="14" y="15" width="14" height="14" fill="${stamp}"/>
  <rect x="34" y="15" width="16" height="4.5" fill="${ink}" opacity="0.55"/>
  <rect x="34" y="24.5" width="10" height="4.5" fill="${ink}" opacity="0.55"/>
  <rect x="14" y="35" width="36" height="4.5" fill="${ink}"/>
  <rect x="14" y="44" width="25" height="4.5" fill="${ink}" opacity="0.55"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${size}" height="${size}">
  <rect width="64" height="64" rx="${radius}" fill="${field}"/>
${body}
</svg>`;
}

/** The same mark with no plate: for light surfaces where the sheet shows through. */
function bareMarkSvg({ size = 64 } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${size}" height="${size}">
  <rect x="10" y="11" width="14" height="14" fill="${STAMP}"/>
  <rect x="30" y="11" width="24" height="4.5" fill="${FIELD}" opacity="0.5"/>
  <rect x="30" y="20.5" width="15" height="4.5" fill="${FIELD}" opacity="0.5"/>
  <rect x="10" y="31" width="44" height="4.5" fill="${FIELD}"/>
  <rect x="10" y="40" width="31" height="4.5" fill="${FIELD}" opacity="0.5"/>
</svg>`;
}

/**
 * The maskable icon: the mark inside the safe zone (a 40% radius circle from
 * centre) on a full-bleed field, so any launcher mask crops plate, never mark.
 */
function maskableSvg(size) {
  const inner = Math.round(size * 0.56);
  const offset = Math.round((size - inner) / 2);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
  <rect width="${size}" height="${size}" fill="${FIELD}"/>
  <g transform="translate(${offset} ${offset}) scale(${(inner / 64).toFixed(6)})">
    <rect x="14" y="15" width="14" height="14" fill="${STAMP}"/>
    <rect x="34" y="15" width="16" height="4.5" fill="${PAPER}" opacity="0.55"/>
    <rect x="34" y="24.5" width="10" height="4.5" fill="${PAPER}" opacity="0.55"/>
    <rect x="14" y="35" width="36" height="4.5" fill="${PAPER}"/>
    <rect x="14" y="44" width="25" height="4.5" fill="${PAPER}" opacity="0.55"/>
  </g>
</svg>`;
}

const render = (svg, size, out) =>
  sharp(Buffer.from(svg), { density: 384 })
    .resize(size, size, { fit: "fill" })
    .png({ compressionLevel: 9 })
    .toFile(join(PUBLIC, out))
    .then(() => console.log(`  ${out.padEnd(26)} ${size}x${size}`));

mkdirSync(join(PUBLIC, "images"), { recursive: true });

// The vector masters stay in the repository so the raster set can be rebuilt
// and so anything vector (print, a future favicon.svg) has a source.
writeFileSync(join(PUBLIC, "images", "baraaction-mark.svg"), markSvg({ size: 512 }) + "\n");
writeFileSync(
  join(PUBLIC, "images", "baraaction-mark-small.svg"),
  markSvg({ size: 512, small: true }) + "\n"
);
writeFileSync(join(PUBLIC, "images", "baraaction-mark-bare.svg"), bareMarkSvg({ size: 512 }) + "\n");
writeFileSync(join(PUBLIC, "images", "baraaction-mark-maskable.svg"), maskableSvg(512) + "\n");

console.log("BaraAction app mark");
await render(markSvg({ size: 512, radius: 0 }), 512, "icon-512.png");
await render(markSvg({ size: 192, radius: 8 }), 192, "icon-192.png");
await render(maskableSvg(512), 512, "icon-maskable-512.png");
await render(markSvg({ size: 180, radius: 24 }), 180, "apple-touch-icon.png");
// Small sizes carry no corner radius — a 2px corner at 16px is a smudge — and
// switch to the reduced geometry so the impression survives the downscale.
await render(markSvg({ size: 64, radius: 0, small: true }), 64, "favicon-64.png");
await render(markSvg({ size: 32, radius: 0, small: true }), 32, "favicon-32.png");
await render(markSvg({ size: 16, radius: 0, small: true }), 16, "favicon-16.png");
console.log("done");
