// Headless bot-only deathmatch: bots must navigate the real arena, find each other and finish rounds.
import { register } from 'node:module';
register('./loader.mjs', import.meta.url);
const ctx2d = new Proxy({}, { get: () => () => {} });
globalThis.document = { createElement: () => ({ getContext: () => ctx2d }) };
const THREE = await import('three');
const { Bot, NavGrid, skillFor, smoked } = await import('../public/js/ai/Bot.js');
const { loadArena } = await import('./arena.mjs');
const { getWeapon } = await import('../shared/weapons.js');
const { world, spawns, half } = loadArena();
const nav = new NavGrid(world, half), scene = new THREE.Scene();
const seen = new Set([nav.nearest([spawns[0].x, 0, spawns[0].z])]);
for (const n of seen) for (const e of n.edges) seen.add(e.to);
console.log('nav nodes', nav.nodes.length, 'reachable', seen.size);
let totalKills = 0;
for (let round = 0; round < 4; round++) {
  const bots = [0, 1, 2, 3].map((i) => new Bot(scene, 'b' + i, 'B' + i));
  bots.forEach((b, i) => { b.arm(getWeapon(['assault_rifle', 'smg', 'shotgun', 'sniper'][i])); b.spawnAt(spawns[(i * 2 + round) % spawns.length], world); });
  let shots = 0, now = 0;
  const c = { world, nav, active: true, enemies: bots, onShot: () => shots++, onThrow: () => {}, onBounce: () => {}, grapple: () => null, onDamage: (a, t, n) => { if (t.takeDamage(n, { now }).killed) totalKills++; } };
  for (; now < 90 && bots.filter((b) => b.alive).length > 1; now += 1 / 60) for (const b of bots) b.update(1 / 60, now, c);
  console.log(`round ${round + 1}: ${now.toFixed(0)}s, shots ${shots}, alive ${bots.filter((b) => b.alive).length}`);
}
if (totalKills < 6) { console.error('FAIL: bots are not fighting'); process.exit(1); }
if (!smoked([{ kind: 'smoke', pos: [0, 1, 0], radius: 3 }], [-9, 1, 0], [9, 1, 0])) throw new Error('smoke does not block');
if (!(skillFor(600).react > skillFor(1400).react && skillFor(1400).react > skillFor(1800).react)) throw new Error('skill does not scale');
const used = { thrown: 0 }, g = new Bot(scene, 'g', 'G');
g.skill = skillFor(1800); g.arm(getWeapon('assault_rifle'), [getWeapon('frag_grenade')]); g.spawnAt({ x: 0, y: 0.1, z: 20, yaw: 0 }, world);
g.lastSeen = [0, 0.1, 6]; g.useGadget({ world, onThrow: () => used.thrown++ }, null, [0, 1.65, 20]);
if (!used.thrown) throw new Error('no grenade thrown');
console.log('OK');
