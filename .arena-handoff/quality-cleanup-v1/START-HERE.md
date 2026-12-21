# Quality Cleanup v1 — Start Here

**Date:** 2026-12-21
**Branch:** `arena/04a9987b-lidliddasys` (branched from `9902ad1` on `main`)
**Scope of the work:** accuracy, reliability, and interaction cleanup across the
whole system — public site, resident portal, barangay/municipal admin, APIs,
database behaviour, notifications, reports, KP/IDR, printing, and mobile.
Identity, design direction, architecture, and legitimate business rules were
preserved. This was a defect-fix pass, not a redesign and not a report-only
audit.

## Read in this order

1. **CURRENT-AUDIT.md** — what the system actually looks like now: routes,
   APIs, roles, workflows, and which earlier findings were already resolved,
   which were still present, and which were historical.
2. **ISSUES-AND-FIXES.md** — every defect confirmed this pass, what was wrong,
   and the fix that shipped on this branch.
3. **TEST-RESULTS.md** — exact harness results, including what could not be run
   in the working environment and why. Nothing skipped is claimed as passed.
4. **REMAINING-ITEMS.md** — what still needs a human, a browser, or a municipal
   reviewer. Read this before merging.

## How to verify this branch yourself

```bash
npm ci
npm ci --prefix e2e-harness
npm run lint
npx tsc --noEmit
npm run build
```

Then the harnesses (see TEST-RESULTS.md for the pre-build steps some of them
need, and CI in `.github/workflows/ci.yml` for a runnable copy of this list):

```bash
node e2e-harness/toast.mjs          # now renders the real provider + actions
node e2e-harness/manila-date.mjs    # new: Asia/Manila calendar boundaries
node e2e-harness/api-validation.mjs # new: malformed-payload refusals (live)
```

Live harnesses need `DATABASE_URL=postgresql://test:test@localhost/test
SETUP_TOKEN=harness-token npm run dev:pg` running. **Do not point any of this
at production data.** The PGlite dev database is disposable and in-memory;
several harnesses assert destructive-operation behaviour against it.

## Ground rules that were kept

- Migrations remain additive; the retired-barangay deletion allowlist was not
  broadened and active barangays are never deletable.
- Public tracking still returns only limited status/date/barangay information.
- No success feedback is shown before the server confirms persistence.
- KP/IDR still never make an automatic legal decision; staff attestation and
  the existing "provisional — verify against controlled sources" wording stand.
- Tagalog/Iloko strings remain drafts; nothing here labels them reviewed.
