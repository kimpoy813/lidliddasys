/** Tooltip behavior against the real React component in jsdom. Run from the repo root. */
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { rmSync, writeFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const dir = 'e2e-harness/.tooltip-test';
// The component imports through the repo's `@/` alias, so compile it with a
// throwaway config that inherits the project's paths instead of bare tsc flags.
const config = 'e2e-harness/.tooltip-tsconfig.json';
writeFileSync(config, JSON.stringify({
  extends: '../tsconfig.json',
  compilerOptions: {
    noEmit: false,
    incremental: false,
    declaration: false,
    outDir: '.tooltip-test',
    rootDir: '..',
    module: 'commonjs',
    moduleResolution: 'node',
    target: 'es2022',
    jsx: 'react-jsx',
    skipLibCheck: true,
  },
  include: ['../components/ui/tooltip.tsx'],
}));
execFileSync('npx', ['tsc', '-p', config], { stdio: 'inherit' });
const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', { pretendToBeVisual: true, url: 'http://localhost' });
for (const key of ['window', 'document', 'HTMLElement', 'Node', 'Event', 'CustomEvent', 'MouseEvent']) globalThis[key] = dom.window[key];
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const require = createRequire(import.meta.url);
// tsc does not rewrite `@/` path aliases, so map them onto the compiled copy.
const NodeModule = require('node:module');
const resolveFilename = NodeModule._resolveFilename;
NodeModule._resolveFilename = function (request, ...rest) {
  if (request.startsWith('@/')) {
    return resolveFilename.call(this, new URL(`./.tooltip-test/${request.slice(2)}.js`, import.meta.url).pathname, ...rest);
  }
  return resolveFilename.call(this, request, ...rest);
};
const React = require('react');
const { act } = React;
const { createRoot } = require('react-dom/client');
const { Tooltip } = require('./.tooltip-test/components/ui/tooltip.js');
// Tooltip reads its label through the language context, so the test renders
// the same provider the app mounts (translations off keeps labels verbatim).
const { LanguageProvider } = require('./.tooltip-test/components/i18n/language-provider.js');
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
await act(async () => root.render(React.createElement(LanguageProvider, { initialLocale:'en', hasServerChoice:true, translationsEnabled:false },
  React.createElement('div', {style:{overflow:'hidden'}},
    React.createElement(Tooltip, { label:'A long readable complaint action label', side:'top' }, React.createElement('button', {'aria-label':'Action'}, 'A')),
    React.createElement(Tooltip, { label:'Second action', side:'bottom-end' }, React.createElement('button', {'aria-label':'Second'}, 'B'))))));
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
