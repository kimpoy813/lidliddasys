# Remaining issues and limitations — v5

1. **Fresh genuine before/after screenshots are pending the CI evidence job.** The local bundled Chromium path still lacks `libnspr4.so`, so I added a browser-enabled CI capture using the exact `c79e35d` baseline and this PR build, isolated PGlite data, and the real Playwright application runner. The job uploads captured screenshots and route manifests as an artifact. Until that job passes and its artifact is checked in, the images are not complete deliverables.
2. **Authenticated visual audit was not completed.** Resident, barangay-admin and municipal-admin pages—including the record detail, analytics, reports, hearings, KP/IDR, permissions and settings—need to be revisited in a browser with a disposable seeded database and all role fixtures.
3. **Responsive browser measurements at 320–1440px remain open.** Source breakpoints and build were reviewed, but no v5 browser measurement of horizontal overflow, text clipping, stacking or touch targets was possible.
4. **Accessibility review remains static/token-level.** No assistive technology, browser keyboard walkthrough, accessibility tree scan, full rendered-state contrast scan, or zoom/reflow test was performed.
5. **Integration/regression tests requiring database/browser setup were not run.** Only lint, production build, craft, token contrast and brand asset checks completed.
6. **No new chart, route, data or content was added.** This was intentional: the v5 scope is a controlled surface/hierarchy correction, not a claim that every audit point in the request has been re-engineered.

## Follow-up needed to close v5 acceptance

Run the full authenticated role-route capture and regression suite in an environment with browser runtime dependencies and a disposable local database. Capture all required widths (including 360px and 1280px) and public/auth/resident/admin/case/analytics/report surfaces. Review images for clipping, actual visual hierarchy, contrast and keyboard states. Do not use the production database or unapproved production credentials.
