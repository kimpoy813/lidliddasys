/**
 * Server/client boundary check.
 *
 * Next.js throws at request time when a server component passes a function as
 * a prop to a client component. The failure only appears when that page is
 * rendered, so a build alone will not catch it. This scans for the pattern.
 *
 *   node e2e-harness/boundary.mjs
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("..", import.meta.url)).replace(/\/$/, "");
const files = [];
(function walk(d) {
  for (const e of readdirSync(d)) {
    const p = join(d, e);
    if (statSync(p).isDirectory()) { if (!/node_modules|\.next/.test(p)) walk(p); }
    else if (/\.tsx$/.test(p)) files.push(p);
  }
})(join(root, "app"));

// A component compiled as a server component cannot receive a function prop.
const fnProp = /\b(on[A-Z][A-Za-z]*|action|handle[A-Z][A-Za-z]*)=\{(async\s*)?\(?[^}]*=>|\b(on[A-Z][A-Za-z]*)=\{async\s/;

let problems = 0;
for (const f of files) {
  const src = readFileSync(f, "utf8");
  const isClient = /^\s*["']use client["']/.test(src);
  if (isClient) continue;
  const bad = src.split("\n")
    .map((line, i) => [line, i + 1])
    .filter(([line]) => fnProp.test(line) && !line.trim().startsWith("//") && !line.trim().startsWith("*"));
  if (bad.length) {
    problems += bad.length;
    console.log(`\n${f.replace(root + "/", "")}`);
    for (const [line, n] of bad) console.log(`  ${n}: ${line.trim()}`);
  }
}
console.log(problems === 0
  ? "\nNo function props passed from server components."
  : `\n${problems} suspicious function prop(s) above.`);
process.exit(problems ? 1 : 0);
