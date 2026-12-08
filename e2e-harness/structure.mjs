/**
 * Structure and accessibility audit for the rendered pages.
 *
 * Checks the things a build cannot: one h1 per page, labels on every graphic,
 * named buttons, and definition lists in dt-before-dd order.
 *
 *   node e2e-harness/structure.mjs [baseUrl]
 */
import { JSDOM } from "jsdom";

const base = process.argv[2] || "http://localhost:3000";
// Public pages render for anyone. The workspaces are behind a sign-in guard, so
// they are checked there instead — asserting a 200 on /admin would mean the
// guard had stopped working.
const pages = [
  "/",
  "/how-to-file",
  "/about",
  "/privacy",
  "/track",
  "/ordinances",
  "/sign-in",
  "/register",
  "/setup",
];

let issues = 0;
for (const p of pages) {
  const res = await fetch(base + p);
  const d = new JSDOM(await res.text()).window.document;
  const bad = [];

  const h1 = d.querySelectorAll("h1");
  if (h1.length !== 1) bad.push(`h1 x${h1.length}`);

  const unlabelledImgs = [...d.querySelectorAll("img")].filter((i) => !i.hasAttribute("alt"));
  if (unlabelledImgs.length) bad.push(`img without alt x${unlabelledImgs.length}`);

  // A page whose only content is a Suspense fallback renders structurally but is
  // unusable. The sign-in form must appear in the served HTML, not after hydration.
  if (p === "/sign-in") {
    if (!d.querySelector("#email") || !d.querySelector("#password")) {
      bad.push("sign-in form missing from the served HTML");
    }
  }

  const namelessButtons = [...d.querySelectorAll("button")].filter(
    (b) => !b.textContent.trim() && !b.getAttribute("aria-label")
  );
  if (namelessButtons.length) bad.push(`button without name x${namelessButtons.length}`);

  const unlabelledSvgs = [...d.querySelectorAll('svg[role="img"]')].filter(
    (s) => !s.getAttribute("aria-label")
  );
  if (unlabelledSvgs.length) bad.push(`graphic without label x${unlabelledSvgs.length}`);

  const invertedDls = [...d.querySelectorAll("dl")].filter((dl) => {
    const kids = [...dl.children].filter((k) => ["DT", "DD"].includes(k.tagName));
    return kids.length > 1 && kids[0].tagName === "DD";
  });
  if (invertedDls.length) bad.push(`dl out of order x${invertedDls.length}`);

  issues += bad.length;
  console.log(`${bad.length ? "FAIL" : "PASS"}  ${res.status} ${p.padEnd(20)} ${bad.join(", ")}`);
}

for (const p of ["/help", "/install"]) {
  const res = await fetch(base + p);
  const removedRouteIsNotFound = res.status === 404;
  if (!removedRouteIsNotFound) issues += 1;
  console.log(`${removedRouteIsNotFound ? "PASS" : "FAIL"}  ${res.status} ${p.padEnd(20)} removed route returns 404`);
}

console.log(issues ? `\n${issues} issue group(s)` : "\nAll pages structurally clean.");
process.exit(issues ? 1 : 0);
