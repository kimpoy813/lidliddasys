# BaraAction visual / UX audit — v5

**Audit target:** working tree based on `c79e35d8cb2d4aa5715e98347dbf5890dc345570` (`arena/3b804254-lidliddasys`). Source review covered every route group and shared shell/component tree; high-impact routes were also checked against existing genuine repository screenshots and route evidence. This is a source-and-artifact audit, not a claim of a fresh authenticated browser walk-through.

## Findings, prioritized

### P0 — visual depth and contrast between work contexts
- The ground (`--background`) and most working surfaces were close in value, while common records were built from the same white fill, thin border and 8px radius. Case headers, case detail bodies, and ordinary content groups consequently had little distinction.
- The token sheet defined several shadow levels but effectively reserved them all for overlays. Important work areas (a complaint record and the administrative summary strip) did not have an intentional, named elevation treatment.
- The administrative metric strip was a tinted bar with compact 11px labels/details and 24px figures. In the inspected municipal-overview screenshot, the five measures read as one muted band rather than clear summary figures.

### P1 — task hierarchy and scanability
- The shared case header already placed tracking ID and status first, but its white surface blended into the record body. Resident and staff details shared the same structure, making the lack of a distinct record boundary especially visible across both roles.
- The shared timeline correctly showed chronological entries and current state, but repeated a “Latest” tag alongside an already visually marked last event. Its 12px date/actor line was smaller than surrounding body copy.
- Authentication correctly retained the Lidlidda aerial image and form-first content, but its large-screen form side and the form surface had little tonal separation. The photo-credit link is much smaller than other important reading text; it remains a secondary rights attribution, not a primary control.

### P2 — route-specific structure
- Public home is correctly task-first and keeps the original ledger SVG; the public service directory uses ruled rows rather than six floating cards. This is a deliberate strength, not a reason to add more cards. The screenshot still showed a notably pale, flat hero and page transition; the refinement keeps that established composition rather than replacing it with a marketing hero.
- Public information routes use page-specific copy/artwork and keep tracking directly adjacent to its form. No reason was found to force them into one generic dashboard or landing template.
- Resident dashboard already derives counts from owned records, highlights cases awaiting resident confirmation, and uses a responsive table/list. A more significant redesign would require populated authenticated route review, which the local sandbox could not provide in a real browser.
- Admin overview already keeps its table central and analytics separate; that separation is preferable to adding dashboard charts. Existing chart panels have summaries and actual-data series; chart content was not fabricated or duplicated.

## Preserved strengths / constraints

- Public Sans, institutional navy/blue, restrained gold, semantic status colors, original artwork and separate official seal are already present.
- Complaint ownership checks, staff scope, hearing/KP/IDR flows, localization, print, and responsive shell behaviors are established in source and must remain intact.
- The existing design guides conflict: `ui-ux-pro-max/design-system.md` prescribed Atkinson Hyperlegible, another palette, and a single-CTA marketing page. That guidance has been retired in favor of shipped Public Sans and `DESIGN.md`.

## Audit method and limits

Reviewed public, auth, resident and admin route trees; shared shell, surface, stat, chart, timeline, status, empty-state and button primitives; global tokens; route-evidence artifacts; and the existing craft/contrast/brand checks. Inspected actual repository screenshots of the public home and municipal overview. A fresh browser capture was attempted after starting the local app, but bundled Chromium could not start because this environment lacks `libnspr4.so` (and other browser runtime libraries). Do not treat archived screenshots from older handoffs as v5 after evidence; details are in `BEFORE-AFTER.md` and `REMAINING-ISSUES.md`.
