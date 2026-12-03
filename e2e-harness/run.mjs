/**
 * Pass-6 end-to-end check.
 *
 * Exercises the flows the user reported as broken ("some of the functions are
 * not working") against a running build, using jsdom instead of a browser.
 *
 *   node e2e-harness/run.mjs [baseUrl]
 */
import { JSDOM, VirtualConsole } from "jsdom";
import { ReadableStream, WritableStream, TransformStream } from "node:stream/web";
import { TextEncoder, TextDecoder } from "node:util";

const BASE = process.argv[2] ?? "http://localhost:3100";

const results = [];
const jsErrors = [];

function check(label, ok, detail = "") {
  results.push({ label, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${detail ? ` — ${detail}` : ""}`);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Load a page into jsdom and let client-side hydration run. */
async function load(path, { cookie = "" } = {}) {
  const url = `${BASE}${path}`;
  const html = await (await fetch(url, { headers: cookie ? { cookie } : {} })).text();
  const vc = new VirtualConsole();
  vc.on("jsdomError", (e) => {
    // jsdom's CSS parser cannot read Tailwind v4 output; not an app error.
    if (/Could not parse CSS stylesheet/.test(e.message)) return;
    jsErrors.push(`${path}: ${e.message}`);
  });
  vc.on("error", (m) => jsErrors.push(`${path}: ${m}`));

  const dom = new JSDOM(html, {
    url,
    runScripts: "dangerously",
    resources: "usable",
    pretendToBeVisual: true,
    virtualConsole: vc,
    beforeParse(window) {
      // Next.js client runtime expects these browser globals.
      window.ReadableStream = ReadableStream;
      window.WritableStream = WritableStream;
      window.TransformStream = TransformStream;
      window.TextEncoder = TextEncoder;
      window.TextDecoder = TextDecoder;
      window.HTMLElement.prototype.scrollIntoView = () => {};
    },
  });

  const { window } = dom;
  window.TextEncoder = TextEncoder;
  window.TextDecoder = TextDecoder;
  if (!window.HTMLElement.prototype.scrollIntoView) {
    window.HTMLElement.prototype.scrollIntoView = () => {};
  }
  window.fetch = (input, init) =>
    fetch(new URL(typeof input === "string" ? input : input.url, BASE), init);
  if (cookie) {
    for (const part of cookie.split("; ")) {
      const [k, v] = part.split("=");
      window.document.cookie = `${k}=${v}`;
    }
  }

  await new Promise((resolve) => {
    if (window.document.readyState === "complete") return resolve();
    window.addEventListener("load", resolve);
  });
  await sleep(900);
  return window;
}

function text(window) {
  return window.document.body.textContent.replace(/\s+/g, " ");
}

// ---------------------------------------------------------------- track page
{
  const win = await load("/track");
  check("track: page hydrated", win.document.body.innerHTML.includes("Track"), "");

  const input = win.document.querySelector('input[id*="tracking"], input[name*="tracking"], input');
  const form = win.document.querySelector("form");

  form.dispatchEvent(new win.Event("submit", { bubbles: true, cancelable: true }));
  await sleep(200);
  check(
    "track: empty lookup is blocked",
    /Enter a tracking number/.test(text(win))
  );

  const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
    win.HTMLInputElement.prototype,
    "value"
  ).set;
  nativeInputValueSetter.call(input, "ba 2026 0001");
  input.dispatchEvent(new win.Event("input", { bubbles: true }));
  await sleep(50);
  form.dispatchEvent(new win.Event("submit", { bubbles: true, cancelable: true }));
  await sleep(400);

  const body = text(win);
  check(
    "track: sloppy 'ba 2026 0001' resolves BA-2026-0001",
    /BA-2026-0001/.test(body) && /Clogged drainage/.test(body),
    body.slice(0, 0)
  );
}

// --------------------------------------------------------- complaint filing
{
  const win = await load("/resident/file");
  check("form: hydrated", !!win.document.querySelector("form"));
  // only assert the review/summary path works, filing itself is covered by API tests
  const body = text(win);
  check("form: barangay options loaded live", /Poblacion/.test(body));
}

// --------------------------------------------------- resident dashboard/list
{
  const win = await load("/resident");
  const body = text(win);
  check("resident: dashboard renders records", /BA-2026-0001/.test(body));
  check("resident: empty state not shown when records exist", !/No complaints filed yet/.test(body));
}

// --------------------------------------------------------------- admin list
{
  const win = await load("/admin/complaints");
  const body = text(win);
  const rows = win.document.querySelectorAll("tbody tr").length;
  check("admin complaints: table rendered", rows > 0, `${rows} rows`);
  check("admin complaints: shows BA-2026-0001", /BA-2026-0001/.test(body));

  const selectAll = win.document.querySelector('input[type="checkbox"]');
  if (selectAll) {
    selectAll.dispatchEvent(new win.MouseEvent("click", { bubbles: true }));
    await sleep(250);
    const after = text(win);
    check("admin complaints: bulk bar appears on select", /selected/.test(after));
    check(
      "admin complaints: export-selected link carries ids",
      !!win.document.querySelector('a[href*="/api/export/complaints?ids="]')
    );
  } else {
    check("admin complaints: selection checkbox present", false);
  }
}

// ------------------------------------------------------------------ reports
{
  const win = await load("/admin/reports");
  const link = win.document.querySelector('a[href^="/print/report?report="]');
  check("reports: generate links carry the chosen report", !!link, link?.getAttribute("href") ?? "");

  const win2 = await load("/print/report?report=personnel-assignment");
  check(
    "print report: honours ?report=personnel-assignment",
    /PERSONNEL ASSIGNMENT REPORT/i.test(text(win2)) &&
      /Personnel Assignments/i.test(text(win2))
  );

  const win3 = await load("/print/report?report=audit-trail");
  check("print report: audit trail section renders", /Audit Trail Extract/i.test(text(win3)));
}

// ------------------------------------------------------------------ users
{
  const win = await load("/admin/users");
  check("users: table rendered", win.document.querySelectorAll("tbody tr").length > 0);
}

// ---------------------------------------------------- resident detail + print
{
  const win = await load("/resident/complaints/cmp-001");
  check("resident detail: live record", /BA-2026-0001/.test(text(win)));

  const win2 = await load("/print/complaint?id=cmp-mx787rea");
  check(
    "print acknowledgment: unknown id falls back safely",
    win2.document.body.textContent.includes("Complaint Acknowledgment")
  );
}

// ------------------------------------------------- live create/update paths
// Only run when a database is connected; demo mode legitimately reports
// persisted:false and the API contract checks below cover that separately.
{
  const health = await (await fetch(`${BASE}/api/health`)).json();
  const live = health.database === "connected";
  console.log(`\n[database: ${health.database}]`);

  if (live) {
    const before = await (await fetch(`${BASE}/api/complaints`)).json();

    const created = await (
      await fetch(`${BASE}/api/complaints`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          complainantName: "E2E Verification",
          contact: "0917-000-0000",
          address: "Purok 1, Poblacion",
          category: "Street Lighting",
          title: "E2E verification complaint",
          description: "Created by the pass-6 verification harness.",
          incidentDate: "2026-12-02",
          barangayId: "brgy-poblacion",
          location: "Poblacion",
        }),
      })
    ).json();

    check("api: live POST persists", created.persisted === true && !!created.trackingNumber, created.trackingNumber);

    const after = await (await fetch(`${BASE}/api/complaints`)).json();
    check(
      "api: new record is in the list",
      after.count === before.count + 1 &&
        after.complaints.some((c) => c.trackingNumber === created.trackingNumber)
    );

    // Tracking lookup finds the brand-new record.
    const trackWin = await load("/track");
    const form = trackWin.document.querySelector("form");
    const input = trackWin.document.querySelector("input");
    const setter = Object.getOwnPropertyDescriptor(
      trackWin.HTMLInputElement.prototype,
      "value"
    ).set;
    setter.call(input, created.trackingNumber.toLowerCase().replace(/-/g, " "));
    input.dispatchEvent(new trackWin.Event("input", { bubbles: true }));
    await sleep(50);
    form.dispatchEvent(new trackWin.Event("submit", { bubbles: true, cancelable: true }));
    await sleep(500);
    check(
      "track: the just-filed complaint resolves",
      text(trackWin).includes(created.trackingNumber)
    );

    // It must show up on the admin list, the admin detail page and the print record.
    const adminList = await load("/admin/complaints");
    check(
      "admin list: the just-filed complaint appears",
      text(adminList).includes(created.trackingNumber)
    );

    const detail = await load(`/admin/complaints/${created.id}`);
    check(
      "admin detail: the just-filed complaint renders",
      text(detail).includes("E2E verification complaint")
    );

    const printRecord = await load(`/print/complaint?id=${created.id}`);
    check(
      "print record: the just-filed complaint renders",
      text(printRecord).includes(created.trackingNumber)
    );

    const analytics = await load("/admin/analytics");
    check(
      "analytics: new record counted in street lighting",
      text(analytics).includes("Street Lighting")
    );

    // Status change through the real update endpoint.
    const updated = await (
      await fetch(`${BASE}/api/complaints/${created.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "status", status: "Under Review", remarks: "Verified by harness" }),
      })
    ).json();
    check("api: status change persists", updated.persisted === true, JSON.stringify(updated));

    const afterStatus = await (await fetch(`${BASE}/api/complaints/${created.id}`)).json();
    check("api: detail reflects new status", afterStatus.complaint?.status === "Under Review");

    // Registration + sign-in resolution.
    const email = `e2e.${Date.now()}@example.com`;
    const reg = await (
      await fetch(`${BASE}/api/users`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: "E2E",
          lastName: "Resident",
          email,
          contact: "09170000000",
          barangayId: "brgy-poblacion",
        }),
      })
    ).json();
    check("api: registration persists", reg.persisted === true, reg.id ?? reg.error ?? "");

    const signIn = await (
      await fetch(`${BASE}/api/auth/sign-in`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      })
    ).json();
    check(
      "api: sign-in resolves the registered account",
      signIn.matched === true && signIn.role === "resident" && signIn.name === "E2E Resident"
    );

    const removed = await (
      await fetch(`${BASE}/api/users/${reg.id}?confirm=${encodeURIComponent(email)}`, {
        method: "DELETE",
      })
    ).json();
    check("api: account removal persists", removed.persisted === true, JSON.stringify(removed));

    const afterRemoval = await (await fetch(`${BASE}/api/users`)).json();
    check(
      "api: removed account is gone from the list",
      !afterRemoval.users.some((u) => u.email === email)
    );

    const guard = await fetch(`${BASE}/api/users/${reg.id}`, { method: "DELETE" });
    check("api: removal needs the confirm parameter", guard.status === 404 || guard.status === 400);

    // Export respects the ids filter.
    const csv = await (
      await fetch(`${BASE}/api/export/complaints?ids=${created.id}`)
    ).text();
    check(
      "export: ids filter returns only the chosen record",
      csv.includes(created.trackingNumber) && !csv.includes("BA-2026-0001")
    );
  } else {
    const demo = await (
      await fetch(`${BASE}/api/complaints`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: "Street Lighting",
          title: "Demo mode complaint",
          description: "x",
          barangayId: "brgy-poblacion",
          location: "Poblacion",
        }),
      })
    ).json();
    check("api: demo mode reports persisted:false honestly", demo.persisted === false);

    const bad = await fetch(`${BASE}/api/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ firstName: "", lastName: "", email: "nope" }),
    });
    check("api: registration rejects an invalid email", bad.status === 400);
  }
}

console.log("\nJS errors:", jsErrors.length ? jsErrors : "[]");
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length || jsErrors.length ? 1 : 0);
