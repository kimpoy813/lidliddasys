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

A modern civic product: a cool light ground, white cards with soft elevation,
and one navy "ink" field that frames the interface. The ink field carries the
workspace sidebar, the public page heroes and the footers. It is applied with
the `.theme-ink` class, which remaps the semantic tokens so shared components
stay legible without per-component colour classes. Do not use decorative
gradients, arrival animations, public metrics, slogans, invented claims, or
fabricated municipal imagery.

- **Public:** white sticky header with pill navigation (current page is a navy
  pill), navy hero with the existing line illustration on a white card, then the
  task content. The home page keeps its two real actions (file and track)
  above the service directory.
- **Auth:** the town photograph beside a raised form card.
- **Workspaces:** navy sidebar with a solid blue current item, translucent top
  bar, and type-only page headers (no per-page icons). Figures are individual
  cards with a tinted icon chip; filters sit in one `toolbar-panel`; records sit
  in a `surface-panel` table.

Use the BaraAction product mark in app chrome (inverse on ink). Keep it separate
from the Municipality of Lidlidda seal and do not alter the seal artwork.

## Complaint flow

The complaint path is the product, so it has one shape from filing to closing:

- Filing is a three-step form (information, incident, review) with a compact
  stepper at the top. Each step keeps a short label for phones, states whether
  it is completed, current or not started, and stays a button so a person can go
  back and fix an answer. The review step lists every answer with a "Change"
  action, then the confirmation checkbox. The confirmation screen leads with the
  tracking number and offers the next action that fits the channel: print the
  acknowledgment for a walk-in, open the case for a resident.
- Case pages are one record column. `RecordSection`, `RecordCard` and
  `RecordField` in `components/ui/surface.tsx` define the gutter, heading and
  fact layout for both the resident and the staff case page, so the two halves of
  the same record share a left edge and a rhythm.
- The resident progress panel (`components/complaint/progress.tsx`) always lands
  on one of the four stages. Records that still carry an earlier label
  (`Rejected`, `Closed`, `Hearing Scheduled`) are normalised for the stage, and
  a declined case shows "Not accepted" with the recorded reason instead of
  "Work is underway".
- `StatusBadge` renders a historical label in its own tone, never as the success
  green of `Resolved`.
- The case history is one component (`components/complaint/timeline.tsx`): staff
  see who recorded each entry and residents do not, but the list itself is the
  same.
- A status change is limited to the four stages the API accepts. Marking a case
  Resolved requires a resolution note; that note is stored with its date, shown
  to the complainant, added to the timeline and sent in the notification. Calling
  a hearing remains its own action with a date and venue.
- The register is a table at desktop width and a row-card list below it; search,
  filter and sort apply from one toolbar, and each active filter is a chip that
  removes only itself.

## Layout and interaction

- Public content uses the 1200px container and shared page gutters. On `/`,
  the split hero precedes the searchable directory and both file/track actions
  appear before the artwork on mobile.
- Resident pages use the 1120px container and the safe-area-aware bottom
  navigation. Admin content is capped at 1500px beside the role-scoped sidebar.
- Auth pages keep the form primary. Supporting copy describes account scope,
  not generic product benefits.
- Controls and links have a visible keyboard focus treatment. Interactive
  targets should be at least 44px high where the layout permits.
- Public hero actions remain 48px high. When a hero link uses the shared
  `ButtonLink`, preserve the approved anchor appearance: no generic 1px pressed
  translation or shadow on `.civic-ledger-hero__action`; keep the existing hover
  colors, dimensions and spacing.
- Empty states explain why the area is empty and offer one relevant next step.
  A filter with no matches is neutral, explains the result, and offers one
  action to clear it; it is not presented as an error.
- The public ordinance directory searches published ordinance references; draft
  records stay in administration, and repealed entries are opt-in.
- The hearing workspace leads with the next dated appointments and keeps its
  month grid as a secondary view. Do not imply calendar synchronization or
  reminders.
- Printed records use A4 layout, repeating table headings and browser-managed
  pagination; never hardcode a page count. The complaint acknowledgment is a
  one-page handout, so its print rhythm is compressed (inter-block gaps, table
  and box padding, signature underline gap) so a short description stays on a
  single A4 sheet; the `break-inside` rules still let a long description flow
  to a second page when the record genuinely needs it. The 2026-12-07 visual
  audit recorded the acknowledgment's orphan-footer second page; that pagination
  defect is addressed in `app/globals.css` (see `docs/REDESIGN-REVIEW.md`).
- Use one semantic H1 per route. Workspace titles are 28–32px; section headings
  are 22–26px; body text is 15–16px; secondary metadata is 13–14px.
- Keep motion to state transitions of 120–180ms. No page-arrival effects, chart
  drawing, hover movement, looping decoration, or color wash; respect reduced
  motion.

## Palette and contrast

Color is tokenized in `app/globals.css`: slate neutrals carry reading, blue
tints organize sections, saturated blue marks actions, and navy is the single
structural field. `e2e-harness/palette.mjs` checks the token families and ramp
direction; `e2e-harness/contrast.mjs` checks the text pairs, including the ink
scope.

The accent, information, navy, steel, semantic, and neutral roles have separate
jobs. Red, green, and amber communicate state; they are not section colors.
Components use tokens instead of private hex values. Contrast pairs in
`e2e-harness/contrast.mjs` resolve from the shipped CSS tokens and check 4.5:1
for text and 3:1 for selected non-text marks. This is a token-level gate, not a
browser audit of every rendered combination; new combinations still need
review.

## Typography and geometry

The interface loads the self-hosted Plus Jakarta Sans variable family through
`@fontsource-variable/plus-jakarta-sans` in `app/layout.tsx`. Body copy and
headings share it through `--font-sans` and `--font-heading`. Page titles are
800 weight, section headings 700, controls 600. Hero headings are 36-56px,
workspace titles 28-32px, body 15-16px, metadata 13-14px. Use the `tnum` class
for tracking numbers, dates, and aligned figures.

Corner tokens are 8px, 10px and 16px (`--radius-sm`, `--radius-md`,
`--radius-lg`): controls use 10px, cards 16px; full rounding is for pills and
circular marks. `--shadow-sm` lifts ordinary cards, `--shadow-work` marks the
primary record, and `--shadow-lg` / `--shadow-xl` are for menus and dialogs.

## Checks

Run the relevant checks after changing a shared surface or token:

- `npm run lint`
- `npm run build`
- `node e2e-harness/craft.mjs`
- `node e2e-harness/contrast.mjs`
- `node e2e-harness/palette.mjs http://localhost:3000` with the app running
- `node e2e-harness/structure.mjs http://localhost:3000` with the app running
