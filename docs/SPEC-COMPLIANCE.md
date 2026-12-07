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
| 5 | Mandatory tracking-number verification for ALL roles before viewing any individual complaint | Residents use ownership cookie; staff browse freely | Access-grant table + verification page + server gate |
| 6 | Persons involved: Yes/No/Unknown, structured list (name, address, involvement, info) | One free-text column | New `complaint_persons` table + UI |
| 7 | Hearings: own entity, statuses Scheduled/Rescheduled/Conducted/Cancelled, conflict prevention, attendance, outcomes | Two columns on complaint | New `hearings` table + module + calendar |
| 8 | Access permissions configuration | Not present | `access_permissions` + admin page |
| 9 | Complaint categories configurable | Hard-coded union type | `complaint_categories` table + admin page |
| 10 | Member pages: Resident "My Complaints", hearing details; Admin "Hearing Calendar", "Resident Records", "System Settings" | Partly missing | Add pages |

## Deliberate non-changes

- Personnel assignment stays excluded (existing `Personnel` type is legacy
  reference data for the barangay roster, not an assignment workflow).
- No predictive analytics, no AI, no automatic legal judgments.
- Fictional records remain labelled as demonstration data.
