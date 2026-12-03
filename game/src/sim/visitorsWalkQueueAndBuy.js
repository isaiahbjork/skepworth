// Visitors step off the coach at the west gate with a shopping list (one to three goods), walk the
// high street to the shop that sells what they want, join its queue, and at the counter weigh your
// price against what they think it is worth. Too dear and they walk; sold out and they walk.
// Every sale drops coins at the till and goes in the ledger.

import { VISITOR_KINDS, FIRST_NAMES } from '../data/eightVisitorKinds.js';
import { BUILDINGS } from '../data/eighteenBuildingsThreeLevels.js';
import { GOODS } from '../data/twelveBloomMonths.js';
import { pickWeighted, pickOne, between } from './seededRandom.js';
import { goodsSoldBy, wantMult } from './demandAndFairPrice.js';
import { workFactor } from './staffAndWages.js';
import { LANE_Z, GATE, LANE_END, doorOf } from './hillAndHighStreetLayout.js';
import { DAY_START, DAY_END } from './clockAndCalendar.js';
import { bookSale } from './ledgerAndMonthClose.js';
import { KG_PER_JAR } from './hivesMakeAndEatHoney.js';
import { lostToRival } from './rivalApiaryUndercuts.js';

const WALK = 8.5; // metres per game hour
const MAX_ON_STREET = 220;
const QUEUE_LIMIT = 7;
const TEA_JARS = 0.06; // honey per cup of tea, in jars

// arrivals peak late morning and mid afternoon
export function arrivalCurve(hour) {
  const t = (hour - DAY_START) / (DAY_END - DAY_START);
  if (t < 0 || t > 0.93) return 0;
  return 0.35 + Math.sin(t * Math.PI) * 0.9 + 0.25 * Math.sin(t * Math.PI * 3);
}

export function spawnVisitors(s, dt) {
  const curveSum = 10.5;
  const rate = (s.dayVisitors ?? 0) * arrivalCurve(s.time.hour) / curveSum;
  s.spawnAcc = (s.spawnAcc ?? 0) + rate * dt;
  while (s.spawnAcc >= 1) {
    s.spawnAcc -= 1;
    if (s.visitors.length < MAX_ON_STREET) spawnOne(s);
  }
}

function spawnOne(s) {
  const rng = s.rng;
  const shares = {};
  for (const k of Object.values(VISITOR_KINDS)) shares[k.id] = k.share * (k.coach && hasCoach(s) ? 1.8 : 1);
  const kind = VISITOR_KINDS[pickWeighted(rng, shares)];
  const list = [];
  const n = 1 + Math.floor(rng() * rng() * 3.2);
  for (let i = 0; i < n; i++) {
    const w = {};
    for (const g in kind.wants) w[g] = kind.wants[g] * wantMult(s, g) * (list.includes(g) ? 0.05 : 1);
    const g = pickWeighted(rng, w);
    if (w[g] > 0 && !list.includes(g)) list.push(g);
  }
  const v = {
    id: s.nextId++, kind: kind.id, name: pickOne(rng, FIRST_NAMES), color: kind.color,
    x: GATE.x + rng() * 0.6, z: LANE_Z + between(rng, -0.7, 0.7), lane: between(rng, -0.75, 0.75),
    heading: 0, state: 'walk', list, target: null, path: [], purse: kind.purse * between(rng, 0.88, 1.14),
    qty: kind.qty, bubble: null, mood: 0, saw: null, wants: list[0] ?? null, pay: 0, t: 0, spent: 0,
    // a visitor is a party: the buyer and the friends or children walking with them
    party: kind.id === 'child' ? 0 : kind.id === 'villager' || kind.id === 'traveller' ? 1 + Math.floor(rng() * 2.4) : Math.floor(rng() * 1.6),
  };
  s.visitors.push(v);
  // dearer than Combe Hollow? some turn round at the gate
  if (list.length && lostToRival(s, list[0])) {
    v.list = [];
    say(s, v, 'Cheaper at Combe Hollow!', 'bad');
    v.bubbleUntil = s.clock + 1.4;
    v.state = 'leave';
    v.path = [{ x: v.x + 2.2, z: LANE_Z + v.lane }, { x: GATE.x, z: LANE_Z + v.lane }];
    return;
  }
  nextStop(s, v);
}

const hasCoach = (s) => s.lots.some((l) => l.b && l.b.type === 'coachstop');

