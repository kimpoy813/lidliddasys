# Test Results — 2026-12-21

Environment: sandbox checkout of `arena/04a9987b-lidliddasys`. Node 22.
Live harnesses ran against `npm run dev:pg` (PGlite, in-memory) on
`http://localhost:3000` with `SETUP_TOKEN=harness-token`. The dev server was
given `NODE_OPTIONS=--max-old-space-size=2048` — without a heap cap its memory
watchdog (and once the kernel OOM killer) restarted it mid-run during
`run.mjs`; with the cap, runs are stable. **No production data was touched.**

Baselines were taken before code edits (complaint-flow 47/47; toast 6/6 with
rendered layers skipped; ux 10/11; craft 42/42; contrast 28/28;
complaint-intake 31/31). Everything below is after the fixes.

## Static / unit harnesses

| Harness | Result | Notes |
|---|---|---|
| `toast.mjs` | **27/27** | Was 6/6 with rendered layers skipped. Now renders the real provider + drives ToggleBarangayStatus, NotificationFeed, ActionButton with mocked fetch. esbuild added as harness devDependency. |
| `manila-date.mjs` | **34/34** | New this branch. Midnight/month/year boundaries, naive vs zoned, leap years, fractional seconds. |
| `complaint-intake.mjs` | **31/31** | |
| `craft.mjs` | **42/42** | |
| `contrast.mjs` | **28/28** | |
| `ux.mjs` | **11/11** | Was 10/11 (KP panel prose size). |
| `structure.mjs` | **clean** | |
| `alignment.mjs` | **8/8** | Was 7/8 (icon nudge). |
| `boundary.mjs` | **pass** | No function props from server components. |
| `tooltip-fit.mjs` | **pass** | |
| `palette.mjs` | **4/4** | |
| `brand-assets.mjs` | **9/9** | |
| `ordinances.mjs` | **27/27** | Needs its documented /tmp/ordbuild pre-build. |
| `hearing-format.mjs` | **4/4** | Needs /tmp/hearing-format-build pre-build. |
| `kp-domain.mjs` | **9/9** | Needs /tmp/kpbuild pre-build. |
| `kp-privacy.mjs` | **59/59** | |
| `database.mjs` | **58/58** | Needs /tmp/pwbuild pre-build. |
| `reset.mjs` | **11/11** | Needs /tmp/pwbuild pre-build (password + data modules). |
| `user-accounts.mjs` | **19/19** | One stale source pattern corrected (see ISSUES-AND-FIXES §7). |

## Live harnesses (PGlite dev server)

| Harness | Result | Notes |
|---|---|---|
| `complaint-flow.mjs` | **47/47** | Full lifecycle, incl. strict validation and hearing scheduling (caught and fixed the fractional-seconds parser bug). |
| `api-validation.mjs` | **39/39** | New. Malformed payloads across complaints, hearings, notifications, users, profile, password, sign-in, ordinances, lupon — all 400 with field messages; valid controls still succeed. Found the ordinance `sort_order` 500. |
| `resident-ownership.mjs` | **57 checks, exit 0** | Role/ownership scoping incl. legacy-access flows. |
| `register-pagination.mjs` | **14 checks, exit 0** | |
| `route-smoke.mjs` | **40/40** | |
| `run.mjs` | **49/49, 0 JS errors** | Caught one real ordering defect (forged walk-in got 400 instead of 401 — fixed). Requires the heap cap in this sandbox (see above). |
| `kp-flow.mjs` | **58/58** | KP screens/open/pangkat/hearings under the new guards. |
| `atomicity.mjs create` | **PASS** | Server started with `BARA_PGLITE_FAIL_AUDIT=create`: failed audit rolls back complaint creation. |
| `atomicity.mjs update` | **PASS** (2 checks) | `FAIL_AUDIT=update`: status + timeline roll back together. |
| `schema-upgrade.mjs` | **7/7** | Server with `BARA_PGLITE_LEGACY=1 BARA_PGLITE_FAIL_MIGRATION=1`: failed upgrade reported as failure with the offending statement named. |

## Lint / types / build

- `npm run lint` — **clean** (0 errors, 0 warnings after removing unused
  imports introduced during the sweep/conversions).
- `npx tsc --noEmit` — **clean**.
- `npm run build` — **succeeds** (production webpack build, full route table).

## Not run — environment limits (not claimed as passing)

These four harnesses require a real Chromium via `CHROMIUM_PATH`; no browser
binary exists in this sandbox and outbound downloads are restricted to
github.com/npmjs/pypi, so they could not be executed here:

- `tracking-timeline.mjs`
- `legacy-assigned.mjs`
- `mobile-admin.mjs`
- `mobile-pwa.mjs`

Consequences: no claim is made for rendered responsive behaviour at
320/360/390/768/1024/1280/1440px, screenshot comparison, or the printed
acknowledgment PDF proof. The print CSS fix (ISSUES-AND-FIXES §6) is therefore
**code-verified only** and is listed first in REMAINING-ITEMS. The new CI
workflow includes a browser job (advisory, `continue-on-error`) that installs
Chromium on a GitHub runner; it has not yet been observed green — first run
pending.

## Regression coverage added this branch

- `e2e-harness/manila-date.mjs` — Manila calendar boundaries.
- `e2e-harness/api-validation.mjs` — runtime-validation refusals + controls.
- `toast.mjs` layers 2–4 — rendered provider and real-action drives that were
  previously skipped.
