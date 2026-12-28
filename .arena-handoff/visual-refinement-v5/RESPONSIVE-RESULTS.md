# Responsive results — v5

## Required widths

Required v5 widths: **320, 360, 390, 768, 1024, 1280, 1440px**.

| Check | Result |
|---|---|
| Source-level mobile treatment | Reviewed. Existing mobile resident/admin shells, forms and adaptive tables were preserved. Auth refinement is behind `min-width: 1024px`, leaving phone layout rules in place. |
| 320 / 360 / 390 / 768 / 1024 / 1280 / 1440px browser capture | Passed for baseline and PR capture on GitHub Actions run [50759856463](https://github.com/kimpoy813/lidliddasys/actions/runs/50759856463). Machine-readable measurements are in the `visual-refinement-v5-evidence` artifact. |
| Authenticated route / locale coverage | Post-change capture passed 50 role-route cases and 150 localized role-route cases, with 0 failed cases. |
| Coarse-pointer controls | Post-change capture passed 50 role-route control scans after fixing the notification delete target and complaint-selection hit areas. |
| Existing archived responsive evidence | Earlier manifests include widths 320, 360, 390, 430, 768, 1024, 1280, 1440 and 1920px, but those are historical and not used as the v5 result. |
| Build-level responsive/CSS validity | `npm run build` passed in the same CI run. |

## Responsive risks considered

- Auth card max widths were increased to offset desktop-only padding, preserving a 420px/620px content width. The layout switches at 1024px and does not add the panel at phone widths.
- Existing resident bottom navigation and safe-area padding were not touched.
- Case-record typography, stat strip, table header and shell navigation rely on existing responsive grid/overflow patterns.
- No globally increased fixed width, page-level min-width, or new breakpoint was introduced.
- Complaint checkboxes remain visually 16px but their associated labels provide square 44px hit areas, including compact table and narrow-screen record layouts.

**Conclusion:** the authenticated Chromium capture passed its route, locale, overflow and coarse-pointer quality gates on the post-change build. Full assistive-technology and manual keyboard/zoom review remains outside this automated measurement.
