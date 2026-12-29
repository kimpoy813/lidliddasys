/** Run on a fresh dev:pg server with BARA_PGLITE_LEGACY_ASSIGNED=1. */
import { chromium } from 'playwright-core';
const base = process.argv[2] ?? 'http://localhost:3000';
if (!process.env.CHROMIUM_PATH) throw new Error('Set CHROMIUM_PATH');
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH, args:['--no-sandbox','--no-zygote']});
const context = await browser.newContext({viewport:{width:375,height:812}});
await context.addCookies([{name:'baraaction_language',value:'en',url:new URL(base).origin}]);
const page = await context.newPage();
let failures=0;
function check(label, ok) { console.log(`${ok?'PASS':'FAIL'} ${label}`); if (!ok) failures++; }
async function anyVisible(locator) { const n = await locator.count(); for (let i = 0; i < n; i++) { if (await locator.nth(i).isVisible()) return true; } return false; }
// Pages stream in behind a loading state, so wait for the content before reading it.
async function shown(text) { await page.getByText(text).filter({visible:true}).first().waitFor({timeout:30000}).catch(()=>{}); }
async function post(path,data) { const r=await context.request.post(base+path,{data}); return {status:r.status(),json:await r.json()}; }
try {
 await post('/api/setup',{token:'harness-token',name:'Admin',email:'admin@lidlidda.gov.ph',password:'Lidlidda-2026!'});
 await post('/api/auth/sign-in',{email:'admin@lidlidda.gov.ph',password:'Lidlidda-2026!'});
 const filing=await post('/api/complaints',{complainantName:'Legacy Tester',contact:'0917',address:'Lidlidda',category:'Other',title:'Legacy status test',description:'Testing a historical complaint status and timeline.',incidentDate:'2026-01-01',barangayId:'brgy-bugui',location:'Main street',channel:'Walk-in'});
 check('legacy fixture created',!!filing.json.id);
 const id=filing.json.id;
 const attempt=await post(`/api/complaints/${id}`,{action:'status',status:'Assigned'});
 check('API rejects new Assigned status',attempt.status===400);
 await page.goto(base+`/admin/complaints/${id}`);
 await shown('Legacy assignment');
 check('existing complaint clearly shows legacy status',await anyVisible(page.getByText('Assigned',{exact:true})));
 check('legacy history remains visible',await page.getByText('Legacy assignment').isVisible());
 await page.getByRole('button',{name:'Update status'}).click();
 check('status picker excludes Assigned',await page.locator('#update-status option').evaluateAll(options=>!options.some(o=>o.value==='Assigned')));
 await page.getByRole('button',{name:'Close dialog'}).click();
 await page.goto(base+'/admin/complaints?status=Assigned');
 await shown('Legacy status test');
 check('legacy complaints remain filterable',await anyVisible(page.getByText('Legacy status test')));
 const track=await post('/api/track',{number:filing.json.trackingNumber});
 check('legacy status remains readable by tracking',track.json?.complaint?.status==='Assigned');
 const changed=await post(`/api/complaints/${id}`,{action:'status',status:'Under Review'});
 check('staff can move a legacy complaint to a current status',changed.status===200 && changed.json?.status==='Under Review');
 await page.goto(base+`/admin/complaints/${id}`);
 await shown('Legacy assignment');
 check('historical assignment remains after a status change',await page.getByText('Legacy assignment').isVisible());
} finally { await browser.close(); }
if (failures) process.exitCode=1;
