# BaraAction

**Community Complaint Handling System for the Municipality of Lidlidda, Ilocos Sur**

BaraAction is a centralized, multi-barangay community complaint handling system for the Municipality of Lidlidda, Ilocos Sur, operating under the supervision of the DILG Municipal Office.

## Architecture

Three-role access model:

1. **DILG Municipal Office: Super Administrator.** Municipal oversight, analytics, reports, barangay and user management, audit trail.
2. **Barangay Administrator.** Complaint validation, walk-in recording, personnel assignment, action documentation, status updates.
3. **Resident.** Online complaint filing, tracking, evidence upload, status monitoring, resolution feedback.

## Modules

- Public institutional website (home, about, how to file, tracking, help, privacy)
- Authentication (sign in, registration, password recovery)
- Resident portal (my complaints, four-step filing, complaint detail, profile)
- Barangay administrator workspace (operational dashboard, complaint records, reports)
- DILG super administrator workspace (municipal overview, analytics, barangay monitoring, user management)
- Ordinance directory (municipal and barangay ordinances, the barangay each one covers, and the penalty per offense)
- Complaint management (filterable records, case detail, documented actions, vertical timeline)
- Personnel assignment and action documentation
- Notifications and audit trail
- Descriptive analytics with accessible tabular alternatives
- A4 printable complaint acknowledgments and municipal reports

## Design system

- Institutional palette derived from the supplied Lidlidda municipal seal
- Public Sans typography with tabular numerals for data
- CSS custom property design tokens mapped to Tailwind CSS v4
- WCAG 2.2 AA oriented: visible focus, semantic status labels, reduced-motion support
- Restrained borders, 4 to 8px radii, no gradients, no decorative illustrations

## Technology

- Next.js 15 (App Router) + React 19
- TypeScript
- Tailwind CSS v4
- Recharts (descriptive charts only)
- Lucide icons

## Development

```bash
npm install
npm run dev
```

Open http://localhost:3000.

### Demonstration accounts

Any password is accepted in the demonstration build.

| Role | Email |
| --- | --- |
| Super Administrator | admin@lidlidda.gov.ph |
| Barangay Administrator | poblacion@lidlidda.gov.ph |
| Resident | juan.delacruz@example.com |

## Production build

```bash
npm run build
npm start
```

## Branding

The municipal seal is stored at `public/images/lidlidda-seal.webp` and used without alteration. Municipal branding should only be deployed to production after the necessary authorization has been obtained.

## Notes

This demonstration uses the repository layer with a bundled reference dataset when no database is configured. All records are visibly labeled as thesis sample data. All analytics are descriptive and derived from the recorded complaint data; no predictive or automated assessments are produced.

## Database (Neon PostgreSQL)

The application uses Neon PostgreSQL through the `@neondatabase/serverless`
driver. Connection is configured with the `DATABASE_URL` environment
variable (with `POSTGRES_URL` and `DATABASE_URL_UNPOOLED` as fallbacks).

When no database is configured, the app serves the bundled reference dataset
so the interface remains fully demonstrable. When `DATABASE_URL` is present,
the repository layer reads live records from Neon.

### Environment variables

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Neon pooled connection string |
| `DATABASE_URL_UNPOOLED` | Optional direct connection for long operations |
| `SETUP_TOKEN` | Token required by the setup endpoint |

### Initialize the schema and seed data

After deploying with `DATABASE_URL` configured, call the setup endpoint once:

```
GET /api/setup?token=YOUR_SETUP_TOKEN
```

Use `&reset=1` to drop and recreate all tables. The seed is idempotent: it
only inserts when the tables are empty.

### Emptying a working deployment

`POST /api/setup/reset` (or `GET` with query parameters, for use from a
browser) drops every record table, re-seeds only the reference barangay list,
and creates a single Super Administrator. It is gated by `SETUP_TOKEN` and
requires `confirm=reset`.

```
GET /api/setup/reset?token=YOUR_SETUP_TOKEN&confirm=reset
```

The `GET` form generates the password and returns it once with
`Cache-Control: no-store`; copy it at that moment, sign in at `/sign-in`, and
change it from Admin → Security. `POST` accepts `name`, `email` and `password`
if you would rather choose them yourself. `e2e-harness/reset.mjs` verifies the
wipe and the new account against PGlite.

This is destructive by design: it also drops `audit_trail`. Do not run it on a
deployment whose records are still needed.

Health check:

```
GET /api/health
```

### Upgrading an existing deployment

`CREATE TABLE IF NOT EXISTS` never alters a table that already exists, so every
column added after a table's first release is also listed in the additive
migrations in `lib/schema.ts`. They run on boot, so a deployment created by an
earlier build upgrades itself the first time it connects.