// the shops open for a good: staffed, and (for stock goods) holding some
export function sellersOf(s, good) {
  return s.lots.filter((l) => l.b && (l.b.group === 'shop' || l.b.type === 'bakehouse') && goodsSoldBy(l).includes(good) && workFactor(s, l) > 0);
}

function nextStop(s, v) {
  while (v.list.length) {
    const good = v.list[0];
    const shops = sellersOf(s, good);
    if (!shops.length) { v.list.shift(); continue; }
    let best = null;
    let bestScore = -1e9;
    for (const l of shops) {
      const st = BUILDINGS[l.b.type].levels[l.b.level - 1];
      const score = (st.pull ?? 0.8) * 3 - (l.b.queue?.length ?? 0) * 0.45 - Math.abs(l.x - v.x) * 0.05 + s.rng() * 0.8;
      if (score > bestScore) { bestScore = score; best = l; }
    }
    if (v.wants !== good) v.saw = null; // a new errand: what they said about the last one no longer applies
    v.wants = good;
    v.target = best.id;
    // what they will pay for it, and how they feel about your price before they reach the counter
    v.pay = Math.round(s.fair[good] * v.purse * 10) / 10;
    v.mood = Math.max(-1, Math.min(1, (v.pay - s.prices[good]) / Math.max(0.1, s.fair[good])));
    const door = doorOf(best);
    v.path = [{ x: best.x + between(s.rng, -0.6, 0.6), z: LANE_Z + v.lane * 0.6 }, door];
    v.state = 'walk';
    return;
  }
  leave(s, v);
}

function leave(s, v) {
  v.state = 'leave';
  v.target = null;
  const end = v.x > 0 || s.rng() < 0.4 ? LANE_END : GATE;
  v.path = [{ x: v.x, z: LANE_Z + v.lane }, { x: end.x, z: LANE_Z + v.lane }];
}

export function moveVisitors(s, dt) {
  const step = WALK * dt;
  for (const v of s.visitors) {
    if (v.bubble && (v.bubbleUntil ?? 0) < s.clock) v.bubble = null;
    if (v.state === 'queue' || v.state === 'buy') {
      const lot = s.lots.find((l) => l.id === v.target);
      if (!lot || !lot.b) { nextStop(s, v); continue; }
      const i = lot.b.queue.indexOf(v.id);
      const door = doorOf(lot);
      const side = lot.z < LANE_Z ? 1 : -1;
      const qx = door.x + 0.55 + i * 0.5;
      const qz = door.z + side * 0.25;
      approach(v, qx, qz, step);
      if (v.state === 'buy') {
        v.t -= dt;
        if (v.t <= 0) finishPurchase(s, v, lot);
      }
      continue;
    }
    if (v.state === 'sit') {
      v.t -= dt;
      if (v.t <= 0) { v.list.shift(); nextStop(s, v); }
      continue;
    }
    if (!v.path.length) {
      if (v.state === 'leave') { v.gone = true; continue; }
      arrive(s, v);
      continue;
    }
    const p = v.path[0];
    if (approach(v, p.x, p.z, step)) v.path.shift();
  }
  if (s.visitors.some((v) => v.gone)) s.visitors = s.visitors.filter((v) => !v.gone);
}

function approach(v, x, z, step) {
  const dx = x - v.x;
  const dz = z - v.z;
  const d = Math.hypot(dx, dz);
  if (d < 0.02) return true;
  v.heading = Math.atan2(dx, dz);
  const k = Math.min(1, step / d);
  v.x += dx * k;
  v.z += dz * k;
  return k >= 1;
}

function arrive(s, v) {
  const lot = s.lots.find((l) => l.id === v.target);
  if (!lot || !lot.b) { nextStop(s, v); return; }
  lot.b.queue = lot.b.queue ?? [];
  if (lot.b.queue.length >= QUEUE_LIMIT) {
    say(s, v, 'Queue too long!', 'bad');
    s.today.turnedAway.queue += 1;
    s.month.turnedQueue = (s.month.turnedQueue ?? 0) + 1;
    s.month.lostToQueue = (s.month.lostToQueue ?? 0) + s.fair[v.wants] * 2;
    v.list.shift();
    nextStop(s, v);
    return;
  }
  lot.b.queue.push(v.id);
  v.state = 'queue';
}

