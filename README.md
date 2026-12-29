# BaraAction

Community complaint handling for the Municipality of Lidlidda, Ilocos Sur.
The application has public, resident, barangay administrator, and municipal
administrator workspaces. Anyone can use a tracking number to view a limited
status/date and barangay summary; new complaints enable this public lookup by
default.

## Requirements and development

- Node.js 20.9 or later
- PostgreSQL (Neon-compatible connection)
- A high-entropy `SETUP_TOKEN` for initial setup and schema maintenance

```bash
npm ci
cp .env.example .env.local   # fill in DATABASE_URL and SETUP_TOKEN locally
npm run dev
```

Open http://localhost:3000. There are no default accounts or demonstration
passwords. With no database, public reference information may still render, but
account and complaint writes are unavailable. Never deploy the bundled municipal
branding without the appropriate authorization.

## First-time setup and upgrades

Configure `DATABASE_URL` and `SETUP_TOKEN`, then open `/setup` to create the
first administrator. Accounts use real passwords. Additional staff accounts are
created through invitations; residents may register themselves.

Schema upgrades are additive and run on first database use. `/api/health` reports
connection and schema status. To explicitly rerun the schema upgrade, send a
GET request to `/api/setup` with the setup token in the `X-Setup-Token` header,
not a URL parameter. Keep this token secret and do not expose it in logs.

The optional `ENABLE_DATABASE_RESET=1` enables the destructive **POST-only**
`/api/setup/reset` endpoint. Its JSON body requires the setup token, the literal
confirmation `reset`, and the new administrator's name, email, and password.
The reset drops all records, sessions, and audit history; it is not a backup or
migration tool. Leave the flag disabled except during a planned reset, and
verify a restorable backup before enabling it. Disable the flag immediately
afterwards. The endpoint has no GET reset path.

## Install on a phone

BaraAction remains an installable web app, not an app-store package or APK. On
an HTTPS deployment, use the browser's own Install or Add to Home Screen option.
On iPhone, use Safari's Share → Add to Home Screen. Browser support and prompts
vary; there is no dedicated in-app install guide or install button. After
installation the app still requires internet access. The service worker does
not cache complaint, account, or API responses; when navigation fails offline
it shows only a generic connection message. Sign out on shared devices. Test on
real iOS and Android hardware before rollout.

## Workflows and privacy

- Residents file online; staff can record a walk-in. The form has three steps.
- New online complaints are linked to the signed-in resident account, including
  anonymous filings. The account association is kept out of staff complaint data.
- Current complaints receive a random tracking number. Public lookup is
  unauthenticated and returns only the entered number, status/date entries,
  filing/update dates, and barangay. It does not return contact details,
  complaint descriptions, evidence, staff names, or internal notes. New
  complaints enable this limited lookup by default; older records retain their
  existing setting. Public lookups use POST and are not cached.
- The lookup accepts supported older sequential number formats. Older numbers
  are easier to guess than current random numbers; keep them private. If no
  result appears, contact the office rather than assuming no record exists.
  Linked residents can open their complaints without re-entering the tracking
  number; staff access follows municipal or assigned-barangay scope. Staff can
  link an unlinked complaint to a resident account or reissue a tracking number
  **only after verifying identity and authority through the office's approved
  process**. Staff attest the check and record its method; the system itself
  does not verify identity. Reissuing replaces the tracking number without
  changing the record's public-tracking setting and retains the original
  reference for staff searching. Existing account links cannot be silently
  reassigned.
- Signed-in owners and authorized staff can upload JPEG, PNG, and PDF evidence
  from the complaint detail page after filing. Files are stored in the database,
  limited to five files of 2 MB each per complaint, and downloaded only by
  authorized users. Legacy filename-only entries are marked unavailable. Files
  are **not virus-scanned**; recipients should use approved malware protection
  and open only files they trust. Deployments should set backup, retention,
  storage-capacity, and malware-scanning policies before relying on uploads.
- In-system notifications are addressed to individual accounts; legacy shared
  notifications without a recipient remain hidden. Selected filing and case
  events create notices for related accounts. Email, SMS, and browser push
  delivery, assignment alerts, and general system advisories are not implemented.
- Account recovery is an office workflow, not an email one. `/forgot-password`
  records a reset request on the account and notifies every active municipal
  administrator in-system; from Admin → User Management an administrator
  verifies the person and sets one **temporary password** (typed, or generated
  server-side and shown once). The holder signs in with it and must choose their
  own at `/set-password` before the account opens; setting it also signs out
  every device that was already signed in. The form answers identically whether
  or not the address is registered, and a repeat request for the same account
  inside 15 minutes adds nothing to the notification feed. The telephone link
  stays on the page for anyone who cannot use it.

## Schema artifact and deployment

`db/schema.sql` is the complete DDL — every table and every upgrade statement,
in the order the application runs them. It is generated from `lib/schema.ts` and
is safe to run twice:

```bash
npm run schema:export                       # regenerate after changing lib/schema.ts
psql "$DATABASE_URL" -f db/schema.sql       # apply to an empty database
```

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for the Vercel + Neon procedure,
the environment variables, and the post-deploy verification list. See
[docs/SPEC-COMPLIANCE.md](docs/SPEC-COMPLIANCE.md) for how the implementation
maps onto the thesis specification.

The system has no default accounts and no demonstration data: a fresh deployment
starts at zero records and the first administrator is created at `/setup`. Any
screenshot or figure in project documentation that shows filled registers is a
fictional demonstration dataset, and is labelled as such.

## Build and checks

```bash
npm run lint
npm run build
npm audit
```

Integration checks use an isolated local PGlite database, not production data. The route smoke also works against a running app without a database:

```bash
# With `npm run dev` (or `npm run start`) already serving on port 3000:
node e2e-harness/route-smoke.mjs http://localhost:3000

npm ci --prefix e2e-harness
DATABASE_URL=postgresql://test:test@localhost/test SETUP_TOKEN=harness-token npm run dev:pg
# In another terminal:
node e2e-harness/resident-ownership.mjs
node e2e-harness/complaint-flow.mjs
node e2e-harness/register-pagination.mjs  # use a fresh test server for role-scope checks
node e2e-harness/password-reset.mjs        # source checks for the account-recovery flow
# Optional browser smoke test; supply an installed Chromium executable:
CHROMIUM_PATH=/path/to/chromium node e2e-harness/mobile-pwa.mjs
```

The PGlite driver is enabled only by `dev:pg`. Start with
`BARA_PGLITE_LEGACY=1` to test an old schema upgrade. Keep test databases,
secrets, uploaded evidence, and generated artifacts out of Git.

## Operations and limitations

Configure tested database backups, restoration, access controls, retention, and
monitoring appropriate to sensitive government records. This repository does
not provision those services. Analytics are descriptive. Complaint detail and resident/register reads are scoped in the database. The
complaint register filters, sorts, and paginates on the server; some overview and
reporting pages still aggregate entire datasets in application memory.
