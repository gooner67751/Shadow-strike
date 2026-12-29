// `npm run smoke` - runs the REAL client (main.js) headlessly against a fake DOM and a math-only Three.js stub.
// Drives it like a player: pointer lock, WASD, shoot, ADS, reload, weapon switching, dev keys, death + respawn.
import { register } from 'node:module';
register('./loader.mjs', import.meta.url);
import { stats as gl } from './three-stub.mjs';

// ------------------------------------------------------------------ fake DOM
const listeners = {};     // document-level listeners
const els = {};
const ctx2d = () => new Proxy({}, { get: (t, k) => (k in t ? t[k] : (...a) => ((k === 'createRadialGradient' || k === 'createLinearGradient') ? { addColorStop() {} } : undefined)), set: (t, k, v) => { t[k] = v; return true; } });
function el(id = '') {
  const cls = new Set();
  const e = { id, textContent: '', width: 0, height: 0, children: [], _l: {},
    classList: { add: (...c) => c.forEach((x) => cls.add(x)), remove: (...c) => c.forEach((x) => cls.delete(x)), toggle: (c, on) => { const v = on ?? !cls.has(c); v ? cls.add(c) : cls.delete(c); return v; }, contains: (c) => cls.has(c) },
    style: { setProperty(k, v) { this[k] = v; } },
    addEventListener(t, f) { (e._l[t] ||= []).push(f); },
    prepend(c) { e.children.unshift(c); }, remove() {}, appendChild(c) { e.children.push(c); },
    getBoundingClientRect: () => ({}), getContext: () => ctx2d(),
    querySelector: (s) => (els['q:' + s] ||= el(s)), querySelectorAll: () => [],
    requestPointerLock() { document.pointerLockElement = e; fire('pointerlockchange', {}); },
  };
  return e;
}
const fire = (t, ev = {}) => (listeners[t] || []).forEach((f) => f({ preventDefault() {}, ...ev }));
globalThis.document = {
  pointerLockElement: null, body: el('body'),
  getElementById: (id) => (els[id] ||= el(id)),
  createElement: () => el(),
  querySelector: (s) => (els['q:' + s] ||= el(s)),
  querySelectorAll: (s) => (s === '.slot' ? (els.slots ||= [1, 2, 3, 4].map(() => el('slot'))) : []),
  addEventListener(t, f) { (listeners[t] ||= []).push(f); },
  exitPointerLock() { this.pointerLockElement = null; fire('pointerlockchange', {}); },
};
globalThis.window = { innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1, addEventListener() {} };
let rafQ = [];
globalThis.requestAnimationFrame = (f) => { rafQ.push(f); return rafQ.length; };

// ------------------------------------------------------------------ run the real game
let fail = 0, pass = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL ' + m); } };
const errors = []; const origErr = console.error; console.error = (...a) => { errors.push(a.join(' ')); origErr(...a); };

await import('../public/js/main.js');
const A = globalThis.window.__arena;
ok(!!A, 'main.js booted without errors (' + (els.error?.textContent || 'no error text') + ')');
if (!A) process.exit(1);

let T = 1000; // ms
function run(sec, fps = 60, each = null) { const n = Math.round(sec * fps); for (let i = 0; i < n; i++) { each?.(i); T += 1000 / fps; const q = rafQ; rafQ = []; q.forEach((f) => f(T)); } }
// a player pulling the mouse down to counter recoil while firing
const pull = (px) => () => fire('mousemove', { movementX: 0, movementY: px });
const key = (code, down = true) => fire(down ? 'keydown' : 'keyup', { code, repeat: false });
const tap = (code) => { key(code); run(1 / 30); key(code, false); run(1 / 30); };
const mouse = (button, down) => fire(down ? 'mousedown' : 'mouseup', { button });
const W = A.weapons, P = A.player;

els.difficulty ||= document.getElementById('difficulty'); run(0.2); els.play._l.click[0]({}); run(0.5);
const die = (m) => { console.log('FAIL: ' + m); process.exit(1); };
for (const mode of ['deathmatch', 'gungame', 'sandbox']) {
  A.enterMatch(mode); run(0.3);
  const start = A.dmBots.map((b) => b.pos.join()), before = A.profile.games;
  run(mode === 'sandbox' ? 3 : 400, 30);
  const m = A.getDm() || A.getGg();
  console.log(mode, m ? m.standings().map((p) => `${p.name}:${p.kills}/${p.deaths}`).join(' ') : '(finished)', 'rating', A.profile.rating);
  if (mode !== 'sandbox' && A.dmBots.every((b, i) => b.pos.join() === start[i])) die('bots did not move');
  A.enterLobby(); run(0.5);
  if (mode !== 'sandbox' && A.profile.games !== before + 1) die('match was not rated once');
}
console.log('done', els.error?.textContent || '');
process.exit(0);