// counters serve continuously: a shop's crew works through its queue at its serve rate
export function serveQueues(s, dt) {
  for (const lot of s.lots) {
    const b = lot.b;
    if (!b || !b.queue || !b.queue.length) continue;
    const st = BUILDINGS[b.type].levels[b.level - 1];
    const rate = (st.serve ?? 8) * workFactor(s, lot);
    b.serveAcc = Math.min(2, (b.serveAcc ?? 0) + rate * dt);
    while (b.queue.length) {
      const head = s.visitors.find((x) => x.id === b.queue[0]);
      if (!head || head.target !== lot.id || head.gone) { b.queue.shift(); continue; }
      if (head.state !== 'queue' || b.serveAcc < 1) break;
      b.serveAcc -= 1;
      head.state = 'buy';
      head.t = Math.min(0.15, 0.7 / Math.max(1, rate));
      b.serving = head.id;
      break;
    }
  }
}

function finishPurchase(s, v, lot) {
  const b = lot.b;
  b.queue = b.queue.filter((id) => id !== v.id);
  let good = v.wants;
  // sold out of what they came for? they may take something else this counter sells
  if (stockOf(s, good) < 1) {
    const kind = VISITOR_KINDS[v.kind];
    const alt = goodsSoldBy(lot).find((g) => g !== good && (kind.wants[g] ?? 0) > 0.1 && stockOf(s, g) >= 1);
    if (alt) { good = alt; v.wants = alt; }
  }
  const price = s.prices[good];
  const fair = s.fair[good];
  const willPay = fair * v.purse * (s.event?.fx?.critic && v.kind === 'noble' ? 0.9 : 1);
  v.pay = Math.round(willPay * 10) / 10;
  const stockKey = good === 'tea' ? 'jars' : good;
  const per = good === 'tea' ? TEA_JARS : 1;
  const qty = good === 'tea' ? 1 + Math.floor(s.rng() * 2) : v.qty[0] + Math.floor(s.rng() * (v.qty[1] - v.qty[0] + 1));
  const can = Math.min(qty, Math.floor(s.stock[stockKey] / per));
  if (can < 1) {
    say(s, v, `Sold out of ${GOODS[good].short.toLowerCase()}!`, 'bad');
    v.saw = 'Sold out!';
    s.today.turnedAway.soldOut += 1;
    s.today.soldOutBy[good] = (s.today.soldOutBy[good] ?? 0) + 1;
    s.month.turnedSoldOut += 1;
    s.month.lostToSoldOut += fair * 0.35;
    b.soldOutAt = b.soldOutAt ?? s.time.hour;
  } else if (price > willPay) {
    say(s, v, 'Too dear!', 'bad');
    v.saw = 'Too dear!';
    v.mood = -0.6;
    s.today.turnedAway.price += 1;
    s.today.tooDearBy[good] = (s.today.tooDearBy[good] ?? 0) + 1;
    // a "Too dear!" only costs you when the goods then sit unsold on the shelf
    if (stockOf(s, good) > 12) {
      s.month.turnedPrice += 1;
      s.month.lostToPrice += Math.min(price, fair) * 0.5;
      b.tooDear = (b.tooDear ?? 0) + 1;
    }
  } else {
    s.stock[stockKey] -= can * per;
    const coins = Math.round(can * price * 10) / 10;
    v.spent += coins;
    v.mood = Math.max(-1, Math.min(1, (willPay - price) / fair));
    const unit = GOODS[good].unit;
    v.saw = `Bought ${can} ${can > 1 ? unit + 's' : unit}`;
    say(s, v, v.mood > 0.3 ? 'A bargain!' : v.mood < 0.05 ? 'Pricey...' : v.saw, v.mood > 0.05 ? 'good' : 'info');
    bookSale(s, lot, good, can, coins, v);
    s.today.moodSum = (s.today.moodSum ?? 0) + v.mood;
    if (lot.b.type === 'tearoom' && good === 'tea') {
      v.state = 'sit';
      const st = BUILDINGS.tearoom.levels[b.level - 1];
      v.t = 0.6 * st.linger;
      const seat = (b.seat = ((b.seat ?? 0) + 1) % 6);
      const side = lot.z < LANE_Z ? -1 : 1;
      v.x = lot.x - 1.1 + (seat % 3) * 1.1;
      v.z = lot.z + side * 0.2 + (seat < 3 ? 0.9 : -0.2) * -side;
      return;
    }
  }
  v.list.shift();
  nextStop(s, v);
}

const stockOf = (s, good) => (good === 'tea' ? s.stock.jars / TEA_JARS : s.stock[good] ?? 0);

function say(s, v, text, tone) {
  v.bubble = { text, tone };
  v.bubbleUntil = s.clock + 0.9;
}

export const jarsPerTea = TEA_JARS;
export const kgPerJar = KG_PER_JAR;
