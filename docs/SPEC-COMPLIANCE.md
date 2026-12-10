# BaraAction — spec compliance work (2026-12 pass)

Gap analysis against the full thesis specification, and the plan for closing it.
Written before implementation so the scope is explicit.

## What the codebase already satisfies

- Three roles only (`super_admin`, `barangay_admin`, `resident`) — `lib/types.ts`.
- Centralised multi-barangay architecture; every user and complaint carries a
  `barangay_id`; backend isolation via `lib/scope.ts` + `lib/api-guard.ts`.
- Both filing channels (Online / Walk-in) — `app/api/complaints/route.ts`.
- Session auth: scrypt password hashing, server-side sessions storing only a
  SHA-256 digest, httpOnly cookies (`lib/session-server.ts`, `lib/password.ts`).
- Audit trail table + `/admin/audit`, notifications table, evidence attachments.
- Analytics, reports, CSV/PDF export, print templates.
- Mobile counterparts via responsive shells; PWA install.
- Super-admin account management with search + barangay filter.
- Lucide icons, thin borders, restrained radii.
- Institutional seal preserved as PNG with transparent margin.

## Gaps this pass closes

| # | Spec requirement | Current state | Action |
|---|---|---|---|
| 1 | Palette: exact 10 municipal colours | Old blue system (#2551B8 etc.) | Rewrite tokens to spec values |
| 2 | Public Sans typography | Inter / Inter Tight | Swap to Public Sans |
| 3 | Tracking `BA-XXXX-XXXX`, 8 chars, alphabet `A-Z` minus `O0I1` | `BA-2026-<32 hex>` | New generator + DB uniqueness + collision retry |
| 4 | Exactly four statuses Submitted→Under→In Progress→Resolved | 9 statuses incl. Closed/Rejected/Reopened/Assigned | Reduce to four; migrate historical maps |
| 5 | Original thesis: mandatory tracking-number verification for every role (superseded by the approved access decision) | Residents open account-linked complaints; staff access follows role and barangay scope; public lookup is limited | **Implemented per approved change** — resident ownership remains server-checked; staff do not need a code grant; new complaints enable limited public tracking by default |
| 6 | Persons involved: Yes/No/Unknown, structured list (name, address, involvement, info) | One free-text column | **Done** — `complaint_persons` + `involves_others`, Yes/No/Unknown form block, printed list |
| 7 | Hearings: own entity, statuses Scheduled/Rescheduled/Conducted/Cancelled, conflict prevention, attendance, outcomes | Two columns on complaint | **Done** — `hearings` table, case panel, conflict check, `/admin/hearings` calendar |
| 8 | Access permissions configuration | Not present | **Done** — `access_permissions`, `/admin/permissions` role × capability matrix |
| 9 | Complaint categories configurable | Hard-coded union type | **Done** — `complaint_categories`, `/admin/categories`, live in the filing form + server validation |
| 10 | Member pages: Resident "My Complaints", hearing details; Admin "Hearing Calendar", "Resident Records", "System Settings" | Partly missing | **Done** — `/admin/hearings`, `/admin/residents`, `/admin/permissions`, `/admin/categories`; `/resident` is My Complaints |

## Deliberate non-changes

- Personnel assignment stays excluded (existing `Personnel` type is legacy
  reference data for the barangay roster, not an assignment workflow).
- No predictive analytics, no AI, no automatic legal judgments.
- Fictional records remain labelled as demonstration data.

## Status (2026-12-07)

All ten gaps are closed and verified against a running server (PGlite-backed):

- complaint details, evidence, printing, exports, and hearing actions require a
  signed-in account and the applicable server-side ownership or staff-scope check;
- public tracking returns only the tracking number, status/date entries, dates, and
  barangay, with the limited lookup enabled by default for new complaints;
- filing persists the Yes/No/Unknown answer and the structured persons list;
- hearings schedule, reschedule, conduct, and cancel, with a 409 on an
  overlapping slot in the same barangay and the old row kept as `Rescheduled`;
- categories are read from the table by the filing form and re-validated on the
  server, so a form left open after a category is switched off cannot file;
- the permission matrix refuses a role/capability pair the role model does not
  have, rather than inventing a fourth role.

At the time of this spec-compliance pass, the design gates reported craft
20/20, ux 11/11, alignment 8/8, palette 4/4, structure clean, boundary clean,
brand-assets 9/9, toast 6/6, and contrast 56/56. Those are historical results;
the Civic Ledger refresh has its own current test log and limitations in
[`docs/REDESIGN-REVIEW.md`](REDESIGN-REVIEW.md).

`docs/` note: the Civic Ledger proposal intentionally changes the staff
sidebar to a neutral `bg-surface` field with a pale selected state and a narrow
blue rule. The footer remains the large `bg-primary` field, and `--field` still
points to institutional blue; the palette gate now checks those roles
separately. This is a presentation-only change; route visibility and
role-scoped navigation remain enforced by the existing server-side guards.
