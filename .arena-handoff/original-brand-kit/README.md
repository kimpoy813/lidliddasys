# BaraAction — proposed identity kit
Community complaint handling and case management for the Municipality of Lidlidda, Ilocos Sur.

## Concept
A custom B-shaped speech bubble represents a resident's voice and an official record; the check represents administrative action and case resolution, not a guarantee of outcome. Keep the authorized municipal seal unchanged and separate; this is a product mark, not an official seal.

Proposed tagline: Your Voice. Our Community. Real Action.

## Palette and typography
The system's existing tokens are preserved: institutional blue #2346A0, municipal navy #10184A, heritage gold #E6B932, civic paper #EFF3FB, white #FFFFFF. Use existing Public Sans for UI; the new wordmark uses outlined Inter Display Bold for portability (no font files supplied). Gold is decorative, not small text on white. Dark and inverse variants use white marks; inverse uses blue for internal details on a blue sidebar. The dark variant has a gold check on navy. Use `mono` for single-ink contexts; its knockouts are white, so use on white paper.

## Files
- `logos/`: mark, horizontal and stacked variants in transparent SVG and PNG. Use dark on navy and inverse on the blue sidebar; brand on light backgrounds.
- `pwa/`: browser favicon, apple touch icon, manifest icons including a maskable variant. All PNGs have solid institutional blue background.
- `graphics/`: service icons, empty-state illustrations, login artwork and 1200×630 social preview in SVG and PNG.
- `integration/mark.tsx`: proposed replacement for the existing React component with the same exported name and props.
- `brand-board.png`: overview of the proposed identity.

## Integrate into the existing Next.js project
1. Review the new assets and obtain municipal approval where needed. Make a branch before replacing assets.
2. Copy `integration/mark.tsx` to `components/brand/mark.tsx`. Existing imports and `variant` props remain compatible.
3. Copy `pwa/icon-192.png`, `pwa/icon-512.png` and `pwa/icon-maskable-512.png` to `public/` using the exact paths already in `app/manifest.ts`. Copy `apple-touch-icon.png` to public and configure metadata if desired. Replace the active favicon asset after checking `app/layout.tsx` and any Next.js file-based icon metadata; avoid duplicate declarations.
4. Optional: copy SVGs into `public/brand/`, and graphics into `public/brand/graphics/`; use appropriate accessible labels or empty alt text for decorative illustrations. Configure Open Graph metadata to reference the social preview if desired.
5. Leave `components/brand/seal.tsx` and `public/images/lidlidda-seal.png` unchanged. Do not use the software mark as a municipal seal.
6. Run `npm run lint`, `npm run build` and the repository's craft, contrast and PWA checks. Test small icon legibility, sidebar contrast and real mobile installation.

No repository files were modified. No live UI or build testing was performed. The assets are proposed, not official municipal approval. Source reviewed: https://github.com/kimpoy813/lidliddasys (README.md, DESIGN.md, app/globals.css, components/brand/mark.tsx, components/brand/seal.tsx, app/manifest.ts).
