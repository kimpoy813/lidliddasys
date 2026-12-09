# BaraAction — Secondary hero implementation (Arena Agent Mode)

## Task and boundaries

Implement the public hero redesign in the existing Next.js / React / Tailwind project, not a new website. The current home page is the approved reference. Keep `app/(public)/page.tsx`, `components/public/civic-ledger-hero.tsx`, `public/images/complaint-ledger.svg` and the home hero's computed appearance unchanged. Do not rebrand BaraAction, edit original logo assets, alter the municipality seal, or change service workflows, route names, access control, database, APIs or legal/privacy copy. This handoff is not a deployed implementation.

## Read before touching code

- `DESIGN.md`, `antislop.md`, `docs/routes.json`, `app/globals.css`
- `components/public/civic-ledger-hero.tsx` and `public/images/complaint-ledger.svg`
- `components/public/public-page-hero.tsx` (already shares the homepage's classes, but currently repeats the same brand/seal composition on every public page)
- `components/public/page-hero-art.tsx` (older artwork; don't use its floating boxed style)
- `components/brand/artwork.tsx`, `components/brand/seal.tsx`, `components/ui/card.tsx`, `components/auth/auth-shell.tsx`
- `.arena-handoff/hero-v2/civic-hero-artwork.tsx` — supplied static artwork code, not an active runtime component. Copy it to `components/public/civic-hero-artwork.tsx`.
- `.arena-handoff/evidence/after/01-anonymous-desktop.png` and matching mobile image: reference. Other existing screenshots appear older than the current secondary-hero source; recapture before judging.

## Public hero component

Modify the existing `PublicPageHero` rather than implementing five independent components. Keep titleId, eyebrow, title, description, actions, note and LocalizedText behavior. Add a required `artwork: CivicArtworkVariant` prop. Use the supplied `CivicHeroArtwork`. Add the secondary-only root class `civic-ledger-hero--secondary`; do not change the base home class's behavior.

Proposed markup for the art slot:
```tsx
<div className="public-page-hero__scene">
  <CivicHeroArtwork variant={artwork} />
  {artwork === "about" && (
    <div className="public-page-hero__institution">
      <BrandArtwork variant="horizontal" className="w-full max-w-[210px]" alt="BaraAction — Community Complaint Management" />
      <div className="flex flex-col items-center gap-2">
        <MunicipalSeal size={112} />
        <span className="text-center text-[12px] text-text-secondary">
          <LocalizedText>Official Municipal Seal</LocalizedText>
        </span>
      </div>
    </div>
  )}
</div>
```

Import `MunicipalSeal` from the existing seal component and keep the source PNG unaltered. Do not apply aria-hidden to this parent on About: the seal and product name have meaningful alt text. The vector component itself is decorative and already aria-hidden. Keep the About brand/seal as separate identities, no fake combined emblem. The supplied About illustration is a ground plane, not a replacement seal. Position assets above their corresponding plinths with CSS; review visually and adjust size/position if necessary. Remove duplicate logo/seal elements in the About body only if the same information remains available in the hero or body, including on mobile. If in doubt keep the body identification.

### Design and layout

Use exact current home rules for gold-rule (28x2px), title (Public Sans, 650, navy #10184A, line-height 1.05, letter-spacing -0.038em), copy (15.5px, 1.6), action style (48px high, 6px token radius), tinted field (#EFF3FB) and border. Accent blue #2346A0; gold #E6B932 only as detail. No new font, no external assets, no gradients, no glass, no box shadows for decoration.

- Public container: existing 1200px maximum; 20px mobile / 32px tablet-desktop gutters. Match home alignment, not viewport center.
- At >=768px use the existing 1.1fr / 0.9fr grid and up to 48px gap. Keep every text CTA below text, not in the illustration column.
- Secondary headline: recommended clamp(34px, 3.8vw, 52px), max-width 20ch (adjust for long translations). Home title remains its current clamp(36px, 4.2vw, 56px).
- Secondary desktop band: target about 280–380px, content-driven; illustration max-width 440–480px; no hardcoded heights or giant whitespace. Task pages should keep the first working control visible on a normal 768px-tall desktop viewport whenever text allows.
- Use the supplied drawings, same 640x410 viewBox, fine blue strokes, white paper surfaces, pale isometric floor and restrained gold. No art card behind drawings.
- On mobile <768px hide decorative art to match the actual homepage behavior, especially Track and Ordinances. About institutional logos must remain available (compact About body or visible compact attribution beneath text). On tablet and desktop, the scene is visible. Localized text must never overlap art; reduce scale or stack if necessary. Keep a visible focus state, 44px minimum touch targets where practical, no overflow, no animation.
- Secondary-only styles: start with the following and refine after reviewing real screenshots. Remove superseded public-page-hero rules only if unused, do not change home selectors.

```css
.civic-ledger-hero--secondary .civic-ledger-hero__title {
  font-size: clamp(34px, 3.8vw, 52px);
  max-width: 20ch;
}
.civic-ledger-hero--secondary .public-page-hero__scene {
  display: none;
  position: relative;
  width: 100%;
  max-width: 30rem;
  margin-inline: auto;
}
.public-page-hero__institution {
  position: absolute;
  inset: 10% 10% 26%;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  align-items: center;
  justify-items: center;
  gap: 1rem;
}
@media (min-width: 768px) {
  .civic-ledger-hero--secondary .public-page-hero__scene { display: block; }
  .civic-ledger-hero--secondary .civic-ledger-hero__inner { padding-block: 2rem; }
}
@media (min-width: 1024px) {
  .civic-ledger-hero--secondary .civic-ledger-hero__inner { padding-block: 2.25rem; }
}
```

## Mandatory page-by-page implementation

All five existing pages already use PublicPageHero. Pass the artwork value and preserve current title, eyebrow, descriptions, metadata and legal notes.

| Route | Source | Artwork | Actions and body transition |
|---|---|---|---|
| /track | app/(public)/track/page.tsx | track | Magnifying lens, public summary and dated entries. Keep existing privacy warning verbatim. Do not create another tracker, a fake tracking number, or redundant CTA. Place existing TrackClientView immediately below the band; make search visible early. |
| /ordinances | app/(public)/ordinances/page.tsx | ordinances | Indexed ordinance sheets and open reference book. Keep published-directory search/filter behavior. Remove redundant initial mt-10 inside PageBody or use a scoped compact top padding to reduce the large empty gap. If adding a browse link, target an existing/added stable directory ID, never a fake route. |
| /how-to-file | app/(public)/how-to-file/page.tsx | filing | Checklist, pencil and acknowledgment slip. Preserve /sign-in CTA, and optionally add existing #walk-in anchor as the secondary action. Use consistent button classes; retain emergency and anonymity guidance. |
| /about | app/(public)/about/page.tsx | about | Real BaraAction wordmark and official Lidlidda seal on the supplied institutional ground; keep roles and data access explanation. No invented municipal building, population metrics, government endorsements or merged logo. |
| /privacy | app/(public)/privacy/page.tsx | privacy | Redacted record and restricted-access symbol. Preserve last updated note and all privacy copy, including qualifications. The drawing is conceptual, not a security guarantee. |

Use original logo files already committed under public/images and existing header/footer components. Do not run the old handoff generator over current sources or overwrite newer translations.

## Extend the identity beyond public routes, without oversized banners

Review all 38 entries in docs/routes.json. Public routes 2–6 are the priority. For auth (7–11), retain AuthShell's split form layout, original wordmark and login illustration, add a small gold rule and navy heading to the form header if visually warranted; no large mobile art. Keep registration, invitations and setup functional. Resident routes 12–17 and admin 18–36 should use the same heading color, typeface, thin divider and existing service artwork/icon, but in compact workspace PageHeader variants (28–32px; never copy the public marketing-scale hero). Retain existing actions, verification restrictions, scoped data, sidebars, role-specific navigation and bottom navigation. Some pages render headers inside client forms/components, so inspect before adding another H1. Detail/form pages get compact text-only headers if space is needed. Leave print routes 37–38 and print CSS unchanged. Do not modify their formal letterheads.

## Verification and acceptance

1. Run npm run lint, npx tsc --noEmit, npm run build and node .arena-handoff/verify-brand.mjs. Run relevant craft, contrast, palette and structure harness checks described in DESIGN.md (with the app running when needed). If a command fails, fix issues attributable to this change; explicitly report environment/pre-existing failures. Do not use fabricated evidence.
2. Render home and all five public routes at 1440x900, 1024x768, 768px, 390x844 and 320px widths; compare current home before/after, test translations including the longest available strings, test focus and no horizontal overflow. Capture actual desktop/mobile PNGs. Include mobile About branding and track/ordinance first working control in evidence.
3. Exercise search, tracking privacy behavior, ordinance filters, filing CTA, in-page anchors, language switching, sign-in, resident/admin access and complaint form behavior with appropriate test fixtures; never use production case data in screenshots.
4. Confirm one H1, no missing images, no old generic logo/seal art on Track/Ordinances/How-to-file/Privacy, no extra libraries, no newly introduced fake data. Check `git diff` to confirm home hero, original assets, backend, permission boundaries, and print templates are unchanged.
5. Produce a concise report: files changed, routes verified by role, screenshots, tests executed and actual results, blockers. Update DESIGN.md intentionally if the shared hero description has changed. Do not mark complete merely because home renders correctly.

Implement the changes in the repository's working tree. Do not return only advice. Do not recreate BaraAction or modify the homepage to compensate for inconsistent secondary pages.
