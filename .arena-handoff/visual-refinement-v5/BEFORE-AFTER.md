# Before / after evidence — v5

## Capture method

The CI workflow now captures the exact base commit (`c79e35d8cb2d4aa5715e98347dbf5890dc345570`) and the PR worktree in separate fresh production builds with isolated PGlite test data. It uses the repository's existing Chromium/Playwright route-evidence runner and uploads both sets under the `visual-refinement-v5-evidence` artifact. The runner captures the real application at 1440×900 and 390×844 and measures responsive behavior at 320, 360, 390, 768, 1024, 1280 and 1440px (plus existing wider/narrower checks); it never substitutes generated mockups.

The capture code is `scripts/capture-visual-refinement-v5.sh` and `.arena-handoff/capture-route-evidence.mjs`. The latter now supports CI's installed `CHROMIUM_PATH` and can filter route inventories when a focused capture is desired. The CI runner was selected because its Ubuntu image installs the Chromium system libraries absent from this local sandbox.

## Meaningful changes to compare

| Area | Baseline | PR refinement |
|---|---|---|
| Ground and primary surfaces | Page ground and white work surfaces close in value; primary records rely mostly on thin rules | Slightly deeper neutral ground; low, named elevation on the complaint record and municipal monitoring work area, with ordinary panels remaining flat |
| Admin summary figures | Tinted strip, small 11px labels/details and 24px values | One white summary strip, clearer 12px labels/details and 27px values; no per-metric card grid |
| Case identity and history | Shared case header blends into its detail surface; timeline labels its latest entry twice | Narrow institutional-blue edge and subtle elevation; timeline emphasizes the current node without the redundant “Latest” badge and raises metadata to 13px |
| Authentication | Photo and form side have little large-screen surface separation | Contained, restrained form surface on desktop; phone layout remains direct and form-first |

## Evidence paths

Screenshots and machine-readable capture manifests are in `evidence/before/`, `evidence/after/`, `evidence/capture-before.json`, and `evidence/capture-after.json` once the CI evidence job completes. The archived repository images under `../evidence/` are older and are not the v5 comparison set.
