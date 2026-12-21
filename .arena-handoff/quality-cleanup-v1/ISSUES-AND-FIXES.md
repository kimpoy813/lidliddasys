# Issues and Fixes

Branch `arena/04a9987b-lidliddasys`. Grouped by theme; each entry is a defect
confirmed in the running system (not a style preference), with the fix that
shipped. Evidence pointers are to harnesses in `e2e-harness/`.

## 1. Action feedback (toasts)

| # | Defect | Fix |
|---|--------|-----|
| 1.1 | Barangay activate/deactivate closed the dialog and refreshed with no confirmation. | Success toast after the server confirms (`toggle-barangay-status.tsx`). Failure keeps the dialog open with the reason. Driven end-to-end by `toast.mjs` layer 4. |
| 1.2 | Retired-barangay deletion likewise silent. | `toast.success` on confirmed delete (`delete-barangay.tsx`). |
| 1.3 | Marking **one** notification read gave no feedback; mark-all toasted. | Both paths toast (`notification-feed.tsx`, `notification-bell.tsx`); covered by a real-action check in `toast.mjs`. |
| 1.4 | `components/ui/action-button.tsx` could show "done" with **no operation at all** and swallowed exceptions silently. | Rewritten: `onAction` is a required prop (type-level), button disabled while pending, success toast only after the promise resolves, error toast with the thrown message on rejection. No call sites existed. |
| 1.5 | Resolution actions showed "Recorded for this session" after a non-persisted response, and complaint actions displayed `persisted:false` messages as green success lines before closing the dialog. | Both now treat `persisted:false` as failure: dialog stays open / buttons unlock with a "nothing was saved — try again" message, no success toast. |
| 1.6 | Inline green-text success lines scattered across KP/IDR panels, referral panel, holidays, lupon manager, users table, profile and password forms, complaint form (copy), legacy-access, evidence, add/edit-barangay, delete-complaint. | Converted to toasts fired only on confirmed success; inline errors and input preservation retained. Users-table "added" toast no longer fires (or pretends) when the server stored nothing — the optimistic row is rolled back and the dialog keeps its input. |
| 1.7 | Complaint deletion was confirmed by a `?deleted=1` URL banner that persisted across reloads and shared links. | Toast at the moment of deletion; banner plumbing (`deleted` param, `notice` prop/banner) removed end to end. |

The toast harness (`toast.mjs`) now has four layers: static conventions,
server-rendered live-region checks, provider behaviour (tones/roles/stacking/
dismissal), and **real components driven with a mocked fetch** — success only
after resolve, failure keeps the dialog, dialog closes only on success. It
runs 27/27. (It previously skipped layers 2–4: esbuild was missing. esbuild is
now declared in `e2e-harness/package.json` devDependencies and the harness
resolves jsdom from its own tree.)

## 2. Runtime API validation

Principle applied everywhere: an absent field keeps the documented default;
a present-but-wrong-typed or out-of-enum value is a 400 naming the field. No
silent coercion, no silent truncation, no DB errors leaking to clients.

- **Complaint filing** (`app/api/complaints/route.ts`): JSON object required;
  non-empty `attachments` refused (upload-after-filing flow); `anonymous`
  boolean-only (`"false"` no longer files anonymously); `channel`, `priority`,
  `involvesOthers` enum-checked; required text trimmed with caps (title 300,
  description 10 000, …); over-long refused instead of truncated; non-anonymous
  requires contact+address, walk-in requires complainant name; `incidentDate`
  must be a real `YYYY-MM-DD` day (2026-02-30 refused); `persons` ≤ 20 typed
  entries, involvement restricted to the three values the form offers (the
  e2e fixture that sent free-text involvement was corrected — the UI never
  emits it; descriptive detail belongs in `details`); category must currently
  be offered; barangay must be registered/active. Authorization ordering also
  fixed: the walk-in staff/capability gate now runs **before** field
  validation, so a forged walk-in gets 401/403 rather than validation details.
- **Hearings**: zoneless datetimes interpreted as Asia/Manila (client pins via
  `parseManilaDateTime`, server applies the same rule); free text refused;
  duration must be an integer 15–240 (was silently clamped; strings no longer
  parsed); non-string case ids/`hearingId` refused.
