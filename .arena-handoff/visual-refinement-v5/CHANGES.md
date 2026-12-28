# Implemented changes — v5

## Shared system
- Slightly deepened the neutral page-ground token (`--background`) and added named `--shadow-work` plus `.surface-work` and `.case-record-surface` primitives. Ordinary `.surface-panel` remains unshadowed; dialog/popover elevation is unchanged.
- Added a fine institutional-blue edge and low shadow to shared complaint identity headers. The same component is used by resident and staff records, keeping the underlying case visually related.
- Added `:focus-within` tonal indication to data-table rows.
- Updated `DESIGN.md` to document selective Level 2 elevation. Replaced conflicting generic `ui-ux-pro-max/design-system.md` advice with an explicit link to the shipped BaraAction system.

## Resident and staff case management
- Applied the shared primary-work boundary to the main complaint detail body on both resident and administrative case routes.
- Removed the redundant “Latest” timeline badge. The most recent event is identified by its emphasized timeline node; status and chronology remain unchanged.
- Increased timeline date/actor metadata from 12px to 13px for readability.

## Administrative overview
- Reworked the shared metric strip from a tinted compact band into one white, low-elevation summary surface (not individual metric cards).
- Raised label/detail sizes to 12px and figures to 27px to improve comparison at a glance. The underlying figures and data logic are unchanged.
- Applied `.surface-work` to the main municipal barangay-monitoring table only; secondary surfaces are unchanged.

## Authentication
- At desktop widths, the photo/form balance now has a distinct neutral ground and contained white form surface with a restrained border/shadow. The content max width was adjusted to preserve the previous inner form width after adding padding.
- At mobile widths the form remains a direct, full-width form-first surface. Existing Lidlidda photograph, brand artwork, photo attribution, routes and form behavior are unchanged.

## Not changed
No route, API, database, authorization, complaint status, notification, evidence, hearing, KP/IDR, report, localization, PWA, or print workflow was intentionally changed. No images, data, testimonials, statistics, or claims were fabricated.
