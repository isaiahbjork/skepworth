// Coins you can see arriving: every new coin event in state.fx launches gold coins from the shop
// that earned them, arcing up to the money counter in the top strip, and the counter ticks up only
// as each coin lands. Float events rise as coloured text over their lot ("+12 kg", "Swarmed!").
// For still screenshots an fx may carry freezeAt (0..1): its coins hold mid-arc at that point of
// the flight (with a jitter seeded by the fx id, so the shot is the same every time).

import { groundHeight } from '../sim/layout.js';
import { icon } from './drawnIcons.js';
import { coins, esc, el } from './numberFormat.js';

const FLIGHT_MS = 1050;
const FLOAT_MS = 1600;
const MAX_COINS = 36;

// a repeatable 0..1 from an fx id and a salt
function jitter(id, salt) {
  let h = 2166136261;
  for (const ch of `${id}:${salt}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return ((h >>> 0) % 10000) / 10000;
}

function amountOf(fx) {
  if (typeof fx.amount === 'number') return fx.amount;
  const m = String(fx.text || '').replace(/,/g, '').match(/[+−-]?\d+(\.\d+)?/);
  return m ? Math.abs(Number(m[0].replace('−', '-'))) : 0;
}

export function createCoinsFlyToTheTill(layer, strip) {
  const seen = new Set();
  let pending = 0;
  let shown = null;
  let lastT = performance.now();
  let flying = 0;
  const frozen = new Map(); // fx id -> elements held mid-flight for a still shot

  function lotPoint(state, fx) {
    const lot = fx.lot ? state.lots?.find((l) => l.id === fx.lot) : null;
    const x = fx.x ?? lot?.x ?? 0;
    const z = fx.z ?? lot?.z ?? 0;
    return { x, z, y: groundHeight(x, z) + 2.4 };
  }

  function tillPoint() {
    const a = strip.tillEl.querySelector('.till-coin').getBoundingClientRect();
    const h = layer.getBoundingClientRect();
    return { x: a.left + a.width / 2 - h.left, y: a.top + a.height / 2 - h.top };
  }

  function bumpTill() {
    strip.tillEl.classList.remove('bump');
    void strip.tillEl.offsetWidth;
    strip.tillEl.classList.add('bump');
  }

  function hold(id, node, anim, at) {
    anim.pause();
    anim.currentTime = at;
    if (!frozen.has(id)) frozen.set(id, []);
    frozen.get(id).push(node);
  }

  function launchCoins(from, amount, id, freezeAt) {
    const to = tillPoint();
    const n = amount >= 60 ? 3 : amount >= 20 ? 2 : 1;
    const still = freezeAt != null;
    if (!still) pending += amount;
    for (let i = 0; i < n; i++) {
      const share = amount / n;
      if (flying >= MAX_COINS) { if (!still) pending -= share; continue; }
      const c = el('div', 'fly-coin', icon('coin'));
      layer.appendChild(c);
      flying++;
      const sx = from.x + (i - (n - 1) / 2) * 14;
      const sy = from.y;
      const mx = (sx + to.x) / 2 + (jitter(id, i) - 0.5) * 40;
      const my = Math.min(sy, to.y) - 70 - jitter(id, i + 7) * 40;
      const duration = FLIGHT_MS + i * 40;
      const delay = i * 110;
      const anim = c.animate([
        { transform: `translate(${sx}px, ${sy}px) scale(0.4)`, opacity: 0 },
        { transform: `translate(${sx}px, ${sy - 26}px) scale(1.15)`, opacity: 1, offset: 0.14 },
        { transform: `translate(${mx}px, ${my}px) scale(1.1)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${to.x}px, ${to.y}px) scale(0.55)`, opacity: 0.35 },
      ], { duration, delay, easing: 'cubic-bezier(.45,.05,.55,.95)', fill: 'backwards' });
      if (still) { hold(id, c, anim, delay + duration * Math.max(0, Math.min(0.95, freezeAt - i * 0.12))); continue; }
      anim.onfinish = () => {
        c.remove();
        flying--;
        pending = Math.max(0, pending - share);
        bumpTill();
      };
    }
  }

  function floatText(from, text, tone, id, freezeAt) {
    const f = el('div', `fly-float ${tone || 'good'}`, esc(text));
    layer.appendChild(f);
    const anim = f.animate([
      { transform: `translate(${from.x}px, ${from.y}px) translate(-50%, 0) scale(0.7)`, opacity: 0 },
      { transform: `translate(${from.x}px, ${from.y - 18}px) translate(-50%, 0) scale(1.1)`, opacity: 1, offset: 0.18 },
      { transform: `translate(${from.x}px, ${from.y - 52}px) translate(-50%, 0) scale(1)`, opacity: 0 },
    ], { duration: FLOAT_MS, easing: 'ease-out' });
    if (freezeAt != null) hold(id, f, anim, FLOAT_MS * 0.3);
    else anim.onfinish = () => f.remove();
  }

  // onlyLot: on the shop floor, only the shop being watched sends coins up
  function update(state, world, active, onlyLot = null) {
    const now = performance.now();
    const dt = Math.min(0.25, (now - lastT) / 1000);
    lastT = now;
    const live = new Set();
    for (const fx of state.fx || []) {
      live.add(fx.id);
      if (seen.has(fx.id)) continue;
      seen.add(fx.id);
      if (!active || !world?.project || (onlyLot && fx.lot !== onlyLot)) continue;
      const pt = lotPoint(state, fx);
      const p = world.project(pt.x, pt.y, pt.z);
      if (!p.visible) continue;
      if (fx.kind === 'coin') {
        const amount = amountOf(fx);
        launchCoins(p, amount, fx.id, fx.freezeAt);
        floatText(p, fx.text || `+${coins(amount)}`, fx.tone || 'good', fx.id, fx.freezeAt);
      } else {
        floatText(p, fx.text || '', fx.tone, fx.id, fx.freezeAt);
      }
    }
    for (const id of seen) if (!live.has(id)) seen.delete(id);
    for (const [id, nodes] of frozen) {
      if (live.has(id)) continue;
      for (const n of nodes) { n.remove(); if (n.classList.contains('fly-coin')) flying--; }
      frozen.delete(id);
    }

    // the counter shows what has landed: money minus coins still in the air, eased so it ticks
    const target = Math.round((state.money || 0) - pending);
    if (shown == null || Math.abs(target - shown) > 50000) shown = target;
    else shown += (target - shown) * Math.min(1, dt * 9);
    const txt = coins(Math.abs(target - shown) < 0.5 ? target : shown);
    if (strip.moneyEl.textContent !== txt) {
      strip.moneyEl.textContent = txt;
      strip.moneyEl.classList.toggle('long', txt.length >= 7); // 100,000 and up, or −10,000 and down
    }
  }

  return { update };
}