- **Ordinances** (`lib/ordinance-validation.ts`): body/entry/field types
  checked; penalty figures must be numbers (`Number("50000")` no longer
  becomes a ₱500 fine); offense must be a number; dates must be real calendar
  days; `additional` capped at 1000 chars.
- **Notifications PATCH**: `all` boolean-only; `ids` ≤ 200 trimmed strings;
  generic 500 message (internal detail now logged server-side only).
- **Users POST/PATCH, profile, password, sign-in, barangays POST, admin
  config, complaint status/delete, referrals create/update, pangkat, lupon**:
  object guards, text-type and length checks, boolean/enum validation.
  Notable silent-failure fixes: lupon updates to a non-existent id previously
  answered `ok:true`; config categories were truncated to fit instead of
  refused; profile/password no longer store `"[object Object]"` from coerced
  non-strings.
- New harness **`api-validation.mjs`** exercises 39 malformed/control cases
  live: 39/39.

## 3. Asia/Manila dates

New single source of truth `lib/manila-date.ts` (+ `manila-date.mjs`, 34/34):

- `manilaToday()` / `manilaYear()` / `manilaNaiveTimestamp()` replace UTC
  `slice(0,10)` derivations and naive-timestamp writes across APIs, print,
  reports, exports, and client defaults. Date-only DB values are read back as
  calendar dates (`manilaDateOnlyOf`), never round-tripped through instants.
- `parseManilaDateTime()`: zoneless `datetime-local` = Philippine wall clock;
  zoned values keep their instant; impossible days/times and free text are
  refused. First version missed fractional seconds (`.000Z`) — every
  `toISOString()` value was refused, which would have broken the hearing
  panel's own submissions; complaint-flow caught it, the parser and harness
  now cover it.
- Municipal overview range filter and the analytics monthly buckets now
  compare Manila date-only strings (bucket stepping uses a real month
  arithmetic helper, `shiftMonthKey` — a `-31*i` days shortcut initially
  skipped a month and was caught by direct computation).
- Reviewed and intentionally kept: ISO **instants** (`new Date().toISOString()`
  for timeline/audit timestamps — correct as instants, presented in Manila
  time), and the UTC-plane date-only calendar arithmetic in `lib/kp.ts`.

## 4. Database / correctness bug found by the new harness

**Ordinance creation always failed with HTTP 500.** `POST /api/ordinances`
wrote `Date.now()` (≈1.79×10¹²) into the INTEGER `sort_order` column — out of
int4 range on any Postgres. Seed rows used 0..n, so the directory looked fine
until someone added an ordinance. Fixed to `COALESCE(MAX(sort_order),0)+1`
(the pattern `complaint_categories` already uses); no schema change needed.
Found via `api-validation.mjs` control case; now passing.

## 5. CSV export hardening

`lib/csv.ts`: text cells starting with `= + - @ | %` (after optional
whitespace) are apostrophe-prefixed to neutralise spreadsheet formula
injection from resident-typed titles. Numbers and ordinary text unchanged.

## 6. Printing

Complaint acknowledgment: tightened print-only spacing for
`.print-acknowledgment` (table row padding 8px→3px, section margin) and added
`break-inside: avoid` to the signature grid and footer plus `break-after:
avoid` on the description heading, so the footer no longer orphans alone on
page 2. Screen layout untouched. **Still owed:** a human print-preview/PDF
proof (no browser exists in the working environment — see REMAINING-ITEMS).

## 7. Interaction details

- `ux.mjs` was 10/11 on main: KP panel explanatory prose at 13px → 14px.
- `alignment.mjs` was 7/8: KP panel icon pixel-nudge (`mt-0.5`) → shared
  line-height alignment span (`h-[1.55em]` pattern from `IconRow`).
- `user-accounts.mjs` had one stale source-pattern expectation
  (`getBarangays()` vs the merged `getActiveBarangays()` on main since
  `9902ad1`); pattern corrected to accept either — the guard itself was
  unchanged and correct. Now 19/19.
- Lint warnings introduced by the cleanup (unused imports from the Manila
  sweep and toast conversions) removed; `npm run lint` is clean (0 problems).
