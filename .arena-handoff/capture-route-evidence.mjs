#!/usr/bin/env node
/**
 * Browser evidence runner for the 38-route BaraAction handoff.
 *
 * Run once against the pre-redesign commit and once against the current branch,
 * each with an isolated PGlite-backed dev server. This deliberately creates
 * only synthetic test accounts and complaints. It never reads production data.
 *
 * Required environment:
 *   ROUTE_EVIDENCE_STAGE=before|after
 *   ROUTE_EVIDENCE_BASE_URL=http://localhost:3000
 *   ROUTE_EVIDENCE_DIR=.arena-handoff/evidence (optional; never overwrites historical folders)
 *   ROUTE_EVIDENCE_SOURCE=<commit or explicit working-tree description> (optional)
 *   SETUP_TOKEN=<the disposable server's setup token>
 *   EVIDENCE_ADMIN_PASSWORD, EVIDENCE_RESIDENT_PASSWORD,
 *   EVIDENCE_BARANGAY_PASSWORD
 *
 * The stage output is a temporary JSON manifest consumed by the merge step;
 * screenshots are written under evidence/<stage>/ at 1440x900 and 390x844.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

process.env.AWS_EXECUTION_ENV ??= "AWS_Lambda_nodejs22.x";
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const currentBranch = execFileSync("git", ["branch", "--show-current"], { cwd: root, encoding: "utf8" }).trim();
const stage = process.env.ROUTE_EVIDENCE_STAGE;
const baseUrl = (process.env.ROUTE_EVIDENCE_BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const evidenceDir = path.resolve(root, process.env.ROUTE_EVIDENCE_DIR ?? ".arena-handoff/evidence");
const sourceRevision = process.env.ROUTE_EVIDENCE_SOURCE ?? execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
const setupToken = process.env.SETUP_TOKEN;
const adminPassword = process.env.EVIDENCE_ADMIN_PASSWORD;
const residentPassword = process.env.EVIDENCE_RESIDENT_PASSWORD;
const barangayPassword = process.env.EVIDENCE_BARANGAY_PASSWORD;
if (!["before", "after"].includes(stage ?? "")) throw new Error("ROUTE_EVIDENCE_STAGE must be before or after.");
if (!setupToken || !adminPassword || !residentPassword || !barangayPassword) {
  throw new Error("Set SETUP_TOKEN and the three EVIDENCE_*_PASSWORD environment variables.");
}

const requireFromRepo = createRequire(path.join(root, "e2e-harness", "package.json"));
const { chromium } = requireFromRepo("playwright-core");
const template = JSON.parse(await readFile(path.join(here, "route-evidence-template.json"), "utf8"));
const requestedRoutes = process.env.ROUTE_EVIDENCE_ROUTES
  ?.split(",")
  .map((route) => route.trim())
  .filter(Boolean);
const evidenceRoutes = requestedRoutes
  ? template.filter((entry) => requestedRoutes.includes(entry.route))
  : template;
if (requestedRoutes && evidenceRoutes.length !== new Set(requestedRoutes).size) {
  const matched = new Set(evidenceRoutes.map((entry) => entry.route));
  const missing = requestedRoutes.filter((route) => !matched.has(route));
  throw new Error(`Unknown route(s) requested for evidence: ${missing.join(", ")}`);
}
const screenshotDir = path.join(evidenceDir, stage);
await mkdir(screenshotDir, { recursive: true });

const FIXTURES = {
  admin: { name: "Municipal Evidence Clerk", email: "municipal.evidence@example.test", password: adminPassword },
  resident: { firstName: "Avery", lastName: "Example", name: "Avery Example", email: "resident.evidence@example.test", password: residentPassword, contact: "09170000000", address: "Purok 1, Poblacion", barangayId: "brgy-poblacion" },
  barangay: { name: "Barangay Evidence Clerk", email: "barangay.evidence@example.test", password: barangayPassword, barangayId: "brgy-poblacion" },
  complaint: { title: "Streetlight outage near the chapel", description: "The streetlight beside the chapel has been out for several evenings, leaving the footpath dark after sunset.", location: "Near the chapel", category: "Street Lighting" },
  walkIn: { title: "Uncollected waste near the plaza", description: "Waste has remained beside the public plaza after the scheduled collection day.", location: "Beside the plaza", category: "Waste Management" },
};

const browserRuntime = process.env.CHROMIUM_PATH
  ? { executablePath: process.env.CHROMIUM_PATH, args: ["--no-sandbox", "--no-zygote"] }
  : (() => {
      const bundledChromium = requireFromRepo("@sparticuz/chromium").default;
      return { executablePath: bundledChromium.executablePath, args: bundledChromium.args };
    })();
const browser = await chromium.launch({
  executablePath: typeof browserRuntime.executablePath === "function"
    ? await browserRuntime.executablePath()
    : browserRuntime.executablePath,
  args: browserRuntime.args,
  headless: true,
});
const contexts = {};
const pageErrors = [];
const consoleErrors = [];
const routeResults = [];
const localizedResults = [];
const coarseResults = [];
const requiredWidths = [320, 360, 390, 768, 1024, 1280, 1440];
const supportedLocales = ["en", "tl", "ilo"];
let fixtureResult;

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function newContext(role) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  contexts[role] = context;
  return context;
}

async function api(context, pathname, method = "GET", body) {
  const response = await context.request.fetch(`${baseUrl}${pathname}`, {
    method,
    ...(body === undefined ? {} : { data: body, headers: { "content-type": "application/json" } }),
    timeout: 45_000,
  });
  const text = await response.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* HTML or empty response */ }
  return { status: response.status(), json, text };
}

