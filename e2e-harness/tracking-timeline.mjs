/** Start a fresh dev:pg server. CHROMIUM_PATH=/path/to/chromium node e2e-harness/tracking-timeline.mjs [base] */
import { chromium } from 'playwright-core';

// Hearings must be in the future, so their dates are worked out from today.
const daysAhead = (days) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
const HEARING_DAY = daysAhead(30);
const base = process.argv[2] ?? 'http://localhost:3000';
if (!process.env.CHROMIUM_PATH) throw new Error('Set CHROMIUM_PATH');
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--no-zygote']});
const admin = await browser.newContext();
const visitor = await browser.newContext({viewport:{width:320,height:720},isMobile:true,hasTouch:true});
await visitor.addCookies([{name:'baraaction_language',value:'en',url:new URL(base).origin}]);
const page = await visitor.newPage();
let failures=0;
function check(name, ok) { console.log(`${ok?'PASS':'FAIL'} ${name}`); if(!ok) failures++; }
async function post(context,path,data){const response=await context.request.post(base+path,{data}); return {status:response.status(),json:await response.json()};}
try {
 await post(admin,'/api/setup',{token:'harness-token',name:'Admin',email:'admin@lidlidda.gov.ph',password:'Lidlidda-2026!'});
 check('admin signed in',(await post(admin,'/api/auth/sign-in',{email:'admin@lidlidda.gov.ph',password:'Lidlidda-2026!'})).json.ok);
 const filing=await post(admin,'/api/complaints',{complainantName:'Private Person',contact:'09170000000',address:'Private Address',category:'Other',title:'Private Complaint Title',description:'Private incident details for testing.',incidentDate:'2026-01-01',barangayId:'brgy-bugui',location:'Private location',channel:'Walk-in'});
 check('complaint filed',filing.json.ok);
 const id=filing.json.id, number=filing.json.trackingNumber;
 const review=await post(admin,`/api/complaints/${id}`,{action:'status',status:'Under Review',remarks:'Private staff remarks'});
 check('staff can update a complaint within role scope without a verification grant',review.status===200&&review.json?.status==='Under Review');
 const hearing=await post(admin,`/api/complaints/${id}`,{action:'hearing',hearingAt:`${HEARING_DAY}T13:00`,hearingWhere:'Private hearing room'});
 check('staff records the hearing date and venue',hearing.status===200&&hearing.json?.ok&&hearing.json?.status==='Scheduled'&&hearing.json?.persisted===true);
 const result=await post(visitor,'/api/track',{number});
 const json=result.json.complaint;
 check('tracking returns recorded status events',json?.status==='In Progress' && json.updates?.length===3 && new Set(json.updates.map(u=>u.status)).size===3 && json.updates.map(u=>u.status).join(',')==='In Progress,Under Review,Submitted');
 check('public events contain only status and date',json?.updates?.every(u=>Object.keys(u).sort().join(',')==='date,status'));
 check('tracking response excludes private details',!JSON.stringify(result.json).match(/Private Person|Private Address|Private Complaint Title|Private incident|Private staff|Private hearing|Private location/));
 for(const width of [320,375,768,1280]) {
   await page.setViewportSize({width,height:720});
   await page.goto(base+'/track');
   await page.getByLabel('Tracking number').fill(number);
   await page.getByRole('button',{name:'Track',exact:true}).click();
   await page.getByRole('heading',{name:'Status summary'}).waitFor();
   check(`tracking result fits ${width}px`,await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   check(`recorded timeline visible at ${width}px`,await page.getByRole('list',{name:'Recorded status entries'}).locator('li').count()===3);
 }
 check('only current status is presented as current',await page.getByText('Current status',{exact:true}).count()===1);
 const listTexts=await page.getByRole('list',{name:'Recorded status entries'}).locator('li').allTextContents();
 check('timeline shows exactly the recorded statuses, nothing invented',listTexts.length===3&&listTexts[0].startsWith('In Progress')&&listTexts[1].startsWith('Under Review')&&listTexts[2].startsWith('Submitted'));
 await page.getByRole('button',{name:'Track another'}).click();
 check('track another clears result and secret',await page.getByLabel('Tracking number').inputValue()==='' && await page.getByRole('heading',{name:'Status summary'}).count()===0);
 const legacyLookup=await post(visitor,'/api/track',{number:'BA-2099-9999'});
 check('unknown legacy-format lookup returns no result without a server error',legacyLookup.status===200 && legacyLookup.json.found===false);
 await page.getByLabel('Tracking number').fill('BA-2099-9999');
 await page.getByRole('button',{name:'Track',exact:true}).click();
 await page.getByText('No public tracking result').waitFor();
 check('unknown legacy-format number gets neutral no-result treatment',await page.getByText('No public tracking result').isVisible());
 const resolved=await post(admin,`/api/complaints/${id}`,{action:'status',status:'Resolved',remarks:'private resolution details',resolution:'Resolved after inspection'});
 check('resolved status update recorded',resolved.status===200&&resolved.json?.ok);
 const again=await post(visitor,'/api/track',{number});
 check('resolved state retains recorded history without private details',again.json?.complaint?.status==='Resolved' && again.json.complaint.updates.some(u=>u.status==='Resolved') && !JSON.stringify(again.json).includes('private resolution details'));
} finally {await browser.close();}
if(failures) process.exitCode=1;
