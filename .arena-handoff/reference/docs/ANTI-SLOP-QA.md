# Anti-slop review & acceptance checklist

Adapted review sequence inspired by Unslop by Damir Sokolovsky, CC BY 4.0 (https://github.com/heydamir/unslop), and Hallmark's floor/reflex/finish approach (https://github.com/Nutlope/hallmark). This is a project-specific checklist, not an official upstream test result.

## Hard floor — no release if any fails
- [ ] Actual roles/links/fields/actions/validation and privacy behavior preserved against baseline. No new unimplemented feature, invented fact, placeholder contact or fake data. No public metrics unless approved and safely aggregated (this design omits them).
- [ ] Readable contrast: WCAG 2.2 AA text 4.5:1 normal, 3:1 large; UI indicator contrast 3:1 where required; statuses include text, not just colors. Focus visible and not obscured; keyboard order matches reading order, menus/dialogs focus properly and Escape works. Labels, descriptions, errors and announcements accessible.
- [ ] No horizontal page overflow at 320/360/390/430/768/1024/1280/1440/1920; desktop tables can have labeled internal horizontal scrolling; mobile forms remain usable, zoom to 200%, text reflows. Do not clip long names or tracking IDs. Primary filing/tracking actions visible in initial mobile text area. Mobile bottom nav respects safe area. Test language expansion.
- [ ] Reduced motion honored; no distracting motion or dependence on hover. No forced external asset calls. No hidden failure or fake toast. Loading and error states explain actual condition and one useful next action.
- [ ] No sensitive cache, cross-role disclosure, identity leaks, data or schema changes, PWA regressions, compromised print letterhead or production DB use.

## Nine review passes
1. Spacing: grid alignment, gutters, predictable 4px scale, no ragged vertical rhythm or nested panels.
2. Color: existing token roles, one action color, semantic statuses, one gold detail. No gradients, glows, low contrast, arbitrary new colors.
3. Icons: Lucide only in application UI; consistent 1.75/2/3 weights, no decorative badges/emoji; icons have accessible name if standalone.
4. Copy: direct civic-service words; no slogans, pseudo-benefits, boilerplate greetings or unsupported promises. Sentence case; no tracked capitals outside known exceptions. Use accurate dates, terminology, localization.
5. Type: Public Sans, role scale and hierarchy; tabular numerals, no tiny low-contrast metadata, no text baked into hero except nonessential decorative labels.
6. Layout: task-first hero and real CTA; lists versus cards by purpose; consistent navigation; stable data tables and useful density, no empty bento cards.
7. Detail: consistent radii, thin borders, state feedback, real accessible inputs, coherent pagination and sort controls. Gold rule on hero only; not repeated on every title.
8. Visuals: original civic-ledger diagram, actual approved municipal seal; no fictional building, people, fake logos or screenshots in live UI. Charts use actual data with clear unit and period.
9. Motion: no gradients, looping decoration, hover scale/lift or transition-all. Only state feedback, respecting prefers-reduced-motion.

## Existing repository checks (run from appropriate project root)
```
npm ci
npm run lint
npm run build
node e2e-harness/craft.mjs
node e2e-harness/contrast.mjs
```
Start the isolated development app as specified in README. For browser checks inspect each harness's arguments and local Chromium setup; run `palette.mjs`, `structure.mjs`, `alignment.mjs`, `brand-assets.mjs`, `ux.mjs`, `mobile-admin.mjs`, `mobile-pwa.mjs`, `tooltip-fit.mjs`, and `toast.mjs` as applicable. Follow README for local PGlite setup and run resident-ownership, complaint-flow, complaint-intake, register-pagination, tracking-timeline, ordinances, user-accounts, boundary, and other relevant regression suites. Never run destructive reset on real DB. Keep the test harness intact; update only expectations intentionally superseded by the approved hero/visual direction, documenting rationale. Use actual exit codes and screenshots. Run upstream Hallmark browser audit if environment supports it after reviewing installation; otherwise record manual coverage. Use Unslop redline review as a second pass, not a numeric certification.

## Review log template
| Route | Width/state | Before/after capture | Functional checks | Issue / fix | Result |
|---|---|---|---|---|---|
| / | 390 / 1440 | | filing, tracking, search, locale | | pending |

Use `routes.json` to enumerate all 38 pages; authenticated routes require role-specific fixtures. Include final build results and any unresolved checks. Do not mark a check passed without evidence.