`GET /api/health` reports the result. `"status": "ok"` means the schema is
current. `"status": "schema_outdated"` means the database is reachable but
missing fields this build writes — complaints cannot be recorded in that state,
and health lists exactly which columns are missing. Re-running the setup
endpoint applies them:

`"status": "schema_upgrade_failed"` is the other case, and retrying does not fix
it: the upgrade ran and the database rejected one statement (a role without the
privilege, a lock, an unsupported type). Health then adds `failedStatement` and
`upgradeError`, and setup reports the same pair, so the person reading it can see
what to change instead of re-running the upgrade forever.

```
GET /api/setup?token=YOUR_SETUP_TOKEN
```

The same check is what makes an interrupted or partial upgrade visible instead
of silent: a write that names a missing column fails, and the failure is
reported as a deployment problem rather than as a complaint that could not be
saved.

### Verifying the complaint flow locally

The complaint flow — sign in, record a walk-in, open the detail page and the
printable acknowledgment — can be exercised without a hosted database, against
a local PostgreSQL engine (PGlite):

```
npm run dev:pg          # real routes, local PostgreSQL stand-in
node e2e-harness/complaint-flow.mjs
```

`BARA_PGLITE_LEGACY=1` starts from the schema of an earlier release, which is
how the upgrade path is tested. `BARA_PGLITE_FAIL_MIGRATION=1` simulates a
migration statement the database rejects, whose diagnostics are checked by:

```
node e2e-harness/schema-upgrade.mjs
```

Neither the scripts nor the driver are part of a normal build or deployment; see
`e2e-harness/pglite-driver.cjs`.

### Schema

`barangays`, `personnel`, `users`, `complaints`, `attachments`,
`actions_taken`, `timeline_entries`, `notifications`, `audit_trail`,
`ordinances`.

### Ordinances

`/ordinances` is a public directory of the municipal and barangay ordinances
residents are held to. For each one it shows the barangay it covers, the
penalty for the first, second, and third offense (fine, imprisonment, community
service), how it is enforced, and the legal basis. The page filters by barangay,
so a resident sees their own barangay's ordinances followed by the municipal
ones that apply everywhere.

The municipal office records, amends, repeals, and restores ordinances from
**Admin → Ordinances**. Barangay administrators read the directory but cannot
edit it.

The rules the form enforces come from the Local Government Code and are
checked again in `lib/ordinance-validation.ts`:

| Enacting body | Fine cap | Imprisonment cap | Basis |
| --- | --- | --- | --- |
| Sangguniang Barangay | ₱1,000 | 30 days | RA 7160 §391(a)(14) |
| Sangguniang Bayan | ₱2,500 | 180 days | RA 7160 §447(a)(1)(iii) |

A municipal ordinance applies to every barangay and cannot be attached to one;
a barangay ordinance must name its barangay. Repealed ordinances are kept and
marked, so a violation that happened earlier can still be checked against the
penalty that applied at the time.

The reference ordinances shipped with the seed follow the pattern Philippine
municipalities use but are **not certified texts**. The directory labels them as
reference copies; the certified number and penalty come from the Office of the
Sangguniang Bayan, and the admin screen is where those values are entered.

Complaint submissions through the resident and walk-in forms are persisted to
Neon through `POST /api/complaints`, which also writes the initial timeline
entry and audit record.

### User accounts and barangay assignment

**Admin → Users** creates resident, barangay administrator, and super
administrator accounts. Each barangay administrator is tied to the one barangay
they manage: the form requires the assignment, and `POST /api/users` and
`PATCH /api/users/[id]` enforce the same rule so a direct call cannot skip it.
A barangay has one administrator at a time, and only the municipal office may
change a barangay assignment. Super administrators are municipality-wide and
carry no barangay.

New staff accounts receive a one-time invitation link (valid 72 hours, shown
once, copyable from the page) rather than a password chosen by whoever created
them; the account holder sets their own password.

`e2e-harness/user-accounts.mjs` guards these rules together with the dialog
focus behaviour described in `components/ui/dialog.tsx`.

## Deployment (Vercel)

The project is imported into Vercel and connected to the GitHub repository.
Pushes to `main` deploy to production.

## Design direction and quality gate

The interface follows `DESIGN.md`: civic documentary language for a
Philippine municipal records office, with ENERGY 1, RHYTHM 2, and MOTION 1.
The anti-slop rulebook (`miqdadbadjuber/anti-slop`) is used as a design filter
rather than a visual style. The audit and Delivery Gate report are in
`anti-slop/`:

- `audit-001-2026-12-02.md` lists findings and fixes.
- `audit-001-2026-12-02-delivery.md` records the PASS/FAIL Delivery Gate
  evidence, including build, lint, TypeScript, route, API, and accessibility
  checks.
