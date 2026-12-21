# Remaining Items

Honest open work after the 2026-12-21 cleanup pass. Nothing here is claimed
done. Ordered by risk.

## 1. Browser verification (highest priority)

No Chromium exists in the working sandbox, so these could not be run or seen:

- `tracking-timeline.mjs`, `legacy-assigned.mjs`, `mobile-admin.mjs`,
  `mobile-pwa.mjs` (all need `CHROMIUM_PATH`).
- Responsive checks at 320 / 360 / 390 / 768 / 1024 / 1280 / 1440 widths and
  screenshot comparison for the changed surfaces (KP panel, profile/password
  forms, users table, notification feed/bell, complaint actions).
- **Print proof:** the acknowledgment pagination fix is CSS-only and
  code-reviewed, but nobody has rendered the PDF. Open
  `/print/complaint?id=<a normal complaint>` in a browser, print-preview on
  A4, and confirm one page for a typical record and a clean two-page break
  (no orphaned footer) for a long description. Also spot-check
  `/print/report` and `/print/kp-form` headers/footers while there.

The new CI workflow has an advisory browser job that installs Chromium on a
GitHub runner. **First task: watch that job's first run**, fix provisioning if
needed, run the four harnesses, and only then remove `continue-on-error`.

**Done in the toast-production-fix follow-up:** the browser job is now
mandatory, runs against the production build, and all four harnesses plus
the new `toast-browser.mjs` pass in Chromium. See
`.arena-handoff/toast-production-fix/`. Print-proof verification above is
still owed.

## 2. Municipal / legal verification (needs people, not code)

- **Tagalog/Iloko interface strings** are machine drafts. They are labelled
  as drafts in the UI; a fluent municipal reviewer still needs to review and
  approve them before they should be presented as official. Do not relabel.
- **KP/IDR legal facts** (eligibility, venue bases, deadlines, disposition
  and hearing terms, referral duties) were mapped to RA 7160 provisions
  already cited in `lib/kp.ts` / `lib/ordinances.ts` and left unchanged.
  They have **not** been re-verified against the Official Gazette or current
  DILG guidance in this pass — the sandbox has no access to those sources.
  IDR terms remain marked provisional in the UI. A qualified reviewer should
  confirm against primary sources before official reliance.
- **Ordinance directory accuracy** (the seeded reference ordinances, their
  penalties and legal bases) similarly needs Sangguniang Bayan confirmation.

## 3. Retired-barangay deletion rollback test

The cleanup path itself is transactional and was re-read, but there is no
dedicated forced-failure rollback test for the barangay DELETE the way
`atomicity.mjs` covers complaint create/update. Add one (fault-injection in
the PGlite driver or a failing audit hook) before relying on it against a
populated database. The allowlist was not broadened and no active-barangay
deletion path was added.

## 4. Smaller follow-ups worth doing

- `lib/kp-api.ts` `clean()` still truncates some over-long KP strings instead
  of refusing them (noted during review; left because KP flows are attested
  staff entries with form-side limits — tighten if the same strictness pass
  is extended).
- Account routes (`profile`, `password`) answer `{ error }` without the
  `ok: false` field most other routes include. Consistent within those
  files and clients handle it, but aligning the contract would simplify
  future clients.
- The dev-server memory watchdog in constrained environments (seen as socket
  closures during `run.mjs` without the heap cap) is an environment tweak,
  not an app defect — CI sets the cap; local dev may need
  `NODE_OPTIONS=--max-old-space-size=2048` on small machines.

## 5. Before merging to `main`

1. Run the CI `verify` job to green on this branch.
2. Complete item 1 (browser + print proof) or explicitly accept the risk in
   the PR description.
3. Confirm deployment notes: no schema migration is required by this branch
   (the ordinance fix is code-only; all validation is runtime). The one
   behaviour change operators may notice is that ordinance creation now works
   where it previously 500'd, and malformed API calls now receive 400s with
   field messages where some previously coerced silently.
