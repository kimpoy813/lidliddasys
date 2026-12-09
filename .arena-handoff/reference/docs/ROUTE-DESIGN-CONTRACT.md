# Route-by-route design contract

Each page is a visual concept, not a new feature spec. Keep the current server data and all authorized actions. Links are study references, not copied code. Verify the live file tree if it changes.

## 01 · Public home
`/` — `app/(public)/page.tsx`

**Layout:** Task-first split hero with original isometric complaint-ledger artwork, then a searchable ruled directory. No public metrics, fabricated photography or promotional claims.
**Content priority:** Headline · File a complaint · Track a complaint · Six searchable services · Filing process · Tracking scope
**Astryx pattern:** Editorial split hero, Top Nav, Search, List
**Guardrail:** No promotional metrics or fabricated municipal imagery.
**Acceptance:** existing links, fields, handlers, translated labels, authorization and states still work; inspect 360px, 768px and 1440px; keyboard navigation and appropriate empty/error states.
**Study:** [Astryx · Editorial split hero, Top Nav, Search, List](https://astryx.atmeta.com/components) · [Hairline · original explanatory SVG](https://hairline.lucasmarkes.com/skills) · [21st.dev · restrained component inspiration](https://21st.dev/community/components) · [Hallmark · audit and composition](https://usehallmark.com/) · [Unslop · redline workflow](https://github.com/heydamir/unslop) · [GOV.UK · Service navigation](https://design-system.service.gov.uk/patterns/navigate-a-service/) · [USWDS · Search](https://designsystem.digital.gov/components/search/)

## 02 · Track a complaint
`/track` — `app/(public)/track/page.tsx`

**Layout:** Make the tracking number input prominent; reveal a limited status summary and dated events only on a successful lookup.
**Content priority:** Tracking number · Search · Status summary · Status history
**Astryx pattern:** Text Input, Banner, Metadata List
**Guardrail:** Never expose narratives, identities, contact details or staff names.
**Acceptance:** existing links, fields, handlers, translated labels, authorization and states still work; inspect 360px, 768px and 1440px; keyboard navigation and appropriate empty/error states.
**Study:** [Astryx · Text Input, Banner, Metadata List](https://astryx.atmeta.com/components) · [Hallmark · audit and composition](https://usehallmark.com/) · [Unslop · redline workflow](https://github.com/heydamir/unslop) · [USWDS · Search](https://designsystem.digital.gov/components/search/) · [GOV.UK · Summary list](https://design-system.service.gov.uk/components/summary-list/) · [MOJ · Timeline](https://design-patterns.service.justice.gov.uk/components/timeline/)

## 03 · Public ordinances
`/ordinances` — `app/(public)/ordinances/page.tsx`

**Layout:** Use a searchable directory with readable ordinance references and restrained row separators.
**Content priority:** Ordinance number · Title · Category · Reference details
**Astryx pattern:** Power Search, Table, Pagination
**Guardrail:** Show only published reference information; do not imply legal advice.
**Acceptance:** existing links, fields, handlers, translated labels, authorization and states still work; inspect 360px, 768px and 1440px; keyboard navigation and appropriate empty/error states.
**Study:** [Astryx · Power Search, Table, Pagination](https://astryx.atmeta.com/components) · [Hallmark · audit and composition](https://usehallmark.com/) · [Unslop · redline workflow](https://github.com/heydamir/unslop) · [USWDS · Search](https://designsystem.digital.gov/components/search/) · [USWDS · Table](https://designsystem.digital.gov/components/table/) · [MOJ · Filter](https://design-patterns.service.justice.gov.uk/components/filter/)

## 04 · How to file
`/how-to-file` — `app/(public)/how-to-file/page.tsx`

**Layout:** Present short numbered steps with eligibility and next actions in plain language.
**Content priority:** Prepare your information · Sign in or create an account · Complete the complaint form · Save your tracking number
**Astryx pattern:** Stepper, List, Divider
**Guardrail:** Do not suggest evidence is uploaded during initial filing if upload is only available afterward.
**Acceptance:** existing links, fields, handlers, translated labels, authorization and states still work; inspect 360px, 768px and 1440px; keyboard navigation and appropriate empty/error states.
**Study:** [Astryx · Stepper, List, Divider](https://astryx.atmeta.com/components) · [Hairline · original explanatory SVG](https://hairline.lucasmarkes.com/skills) · [Hallmark · audit and composition](https://usehallmark.com/) · [Unslop · redline workflow](https://github.com/heydamir/unslop) · [USWDS · Process list](https://designsystem.digital.gov/components/process-list/) · [USWDS · Summary box](https://designsystem.digital.gov/components/summary-box/)

## 05 · About BaraAction
`/about` — `app/(public)/about/page.tsx`

**Layout:** Use an editorial civic information page and preserve the official municipal seal separately from the software logo.
**Content priority:** Purpose of BaraAction · Resident services · Barangay and municipal roles · Contact information
**Astryx pattern:** Section, Text, List
**Guardrail:** Municipal branding requires authorization.
**Acceptance:** existing links, fields, handlers, translated labels, authorization and states still work; inspect 360px, 768px and 1440px; keyboard navigation and appropriate empty/error states.
**Study:** [Astryx · Section, Text, List](https://astryx.atmeta.com/components) · [Hallmark · audit and composition](https://usehallmark.com/) · [Unslop · redline workflow](https://github.com/heydamir/unslop) · [USWDS · Documentation template](https://designsystem.digital.gov/page-templates/docs/) · [GOV.UK · Service navigation](https://design-system.service.gov.uk/patterns/navigate-a-service/)

## 06 · Privacy notice
`/privacy` — `app/(public)/privacy/page.tsx`

**Layout:** Use a readable long-form page with a contents navigation and last-reviewed information if available.
**Content priority:** Information collected · Use and access · Public tracking · Contact and rights
**Astryx pattern:** Outline, Heading, Text
**Guardrail:** Do not make unsupported retention or security guarantees.
**Acceptance:** existing links, fields, handlers, translated labels, authorization and states still work; inspect 360px, 768px and 1440px; keyboard navigation and appropriate empty/error states.
**Study:** [Astryx · Outline, Heading, Text](https://astryx.atmeta.com/components) · [Hallmark · audit and composition](https://usehallmark.com/) · [Unslop · redline workflow](https://github.com/heydamir/unslop) · [USWDS · Documentation template](https://designsystem.digital.gov/page-templates/docs/) · [USWDS · Summary box](https://designsystem.digital.gov/components/summary-box/)

## 07 · Sign in
`/sign-in` — `app/(auth)/sign-in/page.tsx`

**Layout:** Keep the form central; use the wordmark and subtle supporting illustration only if space permits.
**Content priority:** Email address · Password
**Astryx pattern:** Form Layout, Text Input, Button
**Guardrail:** Keep password help and register links visible; no unsupported single sign-on.
**Acceptance:** existing links, fields, handlers, translated labels, authorization and states still work; inspect 360px, 768px and 1440px; keyboard navigation and appropriate empty/error states.
**Study:** [Astryx · Form Layout, Text Input, Button](https://astryx.atmeta.com/components) · [21st.dev · restrained component inspiration](https://21st.dev/community/components) · [Hallmark · audit and composition](https://usehallmark.com/) · [Unslop · redline workflow](https://github.com/heydamir/unslop) · [USWDS · Sign-in form](https://designsystem.digital.gov/templates/form-templates/sign-in-form/) · [USWDS · Form templates](https://designsystem.digital.gov/templates/form-templates/)

## 08 · Resident registration
`/register` — `app/(auth)/register/page.tsx`

**Layout:** Focus on account creation with clear password guidance and contextual errors.
**Content priority:** Full name · Email address · Password · Confirm password
**Astryx pattern:** Form Layout, Field, Banner
**Guardrail:** Field list is illustrative; match actual registration schema.
**Acceptance:** existing links, fields, handlers, translated labels, authorization and states still work; inspect 360px, 768px and 1440px; keyboard navigation and appropriate empty/error states.
**Study:** [Astryx · Form Layout, Field, Banner](https://astryx.atmeta.com/components) · [21st.dev · restrained component inspiration](https://21st.dev/community/components) · [Hallmark · audit and composition](https://usehallmark.com/) · [Unslop · redline workflow](https://github.com/heydamir/unslop) · [GOV.UK · Create accounts](https://design-system.service.gov.uk/patterns/create-accounts/) · [USWDS · Form templates](https://designsystem.digital.gov/templates/form-templates/)

## 09 · Password assistance
`/forgot-password` — `app/(auth)/forgot-password/page.tsx`

**Layout:** Use a short assistance notice and clear office contact action instead of a reset-email form.
**Content priority:** Password assistance · Contact the Municipal Office · Return to sign in
**Astryx pattern:** Banner, Text, Link
**Guardrail:** Automated password recovery is not implemented.
**Acceptance:** existing links, fields, handlers, translated labels, authorization and states still work; inspect 360px, 768px and 1440px; keyboard navigation and appropriate empty/error states.
**Study:** [Astryx · Banner, Text, Link](https://astryx.atmeta.com/components) · [Hallmark · audit and composition](https://usehallmark.com/) · [Unslop · redline workflow](https://github.com/heydamir/unslop) · [USWDS · Summary box](https://designsystem.digital.gov/components/summary-box/) · [USWDS · Documentation template](https://designsystem.digital.gov/page-templates/docs/)

## 10 · Accept staff invitation
`/invite/[token]` — `app/(auth)/invite/[token]/page.tsx`

**Layout:** Show invitation context and a concise account activation form.
**Content priority:** Invitation details · Full name · Create password · Confirm password
**Astryx pattern:** Form Layout, Field, Banner
**Guardrail:** Invalid or expired links should not expose token or staff data.
**Acceptance:** existing links, fields, handlers, translated labels, authorization and states still work; inspect 360px, 768px and 1440px; keyboard navigation and appropriate empty/error states.
**Study:** [Astryx · Form Layout, Field, Banner](https://astryx.atmeta.com/components) · [Hallmark · audit and composition](https://usehallmark.com/) · [Unslop · redline workflow](https://github.com/heydamir/unslop) · [GOV.UK · Create accounts](https://design-system.service.gov.uk/patterns/create-accounts/) · [USWDS · Form templates](https://designsystem.digital.gov/templates/form-templates/)

## 11 · First-time setup
`/setup` — `app/(auth)/setup/page.tsx`

**Layout:** Use a constrained administrative setup form with explicit warnings and final review where supported.
**Content priority:** Setup token · Administrator name · Email · Password
**Astryx pattern:** Form Layout, Text Input, Banner
**Guardrail:** Never display the setup token or create demo accounts.
**Acceptance:** existing links, fields, handlers, translated labels, authorization and states still work; inspect 360px, 768px and 1440px; keyboard navigation and appropriate empty/error states.
**Study:** [Astryx · Form Layout, Text Input, Banner](https://astryx.atmeta.com/components) · [Hallmark · audit and composition](https://usehallmark.com/) · [Unslop · redline workflow](https://github.com/heydamir/unslop) · [USWDS · Form templates](https://designsystem.digital.gov/templates/form-templates/) · [GOV.UK · Check answers](https://design-system.service.gov.uk/patterns/check-answers/)

## 12 · Resident home
`/resident` — `app/(resident)/resident/page.tsx`

**Layout:** Show the resident's current complaints and one prominent filing action; use mobile bottom navigation.
**Content priority:** My complaints · Recent updates · File a complaint · Complaint history
**Astryx pattern:** App Shell, List, Status Dot
**Guardrail:** Only show records belonging to the signed-in resident.
**Acceptance:** existing links, fields, handlers, translated labels, authorization and states still work; inspect 360px, 768px and 1440px; keyboard navigation and appropriate empty/error states.
**Study:** [Astryx · App Shell, List, Status Dot](https://astryx.atmeta.com/components) · [Hairline · original explanatory SVG](https://hairline.lucasmarkes.com/skills) · [21st.dev · restrained component inspiration](https://21st.dev/community/components) · [Hallmark · audit and composition](https://usehallmark.com/) · [Unslop · redline workflow](https://github.com/heydamir/unslop) · [GOV.UK · Service navigation](https://design-system.service.gov.uk/patterns/navigate-a-service/) · [GOV.UK · Summary list](https://design-system.service.gov.uk/components/summary-list/) · [MOJ · Case list pages](https://design-patterns.service.justice.gov.uk/pages/case-list/)

## 13 · File a complaint
`/resident/file` — `app/(resident)/resident/file/page.tsx`

**Layout:** Use the existing three-step workflow with labelled fields and review before submission.
**Content priority:** Complaint information · Persons involved · Review and submit
**Astryx pattern:** Stepper, Field, Selector, Error feedback
**Guardrail:** Step names are illustrative; preserve actual fields and anonymous-filing behavior.
**Acceptance:** existing links, fields, handlers, translated labels, authorization and states still work; inspect 360px, 768px and 1440px; keyboard navigation and appropriate empty/error states.
**Study:** [Astryx · Stepper, Field, Selector, Error feedback](https://astryx.atmeta.com/components) · [Hallmark · audit and composition](https://usehallmark.com/) · [Unslop · redline workflow](https://github.com/heydamir/unslop) · [USWDS · Step indicator](https://designsystem.digital.gov/components/step-indicator/) · [GOV.UK · Check answers](https://design-system.service.gov.uk/patterns/check-answers/) · [GOV.UK · Confirmation pages](https://design-system.service.gov.uk/patterns/confirmation-pages/)

## 14 · My complaint details
`/resident/complaints/[id]` — `app/(resident)/resident/complaints/[id]/page.tsx`

**Layout:** Place tracking number and status first, then readable record details, dated updates and authorized evidence.
**Content priority:** Case summary · Status history · Evidence · Resolution actions
**Astryx pattern:** Metadata List, Tab List, List, Status Dot
**Guardrail:** No staff-only data; evidence only after filing and within supported file limits.
**Acceptance:** existing links, fields, handlers, translated labels, authorization and states still work; inspect 360px, 768px and 1440px; keyboard navigation and appropriate empty/error states.
**Study:** [Astryx · Metadata List, Tab List, List, Status Dot](https://astryx.atmeta.com/components) · [Hallmark · audit and composition](https://usehallmark.com/) · [Unslop · redline workflow](https://github.com/heydamir/unslop) · [MOJ · Identity bar](https://design-patterns.service.justice.gov.uk/components/identity-bar/) · [MOJ · Timeline](https://design-patterns.service.justice.gov.uk/components/timeline/) · [USWDS · File input](https://designsystem.digital.gov/components/file-input/)

## 15 · My notifications
`/resident/notifications` — `app/(resident)/resident/notifications/page.tsx`

**Layout:** Use a chronological list with a clear unread indicator and case link where appropriate.
**Content priority:** Recent notifications · Earlier notifications · Read state
**Astryx pattern:** List, Timestamp, Empty State
**Guardrail:** In-system notices only; no SMS, email or push promises.
**Acceptance:** existing links, fields, handlers, translated labels, authorization and states still work; inspect 360px, 768px and 1440px; keyboard navigation and appropriate empty/error states.
**Study:** [Astryx · List, Timestamp, Empty State](https://astryx.atmeta.com/components) · [Hairline · original explanatory SVG](https://hairline.lucasmarkes.com/skills) · [Hallmark · audit and composition](https://usehallmark.com/) · [Unslop · redline workflow](https://github.com/heydamir/unslop) · [GOV.UK · Notification banner](https://design-system.service.gov.uk/components/notification-banner/) · [MOJ · Timeline](https://design-patterns.service.justice.gov.uk/components/timeline/)

## 16 · My profile
`/resident/profile` — `app/(resident)/resident/profile/page.tsx`

**Layout:** Separate profile editing and password updates into clearly labelled sections.
**Content priority:** Personal details · Account email · Change password
**Astryx pattern:** Form Layout, Field, Button
**Guardrail:** Do not expose another resident's information.
**Acceptance:** existing links, fields, handlers, translated labels, authorization and states still work; inspect 360px, 768px and 1440px; keyboard navigation and appropriate empty/error states.
**Study:** [Astryx · Form Layout, Field, Button](https://astryx.atmeta.com/components) · [Hallmark · audit and composition](https://usehallmark.com/) · [Unslop · redline workflow](https://github.com/heydamir/unslop) · [GOV.UK · Summary list](https://design-system.service.gov.uk/components/summary-list/) · [USWDS · Form templates](https://designsystem.digital.gov/templates/form-templates/)

## 17 · Verification guidance
`/resident/verify` — `app/(resident)/resident/verify/page.tsx`

**Layout:** Use a concise instruction page that explains the verified office process and next action.
**Content priority:** Verification information · Required next steps · Office assistance
**Astryx pattern:** Banner, List, Link
**Guardrail:** Do not imply the application independently verifies identity.
**Acceptance:** existing links, fields, handlers, translated labels, authorization and states still work; inspect 360px, 768px and 1440px; keyboard navigation and appropriate empty/error states.
**Study:** [Astryx · Banner, List, Link](https://astryx.atmeta.com/components) · [Hairline · original explanatory SVG](https://hairline.lucasmarkes.com/skills) · [Hallmark · audit and composition](https://usehallmark.com/) · [Unslop · redline workflow](https://github.com/heydamir/unslop) · [USWDS · Summary box](https://designsystem.digital.gov/components/summary-box/) · [USWDS · Process list](https://designsystem.digital.gov/components/process-list/)

## 18 · Administrative overview
`/admin` — `app/(admin)/admin/page.tsx`

**Layout:** Use a compact work queue and few decision-useful figures; sidebar remains stable.
**Content priority:** Complaint overview · Status breakdown · Recent complaints · Reporting period
**Astryx pattern:** App Shell, Toolbar, Table, Status Dot
**Guardrail:** All metrics must be scoped to the authorized role; no fictional production counts.
**Acceptance:** existing links, fields, handlers, translated labels, authorization and states still work; inspect 360px, 768px and 1440px; keyboard navigation and appropriate empty/error states.
**Study:** [Astryx · App Shell, Toolbar, Table, Status Dot](https://astryx.atmeta.com/components) · [21st.dev · restrained component inspiration](https://21st.dev/community/components) · [Hallmark · audit and composition](https://usehallmark.com/) · [Unslop · redline workflow](https://github.com/heydamir/unslop) · [MOJ · Case list pages](https://design-patterns.service.justice.gov.uk/pages/case-list/) · [USWDS · Data visualizations](https://designsystem.digital.gov/components/data-visualizations/) · [USWDS · Table](https://designsystem.digital.gov/components/table/)

## 19 · Barangay overview
`/admin/barangay` — `app/(admin)/admin/barangay/page.tsx`

**Layout:** Prioritize actionable local records and an at-a-glance status breakdown.
**Content priority:** Barangay complaint overview · Pending cases · Recent activity · Local case register
**Astryx pattern:** App Shell, Table, List
**Guardrail:** Limit information to the authorized barangay scope.
**Acceptance:** existing links, fields, handlers, translated labels, authorization and states still work; inspect 360px, 768px and 1440px; keyboard navigation and appropriate empty/error states.
**Study:** [Astryx · App Shell, Table, List](https://astryx.atmeta.com/components) · [Hallmark · audit and composition](https://usehallmark.com/) · [Unslop · redline workflow](https://github.com/heydamir/unslop) · [MOJ · Case list pages](https://design-patterns.service.justice.gov.uk/pages/case-list/) · [USWDS · Data visualizations](https://designsystem.digital.gov/components/data-visualizations/) · [USWDS · Table](https://designsystem.digital.gov/components/table/)

## 20 · Municipal overview
`/admin/municipal` — `app/(admin)/admin/municipal/page.tsx`

**Layout:** Use municipality-level comparisons with clear reporting periods and supporting tables.
**Content priority:** Municipal complaint overview · Barangay comparison · Recent cases · Period filter
**Astryx pattern:** App Shell, Table, Selector
**Guardrail:** Show cross-barangay data only to authorized staff.
**Acceptance:** existing links, fields, handlers, translated labels, authorization and states still work; inspect 360px, 768px and 1440px; keyboard navigation and appropriate empty/error states.
**Study:** [Astryx · App Shell, Table, Selector](https://astryx.atmeta.com/components) · [21st.dev · restrained component inspiration](https://21st.dev/community/components) · [Hallmark · audit and composition](https://usehallmark.com/) · [Unslop · redline workflow](https://github.com/heydamir/unslop) · [USWDS · Data visualizations](https://designsystem.digital.gov/components/data-visualizations/) · [USWDS · Table](https://designsystem.digital.gov/components/table/) · [MOJ · Case list pages](https://design-patterns.service.justice.gov.uk/pages/case-list/)

## 21 · Complaint register
`/admin/complaints` — `app/(admin)/admin/complaints/page.tsx`

**Layout:** Make case IDs clickable; put search, filters and pagination close to the table.
**Content priority:** Tracking number · Barangay · Category · Status · Filed date
**Astryx pattern:** Power Search, Selector, Table, Pagination
**Guardrail:** Preserve server-side search, sort, pagination and role scope.
**Acceptance:** existing links, fields, handlers, translated labels, authorization and states still work; inspect 360px, 768px and 1440px; keyboard navigation and appropriate empty/error states.
**Study:** [Astryx · Power Search, Selector, Table, Pagination](https://astryx.atmeta.com/components) · [21st.dev · restrained component inspiration](https://21st.dev/community/components) · [Hallmark · audit and composition](https://usehallmark.com/) · [Unslop · redline workflow](https://github.com/heydamir/unslop) · [MOJ · Case list pages](https://design-patterns.service.justice.gov.uk/pages/case-list/) · [MOJ · Filter](https://design-patterns.service.justice.gov.uk/components/filter/) · [MOJ · Sortable table](https://design-patterns.service.justice.gov.uk/components/sortable-table/)

## 22 · Record a walk-in complaint
`/admin/complaints/new` — `app/(admin)/admin/complaints/new/page.tsx`

**Layout:** Match resident filing patterns while clarifying that staff record a walk-in.
**Content priority:** Complaint information · Persons involved · Review and record
**Astryx pattern:** Stepper, Form Layout, Field
**Guardrail:** Do not invent additional fields or automatic verification.
**Acceptance:** existing links, fields, handlers, translated labels, authorization and states still work; inspect 360px, 768px and 1440px; keyboard navigation and appropriate empty/error states.
**Study:** [Astryx · Stepper, Form Layout, Field](https://astryx.atmeta.com/components) · [Hallmark · audit and composition](https://usehallmark.com/) · [Unslop · redline workflow](https://github.com/heydamir/unslop) · [USWDS · Step indicator](https://designsystem.digital.gov/components/step-indicator/) · [GOV.UK · Check answers](https://design-system.service.gov.uk/patterns/check-answers/) · [GOV.UK · Confirmation pages](https://design-system.service.gov.uk/patterns/confirmation-pages/)

## 23 · Complaint case workspace
`/admin/complaints/[id]` — `app/(admin)/admin/complaints/[id]/page.tsx`

**Layout:** Use a persistent case header, organized case sections and clearly scoped actions.
**Content priority:** Case record · Persons involved · Hearings · Evidence · Resolution · Activity history
**Astryx pattern:** Metadata List, Tab List, File Input, Dialog
**Guardrail:** Do not expose anonymous filer account associations; enforce authorized actions.
**Acceptance:** existing links, fields, handlers, translated labels, authorization and states still work; inspect 360px, 768px and 1440px; keyboard navigation and appropriate empty/error states.
**Study:** [Astryx · Metadata List, Tab List, File Input, Dialog](https://astryx.atmeta.com/components) · [21st.dev · restrained component inspiration](https://21st.dev/community/components) · [Hallmark · audit and composition](https://usehallmark.com/) · [Unslop · redline workflow](https://github.com/heydamir/unslop) · [MOJ · Identity bar](https://design-patterns.service.justice.gov.uk/components/identity-bar/) · [MOJ · Timeline](https://design-patterns.service.justice.gov.uk/components/timeline/) · [USWDS · File input](https://designsystem.digital.gov/components/file-input/)

## 24 · Complaint verification
`/admin/complaints/verify` — `app/(admin)/admin/complaints/verify/page.tsx`

**Layout:** Give the verification queue a clear worklist and a review step with explicit attestation where required.
**Content priority:** Tracking number · Barangay · Verification state · Review action
**Astryx pattern:** Table, Banner, Dialog
**Guardrail:** Identity and authority must be checked through the approved office procedure.
**Acceptance:** existing links, fields, handlers, translated labels, authorization and states still work; inspect 360px, 768px and 1440px; keyboard navigation and appropriate empty/error states.
**Study:** [Astryx · Table, Banner, Dialog](https://astryx.atmeta.com/components) · [Hallmark · audit and composition](https://usehallmark.com/) · [Unslop · redline workflow](https://github.com/heydamir/unslop) · [MOJ · Case list pages](https://design-patterns.service.justice.gov.uk/pages/case-list/) · [MOJ · Filter](https://design-patterns.service.justice.gov.uk/components/filter/) · [GOV.UK · Summary list](https://design-system.service.gov.uk/components/summary-list/)

## 25 · Hearings
`/admin/hearings` — `app/(admin)/admin/hearings/page.tsx`

**Layout:** Use a date-oriented worklist; emphasize upcoming appointments and case links.
**Content priority:** Complaint reference · Hearing date · Time · Venue · Status
**Astryx pattern:** Date Range Input, Table, Calendar
**Guardrail:** Do not imply calendar synchronization or automatic reminders.
**Acceptance:** existing links, fields, handlers, translated labels, authorization and states still work; inspect 360px, 768px and 1440px; keyboard navigation and appropriate empty/error states.
**Study:** [Astryx · Date Range Input, Table, Calendar](https://astryx.atmeta.com/components) · [Hallmark · audit and composition](https://usehallmark.com/) · [Unslop · redline workflow](https://github.com/heydamir/unslop) · [USWDS · Table](https://designsystem.digital.gov/components/table/) · [MOJ · Contextual date](https://design-patterns.service.justice.gov.uk/components/contextual-date/) · [MOJ · Filter](https://design-patterns.service.justice.gov.uk/components/filter/)

## 26 · Ordinance management
`/admin/ordinances` — `app/(admin)/admin/ordinances/page.tsx`

**Layout:** Use a searchable management table and separate edit form with readable reference details.
**Content priority:** Ordinance number · Title · Category · Actions
**Astryx pattern:** Table, Power Search, Dialog
**Guardrail:** Respect actual permissions and publication behavior.
**Acceptance:** existing links, fields, handlers, translated labels, authorization and states still work; inspect 360px, 768px and 1440px; keyboard navigation and appropriate empty/error states.
**Study:** [Astryx · Table, Power Search, Dialog](https://astryx.atmeta.com/components) · [Hallmark · audit and composition](https://usehallmark.com/) · [Unslop · redline workflow](https://github.com/heydamir/unslop) · [USWDS · Table](https://designsystem.digital.gov/components/table/) · [MOJ · Filter](https://design-patterns.service.justice.gov.uk/components/filter/) · [USWDS · Form templates](https://designsystem.digital.gov/templates/form-templates/)

## 27 · Barangay management
`/admin/barangays` — `app/(admin)/admin/barangays/page.tsx`

**Layout:** Use a compact directory and clear add/edit actions where supported.
**Content priority:** Barangay name · Record details · Actions
**Astryx pattern:** Table, Field, Dialog
**Guardrail:** Do not invent barangay counts or population data.
**Acceptance:** existing links, fields, handlers, translated labels, authorization and states still work; inspect 360px, 768px and 1440px; keyboard navigation and appropriate empty/error states.
**Study:** [Astryx · Table, Field, Dialog](https://astryx.atmeta.com/components) · [Hallmark · audit and composition](https://usehallmark.com/) · [Unslop · redline workflow](https://github.com/heydamir/unslop) · [USWDS · Table](https://designsystem.digital.gov/components/table/) · [USWDS · Form templates](https://designsystem.digital.gov/templates/form-templates/)

## 28 · Complaint categories
`/admin/categories` — `app/(admin)/admin/categories/page.tsx`

**Layout:** Make category labels easy to scan; keep editing scoped to a single record.
**Content priority:** Category name · Description · Actions
**Astryx pattern:** Table, Field, Dialog
**Guardrail:** Preserve actual allowed operations and avoid accidental destructive changes.
**Acceptance:** existing links, fields, handlers, translated labels, authorization and states still work; inspect 360px, 768px and 1440px; keyboard navigation and appropriate empty/error states.
**Study:** [Astryx · Table, Field, Dialog](https://astryx.atmeta.com/components) · [Hallmark · audit and composition](https://usehallmark.com/) · [Unslop · redline workflow](https://github.com/heydamir/unslop) · [USWDS · Table](https://designsystem.digital.gov/components/table/) · [USWDS · Form templates](https://designsystem.digital.gov/templates/form-templates/)

## 29 · Resident directory
`/admin/residents` — `app/(admin)/admin/residents/page.tsx`

**Layout:** Provide precise search and a restrained, privacy-aware table.
**Content priority:** Resident name · Barangay · Account information · Actions
**Astryx pattern:** Power Search, Table, Pagination
**Guardrail:** Only display fields and actions permitted by the signed-in role.
**Acceptance:** existing links, fields, handlers, translated labels, authorization and states still work; inspect 360px, 768px and 1440px; keyboard navigation and appropriate empty/error states.
**Study:** [Astryx · Power Search, Table, Pagination](https://astryx.atmeta.com/components) · [Hallmark · audit and composition](https://usehallmark.com/) · [Unslop · redline workflow](https://github.com/heydamir/unslop) · [USWDS · Search](https://designsystem.digital.gov/components/search/) · [USWDS · Table](https://designsystem.digital.gov/components/table/) · [MOJ · Filter](https://design-patterns.service.justice.gov.uk/components/filter/)

## 30 · Staff user management
`/admin/users` — `app/(admin)/admin/users/page.tsx`

**Layout:** Show role and scope prominently; place invitation controls in a separate task.
**Content priority:** Staff name · Role · Barangay · Account status
**Astryx pattern:** Table, Dropdown Menu, Dialog
**Guardrail:** No public or resident exposure of staff account data.
**Acceptance:** existing links, fields, handlers, translated labels, authorization and states still work; inspect 360px, 768px and 1440px; keyboard navigation and appropriate empty/error states.
**Study:** [Astryx · Table, Dropdown Menu, Dialog](https://astryx.atmeta.com/components) · [Hallmark · audit and composition](https://usehallmark.com/) · [Unslop · redline workflow](https://github.com/heydamir/unslop) · [USWDS · Table](https://designsystem.digital.gov/components/table/) · [USWDS · Form templates](https://designsystem.digital.gov/templates/form-templates/) · [MOJ · Filter](https://design-patterns.service.justice.gov.uk/components/filter/)

## 31 · Role permissions
`/admin/permissions` — `app/(admin)/admin/permissions/page.tsx`

**Layout:** Group permissions by function and make effective access obvious using a matrix.
**Content priority:** Permission · Municipal admin · Barangay admin · Applicable role
**Astryx pattern:** Table, Checkbox Input, Banner
**Guardrail:** Do not imply all permissions are editable if the existing system restricts them.
**Acceptance:** existing links, fields, handlers, translated labels, authorization and states still work; inspect 360px, 768px and 1440px; keyboard navigation and appropriate empty/error states.
**Study:** [Astryx · Table, Checkbox Input, Banner](https://astryx.atmeta.com/components) · [Hallmark · audit and composition](https://usehallmark.com/) · [Unslop · redline workflow](https://github.com/heydamir/unslop) · [USWDS · Table](https://designsystem.digital.gov/components/table/) · [GOV.UK · Summary list](https://design-system.service.gov.uk/components/summary-list/)

## 32 · Staff notifications
`/admin/notifications` — `app/(admin)/admin/notifications/page.tsx`

**Layout:** Use a chronological, account-specific notification feed.
**Content priority:** Recent case notices · Earlier notices · Read state
**Astryx pattern:** List, Timestamp, Status Dot
**Guardrail:** No shared legacy notices or unsupported outbound channels.
**Acceptance:** existing links, fields, handlers, translated labels, authorization and states still work; inspect 360px, 768px and 1440px; keyboard navigation and appropriate empty/error states.
**Study:** [Astryx · List, Timestamp, Status Dot](https://astryx.atmeta.com/components) · [Hairline · original explanatory SVG](https://hairline.lucasmarkes.com/skills) · [Hallmark · audit and composition](https://usehallmark.com/) · [Unslop · redline workflow](https://github.com/heydamir/unslop) · [GOV.UK · Notification banner](https://design-system.service.gov.uk/components/notification-banner/) · [MOJ · Timeline](https://design-patterns.service.justice.gov.uk/components/timeline/)

## 33 · Analytics
`/admin/analytics` — `app/(admin)/admin/analytics/page.tsx`

**Layout:** Use simple bar and line charts, readable labels and equivalent data tables.
**Content priority:** Reporting period · Complaints by status · Monthly trend · Category comparison
**Astryx pattern:** Date Range Input, Section, Table
**Guardrail:** Descriptive analytics only; no predictive claims.
**Acceptance:** existing links, fields, handlers, translated labels, authorization and states still work; inspect 360px, 768px and 1440px; keyboard navigation and appropriate empty/error states.
**Study:** [Astryx · Date Range Input, Section, Table](https://astryx.atmeta.com/components) · [21st.dev · restrained component inspiration](https://21st.dev/community/components) · [Hallmark · audit and composition](https://usehallmark.com/) · [Unslop · redline workflow](https://github.com/heydamir/unslop) · [USWDS · Data visualizations](https://designsystem.digital.gov/components/data-visualizations/) · [USWDS · Table](https://designsystem.digital.gov/components/table/)

## 34 · Report generation
`/admin/reports` — `app/(admin)/admin/reports/page.tsx`

**Layout:** Use a guided report configuration panel followed by a tabular preview or existing print action.
**Content priority:** Date range · Barangay scope · Report type · Preview and print
**Astryx pattern:** Form Layout, Date Range Input, Selector
**Guardrail:** Expose only supported export and print formats.
**Acceptance:** existing links, fields, handlers, translated labels, authorization and states still work; inspect 360px, 768px and 1440px; keyboard navigation and appropriate empty/error states.
**Study:** [Astryx · Form Layout, Date Range Input, Selector](https://astryx.atmeta.com/components) · [Hallmark · audit and composition](https://usehallmark.com/) · [Unslop · redline workflow](https://github.com/heydamir/unslop) · [USWDS · Form templates](https://designsystem.digital.gov/templates/form-templates/) · [USWDS · Table](https://designsystem.digital.gov/components/table/) · [GOV.UK · Summary list](https://design-system.service.gov.uk/components/summary-list/)

## 35 · Audit log
`/admin/audit` — `app/(admin)/admin/audit/page.tsx`

**Layout:** Use a chronological, filterable register with clear event details.
**Content priority:** Timestamp · Actor · Action · Record reference
**Astryx pattern:** Table, Timestamp, Pagination
**Guardrail:** Keep audit access limited; avoid showing secrets or sensitive payloads.
**Acceptance:** existing links, fields, handlers, translated labels, authorization and states still work; inspect 360px, 768px and 1440px; keyboard navigation and appropriate empty/error states.
**Study:** [Astryx · Table, Timestamp, Pagination](https://astryx.atmeta.com/components) · [Hallmark · audit and composition](https://usehallmark.com/) · [Unslop · redline workflow](https://github.com/heydamir/unslop) · [USWDS · Table](https://designsystem.digital.gov/components/table/) · [MOJ · Filter](https://design-patterns.service.justice.gov.uk/components/filter/) · [MOJ · Timeline](https://design-patterns.service.justice.gov.uk/components/timeline/)

## 36 · Settings
`/admin/settings` — `app/(admin)/admin/settings/page.tsx`

**Layout:** Separate account-level and system-level controls according to permission.
**Content priority:** Profile details · Password settings · Interface preferences
**Astryx pattern:** Side Nav, Form Layout, Field
**Guardrail:** Only display supported settings; never expose secrets.
**Acceptance:** existing links, fields, handlers, translated labels, authorization and states still work; inspect 360px, 768px and 1440px; keyboard navigation and appropriate empty/error states.
**Study:** [Astryx · Side Nav, Form Layout, Field](https://astryx.atmeta.com/components) · [Hallmark · audit and composition](https://usehallmark.com/) · [Unslop · redline workflow](https://github.com/heydamir/unslop) · [GOV.UK · Summary list](https://design-system.service.gov.uk/components/summary-list/) · [USWDS · Form templates](https://designsystem.digital.gov/templates/form-templates/) · [USWDS · Side navigation](https://designsystem.digital.gov/components/side-navigation/)

## 37 · Complaint printout
`/print/complaint` — `app/print/complaint/page.tsx`

**Layout:** Use A4-oriented typography, clean section rules, official seal where authorized and minimal decoration.
**Content priority:** Municipal letterhead · Complaint reference · Case information · Official record
**Astryx pattern:** Metadata List, Divider
**Guardrail:** Exclude browser chrome and unauthorized personal information.
**Acceptance:** existing links, fields, handlers, translated labels, authorization and states still work; inspect 360px, 768px and 1440px; keyboard navigation and appropriate empty/error states.
**Study:** [Astryx · Metadata List, Divider](https://astryx.atmeta.com/components) · [Hallmark · audit and composition](https://usehallmark.com/) · [Unslop · redline workflow](https://github.com/heydamir/unslop) · [GOV.UK · Summary list](https://design-system.service.gov.uk/components/summary-list/) · [USWDS · Table](https://designsystem.digital.gov/components/table/)

## 38 · Report printout
`/print/report` — `app/print/report/page.tsx`

**Layout:** Use a print-friendly report hierarchy, table headers and page-break-aware layout.
**Content priority:** Municipal letterhead · Reporting period · Scope and totals · Report table
**Astryx pattern:** Table, Divider, Heading
**Guardrail:** Print only actual scoped data; do not fabricate figures.
**Acceptance:** existing links, fields, handlers, translated labels, authorization and states still work; inspect 360px, 768px and 1440px; keyboard navigation and appropriate empty/error states.
**Study:** [Astryx · Table, Divider, Heading](https://astryx.atmeta.com/components) · [Hallmark · audit and composition](https://usehallmark.com/) · [Unslop · redline workflow](https://github.com/heydamir/unslop) · [USWDS · Table](https://designsystem.digital.gov/components/table/) · [USWDS · Data visualizations](https://designsystem.digital.gov/components/data-visualizations/) · [GOV.UK · Summary list](https://design-system.service.gov.uk/components/summary-list/)
