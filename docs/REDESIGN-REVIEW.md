# Civic Ledger visual refresh — review notes

Date: 2026-12-07. This records what was checked for the visual refresh; a passing route response is not a visual or role-authorization audit.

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

## Not verified / remaining

- Mobile/desktop browser layout, screenshots, keyboard interaction, translated-text expansion, authenticated role-specific screens and print pagination were not visually verified. No screenshot artifacts are included; do not treat the static checks as a visual audit.
- `CHROMIUM_PATH=/tmp/chromium node e2e-harness/mobile-pwa.mjs http://localhost:3000` could not launch Chromium: the sandbox lacks `libnspr4.so`, `libnss3.so` and `libnssutil3.so`. The same binary is required by the mobile-admin and screenshot/browser checks. `ldd /tmp/chromium` confirmed these missing shared libraries.
- The Tagalog and Iloko home strings remain provisional. Request review by fluent speakers and municipal staff before rollout.
- No official Hallmark audit or Hairline engine was run. Local anti-slop and illustration checks passed; they are not third-party certification.

The Unslop-inspired checklist is credited in `antislop.md` to Damir Sokolovsky under CC BY 4.0, as specified in the supplied handoff. No Unslop source code was copied.
