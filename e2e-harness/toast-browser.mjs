/**
 * Production toast verification in a real Chromium browser.
 *
 * Run against a PRODUCTION build (`next start`, PGlite stub baked in):
 *   BARAACTION_PG_STUB=1 npm run build && npm run start
 *   CHROMIUM_PATH=/path/to/chromium node e2e-harness/toast-browser.mjs [base]
 *
 * The unit harness (toast.mjs) proves the provider logic in jsdom. This
 * harness proves the thing users actually lacked: a toast that is rendered,
 * painted on screen, topmost at its own centre, in the production CSS —
 * on public, auth, admin and resident routes, desktop and mobile, for
 * successes confirmed by the server, for failures, for dismissal by hand,
 * for auto-dismissal, and for several toasts stacked at once.
 * TOAST_EVIDENCE_DIR=<dir> additionally saves screenshots at each moment.
 */
import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';

// Hearings must be in the future, so their dates are worked out from today.
const daysAhead = (days) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
const HEARING_DAY = daysAhead(60);

const base = process.argv[2] ?? 'http://localhost:3000';
if (!process.env.CHROMIUM_PATH) throw new Error('Set CHROMIUM_PATH');
const evidenceDir = process.env.TOAST_EVIDENCE_DIR;

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--no-sandbox', '--no-zygote'] });
let failures = 0;
function check(name, ok) { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`); if (!ok) failures++; }
async function shot(page, name) {
  if (!evidenceDir) return;
  await mkdir(evidenceDir, { recursive: true });
  await page.screenshot({ path: `${evidenceDir}/${name}.png` });
}
const region = (page) => page.locator('div[role="region"][aria-label="Notifications"]');
const cards = (page) => region(page).locator('> div');

/** One viewport, fixed, z-index 60 in the shipped CSS — on every route kind. */
async function checkViewport(page, label) {
  const count = await region(page).count();
  check(`${label}: exactly one toast viewport`, count === 1);
  if (count !== 1) return;
  const style = await region(page).first().evaluate((el) => {
    const cs = getComputedStyle(el);
    return { position: cs.position, z: cs.zIndex, pointerEvents: cs.pointerEvents };
  });
  check(`${label}: viewport is fixed with z-index 60 (production CSS)`, style.position === 'fixed' && style.z === '60');
}

/**
 * The assertion the jsdom harness cannot make: the toast is actually painted
 * where the person is looking — inside the viewport, and topmost at its own
 * centre (elementFromPoint lands on the card or inside it, never on a dialog,
 * nav or overlay behind it).
 */
async function reallyVisible(page, card) {
  return card.evaluate((el) => {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return false;
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return hit === el || el.contains(hit);
  });
}

async function expectToast(page, text, label) {
  const card = cards(page).filter({ hasText: text }).first();
  try {
    await card.waitFor({ state: 'visible', timeout: 10000 });
  } catch {
    check(`${label}: toast "${text}" appears`, false);
    return null;
  }
  check(`${label}: toast "${text}" appears`, true);
  check(`${label}: toast is painted on screen and topmost`, await reallyVisible(page, card));
  return card;
}

async function post(context, path, data) {
  const r = await context.request.post(base + path, { data });
  return { status: r.status(), json: await r.json() };
}
async function newPage(context) {
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  return page;
}

try {
  // ---- Seed accounts through the real API ---------------------------------
  const adminApi = await browser.newContext();
  await post(adminApi, '/api/setup', { token: 'harness-token', name: 'Admin', email: 'admin@lidlidda.gov.ph', password: 'Lidlidda-2026!' });
  await post(adminApi, '/api/auth/sign-in', { email: 'admin@lidlidda.gov.ph', password: 'Lidlidda-2026!' });

  const desktop = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await desktop.addCookies([{ name: 'baraaction_language', value: 'en', url: base }]);
  await desktop.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: base }).catch(() => {});

  // ---- A. Public routes: the single root-mounted viewport -----------------
  const pub = await newPage(desktop);
  for (const path of ['/', '/sign-in', '/register', '/how-to-file', '/track']) {
    await pub.goto(base + path);
    await checkViewport(pub, `public ${path}`);
  }

  // ---- B. Sign-in failure shows an error toast (auth route) ---------------
  await pub.goto(base + '/sign-in');
  await pub.getByLabel('Email address').fill('admin@lidlidda.gov.ph');
  await pub.locator('#password').fill('WrongPass-99!');
  await pub.getByRole('button', { name: 'Sign in', exact: true }).click();
  const signInError = await expectToast(pub, /incorrect/i, 'sign-in failure');
  check('sign-in failure: toast is an assertive alert', signInError !== null && (await signInError.getAttribute('role')) === 'alert');
  await shot(pub, '01-signin-error-toast');

  // ---- C. Register: duplicate fails with a toast, valid succeeds ----------
  await pub.goto(base + '/register');
  await pub.getByLabel('First name').fill('Second');
  await pub.getByLabel('Last name').fill('Resident');
  await pub.getByLabel('Email address').fill('admin@lidlidda.gov.ph');
  await pub.getByLabel('Mobile number').fill('09170000000');
  await pub.locator('#barangay').selectOption('brgy-bugui');
  await pub.getByLabel('Home address').fill('Test Address');
  await pub.locator('#reg-password').fill('Resident-2026!');
  await pub.locator('#privacy-consent').check();
  await pub.getByRole('button', { name: 'Create Account' }).click();
  await expectToast(pub, /already|registered|try again|sign in/i, 'register duplicate');
  await pub.getByLabel('Email address').fill('resident2@test.ph');
  await pub.getByRole('button', { name: 'Create Account' }).click();
  await expectToast(pub, 'Account created. You can sign in now.', 'register success');
  await shot(pub, '02-register-success-toast');

  // ---- D. Admin sign-in through the UI ------------------------------------
  await pub.goto(base + '/sign-in');
  await pub.getByLabel('Email address').fill('admin@lidlidda.gov.ph');
  await pub.locator('#password').fill('Lidlidda-2026!');
  await pub.getByRole('button', { name: 'Sign in', exact: true }).click();
  await pub.waitForURL('**/admin/**');
  await checkViewport(pub, 'admin workspace');

  // ---- E. Barangay activate/deactivate confirms with a toast --------------
  await pub.goto(base + '/admin/barangays');
  await pub.getByRole('button', { name: 'Make inactive Bugui' }).click();
  await pub.getByRole('button', { name: 'Make inactive', exact: true }).click();
  await expectToast(pub, 'Bugui is now inactive.', 'barangay deactivate');
  await shot(pub, '03-barangay-inactive-toast');
  await pub.getByRole('button', { name: 'Make active Bugui' }).click();
  await pub.getByRole('button', { name: 'Make active', exact: true }).click();
  await expectToast(pub, 'Bugui is now active.', 'barangay reactivate');

  // ---- F. Complaint status: refused resolve errors, noted resolve succeeds -
  const filed = await post(adminApi, '/api/complaints', {
    complainantName: 'Toast Person', contact: '09170000000', address: 'Toast Address',
    category: 'Other', title: 'Toast flow test', description: 'Exercising complaint status toasts.',
    incidentDate: '2026-01-01', barangayId: 'brgy-bugui', location: 'Toast location', channel: 'Walk-in',
  });
  const complaintId = filed.json.id;
  check('seed complaint filed', !!complaintId);
  await pub.goto(`${base}/admin/complaints/${complaintId}`);
  // A clashing hearing slot is refused by the server: the refusal must land
  // as a visible error toast, not a silent no-op.
  const other = await post(adminApi, '/api/complaints', {
    complainantName: 'Clash Person', contact: '09170000000', address: 'Clash Address',
    category: 'Other', title: 'Clash seed', description: 'Books the hearing slot the UI will clash with.',
    incidentDate: '2026-01-01', barangayId: 'brgy-bugui', location: 'Clash location', channel: 'Walk-in',
  });
  await post(adminApi, `/api/complaints/${other.json.id}`, { action: 'status', status: 'Under Review', remarks: 'seed review' });
  const booked = await post(adminApi, `/api/complaints/${other.json.id}/hearings`, {
    action: 'schedule', hearingAt: `${HEARING_DAY}T10:00`, durationMinutes: 30, venue: 'Clash hearing room', purpose: 'Mediation', attendees: '',
  });
  check('seed hearing booked', booked.status === 200 && booked.json?.ok === true);
  await pub.getByRole('button', { name: 'Call a hearing' }).click();
  await pub.locator('#hearing-at').fill(`${HEARING_DAY}T10:00`);
  await pub.locator('#hearing-where').fill('Toast hearing room');
  await pub.getByRole('button', { name: 'Call hearing' }).click();
  await expectToast(pub, /clashes/i, 'hearing slot clash');
  await shot(pub, '04-hearing-clash-error-toast');
  await pub.getByRole('button', { name: 'Cancel' }).click();
  // Resolving requires the resolution note: the button stays disabled until
  // it is written, then the confirmed resolve succeeds with a toast.
  await pub.getByRole('button', { name: 'Update status' }).click();
  await pub.locator('#update-status').selectOption('Resolved');
  const resolveBtn = pub.getByRole('button', { name: 'Mark as resolved' });
  check('resolve button disabled until the note is written', await resolveBtn.isDisabled());
  await pub.locator('#status-resolution').fill('Resolved after inspection on site.');
  await resolveBtn.click();
  await expectToast(pub, 'resolution note is now in the case record', 'resolve with note');
  await shot(pub, '05-complaint-resolved-toast');

  // ---- G. Notifications: mark all read confirms ---------------------------
  await post(adminApi, '/api/complaints', {
    complainantName: 'Notice Person', contact: '09170000000', address: 'Notice Address',
    category: 'Other', title: 'Notice seed', description: 'Seeds a staff notification.',
    incidentDate: '2026-01-01', barangayId: 'brgy-bugui', channel: 'Walk-in',
  });
  await pub.goto(base + '/admin/notifications');
  const markAll = pub.getByRole('button', { name: 'Mark all as read' });
  if (await markAll.count()) {
    await markAll.first().click();
    await expectToast(pub, 'marked as read', 'notifications mark-read');
  } else {
    check('notifications mark-read: control present', false);
  }

  // ---- H. Profile save: stacking, manual dismiss, auto-dismiss ------------
  await pub.goto(base + '/admin/settings');
  await pub.locator('#settings-name').fill('Admin Updated');
  await pub.getByRole('button', { name: 'Save Changes' }).click();
  await expectToast(pub, 'Profile details updated.', 'admin profile save');
  await pub.getByRole('button', { name: 'Save Changes' }).click();
  await pub.waitForFunction(
    () => document.querySelectorAll('div[role="region"][aria-label="Notifications"] > div').length >= 2,
    null, { timeout: 10000 },
  ).catch(() => {});
  check('multiple toasts stack instead of replacing', (await cards(pub).count()) >= 2);
  await shot(pub, '06-stacked-toasts');
  const before = await cards(pub).count();
  await cards(pub).first().locator('button[aria-label="Dismiss notification"]').click();
  await pub.waitForFunction(
    (n) => document.querySelectorAll('div[role="region"][aria-label="Notifications"] > div').length < n,
    before, { timeout: 5000 },
  ).catch(() => {});
  check('dismiss button removes exactly that toast', (await cards(pub).count()) === before - 1);
  // Auto-dismissal: the surviving success toast leaves on its own (~4.5s).
  const survivor = cards(pub).first();
  let autodismissed = false;
  try { await survivor.waitFor({ state: 'detached', timeout: 10000 }); autodismissed = true; } catch { autodismissed = false; }
  check('success toast auto-dismisses after its duration', autodismissed);

  // ---- I. Resident: validation error, filing success, copy, profile -------
  const resident = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await resident.addCookies([{ name: 'baraaction_language', value: 'en', url: base }]);
  await resident.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: base }).catch(() => {});
  const rpage = await newPage(resident);
  await rpage.goto(base + '/sign-in');
  await rpage.getByLabel('Email address').fill('resident2@test.ph');
  await rpage.locator('#password').fill('Resident-2026!');
  await rpage.getByRole('button', { name: 'Sign in', exact: true }).click();
  await rpage.waitForURL((url) => url.pathname.startsWith('/resident'));
  await checkViewport(rpage, 'resident portal');

  await rpage.goto(base + '/resident/file');
  await rpage.locator('#complainantName').fill('');
  await rpage.locator('#title').fill('');
  await rpage.locator('#description').fill('');
  await rpage.getByRole('button', { name: 'Continue' }).click();
  await expectToast(rpage, 'Please complete the highlighted fields', 'filing validation');
  await rpage.locator('#complainantName').fill('Resident Tester');
  await rpage.locator('#contact').fill('09170000000');
  await rpage.locator('#address').fill('Toast Address');
  const categoryValue = await rpage.locator('#category').evaluate((sel) => [...sel.options].find((o) => o.value)?.value);
  await rpage.locator('#category').selectOption(categoryValue);
  await rpage.locator('#title').fill('Toast filing test');
  await rpage.locator('#description').fill('Filed through the browser harness to verify toasts.');
  await rpage.getByRole('button', { name: 'Continue' }).click();
  await rpage.locator('#incidentDate').fill('2026-01-01');
  await rpage.locator('#barangayId').selectOption('brgy-bugui');
  await rpage.locator('#location').fill('Toast location');
  await rpage.getByRole('button', { name: 'Continue' }).click();
  await rpage.locator('#confirm').check();
  await rpage.getByRole('button', { name: 'Submit complaint' }).click();
  await expectToast(rpage, 'Complaint submitted', 'filing success');
  check('filing success: tracking number shown on the page', (await rpage.locator('body').innerText()).includes('BA-'));
  await shot(rpage, '07-resident-filing-success-toast');
  await rpage.bringToFront();
  await rpage.getByRole('button', { name: 'Copy tracking number' }).click();
  // A full Chromium grants clipboard focus and the success toast appears;
  // a headless shell may refuse writeText, in which case the app must show
  // its error toast instead. Either way a painted toast must result.
  const copyCard = cards(rpage).filter({ hasText: /Tracking number copied\.|Could not copy/ }).first();
  let copyOk = true;
  try { await copyCard.waitFor({ state: 'visible', timeout: 10000 }); } catch { copyOk = false; }
  check('copy tracking number: a toast appears', copyOk);
  if (copyOk) {
    const copyText = await copyCard.innerText();
    check('copy tracking number: toast painted and topmost', await reallyVisible(rpage, copyCard));
    console.log(`INFO copy outcome in this browser: ${copyText.includes('copied') ? 'success toast' : 'error toast (clipboard refused)'}`);
  }

  await rpage.goto(base + '/resident/profile');
  await rpage.getByRole('button', { name: 'Save Changes' }).click();
  await expectToast(rpage, 'Profile saved.', 'resident profile save');

  // ---- J. Resident confirms a staff-resolved complaint --------------------
  const residentApi = await browser.newContext();
  await post(residentApi, '/api/auth/sign-in', { email: 'resident2@test.ph', password: 'Resident-2026!' });
  const owned = await post(residentApi, '/api/complaints', {
    complainantName: 'Resident Tester', contact: '09170000000', address: 'Toast Address',
    category: 'Other', title: 'Resolution confirm test', description: 'Resident will confirm this resolution.',
    incidentDate: '2026-01-01', barangayId: 'brgy-bugui', location: 'Toast location', channel: 'Online',
  });
  const ownedId = owned.json.id;
  check('resident-owned complaint seeded', !!ownedId);
  const settled = await post(adminApi, `/api/complaints/${ownedId}`, {
    action: 'status', status: 'Resolved', remarks: 'done', resolution: 'Fixed after inspection.',
  });
  check('staff resolution persisted', settled.status === 200 && settled.json?.persisted === true);
  await rpage.goto(`${base}/resident/complaints/${ownedId}`);
  const confirmBtn = rpage.getByRole('button', { name: 'Confirm resolution' });
  check('resident sees the resolution confirmation', (await confirmBtn.count()) === 1 && (await confirmBtn.first().isVisible()));
  await confirmBtn.click();
  await expectToast(rpage, 'confirmed as resolved', 'resident resolution confirm');
  await shot(rpage, '08-resident-resolution-toast');

  // ---- K. Mobile: same proofs at phone width, above the bottom nav --------
  const mobile = await browser.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
  await mobile.addCookies([{ name: 'baraaction_language', value: 'en', url: base }]);
  const mpage = await newPage(mobile);
  await mpage.goto(base + '/sign-in');
  await checkViewport(mpage, 'mobile sign-in');
  await mpage.getByLabel('Email address').fill('admin@lidlidda.gov.ph');
  await mpage.locator('#password').fill('WrongPass-99!');
  await mpage.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expectToast(mpage, /incorrect/i, 'mobile sign-in failure');
  await shot(mpage, '09-mobile-signin-error-toast');

  await mpage.goto(base + '/sign-in');
  await mpage.getByLabel('Email address').fill('resident2@test.ph');
  await mpage.locator('#password').fill('Resident-2026!');
  await mpage.getByRole('button', { name: 'Sign in', exact: true }).click();
  await mpage.waitForURL((url) => url.pathname.startsWith('/resident'));
  await checkViewport(mpage, 'mobile resident');
  await mpage.goto(base + '/resident/profile');
  await mpage.getByRole('button', { name: 'Save Changes' }).click();
  await expectToast(mpage, 'Profile saved.', 'mobile resident profile save');
  await shot(mpage, '10-mobile-resident-toast');
} finally {
  await browser.close();
}
if (failures) process.exitCode = 1;
console.log(failures ? `${failures} toast-browser check(s) FAILED` : 'All toast-browser checks passed');
