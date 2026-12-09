import {readFileSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const repo=resolve(process.argv[2]||'.');
const hashes=JSON.parse(readFileSync(new URL('./brand-sha256.json',import.meta.url),'utf8'));
let fails=0;
for(const [file,expected] of Object.entries(hashes)){
 const p=join(repo,file);const ok=existsSync(p)&&createHash('sha256').update(readFileSync(p)).digest('hex')===expected;
 console.log(`${ok?'PASS':'FAIL'} ${file}`);if(!ok)fails++;
}
const mark=join(repo,'components/brand/mark.tsx');
if(existsSync(mark)&&readFileSync(mark,'utf8').includes('M35 83L48 96L77 71'))console.log('PASS original checkmark geometry');else {console.error('FAIL missing original checkmark geometry');fails++;}
if(fails)console.error(`${fails} brand checks failed`);process.exitCode=fails?1:0;
