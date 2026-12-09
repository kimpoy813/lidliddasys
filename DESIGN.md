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
banners, and the two formal print layouts are unchanged.

Use the BaraAction product mark in app chrome. Keep it separate from the
Municipality of Lidlidda seal, which identifies the institution on the about
page and authorized formal documents; the seal is not a software logo. Do not
alter its artwork. Do not use decorative gradients or arrival animations.
Workspace page titles sit directly on the page ground; use a light neutral
sidebar with a pale selected state and a narrow blue rule. Reserve tinted bands
for content that needs grouping, not for another layer of chrome.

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
- Empty states explain why the area is empty and offer one relevant next step.
  A filter with no matches is neutral, explains the result, and offers one
  action to clear it; it is not presented as an error.
- The public ordinance directory searches published ordinance references; draft
  records stay in administration, and repealed entries are opt-in.
- The hearing workspace leads with the next dated appointments and keeps its
  month grid as a secondary view. Do not imply calendar synchronization or
  reminders.
- Printed records use A4 layout, repeating table headings and browser-managed
  pagination; never hardcode a page count.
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
is reserved for circular marks such as dots and avatars. Content panels rely on
1px borders, not shadows. Restrained shadow is reserved for overlays such as
menus, dialogs, and notifications.

## Checks

Run the relevant checks after changing a shared surface or token:

- `npm run lint`
- `npm run build`
- `node e2e-harness/craft.mjs`
- `node e2e-harness/contrast.mjs`
- `node e2e-harness/palette.mjs http://localhost:3000` with the app running
- `node e2e-harness/structure.mjs http://localhost:3000` with the app running
