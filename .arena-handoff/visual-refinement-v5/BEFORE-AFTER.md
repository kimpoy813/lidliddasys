# Before / after evidence — v5

## Before

The repository includes genuine application screenshots from earlier handoffs. They are useful references for the original flat surfaces, but their manifest identifies a source earlier than the v5 base; they are **not a fresh capture of commit `c79e35d`**. The public homepage and municipal overview screenshots below were inspected during this audit. They show the rendered app, not generated mockups.

- [Public home, archived before capture](../evidence/before/01-anonymous-desktop.png)
- [Municipal overview, archived before capture](../evidence/before/18-municipal-admin-desktop.png)
- [Sign-in desktop and mobile archive](../auth-v1/screenshots/)

## After

The intended code-level changes are enumerated in [CHANGES.md](./CHANGES.md). **No v5 after screenshot is included.** I attempted to launch bundled Chromium against the running local application, but the executable exits before opening a page because the sandbox lacks `libnspr4.so`; no authentic after image could be captured. Existing `evidence/after/` images predate this v5 work and are not represented as proof of these changes.

The refinement is therefore verified below through source, static and production-build checks; visual before/after image comparison remains an open deliverable. A fresh browser-capable run should capture `/`, `/sign-in`, `/resident`, `/admin/municipal`, `/admin/complaints/[id]`, `/admin/analytics`, and mobile layouts after this branch is available in an environment with Chromium runtime libraries and a disposable seeded database.

## Meaningful changes (source-level)

| Area | Before | After in source | Evidence/limitation |
|---|---|---|---|
| Ground and primary surfaces | Page ground and white work surfaces were close; core content largely used rules only | Neutral ground slightly deepened; one named low-elevation treatment added for primary record/summary areas, while ordinary panels remain flat | Token contrast suite passed; no fresh screenshot |
| Admin metrics | Tinted strip; 11px labels/details and 24px values | Single white summary strip, 12px labels/details and 27px figures; values still actual data | Build and static checks passed; no authenticated visual browser |
| Case identity | Shared record header visually blended into the case body | Narrow blue edge and subtle elevation; resident and staff still share the primitive | Both source routes updated; no populated case capture |
| Timeline | Current event had both a visual node and a “Latest” badge; 12px metadata | Spatially emphasized current node, no redundant pill, 13px metadata | Component review and lint/build passed |
| Authentication | Image/form sides had little desktop tonal separation | Desktop form surface gets neutral backing and contained paper surface; mobile avoids the box treatment | Existing photo and attribution retained; no new screenshot |

These are implementation comparisons, not a visual pixel-diff. The limitation is intentional and explicit rather than filled with mockups or screenshots from an unrelated revision.
