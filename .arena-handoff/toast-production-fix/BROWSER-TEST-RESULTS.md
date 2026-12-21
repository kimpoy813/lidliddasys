# Browser test results — production build, real Chromium

## Environment

- App: **production build** (`next build --webpack`) with the PGlite driver
  aliased in at build time (`BARAACTION_PG_STUB=1`), served by `next start`
  on port 3000 — the same code and CSS bundle Vercel deploys, against a
  disposable in-memory PostgreSQL.
- Browser: Chromium 158.0.8127.0 via `playwright-core`, headless
  (`--no-sandbox --no-zygote`). Locally the binary comes from the
  `@sparticuz/chromium` package plus its bundled AL2023 compatibility
  libraries (`LD_LIBRARY_PATH`), because the sandbox has no root and the
  distro/NSS download hosts are unreachable. CI installs the same-class
  Chromium from the Playwright CDN on the runner. Harness code is identical
  in both places; only binary provisioning differs.
- Full log: `toast-browser-run.log` (in this directory). Screenshots:
  `evidence/` (01–10).

## toast-browser.mjs — 61 checks, 0 failures

| Area | Checks | Result |
|---|---|---|
| Viewport presence + computed `position: fixed; z-index: 60` on `/`, `/sign-in`, `/register`, `/how-to-file`, `/track`, admin, resident, mobile sign-in, mobile resident | 18 | PASS |
| Sign-in failure toast (desktop + mobile), assertive role, painted topmost | 6 | PASS |
| Register duplicate-email error toast; valid registration success toast | 4 | PASS |
| Barangay deactivate + reactivate toasts | 4 | PASS |
| Hearing slot-clash refusal toast; resolve disabled until note written, then success toast | 5 | PASS |
| Notification mark-all-read toast | 2 | PASS |
| Profile save toast; two toasts stacked at once; dismiss removes exactly one; survivor auto-dismisses | 5 | PASS |
| Resident filing validation error toast | 2 | PASS |
| Resident filing success toast + tracking number on page; copy-number toast | 5 | PASS |
| Resident profile save toast (desktop + mobile) | 4 | PASS |
| Resident resolution confirmation toast | 4 | PASS |
| Mobile sign-in failure + profile toasts painted above bottom nav | (in above) | PASS |

Every "appears" check additionally asserts the card is inside the viewport
and `elementFromPoint` at its centre returns the card or a descendant — i.e.
the toast is genuinely what a user sees, not hidden under a dialog or nav.

## Pre-existing browser harnesses (same production server)

All four now pass; all four had been red/unrun while the job was advisory.

- `tracking-timeline.mjs` — 22/22 PASS after correcting stale expectations
  (a hearing called through the generic route records complaint status
  `In Progress` and responds `status: "Scheduled"`; resolve requires the
  resolution note). The timeline assertion now compares rendered entries
  against the recorded updates exactly.
- `legacy-assigned.mjs` — 9/9 PASS on a server started with
  `BARA_PGLITE_LEGACY_ASSIGNED=1` (required fixture mode; the old CI job
  ran it against the wrong server mode, and without the language cookie
  the first-visit dialog blocks it).
- `mobile-admin.mjs` — PASS (all checks).
- `mobile-pwa.mjs` — PASS (all checks).

## CI confirmation

The mandatory `browser` job passed on GitHub Actions (run 50739313293,
job 156570619474) with all five harnesses green against the production
build, and the `verify` job passed on the same commit (run 50739319604).
Two runner-only issues were found and fixed en route: Playwright-managed
Chromium reports a CDP `in-incognito` installability artifact for
ephemeral profiles (filtered in `mobile-pwa.mjs`; the service worker
itself passed), and the legacy fixture server start raced the previous
server's shutdown (now waits for the port to free, with one fresh-server
retry). The Vercel deployment check itself still fails at 0s on every
run — a dashboard-side configuration issue, also present on PR #81;
see DEPLOYMENT-VERIFICATION.md.

## Regression gates re-run locally for this change

- `npx tsc --noEmit` clean; `npm run lint` clean (one exhaustive-deps
  warning from the new bell toast was fixed by adding the dependency).
- Static/unit harnesses: toast 28/28, manila-date 34/34, complaint-intake
  31/31, craft 42/42, contrast 28/28, ux 11/11, alignment 8/8, boundary
  clean, tooltip-fit PASS, palette 7/7, brand-assets 9/9, ordinances 27/27,
  hearing-format 4/4, kp-domain 9/9, database 58/58, reset 11/11,
  user-accounts 19/19.
- Against the production server: structure clean, route-smoke 40/40,
  run.mjs 49/49 (JS errors: []), api-validation 39/39, complaint-flow 47/47,
  kp-flow 58/58.
