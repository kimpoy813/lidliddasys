/** Chromium mobile and installability smoke test. Start a fresh `npm run dev:pg` first.
 * CHROMIUM_PATH=/path/to/chromium node e2e-harness/mobile-pwa.mjs [base URL]
 * Uses local test data only. Requires e2e-harness dependencies and a Chromium binary.
 */
import { chromium } from 'playwright-core';
const base = process.argv[2] ?? 'http://localhost:3000';
if (!process.env.CHROMIUM_PATH) throw new Error('Set CHROMIUM_PATH to a Chromium executable');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--no-sandbox', '--no-zygote'], headless: true });
const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
const page = await ctx.newPage(); let failed=0;
function check(name, ok, detail='') { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; }
async function post(path, data) { const res=await ctx.request.post(base+path,{data}); return {status:res.status(),data:await res.json()}; }
try {
  await post('/api/setup',{token:'harness-token',name:'Municipal Admin',email:'admin@lidlidda.gov.ph',password:'Lidlidda-2026!'});
  const stamp=Date.now(), email=`mobile-${stamp}@example.com`, password='Lidlidda-2026!';
  check('resident registered',(await post('/api/users',{firstName:'Mobile',lastName:'Test',email,password})).data.ok);
  check('resident signed in',(await post('/api/auth/sign-in',{email,password})).data.ok);
  const filing=await post('/api/complaints',{complainantName:'Mobile Test',contact:'09170000000',address:'Lidlidda',category:'Other',title:'A mobile complaint that should fit on small screens',description:'Testing the mobile layout for complaint records and updates.',incidentDate:'2026-01-01',barangayId:'brgy-poblacion',location:'Main street',channel:'Online'});
  check('resident test complaint created',Boolean(filing.data.id));
  const urls=['/','/how-to-file','/track','/install','/sign-in','/resident','/resident/file','/resident/notifications',`/resident/complaints/${filing.data.id}`];
  for(const width of [320,375,390,768,1024,1280]) {
    await page.setViewportSize({width,height:812});
    for(const url of urls) {
      await page.goto(base+url,{waitUntil:'networkidle'});
      const dimensions=await page.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);
      check(`${url} at ${width}px has no horizontal page overflow`,dimensions[0]<=dimensions[1],dimensions.join('/'));
    }
  }
  await page.setViewportSize({width:375,height:812});
  await page.goto(base+'/');
  await page.getByRole('button',{name:'Open menu'}).click();
  check('public mobile menu links to install guide', await page.getByRole('navigation',{name:'Mobile'}).getByRole('link',{name:'Install app'}).isVisible());
  await page.getByRole('navigation',{name:'Mobile'}).getByRole('link',{name:'Install app'}).click();
  await page.waitForURL('**/install');
  check('install guide includes Android and iPhone steps',await page.getByRole('heading',{name:'Android'}).isVisible() && await page.getByRole('heading',{name:'iPhone or iPad'}).isVisible());
  const cdp = await ctx.newCDPSession(page);
  const installErrors = await cdp.send('Page.getInstallabilityErrors');
  check('Chromium reports no installability errors', installErrors.installabilityErrors.length === 0, JSON.stringify(installErrors.installabilityErrors));
  await cdp.detach();
  const manifest=await page.evaluate(async()=>{ const href=document.querySelector('link[rel="manifest"]')?.href; return href ? await (await fetch(href)).json() : null; });
  check('install manifest has standalone display and icons',manifest?.display==='standalone' && manifest?.icons?.some(x=>x.sizes==='192x192') && manifest?.icons?.some(x=>x.sizes==='512x512'));
  for(const icon of manifest?.icons ?? []) { const r=await ctx.request.get(base+icon.src);check(`manifest icon ${icon.src} is served`,r.ok() && r.headers()['content-type']?.includes('image/png')); }
  await page.evaluate(()=>{ const e=new Event('beforeinstallprompt',{cancelable:true}); e.prompt=async()=>{}; e.userChoice=Promise.resolve({outcome:'dismissed'}); window.dispatchEvent(e); });
  await page.getByRole('button',{name:'Install BaraAction'}).click();
  check('dismissed native prompt gives helpful feedback',await page.getByText(/Installation was cancelled/).isVisible());
  await page.goto(base+'/resident/file');
  check('filing inputs use mobile-readable text size', await page.locator('#contact').evaluate(e => parseFloat(getComputedStyle(e).fontSize) >= 16));
  check('filing Continue button has a 44px touch target', await page.getByRole('button',{name:'Continue'}).evaluate(e=>e.getBoundingClientRect().height>=44));
  await page.goto(base+'/resident'); await page.getByRole('button',{name:'Open menu'}).click();
  check('resident mobile menu links to install guide',await page.getByRole('link',{name:'Install BaraAction'}).isVisible());
  await page.getByRole('link',{name:'Install BaraAction'}).click();await page.waitForURL('**/install');
  await page.evaluate(async()=>navigator.serviceWorker.ready);await page.reload();
  check('service worker controls the app',await page.evaluate(()=>Boolean(navigator.serviceWorker.controller)));
  await ctx.setOffline(true);await page.goto(base+'/resident');
  check('offline shows generic connection message',await page.getByRole('heading',{name:'Internet connection needed'}).isVisible());
  check('offline page contains no complaint details',!(await page.locator('body').innerText()).includes('A mobile complaint'));
  await ctx.setOffline(false);await page.getByRole('button',{name:'Try again'}).click();await page.waitForURL('**/resident');
  check('retry restores the online resident page',await page.getByRole('heading',{name:'My complaints'}).isVisible());
  check('service worker has not cached responses', (await page.evaluate(()=>caches.keys())).length===0);
} finally { await browser.close(); }
if(failed) process.exitCode=1;
