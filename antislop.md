# Anti-slop filter

`DESIGN.md` sets the direction. This file is the filter applied on top of it: a
list of the tells that make an interface read as generated rather than
designed, and the project's answer to each one.

It is enforced, not aspirational. `e2e-harness/craft.mjs` mechanically checks
eight of these rules and fails the build when one comes back. The rest are
review rules.

Sources, used as study material, not as dependencies:

- **unslop** by Damir Sokolovsky (CC BY 4.0) — the nine-pass redline model and
  the signs list that most of these rules are drawn from.
- **Hallmark** (`usehallmark.com`) — its `sloplint` tells, especially *tracked
  capitals*, *text on a photo at low contrast* and *two filled buttons side by
  side*.
- **hairline** (`hairline.lucasmarkes.com`) — the empty-state formula: a quiet
  line figure at 160–240px, a heading, and **one** action.

None of these projects' palettes, themes or components were adopted. The
municipal identity in `DESIGN.md` is unchanged, and no new dependency was
added.

## What good looks like here

- **Quiet chrome, one moment.** Navigation, buttons and labels carry no
  colour of their own. The richness lives in the municipal seal, the record
  docket in the hero, and the charts — the things the system actually
  produces. One documented exception: the admin sidebar is a flat primary-blue
  field, the same structural use of that colour as the footer band. It is a
  field, not a wash — no gradient, no shadow, no per-item colour.
- **The record is the visual.** This is a records office, not a SaaS product.
  Where another project would put a glossy 3D object, this one shows a real
  tracking number, a real status, a real timeline.
- **Text on calm ground.** No wash, no glow, no gradient behind copy.

## The rules

### 1. No colour wash or gradient behind content

A radial gradient adds light that means nothing. If a section needs
separation, it uses a flat tinted field (`bg-tint-50`), a hairline rule, or a
full-bleed navy band. Depth comes from surface steps and hairlines, never from
a coloured shadow or a radial wash.

*Gate:* `no colour wash or gradient painted by a component`.

### 2. No `transition-all`

It animates layout properties (width, height, padding, position), which
stutter on a low-end Android — the device many residents actually use. Name
the properties: `transition-[background-color,border-color,color,box-shadow,transform]`.

*Gate:* `no component uses transition-all`.

### 3. Nothing decorative moves

A card may change its border, surface or shadow on hover. It may not lift,
scale or drift. A press may sink a control by 1px — that is feedback, not
decoration. Looping animation (`animate-pulse`, `animate-ping`) belongs to
loading skeletons and to nothing else. The seal does not breathe.

*Gate:* `no card or control moves on hover`, `looping animation appears only
in loading skeletons`.

### 4. Labels are sentence case, never tracked capitals

`SECTION LABELS` set in 11px uppercase with wide tracking is the most
reliable tell that a template was used. The copy in this project was always
written in sentence case; only the CSS was shouting. Labels are now 12px,
weight 500, zero tracking, in the heading face.

One exception: an input that mirrors the format the user must type (the
tracking-number field) may be uppercase, because the case is information.

Uppercase letterheads inside `app/print/**` are exempt — that is a document
convention, not a screen label.

*Gate:* `no tracked-capitals label outside a format cue`.

### 5. No emoji as interface

An emoji in a nav item, a card title or a count is a stand-in for an icon the
designer did not choose. This project uses one line-icon set.

*Gate:* `no emoji used as an icon or a label`.

### 6. One icon set, one weight

Lucide throughout. Weights come from a fixed set: `1.75` for UI icons, `2` for
chart strokes and field chrome, `3` for the small "step complete" tick. Values
like `1.9` or `4` are drift, not design.

*Gate:* `icon stroke weights come from the set {1.75, 2, 3}`.

### 7. Short strings end without a period

Headlines, labels, field hints and buttons do not take a full stop. A
paragraph of several sentences keeps its own.

*Gate:* `field hints and button labels end without a period`.

### 8. Empty states carry one action

A screen with nothing on it is not a dead end. Every empty state is a quiet
figure, a heading, a sentence explaining why it is empty, and **one** action
that fills it.

Already true of: the resident dashboard (`File your first complaint`), the
analytics page (`Encode a walk-in complaint`), the municipal register
(`Encode the first filing`), and the complaints table's no-results state
(`Clear all filters`).

*Gate:* none — reviewed by hand, because "is this action the right one" is a
judgement call a regex cannot make.

### 9. Copy says what the office does

No exclamation marks, no greetings (`Welcome back` is a page title here, not a
salutation), no hype words, and no claim that cannot be checked. Figures use
one format and tabular numerals.

## When adding a surface

1. Read `DESIGN.md` for the direction. It has not changed.
2. Build the content first: real labels, real numbers, real empty and error
   states.
3. Apply this filter before the polish pass, not after.
4. Run `node e2e-harness/craft.mjs`. If a rule fires, the rule is usually
   right; if it is not, change the rule and say why in the commit.
