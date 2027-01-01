# Lidlidda Complaint System — Design Visuals

These are implementation-ready visual direction assets for the resident and staff experience. They are **reference mockups**, not production UI screenshots. Use them as the visual source of truth when implementing the redesign.

## Visual set
- [Resident mobile home](resident-mobile-home.svg) — mobile-first resident dashboard and quick actions.
- [Complaint progress timeline](complaint-progress-timeline.svg) — transparent, chronological complaint progress.
- [Notification center](notification-center.svg) — actionable updates with unread state.
- [Staff mobile queue](staff-mobile-queue.svg) — compact field/staff work queue.
- [Complaint lifecycle](complaint-lifecycle.svg) — end-to-end service flow.

## Design direction
- Calm civic-service interface: warm off-white canvas, deep forest/ink text, restrained teal accent, amber only for attention, green only for completed states.
- Clear typography, generous spacing, hairline borders, rounded but not over-pill-shaped surfaces.
- Mobile is a distinct application layout, not a compressed desktop sidebar.
- Always make the next action and current complaint status obvious.
- Do not expose sensitive complaint descriptions, attachments, or personal details in push/email/SMS previews.

## Suggested implementation order
1. Adopt tokens and resident mobile shell.
2. Build complaint details with event timeline.
3. Wire notification preferences and delivery states to real backend events.
4. Build staff queue and detail actions.
5. Validate keyboard, touch targets, loading, empty, error, and offline states.

All illustrations are original SVGs and can be opened directly in GitHub or imported into design tools.
