# Final visual direction — v5

## Authority and product identity

`DESIGN.md` plus `app/globals.css` are authoritative. The BaraAction identity, Public Sans typeface, existing route information architecture, original ledger illustration, Lidlidda aerial photograph/attribution, and municipal seal remain unchanged. The product mark is not the official seal. Generic Atkinson/blue-slate/one-CTA advice in `ui-ux-pro-max/design-system.md` has been removed and replaced with a pointer to this shipped system.

The art direction is **municipal records in active use**: orderly, calm, institutionally credible, and legible on standard office displays and phones. Structure comes from alignment, rules, tonal groupings and actual content priorities—not card multiplication or invented metrics.

## Elevation and surfaces

| Level | Intent | Implementation |
|---|---|---|
| 0 — ground | Quiet neutral application canvas, distinct from paper | `--background` is a slightly deeper neutral; no ambient gradient or page-wide shadow |
| 1 — content | Reading/work groups use white or restrained tint | Existing `surface-panel`, `panel-tint`, `band-tint`, ruled sections; border only when it clarifies a boundary |
| 2 — primary work | One or two consequential surfaces per task get a fine edge and low shadow | New shared `--shadow-work` and `.surface-work` / `.case-record-surface`; case identity uses `--shadow-xs`; municipal figures use a compact raised strip |
| 3 — overlays | Clear separation above page content | Existing dialog/menu/drawer/toast `--shadow-lg`/`--shadow-xl` and stacking behavior retained |

Elevation is not a default card treatment. It is restricted to the primary case record, case identity header, and key municipal figure strip. Ordinary content remains grounded. No gradients, glass, glow, blur, or hover lift were added.

## Hierarchy and interaction

- Tracking identity/status remains first on both resident and staff case pages; the shared record container now has an intentionally stronger boundary.
- Latest timeline event is marked spatially by its node, not by an extra redundant “Latest” pill. Dates/actors are larger for comfortable reading.
- Municipal figures use clearer label/value/detail scale and a white, slightly raised summary strip; the actual table remains the primary monitoring surface.
- Desktop authentication gets a contained form surface distinct from the photo; mobile keeps a direct, form-first composition. Existing aerial photo and credit remain.
- Row focus receives a clear tonal state; table hover remains quiet and no row movement or decorative transition is used.
- Existing keyboard focus, 44px touch targets where specified, reduced-motion handling, and status semantics remain.

## Palette and type

Public Sans; current navy, institutional blue, heritage gold, cool neutrals and semantic status families only. No private component hex colors were introduced. New shadow is a named token in `app/globals.css`. Existing 4/6/8px radius scale remains authoritative. The neutral background change was contrast-checked.

## Why this is restrained

The app already has deliberate task-specific structure, quality brand artwork, real-data dashboards and a useful role-aware case model. The v5 change uses depth to distinguish the active record from the canvas; it does not flatten the interface by removing all visuals or inflate it with generic cards, chart decoration, badges or a new brand language.
