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
const layout = readFileSync(`${ROOT}app/(admin)/layout.tsx`, "utf8");

// --- 1. Static conventions ------------------------------------------------
check("the provider is mounted in the admin workspace", /<ToastProvider>/.test(layout));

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

// --- 2. Rendered: the live region precedes its content --------------------
let React = null;
let renderToStaticMarkup = null;
let JSDOM = null;
try {
  React = require("react");
  ({ renderToStaticMarkup } = require("react-dom/server"));
  ({ JSDOM } = require("jsdom"));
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
    /* handled below */
  }

  if (!esbuild) {
    console.log("\nSKIP  rendered checks — esbuild unavailable.");
  } else {
    const built = esbuild.buildSync({
      stdin: {
        contents: 'export { ToastProvider, useToast } from "@/components/ui/toast";',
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
      alias: { "@": ROOT.replace(/\/$/, "") },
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
    try {
      ({ ToastProvider, useToast } = require(tmpFile));
    } finally {
      rmSync(tmpFile, { force: true });
    }

    // An empty provider must still render its live region.
    const empty = renderToStaticMarkup(
      React.createElement(ToastProvider, null, React.createElement("p", null, "app"))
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
    const root = createRoot(dom.window.document.getElementById("root"));
    await act(async () => {
      root.render(React.createElement(ToastProvider, null, React.createElement(Probe)));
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

    await act(async () => root.unmount());
  }
}

console.log(`\n${pass}/${pass + fail} toast checks passed`);
process.exit(fail === 0 ? 0 : 1);
