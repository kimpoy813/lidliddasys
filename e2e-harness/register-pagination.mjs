/** Run against a fresh dev:pg server. Creates only test data. */
import { JSDOM } from 'jsdom';

// Hearings must be in the future, so their dates are worked out from today.
const daysAhead = (days) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
const HEARING_DAY = daysAhead(30);
const base = process.argv[2] ?? 'http://localhost:3000';
let failures = 0;
function check(name, ok, detail='') { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failures++; }
function jar() { let cookie = ''; return { get: () => cookie, set: r => { const c = r.headers.getSetCookie(); if (c.length) cookie = c.map(x => x.split(';')[0]).join('; '); } }; }
async function call(path, { body, cookies, method } = {}) {
  const res = await fetch(base + path, { method: method ?? (body ? 'POST' : 'GET'), headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(cookies ? { cookie: cookies.get() } : {}) }, body: body ? JSON.stringify(body) : undefined, redirect: 'manual' });
  cookies?.set(res); const text = await res.text(); let json; try { json = JSON.parse(text); } catch {} return { status: res.status, text, json };
}
const admin=jar(), staff=jar(), resident=jar();
const password='Lidlidda-2026!';
await call('/api/setup', { body: { token:'harness-token', name:'Admin', email:'admin@lidlidda.gov.ph', password } });
check('admin signed in', (await call('/api/auth/sign-in', { cookies: admin, body: {email:'admin@lidlidda.gov.ph',password} })).json?.ok);
const stamp=Date.now();
const titles=[];
for(let i=0;i<12;i++) {
  const title=`Pagination ${stamp} ${String(i).padStart(2,'0')}`;
  const filed=await call('/api/complaints',{cookies:admin, body:{complainantName:'Pagination Tester',contact:'0917',address:'Lidlidda',category:'Waste Management',title,description:'Testing register pagination with scoped data.',incidentDate:'2026-01-01',barangayId:i%2?'brgy-tay-ac':'brgy-bugui',location:'Main street',channel:'Walk-in'}});
  if (filed.json?.ok) titles.push({ title, ...filed.json });
}
check('created twelve test records',titles.length===12);

