# Responsive results — v5

## Required widths

Required v5 widths: **320, 360, 390, 768, 1024, 1280, 1440px**.

| Check | Result |
|---|---|
| Source-level mobile treatment | Reviewed. Existing mobile resident/admin shells, forms and adaptive tables were preserved. Auth refinement is behind `min-width: 1024px`, leaving phone layout rules in place. |
| 320 / 360 / 390 / 768 / 1024 / 1280 / 1440px browser overflow | **Not freshly measured for v5.** Browser capture was blocked by missing Chromium runtime library `libnspr4.so`. |
| Existing archived responsive evidence | Earlier route manifests include widths 320, 360, 390, 430, 768, 1024, 1280, 1440 and 1920px for the revisions recorded in those manifests. This is historical evidence, not a v5 pass. |
| Build-level responsive/CSS validity | `npm run build` passed (see `FUNCTIONAL-REGRESSION.md`). |

## Responsive risks considered

- Auth card max widths were increased to offset desktop-only padding, preserving a 420px/620px content width. The layout switches at 1024px and does not add the panel at phone widths.
- Existing resident bottom navigation and safe-area padding were not touched.
- Case-record typography, stat strip, table header and shell navigation rely on existing responsive grid/overflow patterns.
- No globally increased fixed width, page-level min-width, or new breakpoint was introduced.

**Conclusion:** no regression was found in source or build, but this is not a claim that live browser overflow, clipping, or layout stacking passed at each requested width. A browser-enabled follow-up remains required.
