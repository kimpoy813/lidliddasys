# Deployment verification — status and post-merge checklist

## Status at time of writing

The fix is on its dedicated branch with a pull request open. The browser
evidence in this directory was captured against a **local production build**
(`next start`, PGlite stub) — identical application code and CSS bundle to
the Vercel deployment, but not the Vercel edge runtime itself.

The live site could not be tested from the agent sandbox: outbound traffic
to `lidliddasys.vercel.app` is blocked (direct `curl` returns HTTP 000), and
the page-fetch tool returns text content only (no DOM, no interaction, no
computed styles). This is a sandbox network limitation, not an application
finding. ROOT-CAUSE.md records exactly what could and could not be proven.

## Post-merge checklist (requires network access to the live site)

1. **Confirm the deployed commit.** In the Vercel dashboard, check the
   production deployment for `lidliddasys.vercel.app`: its commit must be the
   merge commit of the toast-fix PR. If Vercel shows an older commit, the
   deployment is stale — redeploy from `main` before testing anything.
2. **Non-mutating live checks in a real browser** (safe against production
   data — these write nothing):
   - `/sign-in` with a wrong password → red error toast, visible on screen.
   - `/register` with an already-registered email → error toast.
   - `/track` with an unknown number → neutral no-result state (no error
     toast expected; result area only).
   - Viewport presence is implied by (1)–(2): exactly one toast renders.
3. **Mutating live checks — manual, deliberate, minimal.** The full
   `toast-browser.mjs` harness **must not** be pointed at the production
   URL/database: it registers accounts and files complaints. Instead, a
   staff member performs one real action per area on the live site
   (file a test complaint and delete it after, toggle a test barangay back
   on, save a profile) and confirms the toast appears. Clean up test records
   afterwards.
4. **CI confirmation.** The `browser` job (now mandatory) must be green on
   the merge commit's run. If Chromium provisioning fails there, the job
   output now prints the Playwright cache listing and the resolved binary
   path/version to diagnose from. (On the pre-merge commit it already
   passed — run 50739313293 — as did the `verify` job.)
5. **Vercel check.** The `Vercel` commit status fails at 0s on every run,
   including PRs whose code built and served fine (PR #81 merged and the
   production site responds). Treat it as a Vercel project-settings issue
   to fix in the dashboard (deployment protection / git integration), not
   a code signal — but do confirm item 1 by reading the deployment's
   commit directly in the dashboard rather than trusting this status.

## Remaining limitations

- Live-site interaction evidence (step 2–3 above) is still owed by whoever
  runs it with network access; sandbox evidence covers the identical
  production bundle locally.
- Carried over from `.arena-handoff/quality-cleanup-v1/REMAINING-ITEMS.md`
  and unchanged by this work: print proof (no browser in that earlier pass —
  partially superseded now that Chromium runs here, but printed output was
  not re-verified), Tagalog/Iloko translation review, KP/IDR legal review,
  retired-barangay rollback test.
- The `interface-translation-settings` success path fires no toast because
  it deliberately reloads the page (documented in code); its failure path
  toasts. Left as designed.
