/** Chromium mobile and installability smoke test. Start a fresh `npm run dev:pg` first.
 * CHROMIUM_PATH=/path/to/chromium node e2e-harness/mobile-pwa.mjs [base URL]
 * Uses local test data only. Requires e2e-harness dependencies and a Chromium binary.
 */
import { chromium } from 'playwright-core';
const base = process.argv[2] ?? 'http://localhost:3000';
if (!process.env.CHROMIUM_PATH) throw new Error('Set CHROMIUM_PATH to a Chromium executable');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--no-sandbox', '--no-zygote'], headless: true });
const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
await ctx.addCookies([{ name: 'baraaction_language', value: 'en', url: new URL(base).origin }]);
const page = await ctx.newPage(); let failed=0;
function check(name, ok, detail='') { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; }
async function post(path, data) { const res=await ctx.request.post(base+path,{data}); return {status:res.status(),data:await res.json()}; }
try {
  await post('/api/setup',{token:'harness-token',name:'Municipal Admin',email:'admin@lidlidda.gov.ph',password:'Lidlidda-2026!'});
  const stamp=Date.now(), email=`mobile-${stamp}@example.com`, password='Lidlidda-2026!';
  check('resident registered',(await post('/api/users',{firstName:'Mobile',lastName:'Test',email,password})).data.ok);
  check('resident signed in',(await post('/api/auth/sign-in',{email,password})).data.ok);
  const filing=await post('/api/complaints',{complainantName:'Mobile Test',contact:'09170000000',address:'Lidlidda',category:'Other',title:'A mobile complaint that should fit on small screens',description:'Testing the mobile layout for complaint records and updates.',incidentDate:'2026-01-01',barangayId:'brgy-bugui',location:'Main street',channel:'Online'});
  check('resident test complaint created',Boolean(filing.data.id));
  const urls=['/','/how-to-file','/track','/sign-in','/resident','/resident/file','/resident/notifications',`/resident/complaints/${filing.data.id}`];
  for(const width of [320,375,390,768,1024,1280]) {
    await page.setViewportSize({width,height:812});
    for(const url of urls) {
      await page.goto(base+url,{waitUntil:'networkidle'});
      const dimensions=await page.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);
      check(`${url} at ${width}px has no horizontal page overflow`,dimensions[0]<=dimensions[1],dimensions.join('/'));
    }
  }
  await page.setViewportSize({width:320,height:812});
  await page.goto(base+'/');
  await page.locator('button[aria-controls="language-switcher-options"]:visible').first().click();
  await page.locator('#language-switcher-options').getByRole('button',{name:'Tagalog'}).click();
  await page.locator('button[aria-controls="mobile-navigation"]').click();
  const publicMenu = page.locator('#mobile-navigation');
  check('Tagalog public navigation uses translated menu labels', (await publicMenu.innerText()).includes('Paano magsampa'));
  const publicMenuMetrics = await publicMenu.locator('a').evaluateAll(links=>links.map(link=>({width:link.clientWidth,scrollWidth:link.scrollWidth,height:link.getBoundingClientRect().height})));
  check('translated public menu wraps without clipping or horizontal overflow', publicMenuMetrics.every(link=>link.scrollWidth<=link.width+1 && link.height>=43.9) && await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const publicLinks = await publicMenu.locator('a').evaluateAll(links=>links.map(link=>link.getAttribute('href')));
  check('public mobile menu has no dead Help or install links', !publicLinks.includes('/help') && !publicLinks.includes('/install'));
  await page.locator('button[aria-controls="mobile-navigation"]').click();
  await page.locator('button[aria-controls="language-switcher-options"]:visible').first().click();
  await page.locator('#language-switcher-options').getByRole('button',{name:'English'}).click();
  const helpResponse = await page.goto(base+'/help');
  check('removed Help route returns 404', helpResponse?.status() === 404);
  const installResponse = await page.goto(base+'/install');
  check('removed install route returns 404', installResponse?.status() === 404);
  await page.goto(base+'/');
  const cdp = await ctx.newCDPSession(page);
  const installErrors = await cdp.send('Page.getInstallabilityErrors');
  // A Playwright context is an ephemeral profile; Chromium builds from the
  // Playwright CDN report that as 'in-incognito' even though the service
  // worker registers and controls pages (asserted below). That code says
  // nothing about the app, so it is filtered; every other error still fails.
  const actionableErrors = installErrors.installabilityErrors.filter(e => e.errorId !== 'in-incognito');
  check('Chromium reports no installability errors', actionableErrors.length === 0, JSON.stringify(installErrors.installabilityErrors));
  await cdp.detach();
  const manifest=await page.evaluate(async()=>{ const href=document.querySelector('link[rel="manifest"]')?.href; return href ? await (await fetch(href)).json() : null; });
  check('install manifest has standalone display and icons',manifest?.display==='standalone' && manifest?.icons?.some(x=>x.sizes==='192x192') && manifest?.icons?.some(x=>x.sizes==='512x512'));
  for(const icon of manifest?.icons ?? []) { const r=await ctx.request.get(base+icon.src);check(`manifest icon ${icon.src} is served`,r.ok() && r.headers()['content-type']?.includes('image/png')); }
  const promptWasSuppressed = await page.evaluate(()=>{ const e=new Event('beforeinstallprompt',{cancelable:true}); window.dispatchEvent(e); return e.defaultPrevented; });
  check('browser install prompt is not suppressed without a dedicated guide',!promptWasSuppressed);
  await page.locator('button[aria-controls="language-switcher-options"]:visible').first().click();
  await page.locator('#language-switcher-options').getByRole('button',{name:'Tagalog'}).click();
  await page.goto(base+'/resident');
  const bottomNav = page.locator('nav.fixed.bottom-0');
  const bottomNavText = await bottomNav.innerText();
  const bottomNavMetrics = await bottomNav.locator('a').evaluateAll(links=>links.map(link=>({width:link.clientWidth,scrollWidth:link.scrollWidth,height:link.getBoundingClientRect().height})));
  check('Tagalog resident bottom navigation is translated and readable', ['Mga reklamo','Magsampa','Mga abiso'].every(label=>bottomNavText.includes(label)) && bottomNavMetrics.every(link=>link.scrollWidth<=link.width+1 && link.height>=60) && await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.locator('button[aria-controls="resident-mobile-account"]').click();
  const residentMenu = page.locator('#resident-mobile-account nav');
  const residentLinks = await residentMenu.locator('a').evaluateAll(links=>links.map(link=>link.getAttribute('href')));
  const residentMenuMetrics = await residentMenu.locator('a').evaluateAll(links=>links.map(link=>({scrollWidth:link.scrollWidth,clientWidth:link.clientWidth,height:link.getBoundingClientRect().height})));
  check('resident account menu has no dead Help or install links and translated rows wrap', !residentLinks.includes('/help') && !residentLinks.includes('/install') && residentMenuMetrics.every(link=>link.scrollWidth<=link.clientWidth+1 && link.height>=48));
  await page.locator('#resident-mobile-account button[aria-label]').click();
  await page.locator('button[aria-controls="language-switcher-options"]:visible').first().click();
  await page.locator('#language-switcher-options').getByRole('button',{name:'English'}).click();
  await page.goto(base+'/resident/file');
  check('filing inputs use mobile-readable text size', await page.locator('#contact').evaluate(e => parseFloat(getComputedStyle(e).fontSize) >= 16));
  check('filing Continue button has a 44px touch target', await page.getByRole('button',{name:'Continue'}).evaluate(e=>e.getBoundingClientRect().height>=44));
  const adminContext = await browser.newContext({ viewport: { width: 320, height: 812 }, isMobile: true, hasTouch: true });
  await adminContext.addCookies([{ name: 'baraaction_language', value: 'tl', url: new URL(base).origin }]);
  const adminPage = await adminContext.newPage();
  const adminLoginResponse = await adminContext.request.post(base+'/api/auth/sign-in',{data:{email:'admin@lidlidda.gov.ph',password:'Lidlidda-2026!'}});
  const adminLogin = await adminLoginResponse.json();
  const adminSignedIn = adminLoginResponse.ok() && Boolean(adminLogin.ok);
  check('admin test session can open translated navigation',adminSignedIn);
  if (adminSignedIn) {
    await adminPage.goto(base+'/admin/municipal');
    await adminPage.locator('button[aria-controls="admin-mobile-nav"]').click();
    const adminMenu = adminPage.locator('#admin-mobile-nav nav');
    const adminMenuText = await adminMenu.innerText();
    const adminMenuMetrics = await adminMenu.locator('a').evaluateAll(links=>links.map(link=>({width:link.clientWidth,scrollWidth:link.scrollWidth,height:link.getBoundingClientRect().height})));
    check('Tagalog admin navigation labels are translated and unclipped', ['Buod','Buod ng Munisipyo','Pagsusuri ng datos','Pamamahala'].every(label=>adminMenuText.includes(label)) && adminMenuMetrics.every(link=>link.scrollWidth<=link.width+1 && link.height>=43.9) && await adminPage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  await adminContext.close();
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
