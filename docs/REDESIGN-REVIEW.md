# Civic Ledger visual refresh — review notes

Date: 2026-12-07. This records what was checked for the visual refresh; a passing route response is not a visual or role-authorization audit.

> **Status:** The original notes below are historical. The Consistency-v3 final verification at the end of this file supersedes their earlier unverified-route and print notes; its remaining gaps are the current ones.

## What changed

- Replaced the public home intro with a task-first Civic Ledger hero, a static original ledger illustration, filing and tracking links, and the searchable six-service directory directly beneath it. Existing process, tracking-scope, walk-in, FAQ, privacy and contact sections remain.
- Set a neutral staff sidebar, pale active state and narrow blue rule; retained the blue footer field. Shared page/card primitives now favor ruled rows and bordered content groups over decorative shadows; page headings follow the documented type scale.
- Refined the public filing guidance, ordinance directory, barangay/resident management and hearing worklist; removed obsolete arrival/chart motion selectors and non-overlay `shadow-xs`/`shadow-sm` uses. Print documents retain A4 styling and use browser-managed page counts with repeating table headers.
- Added provisional Tagalog and Iloko strings for new home copy. They are working drafts and need fluent local and municipal review.
- Added the 38-route source/access inventory (`docs/routes.json`) and `e2e-harness/route-smoke.mjs` for anonymous route/status coverage.

No schema, session, role, ownership, complaint-data or production-auth behavior was intentionally changed. The public ordinance GET now also filters out `Draft` entries to keep the API consistent with the route contract that only published reference information is public; ordinance write endpoints are unchanged. No third-party component code or runtime dependency was added.

## Route coverage checklist

`route-smoke.mjs` checks each expected anonymous response: public/account routes render and protected routes redirect to sign-in. `structure.mjs` checks the route inventory/source files and the server-rendered structure of public/account pages. Protected pages were **not** rendered with role-specific fixtures for this refresh, so their authorized content/layout remains unverified here.

| # | Route | Result and coverage |
|---:|---|---|
| 01 | `/` | 200; one H1; filing/tracking links precede six searchable service links; no invented/sample-data language. |
| 02 | `/track` | 200; one H1; complaint data is absent from page HTML; empty lookup refused and unknown number returns `found:false`. |
| 03 | `/ordinances` | 200; one H1; route response verified. Interactive filtering was not exercised in a browser. |
| 04 | `/how-to-file` | 200; one H1; route response verified. |
| 05 | `/about` | 200; one H1; route response verified. |
| 06 | `/privacy` | 200; one H1; route response verified. |
| 07 | `/sign-in` | 200; one H1; email/password form is present in served HTML. |
| 08 | `/register` | 200; one H1; route response verified. Registration API rejects invalid email and weak password inputs. |
| 09 | `/forgot-password` | 200; one H1; craft check confirms office-help copy rather than a fake reset form. |
| 10 | `/invite/[token]` | 200 for an invalid test token; invalid invitation shows no password field. |
| 11 | `/setup` | 200; setup-token and password fields are present; wrong setup token is refused. |
| 12 | `/resident` | 307 to sign-in for anonymous request; authorized resident layout not rendered. |
| 13 | `/resident/file` | 307 to sign-in for anonymous request; authorized filing flow not rendered. |
| 14 | `/resident/complaints/[id]` | 307 to sign-in for anonymous request; verification-grant state not rendered. |
| 15 | `/resident/notifications` | 307 to sign-in for anonymous request; authorized feed not rendered. |
| 16 | `/resident/profile` | 307 to sign-in for anonymous request; authorized form not rendered. |
| 17 | `/resident/verify` | 307 to sign-in for anonymous request; authorized guidance page not rendered. |
| 18 | `/admin` | 307 to sign-in for anonymous request; authorized workspace not rendered. |
| 19 | `/admin/barangay` | 307 to sign-in for anonymous request; barangay-scoped view not rendered. |
| 20 | `/admin/municipal` | 307 to sign-in for anonymous request; municipal view not rendered. |
| 21 | `/admin/complaints` | 307 to sign-in for anonymous request; register not rendered. |
| 22 | `/admin/complaints/new` | 307 to sign-in for anonymous request; walk-in form not rendered. |
| 23 | `/admin/complaints/[id]` | 307 to sign-in for anonymous request; verified case workspace not rendered. |
| 24 | `/admin/complaints/verify` | 307 to sign-in for anonymous request; verification queue not rendered. |
| 25 | `/admin/hearings` | 307 to sign-in for anonymous request; authorized worklist not rendered. |
| 26 | `/admin/ordinances` | 307 to sign-in for anonymous request; management table not rendered. |
| 27 | `/admin/barangays` | 307 to sign-in for anonymous request; directory not rendered. |
| 28 | `/admin/categories` | 307 to sign-in for anonymous request; category controls not rendered. |
| 29 | `/admin/residents` | 307 to sign-in for anonymous request; scoped resident table not rendered. |
| 30 | `/admin/users` | 307 to sign-in for anonymous request; user table not rendered. |
| 31 | `/admin/permissions` | 307 to sign-in for anonymous request; permission matrix not rendered. |
| 32 | `/admin/notifications` | 307 to sign-in for anonymous request; authorized feed not rendered. |
| 33 | `/admin/analytics` | 307 to sign-in for anonymous request; charts/data table not rendered. |
| 34 | `/admin/reports` | 307 to sign-in for anonymous request; report configuration not rendered. |
| 35 | `/admin/audit` | 307 to sign-in for anonymous request; audit table not rendered. |
| 36 | `/admin/settings` | 307 to sign-in for anonymous request; authorized settings not rendered. |
| 37 | `/print/complaint` | 307 to sign-in for anonymous request; authorized print output not rendered. |
| 38 | `/print/report` | 307 to sign-in for anonymous request; authorized print output not rendered. |

