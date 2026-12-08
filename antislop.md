# Anti-slop filter

`DESIGN.md` sets the direction. This file records the recurring patterns that
make an interface feel generated rather than designed and the project's answer
to each one. `e2e-harness/craft.mjs` mechanically checks rules that can be
reliably checked from source; the remaining calls are reviewed by hand.

Study material, not dependencies:

- **unslop** by Damir Sokolovsky (CC BY 4.0) — the nine-pass redline model and
  signs list that informed these rules.
- **Hallmark** — especially tracked capitals, low-contrast text, and competing
  filled buttons.
- **hairline** — a useful empty-state principle: calm explanation and one
  relevant action.

The municipal palette and identity remain the project's own. No external
component library or theme was adopted.

## What good looks like here

- **Task first.** The public home opens with the two real actions—file and
  track—then the searchable service directory. The split is a service entry
  point, not a marketing hero; no public metrics, slogans, or invented claims.
- **The record is the visual.** Show the actual status, date, and next useful
  step. Do not imply the public tracker exposes the full case file.
- **Quiet chrome.** Use rules, neutral surfaces, and the tokenized civic palette.
  Workspace navigation is light and neutral; selected links use a pale tint and
  narrow blue rule. The blue structural field belongs to the footer, not a
  sidebar. The software mark and municipal seal stay separate.
- **A surface earns its place.** Use contained panels only for a distinct task
  or comparison. Prefer tables for comparisons and ruled rows for metadata,
  roles, and sequential reference material.

## The rules

### 1. No colour wash or gradient behind content

Use a flat tokenized field, a hairline rule, or a structural band to separate
content. Do not add light or decoration that carries no information.

*Gate:* `no colour wash or gradient painted by a component`.

### 2. No `transition-all`

Name the properties that change. Avoid animating layout properties on slower
phones.

*Gate:* `no component uses transition-all`.

### 3. Motion only explains a state change

A card may change its border or surface on hover; it may not lift, scale, or
drift. Do not animate page arrival, static data, chart drawing, or decorative
art. Menus, dialogs, and short feedback may transition for 120–180ms; reduced
motion is respected. Looping animation belongs only to loading indicators.

*Gate:* no decorative movement or data animation; named state transitions stay
within 180ms; reduced motion is honored.

### 4. Labels are sentence case, not tracked capitals

Avoid short labels set in uppercase with wide letter spacing. Use sentence case
and let hierarchy come from size, weight, and spacing.

The sole format-cue exception is the public tracking-number input, which mirrors
the code the user enters. Mark that input with
`data-format-cue="tracking-number"`. The harness allows that exact marked field;
it does not exempt the whole tracking page or file. Print letterheads under
`app/print/**` remain document-convention exceptions.

*Gate:* `no tracked-capitals label outside a format cue`.

### 5. No emoji as interface

Choose a line icon when an icon adds meaning. Do not use emoji as a nav item,
card title, or count.

*Gate:* `no emoji used as an icon or a label`.

### 6. One icon set, one weight

Use Lucide throughout. Keep stroke weights within the named set: `1.75`, `2`,
and `3`.

*Gate:* `icon stroke weights come from the set {1.75, 2, 3}`.

### 7. Short strings end without a period

Headlines, labels, field hints, and button text are not sentences. Full prose
keeps normal punctuation.

*Gate:* `field hints and button labels end without a period`.

### 8. Empty states explain and offer one next step

State what is empty and why, then give one relevant action. Use a small
illustration only when it helps explain the state; a no-match result can remain
plain and neutral. Do not use warning or error color for an ordinary search
with zero results.

Examples include notifications with a link to the relevant complaint workspace,
hearings with a direct route to the complaint register, and service search with
one `Clear search` action.

*Gate:* reviewed for relevance and count, because a source pattern cannot decide
whether an action is useful.

### 9. Title and hierarchy are deliberate

Use one semantic H1 per route. Shared page titles follow the type scale in
`DESIGN.md`; section order follows task priority, not the order that is easiest
to code. Keep labels sentence case and controls large enough to use comfortably.

*Gate:* one H1 per route; deliberate mobile order; touch targets at least 44px
where the layout permits.

### 10. Copy says what the system does

Avoid hype, greetings, unsupported guarantees, and claims of complete visibility
or permanent history. Distinguish public status summaries, account-linked case
access, in-system notices, and external delivery. The home's tracking statement
is limited to enabled records; do not claim a service-level commitment. If a
policy depends on a municipal decision, state that it needs confirmation rather
than inventing one.

## When adding a surface

1. Read `DESIGN.md` for the implemented direction.
2. Write the real task, labels, and empty/error states before styling.
3. Apply this filter before the polish pass.
4. Run `node e2e-harness/craft.mjs` and relevant contrast, palette, and
   structure checks. Inspect responsive breakpoints, keyboard/focus behavior,
   and rendered pages on mobile and desktop. Report only checks that actually
   ran. If a rule fires, check whether the rule or implementation is wrong;
   document any deliberate exception in both places.
