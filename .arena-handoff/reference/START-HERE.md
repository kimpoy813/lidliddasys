# BaraAction / Civic Ledger — Arena AI handoff

This package is a design proposal for https://github.com/kimpoy813/lidliddasys, not a replacement repository. The existing 38 page routes, role scopes, translations and backend remain authoritative. Start with `ARENA-MASTER-PROMPT.md`, then open `preview/index.html` (offline). The preview is an interactive visual reference, not connected to a database. All examples are fictional. `docs/ROUTE-DESIGN-CONTRACT.md` maps every route to its existing file, purpose, pattern references and guardrails. `docs/routes.json` is the same inventory in machine-readable form. The hero component, CSS, and original SVG in `integration/` are proposed source to integrate deliberately. Do not copy the preview's demo data, navigation stubs or placeholder actions into production.

## Apply in Arena AI
1. Open the existing GitHub project in Arena AI's agent mode. Upload this ZIP (extract first if the agent cannot read archives).
2. Paste the full master prompt. Give the agent read access to the repository and package; ask it to use a feature branch rather than deploy directly.
3. Have the agent first compare current routes, components, tokens and tests against the package, then integrate the homepage hero and shared tokens, then the remaining screens.
4. Review desktop/mobile screenshots and acceptance results before merging. No production DB, real resident data, or secrets are needed to design the interface.

Existing logo and municipal seal in the repository take priority. The earlier proposed logo is included in the original brand kit, not copied here: use the current mark unless the project owner explicitly approves a rebrand. The new SVG is a diagram, not a picture of Lidlidda Municipal Hall.
