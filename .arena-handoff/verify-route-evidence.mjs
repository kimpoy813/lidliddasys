// Evidence completeness only; human review and actual browser/functional tests remain required.
import {readFileSync,existsSync,statSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
const expected=JSON.parse(readFileSync(new URL('./route-evidence-template.json',import.meta.url),'utf8'));
if(!process.argv[2]){console.error('Usage: node verify-route-evidence.mjs path/to/route-evidence.json');process.exit(1)}
const report=resolve(process.argv[2]), base=dirname(report), rows=JSON.parse(readFileSync(report,'utf8'));let fails=0;
function shot(path){if(typeof path!=='string'||!path.endsWith('.png'))return false;const p=resolve(base,path);return existsSync(p)&&statSync(p).size>1000&&readFileSync(p).subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));}
for(const e of expected){const r=rows.find(x=>x.route===e.route);const cases=r?.actual_cases||[];const ok=r?.source===e.source&&r.status==='reviewed'&&typeof r.review_notes==='string'&&r.review_notes.trim().length>0&&cases.length>0&&cases.every(c=>c.authorized_content===true&&c.functional_check==='pass'&&c.role&&c.url&&!c.redirect_to_sign_in&&shot(c.before_desktop)&&shot(c.after_desktop)&&shot(c.before_mobile)&&shot(c.after_mobile)); console.log(`${ok?'PASS':'FAIL'} ${e.route}`);if(!ok)fails++;}
if(rows.length!==38||new Set(rows.map(r=>r.route)).size!==38)fails++;
console.log(`${fails} incomplete evidence entries/checks; this is not a visual audit.`);process.exitCode=fails?1:0;
