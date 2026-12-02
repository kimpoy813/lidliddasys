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

Municipal Navy #10184A (core), Institutional Blue #2346A0 (core), Heritage
Gold #E6B932 (single accent), with neutral surfaces #F5F6F8 / #FFFFFF and
text #182230. Red and green are reserved for semantic states only.

## Typography

Public Sans for all text. It is a neutral, highly legible typeface designed for
government interfaces, which matches the audience. Tabular numerals are used
for tracking numbers, dates, and statistics. No display fonts.

## Dials

- ENERGY 1: calm, institutional, no spectacle
- RHYTHM 2: consistent structure with deliberate variation between sections
- MOTION 1: hover and state transitions only, no scroll choreography

## Design Read

Reading this as: a government civic information system for residents and
municipal staff, in a civic documentary language, dial ENERGY 1 / RHYTHM 2 /
MOTION 1.

## Decision reasons (R-31)

- Navy: the municipal seal's dominant field color; it carries institutional
  authority without decorative effect.
- Gold: the seal's accent; used once per view as the identity motif.
- Public Sans: designed for government services and highly legible at small
  sizes for users with limited digital literacy.
- Tables over cards: complaint records are compared and scanned, which is what
  tables are for; cards would add containers without adding meaning.
- Seal lockup: identifies the operating institution on every page.
- No photography: no authentic municipal photograph has been supplied, and
  inventing one would misrepresent the municipality.
- No dark mode: the system is used in bright offices and on low-cost mobile
  screens where a light, high-contrast document surface is more legible.