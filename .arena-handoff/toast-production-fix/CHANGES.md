# Toast production fix — changes

## Provider placement (the core fix)

- `app/layout.tsx` — mount the application's single `<ToastProvider>` inside
  `<LanguageProvider>` (the viewport localises its labels through it),
  wrapping `ServiceWorkerProvider`/children. Public, auth, admin and resident
  routes now share exactly one viewport, and toasts survive route-group
  crossings.
- `app/(admin)/layout.tsx`, `app/(resident)/layout.tsx` — removed their
  separate providers and imports. Session, auth, PWA and language behaviour
  unchanged.
- `e2e-harness/toast.mjs` — the "provider mounted" check now asserts the
  root mount inside the language provider and that no duplicate mounts remain
  in the group layouts (28/28).

## Failure feedback: error toast at every failure site

Existing inline errors are kept (they explain in place); each failure now
**also** fires `toast.error(...)` with the same message, so it is visible
wherever the user is looking. Success toasts were already correctly ordered
after server confirmation in every handler — verified, no premature success
found anywhere. Sites changed (24 files):

- Admin: `profile-form`, `add-barangay`, `edit-barangay`, `delete-barangay`,
  `toggle-barangay-status`, `delete-complaint`, `category-manager`,
  `permission-matrix`, `legacy-access` (incl. copy-number success/error),
  `users-table` (incl. clipboard-blocked error).
- Complaints: `complaint-actions` (incl. `persisted === false` refusals),
  `complaint-form` (submit failure, step/submit validation failures,
  clipboard failure — **plus a new success toast on filing confirmation**),
  `evidence` (incl. client-side file validation), `hearing-panel` (incl.
  date-choice validation).
- KP/IDR/referrals: `kp-case-panel` (shared `send()` catch),
  `idr-case-panel`, `kp-holidays-manager`, `lupon-roster-manager`,
  `referral-panel`.
- Notifications: `notification-bell`, `notification-feed` (load, mark-read,
  mark-all, delete failures).
- Resident/account: `resolution-actions` (incl. `persisted === false`),
  `profile-forms`, `password-form` (incl. mismatch validation).
- Public/auth (newly covered by the root provider): `sign-in/page`,
  `register-form` (duplicate + network errors; success toast on the
  stays-on-page confirmation), `setup-form`, `accept-invite-form`,
  `verify-form`, `track-client`. Sign-in and verify successes redirect to
  their destination, which is the confirmation there; no success toast is
  fired into a navigation.

`interface-translation-settings` already toasted its failure; its success
path intentionally reloads the page (documented in-code) and is unchanged.
`ordinance-manager` and `action-button` already had both toasts and are
unchanged. No browser `alert()` exists anywhere in `components/` or `app/`.

## Browser test harness (new)

- `e2e-harness/toast-browser.mjs` — real-Chromium production-build harness:
  viewport presence/computed-style on public/auth/admin/resident routes;
  sign-in failure; register duplicate + success; barangay deactivate/
  reactivate; hearing slot-clash refusal; resolve blocked-until-noted then
  success; notification mark-read; profile save stacking, manual dismiss and
  auto-dismiss; resident filing validation error, filing success, copy
  tracking number, profile save, resolution confirmation; mobile sign-in
  error and resident profile save. Every toast assertion checks actual
  on-screen painting (`elementFromPoint` at the card centre), not just DOM
  presence. `TOAST_EVIDENCE_DIR` captures screenshots (see `evidence/`).
- `e2e-harness/tracking-timeline.mjs` — expectations corrected to shipped
  behaviour (hearing via the generic route records `In Progress`, response
  status `Scheduled`; the harness had never run green) and the resolve
  payload now carries the required resolution note.
- `e2e-harness/legacy-assigned.mjs` — presets the language cookie (the
  first-visit language dialog otherwise blocks clicks) and uses
  any-visible-instance locators (desktop/mobile duplicate rows).

## CI (`.github/workflows/ci.yml`)

- Browser job is **mandatory** (`continue-on-error` removed).
- Chromium is installed with the harness-local, version-matched
  `playwright-core` instead of unpinned `playwright@latest`; the binary is
  located, asserted non-empty and version-printed. The **full** Chromium
  build is used (`--no-shell`, matching local evidence runs). Per-harness
  CI steps localized the first runner failure to `mobile-pwa`'s CDP
  installability check, which reports an `in-incognito` artifact for
  Playwright's ephemeral profiles under Playwright-managed Chromium; the
  harness now filters that one code (the service worker itself is
  asserted separately and passed).
- The job builds the **production** bundle with `BARAACTION_PG_STUB=1`
  (PGlite driver aliased at build time — a clean build is required; a stale
  `.next` from a plain build silently keeps the real Neon driver) and runs
  `next start`: toast-browser, tracking-timeline, mobile-admin, mobile-pwa,
  then a restart with `BARA_PGLITE_LEGACY_ASSIGNED=1` for legacy-assigned.
