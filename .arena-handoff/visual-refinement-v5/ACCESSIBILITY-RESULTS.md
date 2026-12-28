# Accessibility results — v5

## Checks run

- `npm run lint` — passed.
- `node e2e-harness/contrast.mjs` — 28/28 token-level contrast pairs passed after the background change. This validates documented pairs, not every rendered component/state.
- `node e2e-harness/craft.mjs` — 42/42 passed, including public typeface consistency, shared radius scale, focus-related patterns and icon-only naming rules.
- Existing route/keyboard/interaction behavior was not removed or replaced. Table `:focus-within` now provides a tonal row cue without relying on hover alone.

## Refinements

- Admin metric labels and detail labels were increased from 11px to 12px; timeline date/actor metadata increased from 12px to 13px.
- Timeline current-state emphasis is conveyed by its emphasized node, not an additional “Latest” label. Status labels remain available.
- The page-ground change preserves high contrast with primary text (14.67:1 in the token suite).
- Existing visible focus treatment, semantic status colors, keyboard-capable links/buttons, touch-target utilities and reduced-motion stylesheet remain in place.
- Official seal and original brand assets were not edited.

## Limitations

No browser-driven keyboard/focus, screen-reader, zoom/reflow, touch-target measurement, accessibility tree, or automated WCAG scan was run for v5. The Chromium capture attempt failed before launch due to missing `libnspr4.so`. Token-level contrast and static source checks are not a substitute for that review.
