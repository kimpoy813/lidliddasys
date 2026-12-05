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
import { readFileSync, readdirSync } from "node:fs";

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

// The first action must grow inward too — toward the row, which is to the LEFT
// of a right-aligned cell. This check used to assert the opposite (`left` set,
// `right: auto`), on the theory that a control 72px in from the edge had room to
// grow rightward. It does not: the inline-end of a right-aligned cell is only a
// button-width from the table's edge, so growing right is what pushes the bubble
// out of the card. Measured, "Edit Municipal Ordinance No. 2025-02" (~218px) ran
// ~124px past the border. So the rule must anchor `right: 0` and leave `left`
// auto, letting the bubble expand leftward over the row.
const notLastBlock = css.match(
  /td(?:\.text-right|:last-child)\s+\.tip:not\(:last-child\)\s*>\s*\.tip-bubble\s*\{([^}]*)\}/
);
const notLastBody = notLastBlock ? notLastBlock[1] : "";
check(
  "the first action's bubble is anchored right, so it grows into the row",
  /right:\s*0/.test(notLastBody) && /left:\s*auto/.test(notLastBody),
  notLastBody.trim().replace(/\s+/g, " ") || "rule missing"
);

// Every anchored rule above assumes `.tip` is a CHILD of the cell (`td > .tip`).
// Ordinarances shipped its actions inside a `<div class="inline-flex">`, so every
// rule was present and dead at the same time — the bubble fell back to "above,
// centred" and was clipped. Assert the nesting the selectors depend on, so the
// wrapper cannot quietly reappear.
const SOURCES = [];
const walk = (dir) => {
  for (const entry of readdirSync(`${ROOT}${dir}`, { withFileTypes: true })) {
    const rel = `${dir}/${entry.name}`;
    if (entry.isDirectory()) walk(rel);
    else if (entry.name.endsWith(".tsx")) SOURCES.push(rel.replace(/^\//, ""));
  }
};
walk("components");
walk("app");

const wrappedCells = [];
for (const rel of SOURCES) {
  const raw = readFileSync(`${ROOT}${rel}`, "utf8");
  // A right-aligned cell whose body opens a wrapper element before any action.
  for (const m of raw.matchAll(
    /<td[^>]*className="[^"]*\btext-right\b[^"]*"[^>]*>\s*<(div|span|p)\b/g
  )) {
    const line = raw.slice(0, m.index).split("\n").length;
    wrappedCells.push(`${rel}:${line} wraps its actions in <${m[1]}> (rules are td > .tip)`);
  }
}
check(
  "row actions render as direct children of the action cell",
  wrappedCells.length === 0,
  wrappedCells.join("; ")
);

// --- Computed: the real CSS engine, resolving the real cascade --------------
// The static checks above only prove the rules are present and agree with each
// other. They cannot catch a rule that is present, well-written, and loses the
// cascade to something later. jsdom parses the actual stylesheet and computes
// the declarations the browser would apply to a real action cell, so the next
// override that reverses this direction fails here instead of in a screenshot.
let jsdom = null;
try {
  jsdom = await import("jsdom");
} catch {
  /* not installed */
}

if (!jsdom) {
  console.log("\nSKIP  computed cascade — jsdom not installed (npm i -D jsdom).");
} else {
  const { JSDOM } = jsdom;
  const dom = new JSDOM(
    `<!DOCTYPE html><html><head><style>${css}</style></head><body></body></html>`,
    { pretendToBeVisual: true }
  );
  const { document, getComputedStyle } = dom.window;

  // The subtree the table actually renders: td.text-right > .tip + .tip, with
  // the actions as direct children (which the markup check above enforces).
  const table = document.createElement("table");
  table.className = "data-table";
  table.innerHTML =
    '<tbody><tr><td class="text-right">' +
    '<span class="tip"><button aria-label="Edit"></button>' +
    '<span class="tip-bubble">Edit Municipal Ordinance No. 2025-02</span></span>' +
    '<span class="tip"><button aria-label="Repeal"></button>' +
    '<span class="tip-bubble">Repeal Municipal Ordinance No. 2025-02</span></span>' +
    "</td></tr></tbody>";
  document.body.appendChild(table);

  const bubbles = table.querySelectorAll(".tip-bubble");
  const firstCss = getComputedStyle(bubbles[0]);
  const lastCss = getComputedStyle(bubbles[1]);

  check(
    "computed: the first action's bubble anchors right (grows into the row)",
    firstCss.right === "0px" && firstCss.left === "auto",
    `left: ${firstCss.left}; right: ${firstCss.right}`
  );
  check(
    "computed: the last action's bubble anchors right",
    lastCss.right === "0px" && lastCss.left === "auto",
    `left: ${lastCss.left}; right: ${lastCss.right}`
  );
  check(
    "computed: neither action escapes upward-left of its control",
    firstCss.left === "auto" && lastCss.left === "auto",
    `first left: ${firstCss.left}, last left: ${lastCss.left}`
  );

  const secondTip = table.querySelectorAll(".tip")[1];
  check(
    "computed: two adjacent actions keep a gap without a wrapper element",
    getComputedStyle(secondTip).marginLeft === "4px",
    `margin-left: ${getComputedStyle(secondTip).marginLeft}`
  );
}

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
