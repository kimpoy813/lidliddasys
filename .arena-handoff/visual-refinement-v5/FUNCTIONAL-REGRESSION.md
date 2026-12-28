# Functional regression — v5

## Automated results

| Check | Result |
|---|---|
| ESLint (`npm run lint`) | Passed |
| Production build (`npm run build`) | Passed; Next.js compiled, type-checked, generated routes and finalized traces |
| TypeScript (build-integrated check) | Passed as part of production build |
| Standalone `npx tsc --noEmit` | Passed on the clean dependency install before the production build. An earlier parallel invocation raced Next's `.next/dev/types` generation and failed; the sequential rerun passed. |
| Craft / anti-slop harness (`node e2e-harness/craft.mjs`) | 42/42 passed |
| Token contrast (`node e2e-harness/contrast.mjs`) | 28/28 passed |
| Brand assets (`node e2e-harness/brand-assets.mjs`) | 9/9 passed |
| Route smoke (`node e2e-harness/route-smoke.mjs http://localhost:3000`) | 40/40 passed across public routes, anonymous role guards, removed paths and print guards |
| Main regression harness (`node e2e-harness/run.mjs http://localhost:3000`) | 53/53 passed, including public route rendering, tracking privacy, anonymous authorization, storage-refusal behavior and no JS errors |
| Existing Chromium browser suite (GitHub Actions, production build) | Passed the toast, tracking timeline, mobile admin, mobile PWA and legacy-assigned browser harnesses on PR verification run `50759864952` |
| v5 baseline/PR screenshot capture | Passed on GitHub Actions run `50759856463`; uploaded artifact `visual-refinement-v5-evidence` (30,919,698 bytes; ID `17421287496`) |
| Authenticated visual route fixtures | 50 role-route cases, 50 coarse-pointer checks and 150 localized role-route cases passed in the post-change capture; data came from isolated disposable PGlite fixtures |
| Authenticated CRUD / upload / hearing / export integration | Not covered end-to-end by this visual capture; no production database or production credentials were used |

The local bundled Chromium cannot start because the environment lacks `libnspr4.so` and related runtime libraries. GitHub Actions installed Chromium system libraries and completed real baseline/PR screenshot capture. The sandbox could not fetch the signed artifact from its external storage host, so the genuine images were uploaded but not inspected locally; see [BEFORE-AFTER.md](./BEFORE-AFTER.md).

## Workflow preservation

The v5 diff is limited to CSS tokens/primitives and presentation in two case-page wrappers, the shared stat/timeline components, auth shell, municipal overview markup, and design documentation. No endpoint, model, authorization condition, database query, status transition, report/export action, upload, hearing action, KP/IDR flow, notification behavior, localization data, PWA worker or print template was edited.

This is a regression-risk statement from the diff, not proof that all user workflows passed end-to-end. Authenticated CRUD, uploads, hearings, exports and role-based privacy still need a seeded integration/browser run.
