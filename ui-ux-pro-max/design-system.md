# BaraAction — design-system reference

> **Authority:** `../DESIGN.md` and the tokens/components shipped in `../app/globals.css` are the single source of truth. This file previously contained generic recommendations (Atkinson Hyperlegible, a different slate/cyan palette, and a single-CTA landing-page pattern) that conflict with the actual product. Those recommendations are retired; do not use them to restyle BaraAction.

## Product-specific direction

BaraAction is the municipal complaint-record and case-management service of Lidlidda, Ilocos Sur. Keep the established BaraAction identity, information architecture, original ledger artwork, Public Sans font, and official municipal seal artwork unchanged. The product mark and seal are separate assets with separate roles.

Use a calm civic-records visual language: neutral page ground, readable paper surfaces, restrained institutional blue, sparing heritage gold, and semantic colors only for real status meaning. Public pages are task-first service information; authentication keeps the form primary; resident pages answer complaint status and next action; staff pages prioritize records, filters, tables, hearings and auditable case history. Do not force every route into one marketing or dashboard template.

## Surface and elevation policy

Follow the explicit Level 0–3 system documented in `DESIGN.md` and tokenized in `app/globals.css`:

- **Level 0:** neutral application ground; no decorative wash.
- **Level 1:** white or lightly tinted reading surfaces; use contrast and rules before borders.
- **Level 2:** only the primary work area on a route (for example, a case record, its identity header, or a compact metric strip) receives the named low elevation tokens. Never shadow every card.
- **Level 3:** menus, dialogs, drawers and toasts use the existing overlay depth and stacking rules.

Use 4/6/8px radius tokens, Public Sans, the current color ramps, and existing semantic aliases. Prefer the shared primitives where they already fit. Do not add raw hex colors, private shadow values, gradients, large rounded containers, or decorative animation.

## Interaction and accessibility

Keep visible focus, keyboard semantics, touch targets, reduced-motion support, responsive behavior, localization and print behavior. Hover should communicate a useful state rather than move a surface. Empty states must explain the actual condition and offer a relevant action. Preserve data authorization and all workflow behavior; design work must not turn real pages into static mockups.

## Change control

When a recommendation conflicts with the runtime or `DESIGN.md`, the shipped BaraAction system wins. Update `DESIGN.md` when a deliberate system-level visual decision changes, and keep this file as a short index rather than a second palette or competing design specification.
