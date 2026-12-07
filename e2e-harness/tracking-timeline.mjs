/** Start a fresh dev:pg server. CHROMIUM_PATH=/path/to/chromium node e2e-harness/tracking-timeline.mjs [base] */
import { chromium } from 'playwright-core';
const base = process.argv[2] ?? 'http://localhost:3000';
if (!process.env.CHROMIUM_PATH) throw new Error('Set CHROMIUM_PATH');
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--no-zygote']});
const admin = await browser.newContext();
const visitor = await browser.newContext({viewport:{width:320,height:720},isMobile:true,hasTouch:true});
const page = await visitor.newPage();
let failures=0;
function check(name, ok) { console.log(`${ok?'PASS':'FAIL'} ${name}`); if(!ok) failures++; }
async function post(context,path,data){const response=await context.request.post(base+path,{data}); return {status:response.status(),json:await response.json()};}
try {
 await post(admin,'/api/setup',{token:'harness-token',name:'Admin',email:'admin@lidlidda.gov.ph',password:'Lidlidda-2026!'});
 check('admin signed in',(await post(admin,'/api/auth/sign-in',{email:'admin@lidlidda.gov.ph',password:'Lidlidda-2026!'})).json.ok);
 const filing=await post(admin,'/api/complaints',{complainantName:'Private Person',contact:'09170000000',address:'Private Address',category:'Other',title:'Private Complaint Title',description:'Private incident details for testing.',incidentDate:'2026-01-01',barangayId:'brgy-poblacion',location:'Private location',channel:'Walk-in'});
 check('complaint filed',filing.json.ok);
 const id=filing.json.id, number=filing.json.trackingNumber;
 await post(admin,`/api/complaints/${id}`,{action:'status',status:'Under Review',remarks:'Private staff remarks'});
 await post(admin,`/api/complaints/${id}`,{action:'hearing',hearingAt:'2027-01-01T13:00',hearingWhere:'Private hearing room'});
 const result=await post(visitor,'/api/track',{number});
 const json=result.json.complaint;
 check('tracking returns recorded status events',json?.status==='Hearing Scheduled' && json.updates?.length===3 && new Set(json.updates.map(u=>u.status)).size===3);
 check('public events contain only status and date',json?.updates?.every(u=>Object.keys(u).sort().join(',')==='date,status'));
 check('tracking response excludes private details',!JSON.stringify(result.json).match(/Private Person|Private Address|Private Complaint Title|Private incident|Private staff|Private hearing|Private location/));
 for(const width of [320,375,768,1280]) {
   await page.setViewportSize({width,height:720});
   await page.goto(base+'/track');
   await page.getByLabel('Tracking number').fill(number);
   await page.getByRole('button',{name:'Track',exact:true}).click();
   await page.getByRole('heading',{name:'Your complaint journey'}).waitFor();
   check(`tracking result fits ${width}px`,await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   check(`recorded timeline visible at ${width}px`,await page.getByRole('list',{name:'Recorded complaint status updates'}).locator('li').count()===3);
 }
 check('only current status is presented as current',await page.getByText('Current status',{exact:true}).count()===1);
 check('timeline does not invent In Progress',await page.getByRole('list',{name:'Recorded complaint status updates'}).getByText('In Progress',{exact:true}).count()===0);
 await page.getByRole('button',{name:'Track another'}).click();
 check('track another clears result and secret',await page.getByLabel('Tracking number').inputValue()==='' && await page.getByRole('heading',{name:'Your complaint journey'}).count()===0);
 await page.getByLabel('Tracking number').fill('BA-2026-0001');
 await page.getByRole('button',{name:'Track',exact:true}).click();
 await page.getByText('No complaint found').waitFor();
 check('invalid or legacy secret shows no result',await page.getByText('No complaint found').isVisible());
 const rejected=await post(admin,`/api/complaints/${id}`,{action:'status',status:'Rejected',remarks:'private rejection reason'});
 check('rejected status update recorded',rejected.json.ok);
 const again=await post(visitor,'/api/track',{number});
 check('rejected state retains recorded history without reason',again.json?.complaint?.status==='Rejected' && again.json.complaint.updates.some(u=>u.status==='Rejected') && !JSON.stringify(again.json).includes('private rejection reason'));
} finally {await browser.close();}
if(failures) process.exitCode=1;
