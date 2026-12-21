# Current Audit — state of the system on this branch

This is the inventory the cleanup worked from, with each area marked
**resolved earlier**, **present and fixed here**, or **still open**.
Historical material in `docs/` and `.arena-handoff/consistency-v3/` was treated
as history, not as current fact; where it disagreed with the code, the code won.

## Shape of the system

- **Stack:** Next.js 16 (webpack builds), React 19, Tailwind utility classes
  only, Neon Postgres in production / PGlite for local harness runs.
- **Routes:** public (`/`, `/about`, `/how-to-file`, `/ordinances`, `/privacy`,
  `/track`), auth (`/sign-in`, `/register`, `/setup`, `/forgot-password`,
  `/invite/[token]`), resident (`/resident/...`), admin (`/admin/...` incl.
  complaints, hearings, KP + Lupon settings, barangay + barangays, categories,
  ordinances, users, residents, notifications, audit, analytics, permissions,
  referrals, reports, municipal, settings), print (`/print/complaint`,
  `/print/report`, `/print/kp-compliance`, `/print/kp-form`), ~30 API routes.
- **Roles (exactly three):** Super Admin (municipal office), Barangay Admin
  (scoped to one barangay), Resident (own linked complaints only). All scoping
  is server-enforced; direct-API and ID-manipulation cases are covered by
  `resident-ownership.mjs` (57 checks, passing).
- **Complaint lifecycle:** exactly four statuses — Submitted, Under Review,
  In Progress, Resolved — with legacy labels mapped read-only. The same record
  drives the register, timeline, audit trail, resident view, staff view,
  notifications, and reports; `complaint-flow.mjs` walks the whole lifecycle
  end to end (47/47).

## Findings by area

### Feedback / toasts — was present, fixed here
The toast provider itself was sound (live region mounted before content,
reduced-motion honoured, stacking, named dismiss). The defects were in the
callers: barangay activate/deactivate and retired-barangay delete closed their
dialogs and refreshed with no confirmation at all; single-notification read
was silent while mark-all toasted; KP/IDR/referral panels and several forms
used inline green text instead of the toast; and `ActionButton` could display
a green "done" with no operation behind it while swallowing errors silently.
All converted (see ISSUES-AND-FIXES). The toast harness now also *renders* the
provider and drives real components — it previously skipped those layers
because esbuild was unavailable; esbuild is now a harness devDependency.

### Runtime API validation — was present, fixed here
Routes trusted TypeScript types. Confirmed coercions included
`Boolean(body.anonymous)` (the string `"false"` filed anonymously),
`Number(entry.fineCentavos)` accepting string fines, `String()` storing
`"[object Object]"`, over-long text silently truncated in category config,
hearing durations silently clamped, and zod-free enums accepted from any
client. Complaint filing, hearings, referrals, KP open/pangkat/lupon,
ordinances, users, profile, password, sign-in, notifications, barangays,
admin config, and complaint status/delete now validate runtime types, enums,
and lengths and answer 400 with a field-specific message. New harness:
`api-validation.mjs` (39/39).

### Dates — was present, fixed here
"Today" was derived in several places from `toISOString().slice(0,10)` (UTC),
naming the wrong day between 00:00 and 08:00 Philippine time, and naive
timestamps were written from the UTC clock. There is now one utility,
`lib/manila-date.ts`: date-only values are calendar facts in Asia/Manila;
instants stay ISO and are presented in Manila time; zoneless `datetime-local`
input is interpreted as Philippine time on both client and server regardless
of device timezone. Boundary harness: `manila-date.mjs` (34/34, incl. the
fractional-seconds case the first version missed — caught by complaint-flow).
Intentional UTC-plane date-only arithmetic inside `lib/kp.ts` was reviewed and
kept: it operates on constructed UTC-midnight date-only values where no drift
is possible.

### Authorization / privacy — already sound, re-verified
Server-side scoping, capability switches, uniform-404 behaviour on KP/IDR
shared objects, session-scoped profile/password, and the limited public
tracking payload all held up. One ordering defect was found and fixed: an
unauthenticated forged walk-in originally received field-validation 400s
instead of the 401 staff gate (`run.mjs` caught this; now 401).

### Workflow consistency — already sound, re-verified
complaint-flow, resident-ownership, register-pagination, kp-flow, and
tracking checks pass against the new validation. Hearing conflicts, the
four-status lifecycle, resolution acknowledgement/reopen, and timeline/audit
co-writing were not changed in behaviour.

### Database safety — sound, one pre-existing bug fixed
Retired-barangay cleanup remains transactional with temp-table revalidation
and exact-name confirmation; the allowlist (39 FK entries, 7 retired IDs) was
not touched. Rollback under forced audit failure is verified by
`atomicity.mjs` create+update on fault-injection servers. One real defect was
found by the new validation harness: ordinance creation wrote `Date.now()`
into the INTEGER `sort_order` column and **every create failed with a 500**
(seed rows used small indices, so nothing visibly broke until someone added
an ordinance). Fixed to the established `MAX(sort_order)+1` pattern.

### KP / IDR / ordinances — facts unchanged, validation hardened
Eligibility, stages, deadlines, venue bases, and penalty caps (barangay
₱1,000/30 days; municipal ₱2,500/180 days) were not altered. These figures
trace to RA 7160 §391(a)(14) and §447(a)(1)(iii) as already mapped in
`lib/ordinances.ts`; nothing was re-verified against the Official Gazette in
this environment (see REMAINING-ITEMS). IDR hearing terms remain labelled
provisional pending controlled-source verification, as before.

### Printing — known defect fixed in CSS, visual re-check still owed
The complaint acknowledgment's signature block and footer orphaned onto a
nearly-empty second A4 page. The print rhythm for that document is now
tightened (row padding, section margin) and the closing blocks are kept
together with `break-inside: avoid`, so a long description paginates cleanly
instead of stranding the footer. There is no browser in the working
environment to render a PDF proof — this needs one print-preview check by a
human (REMAINING-ITEMS).

### Exports — formula injection fixed
CSV cells beginning with `= + - @ | %` (resident-typed titles reach exports)
are now apostrophe-prefixed so spreadsheets read them as text. Genuine
numbers are untouched. Scoping and anonymous-complainant anonymisation in
exports were already correct.

### Interaction details — small defects fixed
- UX harness prose-size failure: an explanatory paragraph in the KP panel was
  set at 13px; now 14px body size.
- Alignment harness: a KP panel icon was pixel-nudged (`mt-0.5`); now uses the
  shared line-height alignment pattern.
- Complaint deletion confirmed via a URL-parameter banner that lingered on
  reload/shared links; now confirmed by toast at the moment of action and the
  banner plumbing was removed.
- `ActionButton` rewritten: an operation is now required by type, success can
  only follow a resolved operation, and failures surface as an error toast
  carrying the thrown message. (No call sites existed, so nothing broke.)

### Historical / already-resolved (not re-litigated)
Prior consistency-v3 work (seeded reference data, hearing calendar Manila
month bounds, print table-head repetition, capability-matrix toasts,
category/ordinance manager toasts, notification bell/feed toasts) was verified
in place and left alone.
