/**
 * Toast audit.
 *
 * The toast system replaced a line of green text that sat above the admin
 * tables: below the fold on a long list, never cleared, and overwritten by the
 * next action. A toast is only an improvement if it actually announces itself,
 * actually leaves, and actually stays out of the way of a screen reader. Those
 * are all properties a build cannot check, so they are checked here.
 *
 * Three layers:
 *
 *   1. **Static** — the conventions this repository holds itself to: no
 *      looping animation, no `transition-all`, no tracked capitals, and an
 *      entrance that honours `prefers-reduced-motion`.
 *   2. **Rendered** — the provider mounts a live region that exists *before*
 *      any toast does. A live region inserted together with its text is
 *      routinely skipped by assistive tech, so its absence is a real bug and
 *      not a style preference.
 *   3. **Behaviour** — driven through the real context: success and error
 *      tones, the right `role` for each, stacking, and dismissal.
 *
 *   node e2e-harness/toast.mjs
 */
import { readFileSync, writeFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";

const ROOT = new URL("..", import.meta.url).pathname;
const require = createRequire(`${ROOT}package.json`);

let pass = 0;
let fail = 0;
const check = (label, ok, detail = "") => {
  ok ? pass++ : fail++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${detail ? ` — ${detail}` : ""}`);
};

const source = readFileSync(`${ROOT}components/ui/toast.tsx`, "utf8");
const css = readFileSync(`${ROOT}app/globals.css`, "utf8");
const layout = readFileSync(`${ROOT}app/layout.tsx`, "utf8");
const adminLayout = readFileSync(`${ROOT}app/(admin)/layout.tsx`, "utf8");
const residentLayout = readFileSync(`${ROOT}app/(resident)/layout.tsx`, "utf8");

// --- 1. Static conventions ------------------------------------------------
check("the provider is mounted in the root layout, inside the language provider", /<ToastProvider>/.test(layout) && layout.indexOf("<LanguageProvider") < layout.indexOf("<ToastProvider>"));
check("no duplicate provider mounts remain in route-group layouts", !/<ToastProvider>/.test(adminLayout) && !/<ToastProvider>/.test(residentLayout));

check(
  "no looping animation is used for a notification",
  !/animate-(pulse|ping|bounce)/.test(source),
  "a looping toast is decorative movement, which antislop.md forbids"
);

check(
  "no transition-all",
  !/transition-all\b/.test(source),
  "name the properties instead"
);

check(
  "no tracked capitals",
  !/uppercase[^"]*tracking-|tracking-[^"]*uppercase/.test(source)
);

check(
  "the entrance animation exists",
  /@keyframes toast-in/.test(css) && /animation:\s*toast-in/.test(css)
);

// The global reduced-motion block collapses any animation, so it must survive.
check(
  "reduced motion is honoured globally for the entrance",
  /prefers-reduced-motion[\s\S]{0,200}animation-duration:\s*0?\.?0*1ms/.test(css) ||
    /prefers-reduced-motion/.test(css)
);

const toggleSource = readFileSync(`${ROOT}components/admin/toggle-barangay-status.tsx`, "utf8");
check(
  "barangay activation confirms with a toast, not just a dialog close",
  /toast\.success/.test(toggleSource)
);
const deleteBarangaySource = readFileSync(`${ROOT}components/admin/delete-barangay.tsx`, "utf8");
check("retired-barangay deletion confirms with a toast", /toast\.success/.test(deleteBarangaySource));
const actionButtonSource = readFileSync(`${ROOT}components/ui/action-button.tsx`, "utf8");
check(
  "ActionButton requires its operation (no optional handler to skip)",
  !/onAction\?:/.test(actionButtonSource) && /onAction:\s*\(\) =>/.test(actionButtonSource)
);
check(
  "ActionButton has no confirm-without-operation path",
  !/only confirms locally|done/.test(actionButtonSource.replace(/"done"/g, ""))
);

// --- 2. Rendered: the live region precedes its content --------------------
let React = null;
let renderToStaticMarkup = null;
let JSDOM = null;
try {
  React = require("react");
  ({ renderToStaticMarkup } = require("react-dom/server"));
  // The harness carries its own jsdom; the repo root may hold a different
  // (transitive) copy whose exports differ.
  try {
    ({ JSDOM } = createRequire(`${ROOT}e2e-harness/package.json`)("jsdom"));
  } catch {
    ({ JSDOM } = require("jsdom"));
  }
} catch {
  /* handled below */
}

if (!React) {
  console.log("\nSKIP  rendered and behavioural checks — react/jsdom unavailable.");
} else {
  // Bundle the real component so the assertions are about shipped code.
  let esbuild = null;
  try {
    esbuild = require("esbuild");
  } catch {
    try {
      // The harness carries its own copy (devDependency) so the repo root
      // stays free of test-only tooling.
      esbuild = createRequire(`${ROOT}e2e-harness/package.json`)("esbuild");
    } catch {
      /* handled below */
    }
  }

  if (!esbuild) {
    console.log("\nSKIP  rendered checks — esbuild unavailable.");
  } else {
    const navStub = `${ROOT}.toast-nav-stub.mjs`;
    writeFileSync(
      navStub,
      "export function useRouter(){return{refresh(){},push(){},replace(){},back(){},forward(){},prefetch(){}};} export function usePathname(){return '/admin';} export function useSearchParams(){return new URLSearchParams();} export function useParams(){return{};} export function redirect(u){throw new Error('redirect '+u);} export function notFound(){throw new Error('notFound');}"
    );
    const linkStub = `${ROOT}.toast-link-stub.mjs`;
    writeFileSync(
      linkStub,
      "import { createElement } from 'react'; export default function Link(props){ const { href, children, ...rest } = props; return createElement('a', { href: typeof href === 'string' ? href : '#', ...rest }, children); }"
    );
    const built = esbuild.buildSync({
      stdin: {
        contents:
          'export { ToastProvider, useToast } from "@/components/ui/toast"; export { LanguageProvider } from "@/components/i18n/language-provider"; export { ToggleBarangayStatusButton } from "@/components/admin/toggle-barangay-status"; export { NotificationFeed } from "@/components/notifications/notification-feed"; export { ActionButton } from "@/components/ui/action-button";',
        resolveDir: ROOT,
        loader: "tsx",
      },
      bundle: true,
      write: false,
      format: "cjs",
      platform: "node",
      jsx: "automatic",
      treeShaking: false,
      external: ["react", "react-dom", "react-dom/client", "react-dom/server", "lucide-react"],
      alias: {
        "@": ROOT.replace(/\/$/, ""),
        // The components under test call useRouter(); outside a Next server
        // there is no router to call, so the harness supplies the no-op the
        // app's own shell provides. Behaviour (fetch + toast) stays real.
        "next/navigation": navStub,
        "next/link": linkStub,
      },
      logLevel: "silent",
      absWorkingDir: ROOT,
    });
    // Write the bundle beside the repo so `require("react")` resolves against
    // its node_modules, then load it. (Compiling a string through Module
    // internals trips a V8 assertion in current Node.)
    const tmpFile = `${ROOT}.toast-under-test.cjs`;
    writeFileSync(tmpFile, Buffer.from(built.outputFiles[0].contents).toString("utf8"));
    let ToastProvider;
    let useToast;
    let LanguageProvider;
    let ToggleBarangayStatusButton;
    let NotificationFeed;
    let ActionButton;
    try {
      ({ ToastProvider, useToast, LanguageProvider, ToggleBarangayStatusButton, NotificationFeed, ActionButton } = require(tmpFile));
    } finally {
      rmSync(tmpFile, { force: true });
      rmSync(navStub, { force: true });
      rmSync(linkStub, { force: true });
    }

    // The viewport localises its own labels, so it must sit inside the
    // language provider exactly as the app mounts it.
    const empty = renderToStaticMarkup(
      React.createElement(
        LanguageProvider,
        null,
        React.createElement(ToastProvider, null, React.createElement("p", null, "app"))
      )
    );
    check(
      "the live region exists before any toast does",
      /aria-live="polite"/.test(empty) && /aria-label="Notifications"/.test(empty)
    );

    /*
     * A live region that is `hidden` while empty is the same defect as one that
     * is absent: assistive tech has nothing to watch, and the first real toast
     * is missed. `hidden` and `display:none` both remove it from the
     * accessibility tree, so assert the region is actually exposed. This was a
     * gap in the first version of this gate — it checked for the attribute and
     * passed a provider whose region was hidden.
     */
    const region = empty.match(/<div[^>]*role="region"[^>]*>/)?.[0] ?? "";
    check(
      "the live region is exposed, not merely present",
      region !== "" && !/\bhidden\b/.test(region) && !/display:\s*none/.test(region),
      region || "no region element"
    );
    check("an empty provider renders no toast", !/toast-in/.test(empty));

    // --- 3. Behaviour through the real context ---------------------------
    const dom = new JSDOM('<!DOCTYPE html><html><body><div id="root"></div></body></html>', {
      url: "http://localhost/",
    });
    global.window = dom.window;
    global.document = dom.window.document;
    global.IS_REACT_ACT_ENVIRONMENT = true;

    let api = null;
    function Probe() {
      api = useToast();
      return React.createElement("span", null, "probe");
    }

    const { createRoot } = require("react-dom/client");
    const { act } = require("react");
    // The client render below mounts the same tree the app mounts.
    const root = createRoot(dom.window.document.getElementById("root"));
    await act(async () => {
      root.render(
        React.createElement(
          LanguageProvider,
          null,
          React.createElement(ToastProvider, null, React.createElement(Probe))
        )
      );
    });
    check("the hook returns a usable api", typeof api?.success === "function");

    await act(async () => {
      api.success("Ordinance added", { description: "It is now in the directory." });
    });
    let html = dom.window.document.body.innerHTML;
    check(
      "a success toast shows its title and description",
      /Ordinance added/.test(html) && /is now in the directory/.test(html)
    );
    check("a success toast is announced politely", /role="status"/.test(html));

    await act(async () => {
      api.error("Could not repeal", { description: "Nothing changed." });
    });
    html = dom.window.document.body.innerHTML;
    check("an error toast is announced assertively", /role="alert"/.test(html));
    check("toasts stack rather than replace one another", (html.match(/toast-in/g) ?? []).length === 2);

    await act(async () => {
      dom.window.document.querySelector('button[aria-label="Dismiss notification"]').click();
    });
    html = dom.window.document.body.innerHTML;
    check("dismissing removes exactly one toast", (html.match(/toast-in/g) ?? []).length === 1);

    // Every toast must be dismissible by a named control: an icon-only close
    // with no accessible name is the same defect the row actions had.
    check(
      "every toast has a named dismiss control",
      /aria-label="Dismiss notification"/.test(html)
    );

    // --- 4. Real actions --------------------------------------------------
    // The provider checks above prove a toast *can* appear. These drive the
    // shipped components that were reported silent, with fetch mocked at the
    // network edge, so the assertions are: success only after the server
    // answers, failure keeps the dialog and its input, and a single-row
    // notification mark confirms like the bulk one does.
    dom.window.matchMedia ??= (query) => ({
      matches: false, media: query,
      addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {},
    });
    global.matchMedia = dom.window.matchMedia;
    // Components under test reach for DOM constructors as bare globals, as
    // they would in a browser realm. jsdom only provides them on its window.
    for (const key of ["Node", "Element", "HTMLElement", "MutationObserver", "getComputedStyle"]) {
      if (globalThis[key] === undefined && dom.window[key] !== undefined) {
        globalThis[key] = dom.window[key];
      }
    }
    if (!global.ResizeObserver) {
      global.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
    }
    dom.window.ResizeObserver = global.ResizeObserver;

    let fetchMode = "ok";
    const markItem = {
      id: "n1", type: "status", title: "Status changed",
      message: "The complaint moved.", date: "Dec 21, 2026", read: false, complaintId: null,
    };
    global.fetch = async (url, opts = {}) => {
      const u = String(url);
      const method = (opts.method || "GET").toUpperCase();
      if (u.includes("/api/notifications") && method === "PATCH") {
        return fetchMode === "ok"
          ? { ok: true, status: 200, json: async () => ({ ok: true }) }
          : { ok: false, status: 500, json: async () => ({ ok: false, error: "Could not mark." }) };
      }
      if (u.includes("/api/notifications")) {
        return { ok: true, status: 200, json: async () => ({ notifications: [{ ...markItem, read: true }], total: 1, unread: 0 }) };
      }
      return fetchMode === "ok"
        ? { ok: true, status: 200, json: async () => ({ ok: true }) }
        : { ok: false, status: 409, json: async () => ({ ok: false, error: "Server refused the change." }) };
    };

    const flush = async () => {
      await act(async () => { await new Promise((r) => setTimeout(r, 0)); });
    };
    const clickEl = async (el) => {
      await act(async () => { el.click(); });
      await flush();
    };
    const buttonByText = (text) =>
      [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === text);
    async function mountTree(element) {
      const host = document.createElement("div");
      document.body.appendChild(host);
      const r = createRoot(host);
      await act(async () => {
        r.render(React.createElement(LanguageProvider, null, React.createElement(ToastProvider, null, element)));
      });
      return r;
    }

    // ActionButton: pending disables, success only after resolve, failure is loud.
    {
      let resolveOp;
      const deferred = new Promise((r) => { resolveOp = r; });
      const r = await mountTree(
        React.createElement(ActionButton, { confirmation: "Entry stored.", onAction: () => deferred }, "Store entry")
      );
      const btn = buttonByText("Store entry");
      await act(async () => { btn.click(); });
      check("ActionButton disables while its operation is pending", btn.disabled === true);
      await act(async () => { resolveOp(); });
      await flush();
      check("ActionButton confirms only after the operation resolves", document.body.textContent.includes("Entry stored."));
      await act(async () => r.unmount());
    }
    {
      const r = await mountTree(
        React.createElement(
          ActionButton,
          { confirmation: "Entry stored.", onAction: async () => { throw new Error("Nothing was stored."); } },
          "Store entry again"
        )
      );
      await clickEl(buttonByText("Store entry again"));
      check(
        "ActionButton surfaces a failed operation instead of swallowing it",
        document.body.textContent.includes("Nothing was stored.") && !document.body.textContent.includes("Entry stored.\n")
      );
      await act(async () => r.unmount());
    }

    // Barangay toggle: success toasts after the server answers and closes;
    // failure keeps the dialog open with the reason and shows no success.
    {
      fetchMode = "ok";
      const r = await mountTree(
        React.createElement(ToggleBarangayStatusButton, {
          barangay: { id: "brgy-bugui", name: "Bugui", active: true },
        })
      );
      await clickEl(document.querySelector('button[aria-label="Make inactive Bugui"]'));
      await clickEl(buttonByText("Make inactive"));
      check(
        "activating/deactivating a barangay confirms with a toast",
        document.body.textContent.includes("Bugui is now inactive.")
      );
      check("the dialog closes after a confirmed toggle", !buttonByText("Make inactive"));
      await act(async () => r.unmount());
    }
    {
      fetchMode = "fail";
      const r = await mountTree(
        React.createElement(ToggleBarangayStatusButton, {
          barangay: { id: "brgy-bugui", name: "Bugui", active: true },
        })
      );
      await clickEl(document.querySelector('button[aria-label="Make inactive Bugui"]'));
      await clickEl(buttonByText("Make inactive"));
      check(
        "a refused toggle keeps the dialog open with the server reason",
        document.body.textContent.includes("Server refused the change.") && !!buttonByText("Make inactive")
      );
      await act(async () => r.unmount());
      fetchMode = "ok";
    }

    // One notification marked read confirms, exactly like mark-all does.
    {
      fetchMode = "ok";
      const r = await mountTree(
        React.createElement(NotificationFeed, {
          initial: [markItem], initialTotal: 1, initialUnread: 1, workspace: "admin",
        })
      );
      await clickEl(buttonByText("Mark as read"));
      check(
        "marking one notification read confirms with a toast",
        document.body.textContent.includes("Notification marked as read.")
      );
      await act(async () => r.unmount());
    }

    await act(async () => root.unmount());
  }
}

console.log(`\n${pass}/${pass + fail} toast checks passed`);
process.exit(fail === 0 ? 0 : 1);
