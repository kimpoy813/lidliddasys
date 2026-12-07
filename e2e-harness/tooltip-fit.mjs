/** Tooltip behavior against the real React component in jsdom. Run from the repo root. */
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { rmSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const dir = 'e2e-harness/.tooltip-test';
// The gate ran from e2e-harness/ and compiled 'components/ui/tooltip.tsx'
// against that cwd, where the file does not exist, so it died with TS6053
// before checking anything. The path is absolute now.
const REPO = new URL('..', import.meta.url).pathname;
execFileSync('npx', ['tsc', REPO + 'components/ui/tooltip.tsx', '--outDir', dir, '--module', 'commonjs', '--target', 'es2022', '--jsx', 'react-jsx', '--moduleResolution', 'node', '--skipLibCheck'], { stdio: 'inherit' });
const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', { pretendToBeVisual: true, url: 'http://localhost' });
for (const key of ['window', 'document', 'HTMLElement', 'Node', 'Event', 'CustomEvent', 'MouseEvent']) globalThis[key] = dom.window[key];
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const require = createRequire(import.meta.url);
const React = require('react');
const { act } = React;
const { createRoot } = require('react-dom/client');
const { Tooltip } = require(REPO + '.tooltip-test/tooltip.js');
let failures = 0;
function check(name, ok) { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`); if (!ok) failures++; }
const root = createRoot(document.querySelector('#root'));
const rect = (left, top, width, height) => ({left, top, width, height, right:left+width, bottom:top+height, x:left, y:top, toJSON(){}});
let anchorRect = rect(280, 2, 32, 32);
dom.window.HTMLElement.prototype.getBoundingClientRect = function() {
  return this.classList.contains('tip-floating') ? rect(0,0,200,34) : anchorRect;
};
Object.defineProperty(window, 'innerWidth', {value: 320, writable: true});
Object.defineProperty(window, 'innerHeight', {value: 640, writable: true});
await act(async () => root.render(React.createElement('div', {style:{overflow:'hidden'}},
  React.createElement(Tooltip, { label:'A long readable complaint action label', side:'top' }, React.createElement('button', {'aria-label':'Action'}, 'A')),
  React.createElement(Tooltip, { label:'Second action', side:'bottom-end' }, React.createElement('button', {'aria-label':'Second'}, 'B')))));
const tips = document.querySelectorAll('.tip');
const pointer = (el, type, pointerType = 'mouse') => { const e = new MouseEvent(type, {bubbles:true}); Object.defineProperty(e, 'pointerType', {value:pointerType}); el.dispatchEvent(e); };
await act(async () => pointer(tips[0], 'pointerover'));
let hint = document.querySelector('.tip-floating');
check('tooltip is portalled outside the clipping container', hint?.parentElement === document.body);
check('tooltip flips below near the top and stays inside the viewport', parseFloat(hint.style.left) === 112 && parseFloat(hint.style.top) === 42);
anchorRect = rect(0, 610, 32, 32);
await act(async () => window.dispatchEvent(new Event('scroll')));
hint = document.querySelector('.tip-floating');
check('tooltip moves on scroll and clamps at the left edge', parseFloat(hint.style.left) === 8 && parseFloat(hint.style.top) === 568);
await act(async () => pointer(tips[1], 'pointerover'));
check('only the current tooltip is shown', document.querySelectorAll('.tip-floating').length === 1 && document.querySelector('.tip-floating').textContent === 'Second action');
await act(async () => window.dispatchEvent(new dom.window.KeyboardEvent('keydown', {key:'Escape', bubbles:true})));
check('Escape dismisses the tooltip', !document.querySelector('.tip-floating'));
await act(async () => pointer(tips[0], 'pointerover', 'touch'));
check('touch does not leave a sticky hover tooltip', !document.querySelector('.tip-floating'));
await act(async () => tips[0].querySelector('button').focus());
check('keyboard focus reveals the tooltip', !!document.querySelector('.tip-floating'));
await act(async () => root.unmount());
rmSync(dir, {recursive:true, force:true});
dom.window.close();
process.exit(failures ? 1 : 0);
