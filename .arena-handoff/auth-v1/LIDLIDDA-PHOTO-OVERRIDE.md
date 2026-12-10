# Authentication photo override — user-selected aerial image

This overrides the Municipal Hall photo requirement in the earlier Civic Authentication redesign brief. All other requirements remain in effect.

## Asset

Use the supplied `lidlidda-aerial-blue.webp` at `public/images/auth/lidlidda-aerial-blue.webp` (941 × 1672, portrait). This is a blue-graded, AI-retouched derivative of a user-supplied aerial photograph of Lidlidda, not an untouched documentary photograph. Original image credit appears to be PASUY TV; verify the creator, obtain reuse/editing permission and include appropriate attribution before publishing. Do not imply official LGU provenance. Record provenance and permission in `public/images/auth/ATTRIBUTION.md`.

The image is provided alongside this handoff. Check that the file exists and is nonempty before changing the UI. Do not fetch the previously proposed Municipal Hall image, regenerate this image, use a stock image, or silently substitute another image. If missing, report the missing asset and keep the existing approved illustration until it is supplied. Local preview is permitted for design evaluation; public deployment requires confirmed reuse permission.

## Implementation

- Update `components/auth/auth-shell.tsx` to use the local image via Next.js Image, in a shared photographic panel for sign-in, registration and supporting auth pages. Preserve the actual authentication behavior.
- Desktop: full-height portrait photo in the left 44–48% of a split layout; use object-fit cover, object-position 50% 45%, a restrained navy scrim for text contrast, and original inverse BaraAction wordmark. Keep the scene recognizable; avoid excessive tinting. Photo panel may be sticky on long registration pages; no nested scrolling.
- Right panel: neutral/white surface, original Public Sans and design tokens, one H1, compact back link and existing language switcher, 400–440px sign-in form and 560–640px registration form. Keep inputs and actions 44–50px high.
- Mobile: compact 100–140px photo crop, brand and language switcher accessible, form immediately below; don't force users through a full-screen image. Preserve natural scrolling and keyboard access.
- Suggested photo panel text: “Your community. Your concerns matter.” and “Municipality of Lidlidda, Ilocos Sur.” Localize using existing infrastructure. Photo credit must remain available.
- Keep existing logo, API endpoints, role-based redirects, validation, privacy consent, password handling and dynamic barangay list. Do not change homepage or dashboards.
- Do not invent stock imagery, security claims, or social login. Verify actual image loads, contrast, responsiveness, and existing sign-in/register flows. Capture desktop and mobile screenshots of both pages and report build/lint/test results honestly.

This file specifies design changes for Arena AI; it does not itself implement them.
