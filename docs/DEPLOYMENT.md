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

- **open `/setup`** after the first deploy — it creates the schema, seeds the
  twelve barangays, the ordinance reference list, and the complaint categories,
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
| Open the record from the directory | redirected to `/admin/complaints/verify` |
| Enter the tracking number there | record opens; audit trail gains a line |
| Sign in as a resident, file online | tracking number returned |
| Public `/track` with that number | status only — no names, no narrative |
| `/admin/hearings` | calendar renders; schedule one from a case |

## 5. Things this deployment does not do

Stated plainly because a government deployment should know its edges:

- **No virus scanning** on uploaded evidence. Files are size- and type-checked
  and stored in the database, and only authorised users can download them, but
  nothing inspects their contents.
- **No email delivery.** Notifications are in-system records addressed to an
  account. Password recovery is not implemented; the recovery page is a
  placeholder.
- **No automated backups.** Configure and test them at the Neon or provider
  level, and verify a restore before go-live.
- **No scheduled jobs.** Nothing expires or archives records on its own.
  Verification grants expire by timestamp on read; nothing else rotates.

## 6. Data protection notes (RA 10173)

- Passwords are scrypt-hashed; sessions store only a SHA-256 digest of the token.
- Personal information in a complaint is visible only to authorised staff of the
  owning barangay and to the resident who filed it, and only after the tracking
  number has been verified on that session.
- Evidence downloads are authorised per request and are not cacheable.
- The audit trail records who did what and when, including every verification
  attempt and failed attempt.
- Decide and document a retention period before go-live. The system does not
  delete records automatically, because deciding when a complaint may be
  destroyed is an office decision, not a software default.
