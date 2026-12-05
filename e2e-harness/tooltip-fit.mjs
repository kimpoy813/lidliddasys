/**
 * Tooltip fit audit — does every bubble stay inside the box that clips it?
 *
 * The tooltip is pure CSS, so it cannot be wrong in a way a build catches: the
 * markup is right, the rule is present, and the label still lands past the edge
 * of a table and gets cut off. That happened twice — once above a control in
 * the sticky header (clipped by the window), once to the left of a right-aligned
 * action cell (clipped by the card's overflow-hidden). Both were found by eye,
 * after shipping, because nothing measured a rectangle.
 *
 * This file closes that gap with two layers:
 *
 *   1. **Static** — the right-edge rules exist and are keyed off position in
 *      the cell, not off a prop a future call site might forget. Runs anywhere.
 *   2. **Measured** — if a headless browser is available, every bubble in every
 *      action cell is forced visible and its rectangle compared with the table
 *      that clips it. Skipped (loudly) when no browser is installed, because a
 *      check that silently passes without running is worse than no check.
 *
 *   node e2e-harness/tooltip-fit.mjs [baseUrl]
 */
import { readFileSync } from "node:fs";

const ROOT = new URL("..", import.meta.url).pathname;
let pass = 0;
let fail = 0;
const check = (label, ok, detail = "") => {
  ok ? pass++ : fail++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${detail ? ` — ${detail}` : ""}`);
};

// --- Static: the rules that keep a bubble inside a right-aligned cell --------
const css = readFileSync(`${ROOT}app/globals.css`, "utf8");

// Every action cell is right-aligned. Two controls can sit in one, and they
// need opposite anchoring, so both cases must be covered by position selectors.
const hasLast = /td\.text-right\s+\.tip:last-child\s*>\s*\.tip-bubble/.test(css);
const hasNotLast = /td\.text-right\s+\.tip:not\(:last-child\)\s*>\s*\.tip-bubble/.test(css);

check("right-aligned cell: the last action anchors to the right edge", hasLast);
check(
  "right-aligned cell: an action before the last does not overhang the edge",
  hasNotLast,
  hasNotLast ? "" : "no :not(:last-child) rule — the first icon's label will be clipped"
);

// The first action must grow inward (left-anchored), not right-anchored: a right
// anchor there would reach across the neighbouring column.
// The rule lists two selectors before its declaration block; match the block
// that follows either of them.
const notLastBlock = css.match(
  /td(?:\.text-right|:last-child)\s+\.tip:not\(:last-child\)\s*>\s*\.tip-bubble\s*\{([^}]*)\}/
);
const notLastBody = notLastBlock ? notLastBlock[1] : "";
check(
  "the first action's bubble is anchored left, so it grows into the row",
  /left:\s*-?[\d.]+px/.test(notLastBody) && /right:\s*auto/.test(notLastBody),
  notLastBody.trim().replace(/\s+/g, " ") || "rule missing"
);

// --- Measured: only if a browser is actually available ----------------------
const base = process.argv[2] || "http://localhost:3000";

let chromium = null;
try {
  ({ chromium } = await import("playwright"));
} catch {
  /* not installed */
}

if (!chromium) {
  console.log(
    "\nSKIP  measured bubble geometry — no headless browser in this environment.\n" +
      "      Install playwright + `npx playwright install chromium`, then re-run\n" +
      "      with the dev server up to measure every bubble against its table."
  );
} else {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.goto(`${base}/zz-repro`, { waitUntil: "networkidle" });

  const overflows = await page.evaluate(() => {
    const bad = [];
    for (const table of document.querySelectorAll("table.data-table")) {
      const box = table.getBoundingClientRect();
      for (const b of table.querySelectorAll(".tip-bubble")) {
        b.style.opacity = "1";
        b.style.transition = "none";
        const r = b.getBoundingClientRect();
        if (r.left < box.left - 1 || r.right > box.right + 1) {
          bad.push(
            `"${b.textContent}" ${r.left.toFixed(0)}–${r.right.toFixed(0)} vs table ` +
              `${box.left.toFixed(0)}–${box.right.toFixed(0)}`
          );
        }
      }
    }
    return bad;
  });

  check("every bubble inside a table fits within the table's box", overflows.length === 0, overflows.join("; "));
  await browser.close();
}

console.log(`\n${pass}/${pass + fail} tooltip-fit checks passed`);
process.exit(fail === 0 ? 0 : 1);