function cards(html) { return [...new JSDOM(html, { url: base }).window.document.querySelectorAll('section[aria-label="Complaint records"] article')].map(el=>el.textContent); }
const q=encodeURIComponent(`Pagination ${stamp}`);
let result=await call(`/admin/complaints?q=${q}`,{cookies:admin});
let newest=cards(result.text);
check('newest same-day filings appear first',newest.length===8 && newest.every((row,i)=>row.includes(titles[11-i].title)));
result=await call(`/admin/complaints?q=${q}&sort=title%3Aasc`,{cookies:admin});
let rows=cards(result.text);
check('first page contains eight sorted matching records',rows.length===8 && rows[0].includes(titles[0].title) && rows[7].includes(titles[7].title));
result=await call(`/admin/complaints?q=${q}&sort=title%3Aasc&page=2`,{cookies:admin}); rows=cards(result.text);
check('second page contains remaining sorted records',rows.length===4 && rows[0].includes(titles[8].title) && rows[3].includes(titles[11].title));
result=await call(`/admin/complaints?q=${q}&barangay=brgy-tay-ac&sort=title%3Aasc`,{cookies:admin}); rows=cards(result.text);
const scopedMatch=rows.length===6&&rows.every((row,i)=>row.includes(titles[i*2+1].title));
const scopedDoc=new JSDOM(result.text,{url:base}).window.document;
const scopedSummary=(scopedDoc.querySelector('form[action="/admin/complaints"] p[role="status"]')?.textContent??'').replace(/\s+/g,' ').trim();
check('barangay filter and count cover all matching rows',scopedMatch&&/^6\s+of\s+\d+\s+records$/i.test(scopedSummary),`rows=${rows.length}; count=${scopedSummary||'missing'}`);
result=await call(`/admin/complaints?q=${q}&page=99999`,{cookies:admin});
const clampedRows=cards(result.text);
const clampedText=(new JSDOM(result.text,{url:base}).window.document.body.textContent??'').replace(/\s+/g,' ').trim();
check('out-of-range page is clamped',clampedRows.length===4&&/Page\s+2\s+of\s+2/i.test(clampedText),`rows=${clampedRows.length}; pager=${clampedText.match(/Page\s+\d+\s+of\s+\d+/i)?.[0]??'missing'}`);
const created=await call('/api/users',{cookies:admin,body:{firstName:'Paginated',lastName:'Staff',email:`paginate-${stamp}@example.com`,role:'barangay_admin',barangayId:'brgy-bugui'}});
// Existing accounts might occupy this barangay; use the existing flow administrator when available.
let token=created.json?.invite?.path?.split('/').pop();
if (token) {
 await call('/api/auth/accept-invite',{body:{token,password,confirm:password}});
 await call('/api/auth/sign-in',{cookies:staff,body:{email:`paginate-${stamp}@example.com`,password}});
 result=await call(`/admin/complaints?q=${q}&barangay=brgy-tay-ac&sort=title%3Aasc`,{cookies:staff}); rows=cards(result.text);
 check('barangay staff cannot widen scope with a filter',rows.length===6 && rows.every((row,i)=>row.includes(titles[i*2].title)));
 const own=await call(`/admin/complaints?q=${q}`,{cookies:staff});
 check('own barangay latest filings are visible in newest order',cards(own.text).length===6 && cards(own.text).every((row,i)=>row.includes(titles[10-i*2].title)));
 const filingBody={complainantName:'Visibility Tester',contact:'0917',address:'Lidlidda',category:'Waste Management',description:'Testing visibility and targeted notifications.',incidentDate:'2026-01-01',location:'Main street',channel:'Walk-in'};
 const ownFiling=await call('/api/complaints',{cookies:admin,body:{...filingBody,title:`Own visibility ${stamp}`,barangayId:'brgy-bugui'}});
 const otherFiling=await call('/api/complaints',{cookies:admin,body:{...filingBody,title:`Other visibility ${stamp}`,barangayId:'brgy-tay-ac'}});
 check('new filings accepted after staff account creation',ownFiling.json?.ok && otherFiling.json?.ok);
 const notifications=await call('/api/notifications',{cookies:staff});
 check('notification sent only for staff barangay',notifications.json?.notifications?.some(n=>n.complaintId===ownFiling.json?.id) && !notifications.json?.notifications?.some(n=>n.complaintId===otherFiling.json?.id));
 const refreshed=await call('/admin/complaints',{cookies:staff});
 check('newly filed own complaint appears in staff register',refreshed.text.includes(`Own visibility ${stamp}`) && !refreshed.text.includes(`Other visibility ${stamp}`));
 const overview=await call('/admin/barangay',{cookies:staff});
 check('barangay overview does not expose other barangay test records',!overview.text.includes(titles[11].title));
} else console.log('SKIP barangay scope test: barangay already has an administrator');
const email=`paginate-resident-${stamp}@example.com`;
await call('/api/users',{body:{firstName:'Hearing',lastName:'Resident',email,password}});
await call('/api/auth/sign-in',{cookies:resident,body:{email,password}});
const filed=await call('/api/complaints',{cookies:resident,body:{complainantName:'Hearing Resident',contact:'0917',address:'Lidlidda',category:'Other',title:'Hearing count test',description:'A complaint to verify scheduled hearing counts.',incidentDate:'2026-01-01',barangayId:'brgy-bugui',location:'Main street',channel:'Online'}});
await call(`/api/complaints/${filed.json?.id}`,{cookies:admin,body:{action:'status',status:'Hearing Scheduled',hearingAt:HEARING_DAY,hearingWhere:'Barangay hall'}});
result=await call('/resident',{cookies:resident});
const doc=new JSDOM(result.text, { url: base }).window.document;
const body=doc.body.textContent ?? '';
check('scheduled hearing appears in open complaint count', /Still open\s*1/i.test(body));
if(failures) process.exitCode=1;