Removed `/help` and `/install` routes return 404. The 38 route paths and their source files are checked in `docs/routes.json` and `e2e-harness/structure.mjs`.

## Test log

| Check | Result |
|---|---|
| `npm run build` | Pass; optimized production build, TypeScript and static generation completed. |
| `npm run lint` | Pass (0 errors); one existing unused `barangayId` warning at `lib/session-server.ts:148`. |
| `node e2e-harness/route-smoke.mjs http://localhost:3000` | 40/40; production build, no database configured. |
| `node e2e-harness/structure.mjs http://localhost:3000` | Pass; 38 unique ordered routes/sources, 11 public/account pages, and two removed routes. |
| `node e2e-harness/run.mjs http://localhost:3000` | 53/53; production build with no database, including API refusal, anonymous guards, and the public ordinance draft filter (9 reference entries, none `Draft`). |
| `node e2e-harness/craft.mjs` | 36/36. |
| `node e2e-harness/alignment.mjs` | 8/8. |
| `node e2e-harness/contrast.mjs` | 28/28 token pairs. |
| `node e2e-harness/brand-assets.mjs` | 9/9. |
| `node e2e-harness/ux.mjs` | 11/11. |
| `node e2e-harness/palette.mjs http://localhost:3000` | 7/7; painted public backgrounds measured 57.7% neutral, 28.5% tinted, 13.8% accent. |
| `git diff --check` | Pass. |
| `node e2e-harness/run.mjs http://localhost:3000` on the isolated PGlite-backed dev server | 48/48 earlier in this turn; connected-storage branch exercised without production data. |

## Gaps in the original refresh review (historical; updated below)

- At the time of the original refresh review, mobile/desktop screenshots, authenticated role-specific layouts, and print pagination had not been visually reviewed. The Consistency-v3 addendum below records later responsive route evidence and the A4 visual review; it still does not certify keyboard behavior or the visual polish of every authenticated route.
- The original `CHROMIUM_PATH=/tmp/chromium node e2e-harness/mobile-pwa.mjs http://localhost:3000` attempt could not launch: the sandbox's system Chromium lacked `libnspr4.so`, `libnss3.so` and `libnssutil3.so`. Later v3 browser evidence used the bundled Chromium with `LD_LIBRARY_PATH=/tmp/al2023/lib`.
- The Tagalog and Iloko home strings remain provisional. Request review by fluent speakers and municipal staff before rollout.
- No official Hallmark audit or Hairline engine was run. Local anti-slop and illustration checks passed; they are not third-party certification.

The Unslop-inspired checklist is credited in `antislop.md` to Damir Sokolovsky under CC BY 4.0, as specified in the supplied handoff. No Unslop source code was copied.

## Consistency-v3 final verification — 2026-12-07

This addendum supersedes the historical test state above. It records the final
radio-label touch-target fix, fresh route capture, hero CTA parity check, and
visual review of the A4 evidence. All route/role captures use disposable
PGlite fixtures; they do not establish production-data or production-auth
behavior.

### Visual review

- **Homepage and hero actions:** Viewed the before/after anonymous homepage
  screenshots at `.arena-handoff/evidence/consistency-v3/{before,after}/01-anonymous-{desktop,mobile}.png`.
  The CTA positions, 48px height, blue/outline colors, type, borders, radii, and
  spacing appear unchanged. For interaction-state parity, rendered the current
  `ButtonLink` and a recreated legacy anchor from the pre-conversion hero markup
  in Playwright Chromium at 390px and 1440px. Compared normal, hover, and active
  computed styles and bounds for both actions. The first active-state check
  found the shared button's 1px press translation and shadow reset; the scoped
  `.civic-ledger-hero__action:active` rule in `app/globals.css` now disables
  those generic effects. Rebuilt and reran the state comparison: geometry,
  colors, transitions, border, radius, and active appearance match. The only
  remaining computed-style difference is an 8px flex `gap` on the shared link
  versus `normal` on the legacy anchor; the homepage actions each have a single
  text child, so it creates no visible spacing or geometry change. These state
  comparisons were separate from the route screenshot capture.
