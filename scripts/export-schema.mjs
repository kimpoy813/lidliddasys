/**
 * Writes the full DDL — every CREATE TABLE and every upgrade statement — to
 * db/schema.sql, straight from the array the application actually runs.
 *
 * Why generate it instead of maintaining a second copy by hand: the thesis asks
 * for a schema artefact a reviewer can open without starting Node, and a
 * hand-kept duplicate drifts the first time someone adds a column. This parses
 * `lib/schema.ts` textually — no TypeScript runtime needed — and refuses to
 * write anything if the shape of the file is not what it expects, so a silent
 * half-export cannot happen.
 *
 *   node scripts/export-schema.mjs      # or: npm run schema:export
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const source = readFileSync("lib/schema.ts", "utf8");

/**
 * Pulls the string literals out of a top-level `const name ... = [ ... ];`
 * block. Template literals here are plain SQL with no `${}` interpolation, which
 * is why a textual extraction is safe for this file specifically.
 */
function extractArray(name) {
  const start = source.indexOf(`export const ${name}`);
  const fallback = source.indexOf(`const ${name}`);
  const from = start >= 0 ? start : fallback;
  if (from < 0) throw new Error(`Could not find the ${name} array in lib/schema.ts`);

  // Search for "= [", not the first "[" — the type annotation `string[]` is
  // itself a bracket pair and would otherwise match and close immediately.
  const equals = source.indexOf("= [", from);
  if (equals < 0) throw new Error(`Could not find the opening bracket of ${name}`);
  const open = equals + 2;

  // Walk to the matching bracket, ignoring brackets inside string literals.
  let depth = 0;
  let inString = null;
  let i = open;
  for (; i < source.length; i++) {
    const ch = source[i];
    if (inString) {
      if (ch === "\\") i += 1;
      else if (ch === inString) inString = null;
      continue;
    }
    // Line comments are skipped whole: a comment may mention brackets, and
    // including them would break the depth count for no benefit.
    if (ch === "/" && source[i + 1] === "/") {
      const newline = source.indexOf("\n", i);
      i = newline < 0 ? source.length : newline;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") {
      inString = ch;
      continue;
    }
    if (ch === "[") depth += 1;
    if (ch === "]") {
      depth -= 1;
      if (depth === 0) break;
    }
  }
  if (depth !== 0) throw new Error(`Unbalanced brackets reading ${name}`);

  // Strip comments from the block before reading it. A comment in this file
  // names tables in backticks for the reader's benefit ("`complaint_categories`
  // is not a foreign key target"); without this, those words are extracted as
  // if they were SQL, and the export gains a stray `complaint_categories;` line
  // that makes psql fail on the first statement.
  const raw = source.slice(open + 1, i);
  const block = raw
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^[ \t]*\/\/.*$/gm, "");

  const statements = [];
  for (const match of block.matchAll(/`([^`]*)`/g)) {
    const statement = match[1].trim();
    if (statement) statements.push(statement);
  }
  if (!statements.length) throw new Error(`No statements extracted from ${name}`);
  return statements;
}

const schemaStatements = extractArray("schemaStatements");
const migrations = extractArray("migrations");

// A sanity floor: if a refactor broke the extraction, an export with two
// statements would be worse than no export at all.
const tableCount = schemaStatements.filter((s) => /CREATE TABLE/i.test(s)).length;
if (tableCount < 10) {
  throw new Error(`Only found ${tableCount} CREATE TABLE statements — refusing to write a partial schema.`);
}
if (migrations.length < 20) {
  throw new Error(`Only found ${migrations.length} upgrade statements — refusing to write a partial schema.`);
}

const header = `-- BaraAction — database schema
-- Municipality of Lidlidda, Ilocos Sur
--
-- GENERATED FILE. Do not edit by hand: it is produced from lib/schema.ts by
-- \`npm run schema:export\`, which reads the same array \`createSchema()\`
-- executes at runtime. Editing this file changes nothing the application does.
--
-- Two sections, in the order the application runs them:
--   1. CREATE statements — safe on an empty database, all IF NOT EXISTS.
--   2. Upgrade statements — additive, idempotent, and safe to re-run.
--
-- Run against an empty database:  psql "$DATABASE_URL" -f db/schema.sql
-- Or simply open /setup in the running application, which runs both.
`;

const body = [
  header,
  "-- ===========================================================================\n-- 1. Tables and indexes\n-- ===========================================================================\n",
  schemaStatements.map((statement) => `${statement};`).join("\n\n"),
  "\n\n-- ===========================================================================\n-- 2. Additive upgrades (idempotent)\n-- ===========================================================================\n",
  migrations.map((statement) => `${statement};`).join("\n\n"),
  "\n",
].join("\n");

mkdirSync("db", { recursive: true });
writeFileSync("db/schema.sql", body, "utf8");
console.log(`db/schema.sql written — ${tableCount} tables, ${migrations.length} upgrade statements.`);
