/**
 * Verify the public response or anonymous sign-in guard for every route in
 * docs/routes.json. This exercises routing only; it is not a role-permission or
 * visual browser test.
 *
 *   node e2e-harness/route-smoke.mjs [baseUrl]
 */
import { readFileSync } from "node:fs";

const ROOT = new URL("..", import.meta.url).pathname;
const base = process.argv[2] ?? "http://localhost:3000";
const inventory = JSON.parse(readFileSync(`${ROOT}docs/routes.json`, "utf8"));
const routes = inventory.routes ?? [];
const publicAccess = new Set(["public", "token"]);

let failures = 0;
if (routes.length !== 38) {
  failures += 1;
  console.log(`FAIL route inventory expected 38 entries; found ${routes.length}`);
}

for (const route of routes) {
  const path = route.path
    .replaceAll("[token]", "route-smoke-check")
    .replaceAll("[id]", "route-smoke-check");
  const url = route.path === "/print/complaint"
    ? `${path}?id=route-smoke-check`
    : path;
  const isPublic = publicAccess.has(route.access);

  try {
    const response = await fetch(new URL(url, base), {
      redirect: "manual",
      signal: AbortSignal.timeout(15_000),
    });
    const location = response.headers.get("location") ?? "";
    const guarded = response.status >= 300 && response.status < 400 && location.includes("/sign-in");
    const ok = isPublic ? response.status === 200 : guarded;
    if (!ok) failures += 1;
    console.log(
      `${ok ? "PASS" : "FAIL"} ${String(response.status).padEnd(3)} ${path.padEnd(42)} ` +
        `${isPublic ? "public route renders" : "anonymous request redirects to sign-in"}` +
        (location ? ` → ${location}` : "")
    );
  } catch (error) {
    failures += 1;
    console.log(`FAIL --- ${path} ${error instanceof Error ? error.message : String(error)}`);
  }
}

for (const path of ["/help", "/install"]) {
  try {
    const response = await fetch(new URL(path, base), {
      redirect: "manual",
      signal: AbortSignal.timeout(15_000),
    });
    const ok = response.status === 404;
    if (!ok) failures += 1;
    console.log(`${ok ? "PASS" : "FAIL"} ${response.status} ${path} remains removed`);
  } catch (error) {
    failures += 1;
    console.log(`FAIL --- ${path} ${error instanceof Error ? error.message : String(error)}`);
  }
}

const total = routes.length + 2;
console.log(`\n${total - failures}/${total} route smoke checks passed`);
process.exit(failures ? 1 : 0);