- **A4 output:** Rendered and actually viewed all seven pages in the four
  `after/*-a4.pdf` files, at 1.5× using PDFium; this was a visual review, not
  just the earlier page-box/page-count metadata check. All pages are A4
  (594.96 × 841.92 pt) and text, tables, seals, logos, and signature blocks are
  legible without clipping or overlap. Page counts match the `before/` set:

  | Output | Before | After | Visual result |
  |---|---:|---:|---|
  | `37-municipal-admin-a4.pdf` (complaint acknowledgment) | 2 | 2 | Page 1 is readable; page 2 contains only the instruction/contact note and generated footer at the top, with almost the entire sheet blank. |
  | `37-barangay-admin-a4.pdf` (complaint acknowledgment) | 2 | 2 | Same orphan-footer pagination issue. |
  | `38-municipal-admin-a4.pdf` | 2 | 2 | Summary and barangay distribution on page 1; categories, signatures, and footer on a sparse but coherent page 2. |
  | `38-barangay-admin-a4.pdf` | 1 | 1 | All sections, signatures, and footer fit on one page. |

  The complaint-acknowledgment's near-empty second page is also present in the
  baseline PDFs; it is an existing print-pagination defect, not a Consistency-v3
  regression. The before/after synthetic tracking numbers and dates differ, so
  the comparison is of layout and pagination, not record text. The later CTA-only
  CSS exception does not affect print styles.
  No print-layout change was made in this pass. The rendered review images were
  temporary and removed; the original PDF evidence remains at
  `.arena-handoff/evidence/consistency-v3/{before,after}/*-a4.pdf`.

### Automated verification and commands

The `after` route-evidence capture was run after the final touch-target fix and
stable-viewport harness update, but before the CTA-specific pressed-state CSS
exception described above. That last change only scopes the hero CTA `:active`
state; its rebuilt output was tested separately as described above. The capture
command required disposable values for `SETUP_TOKEN` and the three
`EVIDENCE_*_PASSWORD` variables; those values are intentionally not recorded.

```sh
# Export disposable SETUP_TOKEN and EVIDENCE_*_PASSWORD values first.
LD_LIBRARY_PATH=/tmp/al2023/lib \
ROUTE_EVIDENCE_STAGE=after \
ROUTE_EVIDENCE_BASE_URL=http://localhost:3000 \
ROUTE_EVIDENCE_DIR=.arena-handoff/evidence/consistency-v3 \
ROUTE_EVIDENCE_SOURCE="3d8d6e5 plus consistency-v3 working tree after touch-target and stable-viewport updates" \
node .arena-handoff/capture-route-evidence.mjs

node e2e-harness/run.mjs http://localhost:3000
BARAACTION_PG_STUB=1 npm run build
npx tsc --noEmit
git diff --check
npm run lint
node e2e-harness/brand-assets.mjs
node e2e-harness/contrast.mjs
node e2e-harness/craft.mjs
node e2e-harness/ux.mjs
node e2e-harness/palette.mjs http://localhost:3000
```

| Check | Result |
|---|---|
| `.arena-handoff/capture-route-evidence.mjs` | 50/50 role-route checks; 46/46 applicable coarse-pointer checks (4 print cases not applicable); 150/150 localized checks; zero page and console errors. No role-route overflow, each case has one H1, and no nested interactive controls or broken images were found. |
| `node e2e-harness/run.mjs http://localhost:3000` | 49/49. This smoke run preceded the CTA-only pressed-state override; route functionality was not changed by that CSS rule. |
| `BARAACTION_PG_STUB=1 npm run build`; `npx tsc --noEmit` | Pass after the CTA CSS override. |
| `npm run lint` | Exit 0; two existing warnings: unused `fileURLToPath` in `.arena-handoff/verify-brand.mjs` and unused `barangayId` in `lib/session-server.ts`. |
| `brand-assets.mjs`; `contrast.mjs`; `craft.mjs`; `ux.mjs` | 9/9, 28/28, 40/40, and 11/11 respectively. |
| `palette.mjs http://localhost:3000` | 7/7. Painted-background proxy: 62.2% neutral, 22.5% tinted, 15.3% accent. |
| `git diff --check` | Pass. |

### Evidence paths and remaining items

- Route/locale/coarse-pointer manifest and aggregate summary:
  `.arena-handoff/evidence/consistency-v3/capture-after.json` and
  `.arena-handoff/evidence/consistency-v3/audit-summary-after.json`.
- Route screenshots and generated A4 documents:
  `.arena-handoff/evidence/consistency-v3/after/`; matching baseline artifacts
  are under `.arena-handoff/evidence/consistency-v3/before/`.
- The capture’s screenshots and 50-route JSON checks are not a visual inspection
  of every authenticated screen. The screenshots actually viewed for this
  review were the anonymous homepage desktop/mobile before/after images and all
  seven rendered A4 pages. The per-route evidence checks structure, status,
  overflow, and errors; they do not certify every route’s visual polish,
  keyboard behavior, or translation quality.
- **Remaining print blocker:** the acknowledgment instructions/contact/footer
  still occupy an almost-empty second A4 page for both role captures. A focused
  pagination fix and fresh print capture are needed before describing this
  document as print-clean.
- Tagalog and Iloko copy still needs fluent local and municipal review before
  rollout. The lint warnings above are non-blocking; no production database,
  live authorization audit, or third-party accessibility certification was run.