async function visit(context, pathname, { print = false } = {}) {
  const page = await context.newPage();
  page.on("pageerror", (error) => pageErrors.push({ path: pathname, message: error.message }));
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push({ path: pathname, message: message.text().slice(0, 500) });
  });
  if (print) await page.emulateMedia({ media: "print" });
  const response = await page.goto(`${baseUrl}${pathname}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.locator("body").waitFor({ state: "visible", timeout: 20_000 });
  await page.waitForLoadState("networkidle", { timeout: 10_000 }).catch(() => {});
  const languageChoice = page.locator('input[name="first-visit-language"][value="en"]');
  if (await languageChoice.count()) {
    await languageChoice.check({ force: true });
    await page.getByRole("button", { name: /Continue in this language/ }).click();
    await page.getByRole("dialog").waitFor({ state: "hidden", timeout: 10_000 });
  }
  await page.evaluate(() => document.fonts?.ready ?? Promise.resolve());
  await page.waitForTimeout(150);
  return { page, response };
}

async function setLocale(context, locale) {
  await context.addCookies([{ name: "baraaction_language", value: locale, url: baseUrl }]);
}

async function waitForImages(page) {
  await page.evaluate(() => {
    for (const image of document.images) image.loading = "eager";
  });
  await page.waitForFunction(
    () => [...document.images].every((image) => image.complete),
    null,
    { timeout: 10_000 },
  ).catch(() => {});
}

async function inspectStructure(page) {
  return page.evaluate(() => {
    const interactiveSelector = [
      "a[href]",
      "button",
      "input:not([type=hidden])",
      "select",
      "textarea",
      '[role="button"]',
      '[role="link"]',
      '[role="checkbox"]',
      '[role="radio"]',
      '[role="switch"]',
      '[tabindex]:not([tabindex="-1"])',
    ].join(",");
    const interactives = [...document.querySelectorAll(interactiveSelector)];
    const nested = [];
    for (const element of interactives) {
      const ancestor = element.parentElement?.closest(interactiveSelector);
      if (ancestor) {
        nested.push(`${ancestor.tagName.toLowerCase()} > ${element.tagName.toLowerCase()}`);
      }
    }
    const brokenImages = [...document.images]
      .filter((image) => image.complete && image.currentSrc && image.naturalWidth === 0)
      .map((image) => ({ src: image.currentSrc, alt: image.alt }));
    return {
      h1_count: document.querySelectorAll("h1").length,
      html_lang: document.documentElement.lang,
      nested_interactive: nested,
      broken_images: brokenImages,
    };
  });
}

async function settleViewport(page) {
  // Breakpoint changes can start CSS transitions (notably the admin shell's
  // sidebar/padding transition). Four animation frames alone can still measure
  // the intermediate, wider layout. Wait for finite CSS transitions and then
  // read after two more frames so responsive evidence describes the settled UI.
  await page.evaluate(async () => {
    const nextFrames = (count) => new Promise((resolve) => {
      const step = () => {
        if (count-- <= 0) resolve();
        else requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    await nextFrames(4);
    await document.fonts?.ready;
    const deadline = performance.now() + 500;
    while (performance.now() < deadline) {
      const transitions = document.getAnimations().filter((animation) =>
        animation.playState === "running" &&
        animation.constructor.name === "CSSTransition" &&
        Number.isFinite(animation.effect?.getComputedTiming().endTime),
      );
      if (transitions.length === 0) break;
      await Promise.race([
        Promise.allSettled(transitions.map((animation) => animation.finished)),
        new Promise((resolve) => setTimeout(resolve, 50)),
      ]);
    }
    await nextFrames(2);
  });
}

async function measureResponsive(page, widths, isPrint = false) {
  const measurements = [];
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    await settleViewport(page);
    const dimensions = await page.evaluate(() => ({
      viewport: window.innerWidth,
      document: document.documentElement.scrollWidth,
      body: document.body.scrollWidth,
    }));
    measurements.push({
      width,
      ...dimensions,
      overflow: !isPrint && dimensions.body > width + 1,
      overflow_check: isPrint ? "print media; screen-page overflow is not applicable" : "page body scroll width",
    });
  }
  return measurements;
}

async function auditCoarseControls(context, entry, role, fixtures) {
  const pathname = pathFor(entry.route, role, fixtures);
  const isPrint = entry.route.startsWith("/print/");
  if (isPrint) {
    const result = { route: entry.route, role, status: "not-applicable-print", pathname };
    coarseResults.push(result);
    return result;
  }

  await setLocale(context, "en");
  const { page, response } = await visit(context, pathname);
  await waitForImages(page);
  const structure = await inspectStructure(page);
  const pointer = await page.evaluate(() => ({
    primaryCoarse: matchMedia("(pointer: coarse)").matches,
    anyCoarse: matchMedia("(any-pointer: coarse)").matches,
  }));
  const responsive = [];
  for (const width of requiredWidths) {
    await page.setViewportSize({ width, height: 900 });
    await settleViewport(page);
    const measurement = await page.evaluate(() => {
      const visible = (element) => {
        const rect = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        return rect.width > 0 && rect.height > 0 && style.display !== "none" && style.visibility !== "hidden" &&
          Number.parseFloat(style.opacity) > 0 && rect.bottom > 0 && rect.top < innerHeight &&
          rect.right > 0 && rect.left < innerWidth;
      };
      const controls = [...document.querySelectorAll(
        "button, input:not([type=hidden]), select, textarea, a[href], [role=button]",
      )];
      const targets = [];
      const textSizeViolations = [];
      for (const control of controls) {
        if (!visible(control) || control.disabled || control.getAttribute("aria-disabled") === "true") continue;
        const tag = control.tagName.toLowerCase();
        const type = control instanceof HTMLInputElement ? control.type : "";
        let target = control;
        if (type === "checkbox" || type === "radio") target = control.labels?.[0] ?? control.closest("label") ?? control;
        if (tag === "a") {
          const style = getComputedStyle(control);
          const className = typeof control.className === "string" ? control.className : "";
          const designedTarget =
            control.closest("nav") ||
            /button-size-|touch-target-|(?:^|\s)min-h-(?:9|10|11|12|\[)/.test(className) ||
            style.display === "flex" || style.display === "inline-flex";
          if (!designedTarget) continue;
        }
        const rect = target.getBoundingClientRect();
        const squareTarget =
          target.classList?.contains("touch-target-square-compact") ||
          type === "checkbox" ||
          type === "radio" ||
          (tag === "button" && !control.textContent.trim() && control.querySelector("svg"));
        if (rect.height < 44 || (squareTarget && rect.width < 44)) {
          targets.push({
            tag,
            type,
            label: control.getAttribute("aria-label") ?? control.textContent.trim().slice(0, 48),
            width: Math.round(rect.width),
            height: Math.round(rect.height),
            classes: typeof control.className === "string" ? control.className : "",
          });
        }
        if (tag === "input" || tag === "select" || tag === "textarea") {
          if (!["checkbox", "radio"].includes(type)) {
            const size = Number.parseFloat(getComputedStyle(control).fontSize);
            if (size < 16) textSizeViolations.push({ tag, type, size, id: control.id });
          }
        }
      }
      return {
        viewport: window.innerWidth,
        body_width: document.body.scrollWidth,
        document_width: document.documentElement.scrollWidth,
        targets,
        text_size_violations: textSizeViolations,
      };
    });
    responsive.push({
      ...measurement,
      overflow: measurement.body_width > width + 1,
      pass: pointer.primaryCoarse && pointer.anyCoarse &&
        measurement.body_width <= width + 1 &&
        measurement.targets.length === 0 &&
        measurement.text_size_violations.length === 0,
    });
  }
  const finalUrl = page.url();
  const redirectToSignIn = new URL(finalUrl).pathname === "/sign-in" && entry.route !== "/sign-in";
  const result = {
    route: entry.route,
    role,
    url: `${baseUrl}${pathname}`,
    final_url: finalUrl,
    status: response?.status() ?? null,
    html_lang: structure.html_lang,
    h1_count: structure.h1_count,
    nested_interactive: structure.nested_interactive,
    broken_images: structure.broken_images,
    redirect_to_sign_in: redirectToSignIn,
    pointer,
    responsive,
    page_errors: pageErrors.filter((error) => error.path === pathname).map((error) => error.message),
    console_errors: consoleErrors.filter((error) => error.path === pathname).map((error) => error.message),
    pass: Boolean(response && response.status() < 400) &&
      pointer.primaryCoarse && pointer.anyCoarse &&
      structure.html_lang === "en" && structure.h1_count === 1 &&
      structure.nested_interactive.length === 0 && structure.broken_images.length === 0 &&
      !redirectToSignIn &&
      pageErrors.every((error) => error.path !== pathname) &&
      consoleErrors.every((error) => error.path !== pathname) &&
      responsive.every((item) => item.pass),
  };
  await page.close();
  coarseResults.push(result);
  await setLocale(context, "en");
  console.log(`${result.pass ? "PASS" : "FAIL"} ${stage.padEnd(6)} ${role.padEnd(16)} ${entry.route} coarse-pointer controls`);
  return result;
}

async function auditLocalizedRoute(context, entry, role, fixtures, locale) {
  const pathname = pathFor(entry.route, role, fixtures);
  const isPrint = entry.route.startsWith("/print/");
  await setLocale(context, locale);
  const { page, response } = await visit(context, pathname, { print: isPrint });
  await waitForImages(page);
  const structure = await inspectStructure(page);
  const localeSignals = await page.evaluate(() => ({
    languageControl: document.querySelector('button[aria-controls="language-switcher-options"]')?.getAttribute("aria-label") ?? null,
    aboutLinks: [...document.querySelectorAll('a[href="/about"]')].map((link) => link.textContent?.trim() ?? ""),
  }));
  const expectedControlPrefix = {
    en: "Change language: English",
    tl: "Palitan ang wika: Tagalog",
    ilo: "Sukatan ti pagsasao: Iloko",
  }[locale];
  const expectedAboutLabel = { en: "About", tl: "Tungkol", ilo: "Maipanggep" }[locale];
  const localeControlPass = !localeSignals.languageControl || localeSignals.languageControl === expectedControlPrefix;
  const localeNavigationPass = entry.route !== "/" || localeSignals.aboutLinks.includes(expectedAboutLabel);
  const responsive = await measureResponsive(page, requiredWidths, isPrint);
  const finalUrl = page.url();
  const redirectToSignIn = new URL(finalUrl).pathname === "/sign-in" && entry.route !== "/sign-in";
  const routePageErrors = pageErrors.filter((error) => error.path === pathname);
  const routeConsoleErrors = consoleErrors.filter((error) => error.path === pathname);
  const result = {
    route: entry.route,
    role,
    locale,
    url: `${baseUrl}${pathname}`,
    final_url: finalUrl,
    status: response?.status() ?? null,
    ...structure,
    locale_signals: localeSignals,
    locale_control_pass: localeControlPass,
    locale_navigation_pass: localeNavigationPass,
    page_errors: routePageErrors.map((error) => error.message),
    console_errors: routeConsoleErrors.map((error) => error.message),
    responsive,
    responsive_overflow: responsive.filter((measurement) => measurement.overflow),
    redirect_to_sign_in: redirectToSignIn,
    pass: Boolean(response && response.status() < 400) &&
      structure.html_lang === locale &&
      localeControlPass && localeNavigationPass &&
      structure.h1_count === 1 &&
      structure.nested_interactive.length === 0 &&
      structure.broken_images.length === 0 &&
      routePageErrors.length === 0 && routeConsoleErrors.length === 0 &&
      responsive.every((measurement) => !measurement.overflow) &&
      !redirectToSignIn,
  };
  await page.close();
  localizedResults.push(result);
  await setLocale(context, "en");
  console.log(`${result.pass ? "PASS" : "FAIL"} ${stage.padEnd(6)} ${role.padEnd(16)} ${locale} ${entry.route}`);
  return result;
}

async function signIn(context, account, destination) {
  const { page } = await visit(context, "/sign-in");
  await page.locator("#email").fill(account.email);
  await page.locator("#password").fill(account.password);
  await page.getByRole("button", { name: /^Sign in$/ }).click();
  await page.waitForURL((url) => url.pathname.startsWith(destination), { timeout: 30_000 });
  const final = new URL(page.url());
  assert(final.pathname.startsWith(destination), `${account.email} did not land in ${destination}; landed at ${final.pathname}`);
  await page.close();
}

async function createSetupAdmin() {
  const context = await newContext("setup-test");
  const { page } = await visit(context, "/setup");
  await page.locator("#token").fill(setupToken);
  await page.locator("#setup-name").fill(FIXTURES.admin.name);
  await page.locator("#setup-email").fill(FIXTURES.admin.email);
  await page.locator("#setup-password").fill(adminPassword);
  await page.locator("#setup-confirm").fill(adminPassword);
  await page.getByRole("button", { name: /Create administrator/ }).click();
  await page.getByText("Setup complete", { exact: true }).waitFor({ timeout: 30_000 });
  const duplicate = await api(context, "/api/setup", "POST", {
    token: setupToken,
    name: "Duplicate Test Administrator",
    email: "duplicate.evidence@example.test",
    password: adminPassword,
  });
  assert(duplicate.status === 409, `setup accepted a second administrator (${duplicate.status})`);
  await page.close();
}

async function registerResident() {
  const context = await newContext("resident");
  const { page } = await visit(context, "/register");
  await page.locator("#firstName").fill(FIXTURES.resident.firstName);
  await page.locator("#lastName").fill(FIXTURES.resident.lastName);
  await page.locator("#reg-email").fill(FIXTURES.resident.email);
  await page.locator("#contact").fill(FIXTURES.resident.contact);
  await page.locator('select[name="barangayId"]').selectOption(FIXTURES.resident.barangayId);
  await page.locator("#address").fill(FIXTURES.resident.address);
  await page.locator("#reg-password").fill(residentPassword);
  await page.locator("#privacy-consent").check();
  await page.getByRole("button", { name: /Create Account/ }).click();
  await page.getByText("Account created", { exact: true }).waitFor({ timeout: 30_000 });
  await page.close();
  await signIn(context, FIXTURES.resident, "/resident");
  return context;
}

async function createBarangayAdmin(adminContext) {
  const created = await api(adminContext, "/api/users", "POST", {
    firstName: "Barangay",
    lastName: "Evidence Clerk",
    email: FIXTURES.barangay.email,
    role: "barangay_admin",
    barangayId: FIXTURES.barangay.barangayId,
  });
  assert(created.status === 200 && created.json?.ok && created.json?.invite?.path, `could not create invited barangay account: ${created.json?.error ?? created.status}`);
  const context = await newContext("barangay_admin");
  const invitePath = created.json.invite.path;
  const { page } = await visit(context, invitePath);
  await page.locator("#invite-password").fill(barangayPassword);
  await page.locator("#invite-confirm").fill(barangayPassword);
  await page.getByRole("button", { name: /^Set password$/ }).click();
  await page.getByText("You're all set", { exact: true }).waitFor({ timeout: 30_000 });
  await page.close();
  await signIn(context, FIXTURES.barangay, "/admin/barangay");
  return context;
}

async function completeComplaintForm(context, mode) {
  const route = mode === "walk-in" ? "/admin/complaints/new" : "/resident/file";
  const { page } = await visit(context, route);
  await page.locator("#complainantName").fill(mode === "walk-in" ? "Casey Example" : FIXTURES.resident.name);
  await page.locator("#contact").fill(mode === "walk-in" ? "09170000001" : FIXTURES.resident.contact);
  await page.locator("#address").fill(mode === "walk-in" ? "Purok 2, Poblacion" : FIXTURES.resident.address);
  await page.locator("#category").selectOption(FIXTURES[mode === "walk-in" ? "walkIn" : "complaint"].category);
  const complaint = FIXTURES[mode === "walk-in" ? "walkIn" : "complaint"];
  await page.locator("#title").fill(complaint.title);
  await page.locator("#description").fill(complaint.description);
  await page.getByRole("button", { name: /^Continue/ }).click();
  const today = await page.evaluate(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  });
  await page.locator("#incidentDate").fill(today);
  const barangay = page.locator("#barangayId");
  if (await barangay.isEnabled()) await barangay.selectOption(FIXTURES.resident.barangayId);
  await page.locator("#location").fill(complaint.location);
  await page.getByRole("button", { name: /^Continue/ }).click();
  await page.locator("#confirm").check();
  const submitName = mode === "walk-in" ? /^Record complaint/ : /^Submit complaint/;
  await page.getByRole("button", { name: submitName }).click();
  const confirmation = mode === "walk-in" ? "Walk-in complaint recorded" : "Complaint submitted";
  await page.getByRole("heading", { name: confirmation }).waitFor({ timeout: 45_000 });
  const bodyText = await page.locator("body").innerText();
  const trackingNumber = bodyText.match(/BA-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}/)?.[0];
  assert(trackingNumber, `${mode} form did not display a tracking number`);
  await page.close();
  return { trackingNumber, title: complaint.title };
}

async function findComplaintId(adminContext, trackingNumber) {
  const list = await api(adminContext, "/api/complaints");
  assert(list.status === 200 && Array.isArray(list.json?.complaints), `could not read staff complaint register (${list.status})`);
  const complaint = list.json.complaints.find((item) => item.trackingNumber === trackingNumber);
  assert(complaint?.id, `could not find fixture ${trackingNumber} in the staff register`);
  return complaint.id;
}

async function verifyThroughPage(context, route, destination) {
  const next = encodeURIComponent(destination);
  const { page } = await visit(context, `${route}?next=${next}`);
  await page.waitForURL((url) => url.pathname === new URL(destination, baseUrl).pathname, { timeout: 30_000 });
  assert(new URL(page.url()).pathname === new URL(destination, baseUrl).pathname, `legacy route did not open ${destination}`);
  await page.getByRole("heading", { name: FIXTURES.complaint.title }).waitFor({ timeout: 20_000 });
  await page.close();
}

const roleMatrix = Object.fromEntries(template.map((entry) => [entry.route, [...entry.suggested_roles]]));
// The source gate permits both kinds of staff; the template's single role is a
// planning hint, not an authorization rule.
roleMatrix["/admin/complaints/verify"] = ["municipal_admin", "barangay_admin"];

const headings = {
  "/": "File and follow community complaints",
  "/track": "Track a complaint",
  "/ordinances": "Ordinances and penalties",
  "/how-to-file": "How to file a complaint",
  "/about": "About BaraAction",
  "/privacy": "Privacy notice",
  "/sign-in": "Sign in",
  "/register": "Resident registration",
  "/forgot-password": "Account recovery",
  "/invite/[token]": "This invitation is no longer valid",
  "/setup": "Set up BaraAction",
  "/resident": "My complaints",
  "/resident/file": "File a complaint",
  "/resident/complaints/[id]": FIXTURES.complaint.title,
  "/resident/notifications": "Notifications",
  "/resident/profile": "My Profile",
  "/resident/verify": "Verify and open a complaint",
  "/admin": "Overview",
  "/admin/barangay": "Barangay Overview",
  "/admin/municipal": "Municipal Overview",
  "/admin/complaints": "Complaints",
  "/admin/complaints/new": "Record a walk-in complaint",
  "/admin/complaints/[id]": FIXTURES.complaint.title,
  "/admin/complaints/verify": "Complaint access verification",
  "/admin/hearings": "Hearing Calendar",
  "/admin/ordinances": "Ordinances",
  "/admin/barangays": "Participating Barangays",
  "/admin/categories": "Complaint Categories",
  "/admin/residents": "Resident Records",
  "/admin/users": "User Management",
  "/admin/permissions": "Access Permissions",
  "/admin/notifications": "Notifications",
  "/admin/analytics": "Data analytics",
  "/admin/reports": "Reports",
  "/admin/audit": "Audit Trail",
  "/admin/settings": "Account Settings",
  "/print/complaint": "Complaint Acknowledgment",
  "/print/report": "Complaint Report",
};

function pathFor(route, role, fixtures) {
  if (route === "/invite/[token]") return "/invite/route-evidence-invalid-token";
  if (route === "/resident/complaints/[id]") return `/resident/complaints/${fixtures.residentComplaintId}`;
  if (route === "/admin/complaints/[id]") return `/admin/complaints/${fixtures.residentComplaintId}`;
  if (route === "/resident/verify") return `/resident/verify?next=${encodeURIComponent(`/resident/complaints/${fixtures.residentComplaintId}`)}`;
  if (route === "/admin/complaints/verify") return `/admin/complaints/verify?next=${encodeURIComponent(`/admin/complaints/${fixtures.residentComplaintId}`)}`;
  if (route === "/admin/hearings") return `/admin/hearings?month=${fixtures.hearingMonth}`;
  if (route === "/print/complaint") return `/print/complaint?id=${fixtures.residentComplaintId}`;
  if (route === "/print/report") {
    if (role === "barangay_admin") return `/print/report?report=barangay-report&barangayId=${fixtures.barangayId}&from=${fixtures.from}&to=${fixtures.to}`;
    return `/print/report?report=municipal-summary&from=${fixtures.from}&to=${fixtures.to}`;
  }
  return route;
}

function matchesExpected(route, body, heading, role, finalUrl) {
  let expected = headings[route] ? [headings[route]] : [];
  if (route === "/admin") expected = [role === "barangay_admin" ? "Barangay Overview" : "Municipal Overview"];
  if (route === "/print/report") expected = [role === "barangay_admin" ? "Barangay Complaint Report" : "Municipal Complaint Summary"];
  if (route === "/resident/verify" || route === "/admin/complaints/verify") {
    // These compatibility routes now redirect authorized users directly to
    // the requested record; they no longer render a tracking-number gate.
    expected = [FIXTURES.complaint.title];
  }
  if (route === "/resident/complaints/[id]" || route === "/admin/complaints/[id]") expected = [FIXTURES.complaint.title];
  const finalPath = new URL(finalUrl).pathname;
  const correctLanding = route === "/admin"
    ? finalPath === (role === "barangay_admin" ? "/admin/barangay" : "/admin/municipal")
    : route === "/resident/verify"
      ? finalPath === `/resident/complaints/${fixtureResult?.residentComplaintId ?? ""}`
      : route === "/admin/complaints/verify"
        ? finalPath === `/admin/complaints/${fixtureResult?.residentComplaintId ?? ""}`
        : true;
  const headingMatches = expected.some((text) => heading.toLocaleLowerCase().includes(text.toLocaleLowerCase()));
  return correctLanding && headingMatches && body.toLocaleLowerCase().includes(heading.toLocaleLowerCase());
}

async function captureCase(entry, role, context, fixtures) {
  const pathname = pathFor(entry.route, role, fixtures);
  const isPrint = entry.route.startsWith("/print/");
  const { page, response } = await visit(context, pathname, { print: isPrint });
  if (entry.route === "/track") {
    await page.locator("#tracking").fill(fixtures.trackingNumber);
    await page.getByRole("button", { name: /^Track$/ }).click();
    await page.getByRole("heading", { name: "Status summary" }).waitFor({ timeout: 20_000 });
  }
  await waitForImages(page);
  const body = await page.locator("body").innerText();
  const finalUrl = page.url();
  const h1Count = await page.locator("h1").count();
  const heading = await page.locator("h1").first().innerText().catch(() => "");
  const structure = await inspectStructure(page);
  const pointer = await page.evaluate(() => ({
    primaryFine: matchMedia("(pointer: fine)").matches,
    anyFine: matchMedia("(any-pointer: fine)").matches,
  }));
  const signInRedirect = entry.route !== "/sign-in" && new URL(finalUrl).pathname === "/sign-in";
  const authorizedContent = !signInRedirect && h1Count === 1 && matchesExpected(entry.route, body, heading, role, finalUrl);
  const caseSlug = role.replaceAll("_", "-");
  const desktopPath = `${stage}/${String(entry.id).padStart(2, "0")}-${caseSlug}-desktop.png`;
  const mobilePath = `${stage}/${String(entry.id).padStart(2, "0")}-${caseSlug}-mobile.png`;
  await page.setViewportSize({ width: 1440, height: 900 });
  await settleViewport(page);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: path.join(evidenceDir, desktopPath), animations: "disabled", caret: "hide" });
  await page.setViewportSize({ width: 390, height: 844 });
  await settleViewport(page);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: path.join(evidenceDir, mobilePath), animations: "disabled", caret: "hide" });

  const responsiveWidths = [320, 360, 390, 430, 768, 1024, 1280, 1440, 1920];
  const responsive = [];
  for (const width of responsiveWidths) {
    await page.setViewportSize({ width, height: 900 });
    await settleViewport(page);
    const dimensions = await page.evaluate(() => ({
      viewport: window.innerWidth,
      document: document.documentElement.scrollWidth,
      body: document.body.scrollWidth,
    }));
    // The document scroll width includes horizontally scrollable descendants,
    // such as the ordinance table's own accessible scroller. Page-level
    // overflow is measured against the body width instead.
    responsive.push({
      width,
      ...dimensions,
      overflow: !isPrint && dimensions.body > width + 1,
      overflow_check: isPrint ? "screen fit is not applicable to fixed A4 print media; see PDF pagination" : "screen page width",
    });
  }
  let pdfPath;
  let pdfPages;
  if (isPrint) {
    await page.setViewportSize({ width: 1440, height: 900 });
    const pdf = await page.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true });
    pdfPath = `${stage}/${String(entry.id).padStart(2, "0")}-${caseSlug}-a4.pdf`;
    await writeFile(path.join(evidenceDir, pdfPath), pdf);
    pdfPages = (pdf.toString("latin1").match(/\/Type\s*\/Page\b/g) ?? []).length;
  }

  const pageErrorsForRoute = pageErrors.filter((error) => error.path === pathname);
  const consoleErrorsForRoute = consoleErrors.filter((error) => error.path === pathname);
  const responsiveOverflow = responsive.filter((measurement) => measurement.overflow);
  const routeCase = {
    role,
    url: `${baseUrl}${pathname}`,
    final_url: finalUrl,
    status: response?.status() ?? null,
    html_lang: structure.html_lang,
    heading,
    h1_count: h1Count,
    authorized_content: authorizedContent,
    redirect_to_sign_in: signInRedirect,
    pointer,
    nested_interactive: structure.nested_interactive,
    broken_images: structure.broken_images,
    page_errors: pageErrorsForRoute.map((error) => error.message),
    console_errors: consoleErrorsForRoute.map((error) => error.message),
    responsive,
    responsive_overflow: responsiveOverflow,
    responsive_check: isPrint ? `A4 print media and viewport body scroll width at all ${responsiveWidths.length} widths` : `viewport body scroll width at all ${responsiveWidths.length} widths`,
    pdf_path: pdfPath,
    pdf_pages: pdfPages,
    before_desktop: stage === "before" ? desktopPath : undefined,
    after_desktop: stage === "after" ? desktopPath : undefined,
    before_mobile: stage === "before" ? mobilePath : undefined,
    after_mobile: stage === "after" ? mobilePath : undefined,
    functional_check: authorizedContent && response && response.status() < 400 &&
      pointer.primaryFine && pointer.anyFine &&
      structure.nested_interactive.length === 0 && structure.broken_images.length === 0 &&
      pageErrorsForRoute.length === 0 && consoleErrorsForRoute.length === 0 &&
      responsiveOverflow.length === 0 && (!isPrint || (pdfPages ?? 0) > 0) ? "pass" : "fail",
  };
  await page.close();
  routeResults.push({ route: entry.route, case: routeCase });
  console.log(`${routeCase.functional_check === "pass" ? "PASS" : "FAIL"} ${stage.padEnd(6)} ${role.padEnd(16)} ${entry.route} → ${new URL(finalUrl).pathname} [${response?.status() ?? "no response"}]`);
  return routeCase;
}

async function runWorkflows() {
  // First-run setup and sign-in are real UI submissions, on the isolated PGlite database.
  await createSetupAdmin();
  const anonymous = await newContext("anonymous");
  const adminContext = await newContext("municipal_admin");
  await signIn(adminContext, FIXTURES.admin, "/admin/municipal");

  // A clean first-run database has no participating barangays. Add the fixture
  // through the authorized API so registration and later case routes exercise
  // the real stored record instead of relying on retired sample data.
  const barangayCreated = await api(adminContext, "/api/barangays", "POST", {
    name: "Poblacion",
    district: "Poblacion",
    captain: "Evidence Barangay Captain",
    contact: "0776330100",
    address: "Barangay Hall, Poblacion, Lidlidda",
  });
  assert(
    barangayCreated.status === 200 && barangayCreated.json?.ok &&
      barangayCreated.json?.id === FIXTURES.barangay.barangayId,
    `could not create the isolated Poblacion fixture: ${barangayCreated.json?.error ?? barangayCreated.status}`
  );

  // Resident self-registration and sign-in use the shipped forms.
  const residentContext = await registerResident();
  const barangayContext = await createBarangayAdmin(adminContext);

  // File a resident complaint and a staff walk-in through the three-step UI.
  const residentSubmission = await completeComplaintForm(residentContext, "resident");
  const residentComplaintId = await findComplaintId(adminContext, residentSubmission.trackingNumber);
  const walkInSubmission = await completeComplaintForm(barangayContext, "walk-in");
  const walkInId = await findComplaintId(adminContext, walkInSubmission.trackingNumber);

  // Each role uses its own server session and verifies the same in-scope record.
  const residentDetail = `/resident/complaints/${residentComplaintId}`;
  const adminDetail = `/admin/complaints/${residentComplaintId}`;
  await verifyThroughPage(residentContext, "/resident/verify", residentDetail);
  await verifyThroughPage(adminContext, "/admin/complaints/verify", adminDetail);
  await verifyThroughPage(barangayContext, "/admin/complaints/verify", adminDetail);

  // Schedule one future hearing through the real staff UI after the case grant exists.
  const hearingAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  hearingAt.setUTCHours(2, 30, 0, 0);
  const hearingPage = await visit(barangayContext, adminDetail);
  await hearingPage.page.getByRole("button", { name: "Schedule hearing" }).click();
  await hearingPage.page.locator("#hearing-when").fill(hearingAt.toISOString().slice(0, 16));
  await hearingPage.page.locator("#hearing-duration").selectOption("60");
  await hearingPage.page.locator("#hearing-venue").fill("Poblacion Barangay Hall");
  await hearingPage.page.locator("#hearing-purpose").fill("Review the reported streetlight outage");
  await hearingPage.page.locator("#hearing-attendees").fill("Avery Example and barangay staff");
  const hearingResponsePromise = hearingPage.page.waitForResponse((response) =>
    response.url().includes(`/api/complaints/${residentComplaintId}/hearings`) && response.request().method() === "POST",
    { timeout: 30_000 },
  );
  await hearingPage.page.getByRole("button", { name: "Save hearing" }).click();
  const hearingResponse = await hearingResponsePromise;
  const hearing = { status: hearingResponse.status(), json: await hearingResponse.json().catch(() => null) };
  assert(hearing.status === 200 && hearing.json?.ok, `could not schedule the fixture hearing through the UI: ${hearing.json?.error ?? hearing.status}`);
  await hearingPage.page.getByText(/Review the reported streetlight outage.*Poblacion Barangay Hall/).waitFor({ timeout: 30_000 });
  await hearingPage.page.close();

  // Check that public tracking returns a limited summary, never the resident's identity or narrative.
  const trackContext = anonymous;
  const trackingPage = await visit(trackContext, "/track");
  await trackingPage.page.locator("#tracking").fill(residentSubmission.trackingNumber);
  await trackingPage.page.getByRole("button", { name: /^Track$/ }).click();
  await trackingPage.page.getByRole("heading", { name: "Status summary" }).waitFor({ timeout: 20_000 });
  const publicSummary = await trackingPage.page.locator("body").innerText();
  assert(publicSummary.includes(residentSubmission.trackingNumber), "public tracking omitted the number");
  assert(!publicSummary.includes(FIXTURES.resident.name) && !publicSummary.includes(FIXTURES.complaint.description), "public tracking exposed complainant identity or narrative");
  await trackingPage.page.close();

  // Exercise public service search and the public ordinance filters.
  const homePage = await visit(anonymous, "/");
  const serviceSearch = homePage.page.getByRole("searchbox").first();
  await serviceSearch.fill("Track an existing complaint");
  assert((await homePage.page.locator("form[role=search] + ul li").count()) === 1, "home service search did not narrow to one result");
  await homePage.page.close();
  const ordinancePage = await visit(anonymous, "/ordinances");
  await ordinancePage.page.getByLabel("Search ordinances").fill("Waste");
  assert((await ordinancePage.page.locator("tbody tr").count()) > 0, "ordinance search returned no matching reference rows");
  await ordinancePage.page.close();

  // Test the staff register filter without changing any fixture data.
  const registerPage = await visit(adminContext, "/admin/complaints");
  await registerPage.page.locator('input[name="q"]').fill(FIXTURES.complaint.title);
  await registerPage.page.getByRole("button", { name: /^Apply( filters)?$/ }).click();
  await registerPage.page.waitForURL((url) => url.searchParams.has("q"), { timeout: 20_000 });
  assert((await registerPage.page.locator("body").innerText()).includes(FIXTURES.complaint.title), "complaint register search did not return the fixture");
  await registerPage.page.close();

  // Save the signed-in resident's existing profile through its real form.
  const profile = await visit(residentContext, "/resident/profile");
  await profile.page.getByRole("button", { name: "Save Changes" }).click();
  await profile.page.getByRole("status").filter({ hasText: "Profile saved." }).waitFor({ timeout: 20_000 });
  await profile.page.close();

  // Report selection must carry the chosen type, period and barangay to print.
  const reports = await visit(barangayContext, "/admin/reports");
  await reports.page.locator("#report-type").selectOption("barangay-report");
  await reports.page.locator("#report-period").selectOption("30");
  const lockedBarangay = reports.page.locator("#report-barangay");
  assert(await lockedBarangay.isDisabled() && await lockedBarangay.inputValue() === FIXTURES.barangay.barangayId, "barangay report scope was not locked to the signed-in administrator's own barangay");
  const reportHref = await reports.page.getByRole("link", { name: "Generate report" }).getAttribute("href");
  assert(reportHref?.includes("report=barangay-report") && reportHref.includes(`barangayId=${FIXTURES.barangay.barangayId}`) && reportHref.includes("from="), "report picker discarded a selected parameter");
  await reports.page.close();

  // Update the administrator's own profile to the same values; the route/API must not change another account.
  const settings = await visit(adminContext, "/admin/settings");
  await settings.page.getByRole("button", { name: "Save Changes" }).click();
  await settings.page.getByRole("status").filter({ hasText: "Profile details updated." }).waitFor({ timeout: 20_000 });
  await settings.page.close();

  fixtureResult = {
    residentComplaintId,
    residentTrackingNumber: residentSubmission.trackingNumber,
    walkInId,
    walkInTrackingNumber: walkInSubmission.trackingNumber,
    residentName: FIXTURES.resident.name,
    complaintTitle: FIXTURES.complaint.title,
    barangayId: FIXTURES.barangay.barangayId,
    hearingId: hearing.json.hearingId,
    hearingMonth: `${hearingAt.getUTCFullYear()}-${String(hearingAt.getUTCMonth() + 1).padStart(2, "0")}`,
    from: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    to: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
  };
  return { anonymous, residentContext, adminContext, barangayContext };
}

let contextsByRole;
let coarseContextsByRole;
try {
  contextsByRole = await runWorkflows();
  const contextForRole = {
    anonymous: contextsByRole.anonymous,
    resident: contextsByRole.residentContext,
    municipal_admin: contextsByRole.adminContext,
    barangay_admin: contextsByRole.barangayContext,
  };
  coarseContextsByRole = {};
  for (const [role, context] of Object.entries(contextForRole)) {
    coarseContextsByRole[role] = await browser.newContext({
      storageState: await context.storageState(),
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
      hasTouch: true,
    });
  }

  const routeFixtures = {
    residentComplaintId: fixtureResult.residentComplaintId,
    trackingNumber: fixtureResult.residentTrackingNumber,
    barangayId: fixtureResult.barangayId,
    hearingMonth: fixtureResult.hearingMonth,
    from: fixtureResult.from,
    to: fixtureResult.to,
  };
  // Every inventory entry is captured for each role the implementation permits.
  // The original contexts represent fine pointers; cloned contexts exercise
  // coarse-pointer styles independently without mutating the signed-in sessions.
  for (const entry of evidenceRoutes) {
    for (const role of roleMatrix[entry.route] ?? []) {
      const context = contextForRole[role];
      await captureCase(entry, role, context, routeFixtures);
      await auditCoarseControls(coarseContextsByRole[role], entry, role, routeFixtures);
      for (const locale of supportedLocales) {
        await auditLocalizedRoute(context, entry, role, routeFixtures, locale);
      }
    }
  }

  const output = {
    stage,
    source: `${sourceRevision} (${currentBranch}${stage === "after" ? ", post-change" : ", baseline"})`,
    base_url: baseUrl,
    supported_locales: supportedLocales,
    required_widths: requiredWidths,
    fixtures: fixtureResult,
    role_cases: routeResults,
    coarse_pointer_cases: coarseResults,
    localized_cases: localizedResults,
    page_errors: pageErrors,
    console_errors: consoleErrors,
  };
  await writeFile(path.join(evidenceDir, `capture-${stage}.json`), JSON.stringify(output, null, 2) + "\n");

  const failed = routeResults.filter((item) => item.case.functional_check !== "pass");
  const failedCoarse = coarseResults.filter((item) => item.status !== "not-applicable-print" && !item.pass);
  const failedLocalized = localizedResults.filter((item) => !item.pass);
  const auditSummary = {
    role_route_cases: routeResults.length,
    failed_role_route_cases: failed.length,
    coarse_pointer_cases: coarseResults.length,
    failed_coarse_pointer_cases: failedCoarse.length,
    localized_role_route_cases: localizedResults.length,
    failed_localized_role_route_cases: failedLocalized.length,
    supported_locales: supportedLocales,
    responsive_widths: requiredWidths,
    page_errors: pageErrors.length,
    console_errors: consoleErrors.length,
  };
  await writeFile(path.join(evidenceDir, `audit-summary-${stage}.json`), JSON.stringify(auditSummary, null, 2) + "\n");
  console.log(`\n${stage}: ${routeResults.length} role-route cases (${failed.length} failed); ${coarseResults.length} coarse-pointer cases (${failedCoarse.length} failed); ${localizedResults.length} localized cases (${failedLocalized.length} failed); ${pageErrors.length} page errors; ${consoleErrors.length} browser console errors.`);
  if (failed.length || failedCoarse.length || failedLocalized.length) {
    const outcome = stage === "after" ? "FAILED" : "BASELINE ISSUE";
    for (const item of failed) console.error(`${outcome} fine ${item.case.role} ${item.route}: ${item.case.heading || "no h1"} [${item.case.status}]`);
    for (const item of failedCoarse) console.error(`${outcome} coarse ${item.role} ${item.route}: ${JSON.stringify(item.responsive?.filter((width) => !width.pass))}`);
    for (const item of failedLocalized) console.error(`${outcome} locale ${item.locale} ${item.role} ${item.route}: lang=${item.html_lang}, h1=${item.h1_count}, status=${item.status}`);
    // The baseline is evidence, not a quality gate: pre-existing issues must be
    // recorded and compared, but only the post-change build should fail CI.
    if (stage === "after") process.exitCode = 1;
  }
} finally {
  await browser.close();
}
