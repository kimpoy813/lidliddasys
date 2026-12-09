/** Admin responsive smoke test. Start a fresh npm run dev:pg first.
 * CHROMIUM_PATH=/path/to/chromium node e2e-harness/mobile-admin.mjs [base URL]
 */
import { chromium } from 'playwright-core';
const base = process.argv[2] ?? 'http://localhost:3000';
if (!process.env.CHROMIUM_PATH) throw new Error('Set CHROMIUM_PATH to a Chromium executable');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args:['--no-sandbox', '--no-zygote'], headless:true });
const context = await browser.newContext({ viewport:{width:320,height:640}, isMobile:true, hasTouch:true });
// Keep the first-visit language choice from covering the admin controls under test.
await context.addCookies([{ name:'baraaction_language', value:'en', url:new URL(base).origin }]);
const page = await context.newPage();
let failures=0;
function check(name, ok, detail='') { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failures++; }
try {
  await context.request.post(base+'/api/setup',{data:{token:'harness-token',name:'Admin',email:'admin@lidlidda.gov.ph',password:'Lidlidda-2026!'}});
  const login=await context.request.post(base+'/api/auth/sign-in',{data:{email:'admin@lidlidda.gov.ph',password:'Lidlidda-2026!'}});
  check('admin signed in',(await login.json()).ok);
  for(const width of [320,375,768,1024]) {
    await page.setViewportSize({width,height:640});
    for(const path of ['/admin/municipal','/admin/barangay','/admin/complaints','/admin/complaints/new','/admin/users','/admin/barangays','/admin/ordinances','/admin/reports','/admin/notifications','/admin/settings']) {
      await page.goto(base+path,{waitUntil:'domcontentloaded'});
      const size=await page.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);
      check(`${path} at ${width}px fits viewport`,size[0]<=size[1],size.join('/'));
    }
  }
  await page.setViewportSize({width:320,height:480});
  await page.goto(base+'/admin/users');
  await page.getByRole('button',{name:'Add user'}).first().click();
  const dialog=page.getByRole('dialog');
  check('user dialog fits short screen',await dialog.evaluate(e=>e.getBoundingClientRect().height<=innerHeight));
  check('user dialog content can scroll',await dialog.locator('.overflow-y-auto').evaluate(e=>e.scrollHeight>e.clientHeight));
  const close=dialog.getByRole('button',{name:'Close dialog'});
  check('dialog close button has 44px touch target',await close.evaluate(e=>e.getBoundingClientRect().height>=44));
  await close.click();
  await page.goto(base+'/admin/complaints');
  check('shared refresh button has a 44px touch target',await page.getByRole('button',{name:'Refresh'}).evaluate(e=>e.getBoundingClientRect().height>=44));
  const filterPanel=page.locator('details').filter({hasText:'Search, filter & sort'});
  const openFilterPanel=async()=>{if(!(await filterPanel.evaluate(el=>el.open))) await filterPanel.locator('summary').click();};
  await openFilterPanel();
  await page.locator('input[name="q"]').fill('no-such-complaint');
  await page.getByRole('button',{name:'Apply filters'}).click();
  await page.waitForURL('**/admin/complaints?*');
  const activeFilterShown=await page.getByText('1 active').isVisible();
  const noMatchShown=await page.getByText('No records match these filters').isVisible();
  check('mobile filters submit and show active state',activeFilterShown&&noMatchShown,`active=${activeFilterShown}, noMatch=${noMatchShown}`);
  await openFilterPanel();
  await filterPanel.getByRole('link',{name:'Clear filters'}).click();
  await page.waitForURL('**/admin/complaints');
  check('mobile filters clear',!(await page.getByText('1 active').count()));
  await page.getByRole('button',{name:'Open navigation menu'}).click();
  check('mobile navigation fits the viewport',await page.getByRole('dialog',{name:'Navigation menu'}).evaluate(e=>e.getBoundingClientRect().right<=innerWidth));
} finally { await browser.close(); }
if(failures) process.exitCode=1;
