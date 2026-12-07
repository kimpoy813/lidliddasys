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

## Visual language — "Ledger" (2026-12)

The system is named for the thing it is: a records office. The page is a sheet
of warm paper, the structure is ink, and the only colour that behaves like a
stamp is vermilion. Nothing floats, nothing lifts, and nothing is rounder than a
2px corner. Information is organised by rules, rules of type, and numbered
dockets — not by cards with shadows.

Three things carry the identity:

1. **A paper ground with ink plates.** Warm paper (`--paper-50 #FAF8F3`, ground
   `#F6F3EC`) with true ink text (`--ink-900 #141310`) rather than the cool
   navy-grey the previous edition used. The admin sidebar, the footer and the
   auth statement panel are ink-navy **plates** (`--field #0F1C31`) — the same
   field on all three, gated by `palette.mjs`.
2. **One vermilion stamp.** `--stamp-600 #B23A22` is reserved for the thing that
   needs a person: the current timeline node, an urgent marker, "reopen",
   the active nav underline, the primary accent in the register. It is never
   used to mean "section two". Marine (`--accent-*`, hue 205–230) does the
   structural and action work the stamp must not.
3. **Gold as a hairline, not a colour.** `--gold-500 #B08430` appears as a 2px
   top rule on the page shells, a square in a `section-mark` eyebrow, and a left
   rule on a note that must be read. It is never a fill behind text.

### The mark

BaraAction is not the municipality, so it does not wear the municipality's
seal as its own face. The seal identifies Lidlidda — it belongs on
letterheads, on print forms, on the About page, and on the credit line at the
foot of every page. BaraAction is a record system the municipality operates,
and a system needs a mark it can be recognised by in a browser tab, on a home
screen, and at the top of a sidebar.

**The mark is a docket row taking an impression**: a vermilion stamp block, the
ruled lines of the record it landed on, set on the ink field. It is built from
three tokens already in the system — `--field`, `--paper-50`, `--stamp-500` —
and from rectangles only, because a mark that needs curves to be read cannot be
reproduced at 16px or embroidered on a barangay polo.

Two levels of detail, because one drawing cannot do both jobs. The full mark
has five elements and reads from about 40px up. Below that the two faint rules
are barely a pixel tall and turn to grey mush, so the small variant keeps the
impression and two solid rules. `BaraActionMark` picks between them from the
`size` it is given; nothing else chooses.

The artwork lives in three places that cannot drift, all generated from
`scripts/make-app-mark.mjs`: the SVG masters in `public/images/`
(`baraaction-mark.svg`, `-small`, `-bare`, `-maskable`), the raster icon set
(`icon-*`, `favicon-16/32/64`, `apple-touch-icon`), and the `BaraActionMark`
component that every shell imports. The maskable icon keeps the mark inside the
launcher safe zone, so any Android mask crops plate and never mark.

**The seal and the mark sit side by side, never merged.** Public header, footer,
auth panel, resident shell, About page and the homepage hero all show both: the
mark is _what the product is_, the seal is _who answers for it_. `brand-assets.mjs`
enforces the split — every app shell must carry the mark, the seal must still be
credited where the institution is named, and the tab icon must be the mark (a
770px engraved seal at 16px is a smudge, and it was never drawn to be one).

### Palette

All values are tokens in `app/globals.css`; no component writes its own colour,
and `e2e-harness/palette.mjs` fails if one does (the single exception is
`themeColor` in `app/layout.tsx`, because browser-chrome metadata cannot read a
CSS variable).

| Role      | Tokens                                                                      | Meaning                                                              |
| --------- | --------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Ground    | `paper-25…400`, `--ground`, `--surface`                                     | The sheet. 45–74% of painted area.                                   |
| Ink plate | `--field`, `--field-hover`, `--field-inset`, `--field-line`, `navy-600…900` | The sidebar, footer, auth panel. 18–40% of painted area.             |
| Marine    | `accent-50…900`                                                             | Structure and action: links, borders, the resolved/open progression. |
| Stamp     | `stamp-50…700`                                                              | The one thing needing a person. 2–16% of painted area.               |
| Gold      | `gold-400/500/600`                                                          | Hairlines and the eyebrow square. Never a fill.                      |
| Semantic  | `success-*`, `warning-*`, `info-*`                                          | Done, needs attention, here is something to know.                    |

**The 60-30-10 split, now actually measured.** `palette.mjs` used to resolve
`jsdom` through the app's `package.json`, where it is not installed, so the only
check that measures the painted mix silently reported SKIP on every run — and
then crashed on an undefined counter if it ever did resolve. It now loads from
`e2e-harness/` and reports **71.4 / 26.1 / 2.5** across the six public pages,
inside its 45–74 / 18–40 / 2–16 bands.

### Typography

Archivo (variable) for headings, IBM Plex Mono for figures, references and field
captions, both self-hosted through `@fontsource`. Archivo's tight, slightly
compressed lowercase suits a document heading; Plex Mono makes a tracking number
look like a tracking number. `.num` / `.ref` / `.figure` set tabular figures.
Body prose is 13.5–14px, captions 12.5px, and `ux.mjs` fails a paragraph set
below 12.5px. Heading weights are semibold (600) throughout; `font-bold` is no
longer used anywhere in the interface.

## Dials

- ENERGY 2: asserted hierarchy through scale, rules, and full-bleed ink plates,
  with no illustration, photography, or spectacle
- RHYTHM 3: strong section alternation between paper, tint, and ink field
- MOTION 1: hover and state transitions only (110/170/300ms), no scroll
  choreography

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
- Archivo / IBM Plex Mono: Archivo is a compressed, document-like heading face
  that holds authority at 26–30px; Plex Mono gives tracking numbers, docket
  refs and figures a typewriter-record texture, with tabular numerals throughout.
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
- The admin sidebar is the ink field (`--field`, #0F1C31), not a colour swatch —
  it is the same plate the footer and the auth panel use, and it separates the
  workspaces from the public sheet. It is the one place navigation carries a
  field; the public header stays paper. Because the plate is dark, three things
  are fixed rather than left to taste: body text on it never drops below
  `white/85` (5.64:1), `white/70` is illegal on it (4.38:1), and `accent-500`
  focus (1.54:1 there) is redrawn in white. `e2e-harness/contrast.mjs` gates
  all 52 text/background pairs on this build.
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
  this data because the reader's real question is comparative — _which of these
  applies to me, and what does it cost_ — and a comparison wants aligned cells,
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
  _what is this, whose is it, where is it, who is acting on it_ — and in eight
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
  Square sheet corners (2px on controls only), 1px/2px rules instead of
  shadows, full-bleed ink process band, left-aligned single-column measures.
- Type: Archivo headings, IBM Plex Mono figures, 13.5–14px body, 1.55–1.65 line
  height, 62ch measure.
- Accessibility: 3px visible focus ring, 44px minimum interactive targets,
  labelled search, live result count, skip link, reduced-motion support,
  and measured contrast of 8:1 or better on body copy.
- Adaptations: the generated palette (#0F172A/#0369A1/#F8FAFC) was not
  adopted, because the repository's municipal navy, institutional blue, and
  heritage gold are the established brand and appear in the authoritative
  seal. The generated palette and the existing palette both target
  high-contrast navy-and-blue government identity.
