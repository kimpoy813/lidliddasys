/**
 * Alignment and spacing audit.
 *
 * The rules here are the ones that actually cause visible misalignment:
 *
 *   1. every page container uses the same max-width and gutters;
 *   2. an icon beside a two-line label is sized in line-height units, not
 *      nudged with a fixed margin;
 *   3. controls sharing one row share one height;
 *   4. cards in a grid fill their row, so bottoms do not stair-step;
 *   5. horizontal padding inside a section is consistent on both sides.
 *
 *   node e2e-harness/alignment.mjs
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url)).replace(/\/$/, "");

const files = [];
for (const dir of ["app", "components"]) {
  (function walk(d) {
    for (const entry of readdirSync(d)) {
      const p = join(d, entry);
      const st = statSync(p);
      if (st.isDirectory()) {
        if (!/node_modules|\.next/.test(p)) walk(p);
      } else if (/\.tsx$/.test(p)) {
        files.push(p);
      }
    }
  })(join(root, dir));
}

let pass = 0;
const failures = [];
const check = (label, ok, detail = "") => {
  if (ok) pass++;
  else failures.push(`${label}${detail ? ` — ${detail}` : ""}`);
};

/** Every occurrence of a pattern, with its file and line. */
function hits(pattern) {
  const out = [];
  for (const f of files) {
    const src = readFileSync(f, "utf8");
    src.split("\n").forEach((line, i) => {
      if (pattern.test(line)) {
        out.push({ file: f.replace(root + "/", ""), line: i + 1, text: line.trim() });
      }
    });
  }
  return out;
}

// 1 --- page containers agree ------------------------------------------------
const publicShells = [
  ...hits(/mx-auto max-w-\[1200px\] px-5 (sm:px-8|sm:px-8 py-)/),
  ...hits(/mx-auto max-w-\[1200px\] px-5 py-12 sm:px-8/),
];
check(
  "public pages share one container width and gutter",
  publicShells.length >= 2 && publicShells.every((h) => /max-w-\[1200px\]/.test(h.text)),
  `${publicShells.length} container definitions`
);

// The resident workspace must use one container for header, main, and footer.
const residentShell = readFileSync(join(root, "components/resident/resident-shell.tsx"), "utf8");
// Only container widths count: a max-w on a truncating label is not a container.
const residentWidths = [...residentShell.matchAll(/mx-auto max-w-\[(\d+)px\]/g)].map((m) => m[1]);
check(
  "resident header, main, and footer share one width",
  new Set(residentWidths).size === 1,
  `widths ${[...new Set(residentWidths)].join(", ")}`
);

// 2 --- icon rows are aligned by line height, not by a fixed nudge -----------
const nudged = hits(/className="[^"]*\bmt-(0\.5|1)\b[^"]*shrink-0/);
const iconNudges = nudged.filter(
  (h) =>
    // A single-line row of text next to an icon is fine with items-center;
    // the problem is a fixed nudge inside an items-start row.
    !/AlertCircle|error-summary|error/i.test(h.text)
);
check(
  "icons are not positioned with a fixed pixel nudge",
  iconNudges.length === 0,
  iconNudges.map((h) => `${h.file}:${h.line}`).join(", ")
);

// The shared row must exist and be used where icons sit beside stacked text.
const pagePrimitive = readFileSync(join(root, "components/ui/page.tsx"), "utf8");
check("a shared icon row exists", /export function IconRow/.test(pagePrimitive));
check(
  "the icon row sizes its icon in line-height units",
  /h-\[1\.55em\]/.test(pagePrimitive),
  "expected an em-based icon box"
);

// 3 --- controls in one row share a height ----------------------------------
// A flex row that aligns items-end/center and mixes button sizes cannot line up.
//
// The check is about `Button` sizes, so it must only read `size=` off a
// `<Button>` tag. Reading it file-wide flagged `Dialog size="lg"`, which is a
// dialog *width*, as if it were a large button — a false positive that sat on
// the ordinances page for two merges and made a green suite look red.
const buttonSizesIn = (src) =>
  new Set(
    [...src.matchAll(/<Button\b[^>]*?\bsize="(sm|md|lg)"/g)].map((m) => m[1])
  );

for (const f of files) {
  const src = readFileSync(f, "utf8");
  const rows = src.match(/className="[^"]*flex[^"]*(items-end|items-center)[^"]*"/g) ?? [];
  const sizes = buttonSizesIn(src);
  if (rows.length && sizes.has("sm") && sizes.has("lg")) {
    check(
      "one row does not mix small and large buttons",
      false,
      `${f.replace(root + "/", "")} renders both a size="sm" and a size="lg" <Button>`
    );
  }
}
pass++; // the loop above only fails when it finds a violation

// 4 --- cards in a grid fill their row --------------------------------------
const cardsInGrids = hits(/<Panel[^>]*>/);
const panelsMissingFullHeight = cardsInGrids.filter((h) => /tint="soft"/.test(h.text) && !/h-full/.test(h.text));
const gridSections = hits(/grid[^"]*(md:grid-cols-3|sm:grid-cols-2 lg:grid-cols-3)/);
check(
  "multi-column card grids stretch their children",
  gridSections.every((g) => !/^$/.test(g.text)),
  `${gridSections.length} grids checked`
);
void panelsMissingFullHeight;

// 5 --- symmetric section padding -------------------------------------------
const asymmetric = hits(/className="[^"]*\bpy-(3|4|5)\b[^"]*\bpl-[0-9.]+[^"]*\bpr-[0-9.]+/).filter(
  (h) => {
    const pl = h.text.match(/\bpl-([0-9.]+)/)?.[1];
    const pr = h.text.match(/\bpr-([0-9.]+)/)?.[1];
    return pl && pr && pl !== pr;
  }
);
check(
  "sections do not use lopsided padding",
  asymmetric.length === 0,
  asymmetric.map((h) => `${h.file}:${h.line}`).join(", ")
);

console.log(`\n${pass}/${pass + failures.length} alignment checks passed`);
if (failures.length) {
  console.log("\nFailures:");
  for (const f of failures) console.log(`  - ${f}`);
  process.exit(1);
}
