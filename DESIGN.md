# BaraAction Design Direction

This document describes the shipped interface. When implementation and guidance
conflict, update one deliberately and keep the other in sync; do not preserve a
specification the product no longer follows.

## Product and audience

BaraAction is the complaint-recording and case-management service of the
Municipality of Lidlidda, Ilocos Sur. Residents use it to file or follow a
complaint; barangay and municipal staff use it to review and update records.
The interface should be calm, direct, and usable on ordinary office computers
and mobile phones.

## Visual language

Use a civic records language: paper surfaces, clear hierarchy, restrained rules,
and readable status information. The public home starts with a searchable list
of tasks, not a marketing hero or a block of promotional metrics. Service links
are presented as a ruled directory. Role descriptions use a ruled list; use a
card only when grouping or comparing the content benefits from a distinct
surface. Data that invites comparison belongs in a table.

Use the BaraAction product mark in app chrome. The municipal seal identifies the
institution on formal municipal material; it is not a substitute for the
software mark. Do not invent municipal photography or use decorative gradients.
Workspace page titles sit directly on the page ground; reserve tinted bands and
contained panels for content that needs grouping, not for another layer of chrome.

## Layout and interaction

- Public content uses the 1200px container and shared page gutters. The service
  directory is the first task on the home page.
- Auth pages keep the form primary. Supporting copy describes account scope,
  not generic product benefits.
- Controls and links have a visible keyboard focus treatment. Interactive
  targets should be at least 44px high where the layout permits.
- Empty states explain why the area is empty and offer one relevant next step.
  A filter with no matches is neutral, explains the result, and offers one
  action to clear it; it is not presented as an error.
- Use motion only for state feedback. No decorative hover lift, scale, looping
  animation, or color wash.

## Palette and contrast

Color is tokenized in `app/globals.css`. The 60/30/10 split is a visual budget:
neutral surfaces carry reading, tinted civic fields organize sections, and the
saturated action blue marks controls and current state. `e2e-harness/palette.mjs`
checks the token families, ramp direction, raw blue usage, and a generous band
for rendered background counts. Those counts are a proxy, not a measurement of
painted pixel area.

The accent, information, navy, steel, semantic, and neutral roles have separate
jobs. Red, green, and amber communicate state; they are not section colors.
Components use tokens instead of private hex values. Contrast pairs in
`e2e-harness/contrast.mjs` resolve from the shipped CSS tokens and check 4.5:1
for text and 3:1 for selected non-text marks. This is a token-level gate, not a
browser audit of every rendered combination; new combinations still need
review.

## Typography and geometry

The interface loads the self-hosted Public Sans variable family through
`@fontsource-variable/public-sans` in `app/layout.tsx`. Both body copy and
headings use that family through `--font-sans` and `--font-heading` in
`app/globals.css`; there is no Inter font dependency. Body text defaults to
15px with a 1.6 line height. Public prose is generally 14px or larger, while
compact table metadata may be smaller. Use the `tnum` class for tracking
numbers, dates, and aligned figures.

Shared corner tokens are 4px, 6px, and 8px (`--radius-sm`, `--radius-md`, and
`--radius-lg`). Main controls and panels use those modest radii; full rounding
is reserved for circular marks such as dots and avatars. Shadows are low
contrast and supplementary to borders, not a substitute for structure.

## Checks

Run the relevant checks after changing a shared surface or token:

- `npm run lint`
- `npm run build`
- `node e2e-harness/craft.mjs`
- `node e2e-harness/contrast.mjs`
- `node e2e-harness/palette.mjs http://localhost:3000` with the app running
- `node e2e-harness/structure.mjs http://localhost:3000` with the app running
