# Deployment

BaraAction runs on Vercel against Neon PostgreSQL. This is the whole procedure —
there is no build step beyond `next build`, no worker, and no queue.

## 1. Database

Create a Neon project (or any PostgreSQL 15+ database) and copy the **pooled**
connection string. It ends in `?sslmode=require`.

```
DATABASE_URL=postgresql://user:password@ep-xxx-pooler.region.aws.neon.tech/neondb?sslmode=require
```

The schema is created by the application, not by a migration tool. Either:

- **open `/setup`** after the first deploy — it creates the schema, reconciles the
  eleven current barangays, the ordinance reference list, and the complaint categories,
  then creates the first administrator; or
- **run the DDL by hand** before the first deploy:

  ```bash
  psql "$DATABASE_URL" -f db/schema.sql
  ```

  `db/schema.sql` is generated from `lib/schema.ts` by `npm run schema:export`,
  so it is the same DDL `createSchema()` executes. Running it twice is safe:
  every statement is `IF NOT EXISTS` or `ADD COLUMN IF NOT EXISTS`.

Upgrades are additive and run on first database use. `GET /api/health` reports
whether the connection works and whether any expected column is missing.

The current reference directory contains exactly eleven barangays. Setup and
first database use also reconcile an existing directory: missing current rows
are inserted and their supplied populations are applied. The seven IDs from
the former reference set are retained rather than deleted. Existing office
details and active flags are preserved for every row, including an explicit
administrator choice to reactivate a retired row. No complaint, account,
personnel, or ordinance foreign key is rewritten; historical records linked to
an omitted barangay remain stored for review.

## 2. Environment

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | yes | Pooled PostgreSQL connection string |
| `SETUP_TOKEN` | yes | Gates `/api/setup`; use at least 32 random characters |
| `DATABASE_URL_UNPOOLED` | no | Direct connection for long operations |
| `ENABLE_DATABASE_RESET` | no | `1` enables the destructive POST-only reset endpoint |

Generate the token with `openssl rand -base64 32`. Set it in Vercel → Settings →
Environment Variables for **Production and Preview**, then never reuse it across
deployments.

> **Both targets, not just Production.** The Neon integration can be connected to
> a single environment. When it is Production-only, preview deployments build in
> an environment with no `DATABASE_URL`/`SETUP_TOKEN` and fail before compiling,
> reporting `Resource provisioning failed` — an error that names provisioning and
> says nothing about the environment, which is why it reads as a Vercel fault
> rather than a missing variable.

> The setup token is a deployment secret, not a user credential. Anyone holding
> it can re-run the schema upgrade. Rotate it after initial setup if you want to
> close that path entirely — but note that `/api/setup` is then the only way to
> finish an interrupted upgrade, so keep it retrievable somewhere safe.

## 3. Deploy

```bash
npm ci
npm run build     # must pass; the type check runs as part of it
vercel deploy --prod
```

First boot: open `https://<deployment>/setup`, supply the setup token, and create
the first administrator. That account is `super_admin`; barangay administrators
are invited from **Admin → User Management**, and residents either register
themselves at `/register` or are invited by an administrator.

### When a deployment fails with "Resource provisioning failed"

This error means the build never started: `builds: []` and `duration: {}` in the
deployment record. Nothing in the commit can cause it, so do not go looking
there.

1. Check whether the production deployment of the same commit built and reached
   `READY`. If it did, the code is fine and the problem is environment-scoped.
2. Open the Vercel integration settings for the Neon store and confirm it is
   connected to **both Production and Preview**.
3. Confirm the variables exist: `DATABASE_URL`, `DATABASE_URL_UNPOOLED`,
   `PGHOST`, `PGDATABASE`, `SETUP_TOKEN`. Integration-supplied variables cannot be
   read back from the dashboard — they show as empty with a store reference — so
   check that they are *present*, not what they contain.
4. Environment variables are read at deploy time. A deployment created before
   the variables were added keeps its failing environment, so trigger a new one.

## 4. After deploy — verification

Run these in order against the live URL. Each should behave as stated.

| Step | Expected |
|---|---|
| `GET /api/health` | `ok: true`, no `missingColumns` |
| `/setup` | creates the admin (refuses if an admin already exists) |
| Sign in as that admin | lands on `/admin/municipal` |
| `/admin/complaints/new` | walk-in form, category list populated |
| File a walk-in complaint | returns `BA-XXXX-XXXX` |
| Open the record from the directory | it opens directly for municipal staff; barangay staff see only their assigned barangay; no code prompt |
| Sign in as a resident, file online | tracking number returned; the linked complaint opens from My Complaints without re-entering it |
| Public `/track` with that number, no sign-in | limited status/date and barangay summary; enabled by default for new complaints; no contact, description, evidence, or internal notes |
| `/admin/hearings` | calendar renders; schedule one from a case |
| `/forgot-password` with a registered address | the same acknowledgement as an unregistered one; a "Password reset requested" notice appears for the super administrator |
| Admin → User Management | the account is listed under "Password reset requests"; setting a temporary password returns it once, and the holder is held at `/set-password` until they choose their own |

## 5. Things this deployment does not do

Stated plainly because a government deployment should know its edges:

- **No virus scanning** on uploaded evidence. Files are size- and type-checked
  and stored in the database, and only authorised users can download them, but
  nothing inspects their contents.
- **No email, SMS, or browser push delivery.** Notifications are in-system
  records addressed to an account and must be checked in BaraAction. Password
  recovery is an office workflow rather than an email one: `/forgot-password`
  records a request and notifies the municipal administrators, who set one
  temporary password from Admin → User Management. The account stays closed
  until the holder replaces it at `/set-password`, and every open session is
  signed out when the temporary password is set. Keep the office telephone line
  staffed for anyone who cannot sign in at all.
- **No automated backups.** Configure and test them at the Neon or provider
  level, and verify a restore before go-live.
- **No scheduled jobs.** Nothing expires or archives complaint records on its own.
  Optional legacy tracking-number verification grants do not control case access.

## 6. Data protection notes (RA 10173)

- Passwords are scrypt-hashed; sessions store only a SHA-256 digest of the token.
- Full complaint details are available to the resident account linked to the
  complaint and to authorized staff within their role and barangay scope.
  Residents do not re-enter the tracking number to open an account-linked case.
  Public tracking is unauthenticated and returns only the entered number,
  barangay, status, dates, and available status/date entries; it does not return
  names, contact details, case descriptions, evidence, or internal notes. New
  complaints have limited public tracking enabled by default; older records keep
  their existing setting.
- Current tracking numbers are random. Supported legacy sequential numbers are
  still accepted for older acknowledgments and are easier to guess; see
  `docs/PRIVACY-REVIEW.md` for the municipal decision required.
- Evidence downloads are authorized per request and are not cacheable.
- The audit log records selected administrative actions. Optional legacy
  tracking-number verification attempts are stored separately in
  `complaint_verification_attempts`. Neither is a complete history of every
  action, and no retention period is configured here.
- Deleting an eligible complaint removes its case data and timeline from active
  records, writes a deletion audit entry, and leaves related notification rows
  without a complaint link. Deployment backup retention is separate.
- Set and document the applicable retention schedule for complaints, audit
  entries, verification attempts, and notifications with the Municipal Privacy
  Officer and Records Officer before go-live. The application does not
  automatically archive these records.
