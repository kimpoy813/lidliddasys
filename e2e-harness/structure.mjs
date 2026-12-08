/**
 * Structure and accessibility audit for the rendered pages.
 *
 * Checks the things a build cannot: one h1 per page, labels on every graphic,
 * named buttons, and definition lists in dt-before-dd order.
 *
 *   node e2e-harness/structure.mjs [baseUrl]
 */
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { JSDOM } from "jsdom";

const ROOT = new URL("..", import.meta.url).pathname;
const base = process.argv[2] || "http://localhost:3000";
const inventory = JSON.parse(readFileSync(resolve(ROOT, "docs/routes.json"), "utf8"));
const routes = inventory.routes ?? [];

// Public and account pages render without an authenticated session. Workspaces
// are deliberately not rendered here: source inventory is checked for all 38,
// while live workspace HTML must be verified with role-scoped fixtures.
const pages = [
  "/",
  "/how-to-file",
  "/about",
  "/privacy",
  "/track",
  "/ordinances",
  "/sign-in",
  "/register",
  "/forgot-password",
  "/invite/structure-check",
  "/setup",
];

let issues = 0;
const duplicatePaths = routes.filter((route, index) => routes.findIndex((item) => item.path === route.path) !== index);
const missingSources = routes.filter((route) => !existsSync(resolve(ROOT, route.source)));
const idsInOrder = routes.every((route, index) => route.id === index + 1);
const inventoryOk = routes.length === 38 && duplicatePaths.length === 0 && missingSources.length === 0 && idsInOrder;
if (!inventoryOk) issues += 1;
console.log(
  `${inventoryOk ? "PASS" : "FAIL"}  route inventory contains 38 unique, ordered routes with source files` +
    (missingSources.length ? ` — missing: ${missingSources.map((route) => route.source).join(", ")}` : "")
);

for (const p of pages) {
  const res = await fetch(base + p);
  const d = new JSDOM(await res.text()).window.document;
  const bad = [];

  const h1 = d.querySelectorAll("h1");
  if (h1.length !== 1) bad.push(`h1 x${h1.length}`);

  if (p === "/") {
    const hero = d.querySelector("#home-heading")?.closest("section");
    const services = d.querySelector("#services");
    const directory = services?.querySelector("ul");
    if (!hero || !services || !directory) bad.push("Civic Ledger hero or service directory missing");
    else if (!(hero.compareDocumentPosition(services) & d.defaultView.Node.DOCUMENT_POSITION_FOLLOWING)) {
      bad.push("service directory must follow the Civic Ledger actions");
    }
    if (!hero?.querySelector('a[href="/sign-in"]') || !hero?.querySelector('a[href="/track"]')) {
      bad.push("filing/tracking actions missing from the hero");
    }
    if (directory && directory.querySelectorAll(":scope > li").length !== 6) {
      bad.push(`service directory entries x${directory.querySelectorAll(":scope > li").length}`);
    }
  }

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
