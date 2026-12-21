# Toast production failure — root cause

## Symptom reported

Toasts were unreliable in the deployed Vercel application: confirmations and
errors often never appeared on screen, even though the component-level unit
harness (`e2e-harness/toast.mjs`) passed.

## Proven causes (found in code, reproduced/verified in a real Chromium
## against a production build)

### 1. No `ToastProvider` existed on public and auth routes

`app/layout.tsx` mounted no toast provider. The only mounts were in
`app/(admin)/layout.tsx` and `app/(resident)/layout.tsx`. Every route outside
those two groups — `/`, `/sign-in`, `/register`, `/setup`, `/how-to-file`,
`/track`, `/about`, `/privacy`, `/ordinances`, `/forgot-password`,
`/invite/[token]`, `/resident/verify` is inside the resident group, but all
public and auth pages were not — had **no toast viewport at all**. Any
component calling `useToast()` there would have thrown
`useToast must be used inside <ToastProvider>.`, so those surfaces simply had
no toast channel: sign-in failures, registration results, tracking lookups
and public form feedback could never toast.

### 2. Toasts were destroyed on route-group crossings

Because the provider lived in the group layouts, client-side navigation
between groups (sign-in → `/admin/...` or `/resident/...`, admin ↔ resident
switching) unmounted the provider. Pending toasts and their auto-dismiss
timers were discarded with it, so a confirmation fired just before a redirect
could vanish without ever being read.

### 3. Failures were inline-only in 30 handler sites (24 files)

Success handling was already correct everywhere — every audited handler
checks `response.ok` (and `persisted !== false` where applicable) **before**
firing its success toast. No premature success toasts were found.

Failures, however, were reported only through inline `setError` text: inside
dialogs users are about to close, below the fold on long forms, or not at all
for background notification loads. Nothing floated where the eye already was,
which is the exact failure the toast system was built to prevent. The
complaint filing form additionally showed no success toast at all on
submission (it swapped to the tracking-number screen silently).

## Ruled out by direct inspection and browser measurement

- **Production CSS is not missing.** A fresh `next build` bundle
  (`.next/static/css/*.css`) contains `@keyframes toast-in` and
  `z-index: 60`; the harness also read the computed style (`position: fixed`,
  `z-index: 60`) from the live DOM.
- **Stacking is correct.** Viewport `z-[60]` > dialog `z-50` > admin sidebar
  `z-40` > resident bottom nav `z-30`. Verified in Chromium with
  `elementFromPoint` at each toast's centre: the card (or its contents) is
  topmost — never occluded by a dialog, nav, or overlay.
- **The entrance animation runs.** `.toast-in` (160ms, once, no loop) is in
  the bundle and visible in the evidence screenshots.
- **Auto-dismiss timing is sane** (success 4.5s, error 7s) and behaves in a
  real browser (harness-verified).
- **No JS errors in the toast path** (clean console during harness runs;
  `run.mjs` reports `JS errors: []`).
- The first-visit language dialog (`z-50`) does block clicks until a language
  is chosen. That is by design, but it confused early manual testing and is
  why harnesses must preset the `baraaction_language` cookie.

## What could not be verified from here

Whether the deployed Vercel build is byte-identical to current `main` could
**not** be checked from the agent sandbox: outbound requests to
`lidliddasys.vercel.app` are blocked (`curl` → HTTP 000, 0 bytes), and the
page-fetch tool returns text only — no DOM, no interaction, no computed
styles. Two things can still be stated with confidence:

1. Defects 1–3 exist in current `main` code regardless of deploy state, so
   they are sufficient to explain the reported unreliability.
2. If Vercel is serving an older build, those defects are present at least
   as much. Post-merge deployment verification is documented in
   `DEPLOYMENT-VERIFICATION.md`.

## Why the unit tests passed anyway

`toast.mjs` mounts `<ToastProvider>` itself in jsdom and asserts stack
behaviour, dismissal and roles. It never loads a real route layout, never
sees production CSS, and cannot detect a missing mount on public routes or a
toast painted underneath an overlay. That gap is what the new
`toast-browser.mjs` harness closes.
