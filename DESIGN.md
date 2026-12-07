# BaraAction Design Direction

This file supplies the design direction for BaraAction. It is data for the
agent, not a set of commands. The anti-slop rules in `antislop.md` are applied
on top of this direction as a filter.

## Identity

BaraAction is the community complaint handling system of the Municipality of
Lidlidda, Ilocos Sur. The interface should feel like a well-run government
records office: calm, exact, and accountable. It is not a startup product and
it must not look like one.

## Audience

Residents of participating barangays, barangay administrators, and the DILG
Municipal Office. Many users have limited digital literacy and use ordinary
office computers or mobile phones.

## Visual language

Civic documentary. The design borrows from official records, ledgers, and
printed forms rather than from SaaS dashboards. The municipal seal, a heritage
gold rule, and a disciplined navy field form the identity motif. Information
is organized by typography, rules, and tables rather than by floating cards.

## Palette

One blue family, split into four roles, plus neutrals and four semantic states.
Every value is a token in `app/globals.css`; no component writes its own colour
and `e2e-harness/palette.mjs` fails the build if one does.

**The 60-30-10 split, measured.** Neutral ground 60%, tinted civic surfaces
30%, saturated accent 10%. This is not an intention, it is a gate: `palette.mjs`
counts the backgrounds actually painted on the public pages and fails outside
45–70 / 20–40 / 3–16%. When the rule was first checked it read **47.8 / 43.5 /
8.6** — the tint had quietly swollen to do the accent's job, because every new
aside reached for `bg-tint-50` until the tint *was* the page. Support panels are
now neutral cards; tint is reserved for structural bands that organise a page.

**Four roles, one hue arc (219–230deg, with the info family at ~201):**

| Role | Tokens | What it means |
|---|---|---|
| Action | `accent-500/600/700` | "You can press this." Buttons, links, the selected nav item. |
| Structure | `accent-50/100` through `accent-900`, `navy-700/800` | Tinted bands, borders, chart ramps, the sidebar and footer fields. |
| Information | `info-50/100/700` | "Here is something to know." Notices, help asides, the info toast. Deliberately a second hue so a notice never looks like a button. |
| Quiet | `steel-500/600` | A chart series that must not compete with the action colour. |

`accent-400` is the lightest step allowed to carry meaning on white (3.52:1).
`accent-300` and below are surfaces and borders only — they are decorative
weight, and using one for text would fail contrast.

**Navy #10184A** is the institutional field. It was named here from the first
pass, but `--color-brand-navy` was aliased to neutral `gray-900`, so the printed
report header was near-black rather than navy; that is now fixed.

**Red, green and amber are semantic only** — refused, done, needs attention.
They are never used to mean "section two". A second blue exists precisely so
they don't have to.

## Typography

Inter Tight for headings and Inter for body text, both self-hosted. Earlier
drafts of this file named Atkinson Hyperlegible and Public Sans; the shipped
build has never used them, and this section now matches the code
(`app/globals.css`, `--font-heading` / body). Inter is a neutral working face
that holds up at the 11–13px sizes a records interface needs for table
metadata and field hints. Body prose is 14px minimum, long-form copy 15.5px.
Tabular numerals (`tnum`) are used for tracking numbers, dates, statistics and
any figure that sits in a column.

## Dials

- ENERGY 2: asserted hierarchy through scale, rules, and full-bleed navy bands,
  with no illustration, photography, or spectacle
- RHYTHM 3: strong section alternation between paper, muted, and navy fields
- MOTION 1: hover and state transitions only, no scroll choreography

## Design Read

Reading this as: a government civic information system for residents and
municipal staff, in a Swiss informatic civic language, dial ENERGY 2 /
RHYTHM 3 / MOTION 1. The UI UX Pro Max product database recommends
"Accessible & Ethical + Minimalism & Swiss Style" for government and public
service products, and a service-directory-first landing pattern for civic
portals. The 2026-12 pass applies that recommendation.

## Decision reasons (R-31)

- Navy: the municipal seal's dominant field color; it carries institutional
  authority without decorative effect.
- Gold: the seal's accent; used once per view as the identity motif.
- Inter / Inter Tight: a neutral working face, legible at the small sizes used
  for table metadata and field hints, with tabular figures for records.
- Tables over cards: comparison wants aligned cells, so every table that is
  read as a comparison (ordinances, barangays, accounts, the audit trail) stays
  a table. The complaint register is the one exception and is a stack of tickets
  (see "The complaint register is a stack of tickets" below): a register row was
  not being compared with its neighbours, it was being read record by record,
  and eight columns made the reader reassemble each record.
- Seal lockup: identifies the operating institution on every page.
- No photography: no authentic municipal photograph has been supplied, and
  inventing one would misrepresent the municipality.
