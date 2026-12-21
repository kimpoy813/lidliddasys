# Before / after evidence — v5

## Capture method and result

The CI workflow captures the exact base commit (`c79e35d8cb2d4aa5715e98347dbf5890dc345570`) and the PR build in separate fresh production builds with isolated PGlite test data. It uses the repository's real Chromium/Playwright runner, not generated mockups. Each stage captures 1440×900 and 390×844 screenshots and measures responsive behavior at 320, 360, 390, 768, 1024, 1280 and 1440px (with existing wider/narrower checks).

**Fresh before/after capture completed successfully** for PR commit `8fb93b8` in GitHub Actions run [50759856463](https://github.com/kimpoy813/lidliddasys/actions/runs/50759856463). The `visual-refinement-v5-evidence` artifact (30,919,698 bytes; artifact ID `17421287496`) contains the real screenshots and machine-readable route/responsive manifests. Both baseline and after stages completed; the post-change audit passed its role-route, coarse-pointer and locale gates. Download the artifact from the run's **Artifacts** section.

I could not download/view the artifact inside this sandbox because GitHub redirects artifact downloads to a signed external storage host that is not reachable here. Thus the screenshots were genuinely captured and uploaded, but I have not personally inspected their pixels in this environment. The local bundled Chromium is also missing runtime libraries including `libnspr4.so`; CI's installed Chromium resolved the capture limitation.

Capture code: `scripts/capture-visual-refinement-v5.sh` and `.arena-handoff/capture-route-evidence.mjs`. The harness seeds only its disposable fixture data through authorized APIs. Compatibility verification routes are checked for their current direct redirect behavior. Baseline visual issues are retained as comparative evidence without blocking the post-change quality gate.

## Meaningful changes to compare

| Area | Baseline | PR refinement |
|---|---|---|
| Ground and primary surfaces | Page ground and white work surfaces close in value; primary records rely mostly on thin rules | Slightly deeper neutral ground; low, named elevation on the complaint record and municipal monitoring work area, with ordinary panels remaining flat |
| Admin summary figures | Tinted strip, small 11px labels/details and 24px values | One white summary strip, clearer 12px labels/details and 27px values; no per-metric card grid |
| Case identity and history | Shared case header blends into its detail surface; timeline labels its latest entry twice | Narrow institutional-blue edge and subtle elevation; timeline emphasizes the current node without the redundant “Latest” badge and raises metadata to 13px |
| Authentication | Photo and form side have little large-screen surface separation | Contained, restrained form surface on desktop; phone layout remains direct and form-first |
| Touch access | Several 32–36px controls and bare 16px complaint selection boxes fail coarse-pointer target checks | Notification controls remain at least 44px; complaint selection checkboxes have 44px label hit areas without enlarging the visible checkbox |

## Evidence paths

The fresh files are in the run artifact under `evidence/before/`, `evidence/after/`, `evidence/capture-before.json`, and `evidence/capture-after.json`. The archived repository images under `../evidence/` are older and are not the v5 comparison set.
