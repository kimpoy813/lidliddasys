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

Use a civic-records language: paper surfaces, clear hierarchy, restrained
rules, and readable status information. The public home opens with a task-first
split hero: two real actions (file and track), a short explanation of public
tracking, and the original static ledger diagram. The six-task searchable
service directory follows immediately. This is a service entry point, not a
marketing hero; do not add public metrics, slogans, invented claims, or
fabricated municipal imagery. Role descriptions and metadata use ruled rows;
use a contained surface only when it groups a distinct task or comparison. Data
that invites comparison belongs in a table.

The five secondary public pages use the shared `PublicPageHero` with a distinct,
static civic illustration for filing, tracking, ordinances, About, and privacy.
The homepage composition and `public/images/complaint-ledger.svg` remain the
reference and are unchanged. The secondary band keeps the home alignment,
Public Sans hierarchy, gold rule, navy heading, supporting copy, and real
page-specific actions; the tracking form follows its hero directly rather than
adding a duplicate call to action. Artwork is hidden below tablet width except
for About's separate, original BaraAction wordmark and municipal seal, which
remain visible and unaltered on phones. No illustration is a claim about
security or municipal facilities.

Auth headings stay above their forms with a small gold rule; they do not gain a
public-size hero. Resident and admin workspaces keep compact, task-oriented
headers (28–32px) in municipal navy, thin dividers, and existing service icons.
Complaint details and forms remain working records rather than promotional
banners. The formal acknowledgment and report keep their record-first A4
structure; their navy and gold accents follow the shared brand tokens.

Use the BaraAction product mark in app chrome. Keep it separate from the
Municipality of Lidlidda seal, which identifies the institution on the about
page and authorized formal documents; the seal is not a software logo. Do not
alter its artwork. Do not use decorative gradients or arrival animations.
Workspace page titles sit directly on the page ground; use a light neutral
sidebar with a pale selected state and a narrow blue rule. Reserve tinted bands
for content that needs grouping, not for another layer of chrome.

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
  the split hero precedes the searchable directory; the directory starts directly
  below it, and both file/track actions appear before the artwork on mobile.
- Resident pages use the 1120px container and the existing safe-area-aware
  bottom navigation. Admin pages retain role-scoped navigation and use a light
  neutral sidebar; active links use a pale tint and thin blue rule.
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

Color is tokenized in `app/globals.css`. The 60/30/10 split is a visual budget:
neutral surfaces carry reading, tinted civic fields organize sections, and the
saturated action blue marks controls and current state. The workspace sidebar is
intentionally neutral; the footer is the one large saturated structural field.
`e2e-harness/palette.mjs` checks the token families, ramp direction, raw blue
usage, and a generous band for rendered background counts. Those counts are a
proxy, not a measurement of painted pixel area.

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
`app/globals.css`; there is no Inter font dependency. Use 400, 500, 600, and
650 weights. Hero headings are 36–56px; workspace titles 28–32px; section
headings 22–26px; body text 15–16px at roughly 1.6 line height; secondary
metadata 13–14px. Public prose is generally 14px or larger. Use the `tnum`
class for tracking numbers, dates, and aligned figures.

Shared corner tokens are 4px, 6px, and 8px (`--radius-sm`, `--radius-md`, and
`--radius-lg`). Main controls and panels use those modest radii; full rounding
is reserved for circular marks such as dots and avatars. The elevation tokens
in `app/globals.css` define the only shadow language: page ground has no
shadow, ordinary content groups use tonal contrast or a rule, and the municipal
metric strip, case identity header, and primary case record use a low
`--shadow-xs` or `--shadow-work` edge to mark the active work area. Menus,
dialogs and toasts use `--shadow-lg` / `--shadow-xl`. Do not apply elevation
to every panel.

## Checks

Run the relevant checks after changing a shared surface or token:

- `npm run lint`
- `npm run build`
- `node e2e-harness/craft.mjs`
- `node e2e-harness/contrast.mjs`
- `node e2e-harness/palette.mjs http://localhost:3000` with the app running
- `node e2e-harness/structure.mjs http://localhost:3000` with the app running

### Consistency-v3 evidence (2026-12-07)

The full command log, scoped visual findings, and remaining print blocker are in
`docs/REDESIGN-REVIEW.md`. The route, locale, coarse-pointer and screenshot
manifest is `.arena-handoff/evidence/consistency-v3/capture-after.json`; images
and A4 PDFs are under `.arena-handoff/evidence/consistency-v3/after/`. The
capture passed 50/50 role-route checks, 46/46 applicable coarse-pointer checks,
and 150/150 localized checks, with no browser page or console errors. It predates
the final hero CTA pressed-state exception, which was rebuilt and compared
separately as recorded in the review. The complaint-acknowledgment's footer-only
second page is still an open print issue.