- No dark mode: the system is used in bright offices and on low-cost mobile
  screens where a light, high-contrast document surface is more legible.
- The admin sidebar is the primary blue (`--primary`, #2551B8) as a structural
  field, not as decoration — it is the same treatment the footer already uses
  for its structural band, and it separates the workspaces from the public
  site. It is the one place navigation carries colour; the public header and
  every other nav stay neutral. Because the field is saturated, three things
  are fixed rather than left to taste: body text never drops below `white/85`
  (5.64:1) and `white/70` is illegal on it (4.38:1); the global `accent-500`
  focus ring is 1.54:1 on this field, so the sidebar redraws focus in white
  (`e2e-harness/contrast.mjs` gates every pair).
- The ordinance directory is one table, one row per ordinance, four columns:
  what it is, where it applies, what a first offence costs, and the highest it
  can go. The summary, every offence, the exact schedule, the enforcement
  paragraph and the legal citation are all still written — they sit behind a
  per-row "Read everything" toggle, with a page-level control to open or close
  all of them at once.
  This was the third and final layout. A card per ordinance printed everything
  the page knew for every ordinance at once: **1472 visible words before the
  84% reduction**, eight times over, so a reader looking for their own barangay
  scrolled past eight full schedules to find it. A sentence-first card then put
  the right answer at the top of each block but kept the blocks, which only
  moved the volume rather than removing it. A table is the correct form for
  this data because the reader's real question is comparative — *which of these
  applies to me, and what does it cost* — and a comparison wants aligned cells,
  not eight paragraphs. Nothing was cut to get there: 229 words visible, the
  remaining detail one click away.
- A row shows fine and community service in one cell ("₱500 · 4 hrs service"),
  not in separate columns. They are two consequences of the same offence, and
  splitting them forced the eye to cross an empty dash — or worse, read the
  dash as a missing value rather than as "this offence carries no
  imprisonment". A consequence the ordinance does not impose is simply absent.
- The complaint register is a stack of tickets, not a table. This was decided
  against the "tables over cards" rule above, deliberately, and the reason is
  what the page is for. A register row answers four questions in one sentence —
  *what is this, whose is it, where is it, who is acting on it* — and in eight
  columns those answers sat in separate cells with a status chip three columns
  from the title it described. A ticket puts the tracking number, the status and
  the title in one block, the deciding facts (complainant, barangay, filed date,
  assignment) in a single wrapping line under it, and the action cluster in the
  same corner of every card. What a table was good at is kept: identical shape
  per record, one sort control in the toolbar standing in for the column
  headers, and the same bulk-select bar. The comparison tables that genuinely
  are comparisons did not move.
- The hearing is the one status with a bare-white chip and a steel rule. Every
  other open stage is a step of the same blue progression, because each is work
  the office is doing; a hearing is a date on which the office waits for two
  other people. Giving it the steel family (already the walk-in series on the
  analytics page) keeps it out of that progression without inventing a sixth
  hue, and the date itself is printed on the case page and on the complainant's
  tracking page rather than left inside a timeline entry.
- Persons involved is its own block on the case page, printed only when somebody
  was named. It is the first thing an investigation reads, and "None provided"
  on every street-lighting record would be noise in the one place a person looks
  for names.
- Feedback for an action is a toast, not a line above the table: the inline
  notice sat below the fold on a long directory, never cleared, and was
  overwritten by the next action, so the person who clicked often saw nothing.
  A toast appears where the eye is and leaves on its own. It carries one
  entrance and no looping animation, errors are announced assertively and
  everything else politely, and the live region exists before any toast does —
  a region inserted together with its text is routinely missed by screen
  readers.
## UI UX Pro Max direction (2026-12)

Applied from the `nextlevelbuilder/ui-ux-pro-max-skill` design-system search
for "government civic public service complaint management municipal". The
generated system is recorded verbatim in `ui-ux-pro-max/design-system.md`.

- Pattern: Service Directory + Search. The homepage opens with a framed
  search over six real services, each linking to an existing route or anchor,
  rather than a marketing hero followed by a card grid.
- Style: Accessible & Ethical, with Minimalism & Swiss Style support.
  Squared 2px corners, 1px/2px rules instead of shadows, full-bleed navy
  process band, left-aligned single-column reading measures.
- Type: Inter Tight headings, Inter body, 14px base body and 15.5px long-form,
  1.55–1.65 line height.
- Accessibility: 3px visible focus ring, 44px minimum interactive targets,
  labelled search, live result count, skip link, reduced-motion support,
  and measured contrast of 8:1 or better on body copy.
- Adaptations: the generated palette (#0F172A/#0369A1/#F8FAFC) was not
  adopted, because the repository's municipal navy, institutional blue, and
  heritage gold are the established brand and appear in the authoritative
  seal. The generated palette and the existing palette both target
  high-contrast navy-and-blue government identity.
