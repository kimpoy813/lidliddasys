# Corrected handoff

1. Extract the ZIP. Give Arena AI the entire extracted folder and submit `ARENA-CORRECTION-PROMPT.md`.
2. `repo-overlay/` contains exact target paths and original logo assets, plus a 64px favicon derived from the supplied original SVG. Merge into the existing project, not a new project. Do not copy the entire original-brand-kit into public.
3. `original-brand-kit/` is the complete original brand reference, including SVG, PNG, icons and illustrations. `reference/` is the original Civic Ledger prototype and 38-route contract. Prototype screens may display an approximate mark; actual supplied overlay is authoritative.
4. `verify-brand.mjs` and `brand-sha256.json` verify exact asset bytes. `verify-route-evidence.mjs` and template enforce a minimum screenshot evidence inventory (not a substitute for visual or functional review).
5. The last repository review confirmed that the old mark remained and authenticated pages were not browser verified. This handoff fixes the missing asset delivery, not the deployed app. No repo changes made here. Full app build, tests and screenshot collection remain Arena's tasks.
