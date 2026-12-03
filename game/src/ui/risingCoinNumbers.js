// "+9", "+28": gold sale numbers rising from the shops that just sold, and other float events
// ("DEED -240", "COPPER ROOF") rising over their lot. Each number's height and fade come from its
// age on the game clock (state.clock - fx.t0, in game-hours), so they move with the game's speed,
// hold still when it pauses, and a staged screenshot shows every recent sale at its own height.

import { groundHeight } from '../sim/hillAndHighStreetLayout.js';
import { esc, el } from './numberFormat.js';

const LIFE_HOURS = 1.0;   // a number rises for one game-hour (3 s at 1x)
const LIFE_MS = 1600;     // when the state has no game clock, it rises for this long instead
const MAX_SHOWN = 12;
const PER_LOT = 3;        // at most three numbers over one shop, spaced apart in height
const MIN_GAP = 0.22;     // ...at least this far apart in their rise (0..1)

// a repeatable 0..1 from an fx id, so a still shot is the same every time
function spread(id) {
  let h = 2166136261;
  for (const ch of String(id)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return ((h >>> 0) % 1000) / 1000;
}

// where an fx happens in the world: its own x/z, or its lot's, a little above the roofs
export function fxAnchor(state, fx) {
  const lot = fx.lot ? state.lots?.find((l) => l.id === fx.lot) : null;
  const x = fx.x ?? lot?.x;
  const z = fx.z ?? lot?.z;
  if (x == null || z == null) return null;
  return { x, z, y: groundHeight(x, z) + 2.4 };
}

export function createRisingCoinNumbers(layer) {
  const shown = new Map(); // fx id -> element
  const born = new Map();  // fx id -> wall time first seen (only used without a game clock)

  function ageOf(state, fx, now) {
    if (typeof state.clock === 'number' && typeof fx.t0 === 'number' && fx.t0 <= state.clock + 1) return (state.clock - fx.t0) / LIFE_HOURS;
    if (!born.has(fx.id)) born.set(fx.id, now);
    return (now - born.get(fx.id)) / LIFE_MS;
  }

  function update(state, world, active, onlyLot = null) {
    const now = performance.now();
    const live = new Set();
    if (active && world?.project) {
      const rem = (layer.clientWidth || window.innerWidth) / 76.8;
      const list = (state.fx || []).filter((fx) => fx.kind !== 'medal' && (!onlyLot || fx.lot === onlyLot));
      const perLot = new Map(); // lot -> rise fractions already shown there
      // numbers already rising keep their place; new ones join where there is room
      const newestFirst = list.slice().reverse();
      const ordered = [...newestFirst.filter((fx) => shown.has(fx.id)), ...newestFirst.filter((fx) => !shown.has(fx.id))];
      for (const fx of ordered) {
        const k = ageOf(state, fx, now);
        if (k < 0 || k > 1 || live.size >= MAX_SHOWN) continue;
        const key = fx.lot ?? `${fx.x},${fx.z}`;
        const ks = perLot.get(key) || [];
        if (ks.length >= PER_LOT || ks.some((q) => Math.abs(q - k) < MIN_GAP)) continue;
        ks.push(k);
        perLot.set(key, ks);
        const at = fxAnchor(state, fx);
        const p = at && world.project(at.x, at.y, at.z);
        if (!p?.visible) continue;
        live.add(fx.id);
        let f = shown.get(fx.id);
        if (!f) {
          const gold = fx.kind === 'coin' && (fx.tone || 'good') === 'good';
          f = el('div', `fly-float ${gold ? 'gold' : fx.tone || 'good'}`, esc(fx.text || ''));
          layer.appendChild(f);
          shown.set(fx.id, f);
        }
        const dx = (spread(fx.id) - 0.5) * 2.8 * rem;
        const rise = (0.4 + k * 5.6) * rem;
        const scale = k < 0.12 ? 0.75 + (k / 0.12) * 0.35 : 1.1 - Math.min(0.1, (k - 0.12) * 0.4);
        const alpha = k < 0.08 ? k / 0.08 : k > 0.72 ? Math.max(0, (1 - k) / 0.28) : 1;
        f.style.transform = `translate(${(p.x + dx).toFixed(1)}px, ${(p.y - rise).toFixed(1)}px) translate(-50%, -100%) scale(${scale.toFixed(3)})`;
        f.style.opacity = alpha.toFixed(3);
      }
    }
    for (const [id, f] of shown) if (!live.has(id)) { f.remove(); shown.delete(id); }
    if (born.size > 200) for (const id of born.keys()) if (!live.has(id)) born.delete(id);
  }

  return { update };
}
