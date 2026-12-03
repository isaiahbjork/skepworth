// Looking ahead: the warnings that name a loss before it happens, what fixes it, and what it will
// cost if you do nothing. The most expensive comes first; the HUD shows the top one.

import { BUILDINGS, FLIGHT_RANGE } from '../data/eighteenBuildingsThreeLevels.js';
import { MONTHS } from '../data/twelveBloomMonths.js';
import { hiveLots, tendedHives, KG_PER_JAR } from './hivesMakeAndEatHoney.js';
import { nextEvent } from './eventsThatShiftDemand.js';
import { sellersOf } from './visitorsWalkQueueAndBuy.js';
import { spinCapacity } from './honeyHouseSpinsTheFrames.js';
import { dist } from './hillAndHighStreetLayout.js';

const coin = (n) => Math.round(n).toLocaleString('en-US');

export function computeWarnings(s) {
  const w = [];
  const season = s.time.season;

  // 1. hives that will not last the winter on what you are leaving them
  if (season === 'autumn' || season === 'winter' || s.time.month >= 3) {
    for (const lot of hiveLots(s)) {
      const b = lot.b;
      if (!b.alive) continue;
      const planned = Math.max(b.stores, Math.min(b.leave, b.stores + 6));
      const short = b.need - planned;
      if (short > 0.5) {
        const rebuild = BUILDINGS[b.type].cost + b.spent * 0.5;
        w.push({ kind: 'starve', lot: lot.id, cost: rebuild,
          text: `${b.name} has ${Math.round(b.stores)} kg for a ${Math.round(b.need)} kg winter`,
          fix: season === 'winter' ? `buy ${Math.ceil(short)} kg sugar (${coin(Math.ceil(short) * 3)})` : `leave ${Math.ceil(b.need)} kg on it`,
        });
      }
    }
  }

  // 2. a wasp raid coming (or here) with hives no warden post covers
  const ev = s.event?.fx?.wasps ? { name: s.event.name, inDays: 0 } : nextEvent(s);
  if (ev && (ev.id === 'waspRaid' || s.event?.fx?.wasps)) {
    const posts = s.lots.filter((l) => l.b && l.b.type === 'wasptrap');
    const open = hiveLots(s).filter((h) => h.b.alive && !posts.some((p) => dist(p, h) <= BUILDINGS.wasptrap.levels[p.b.level - 1].guard));
    if (open.length) {
      const loss = open.length * 1.4 * 3 / KG_PER_JAR * s.fair.jars;
      w.push({ kind: 'wasps', lot: open[0].id, cost: loss,
        text: ev.inDays ? `Wasp raid in ${ev.inDays} day${ev.inDays > 1 ? 's' : ''}: ${open.length} hives unguarded` : `Wasps raiding ${open.length} unguarded hives`,
        fix: `a Wasp Warden Post (${BUILDINGS.wasptrap.cost})` });
    }
  }

  // 3. untended strong hives in swarm season
  const { cap, count } = tendedHives(s);
  if (count > cap && (s.time.month === 1 || s.time.month === 2 || s.event?.id === 'swarmSeason')) {
    const lost = (count - cap) * 2.2 * 18 / KG_PER_JAR * s.fair.jars * 0.25;
    w.push({ kind: 'swarm', cost: lost, text: `${count - cap} hives untended in swarm season`, fix: 'hire a beekeeper (9/day)' });
  }

  // 4. a shop pricing visitors away
  for (const lot of s.lots) {
    if (!lot.b || !(lot.b.tooDear > Math.max(4, (lot.b.servedToday ?? 0) * 0.5))) continue;
    const good = lot.b.type === 'tearoom' ? 'tea' : lot.b.type === 'bakehouse' ? 'cakes' : 'jars';
    w.push({ kind: 'price', lot: lot.id, cost: lot.b.tooDear * s.fair[good] * 2,
      text: `${lot.b.tooDear} walked out of ${lot.b.name}: "Too dear!"`, fix: `${good} nearer ${s.fair[good].toFixed(1)}` });
  }

  // 5. a good the month wants that nobody sells or nobody has
  const m = MONTHS[s.time.month];
  for (const good of ['mead', 'candles']) {
    const mult = m.price[good] ?? 1;
    if (mult < 1.3) continue;
    if (!sellersOf(s, good).length || s.stock[good] < 10) {
      w.push({ kind: 'stock', cost: 40 * s.fair[good] * mult,
        text: `${m.name} pays ${mult.toFixed(1)}x for ${good} and you have ${Math.floor(s.stock[good])}`,
        fix: good === 'mead' ? 'casks started a month ahead' : 'a Chandlery and wax' });
    }
  }

  // 6. a shelf that will run dry before closing at today's rate of sale
  const hoursGone = Math.max(0.75, s.time.hour - 6);
  for (const good of ['jars', 'cakes', 'candles', 'mead']) {
    const sold = s.today.sold[good] ?? 0;
    const stock = s.stock[good] ?? 0;
    if (sold < 6 || stock < 1) continue;
    const rate = sold / hoursGone;
    const outAt = s.time.hour + stock / rate;
    if (outAt < 19.5) {
      const hh = Math.floor(outAt);
      const mm = String(Math.floor((outAt - hh) * 6) * 10).padStart(2, '0');
      const lost = (20 - outAt) * rate * s.fair[good] * 0.35;
      w.push({ kind: 'stockout', cost: lost, text: `${good === 'jars' ? 'Honey jars' : good[0].toUpperCase() + good.slice(1)} run out at ${hh}:${mm}`,
        fix: good === 'jars' ? 'jars +0.5 to slow the queue' : `${good} priced up, or more made` });
    }
  }

  // 7. honey waiting on the hives because the honey house cannot spin it all
  if ((s.today.waitingKg ?? s.lastDay?.waitingKg ?? 0) > 6) {
    w.push({ kind: 'spin', cost: (s.today.waitingKg ?? 0) / KG_PER_JAR * s.fair.jars * 0.2,
      text: `${Math.round(s.today.waitingKg)} kg waiting on the hives: the Honey House is full`, fix: 'upgrade the extractor' });
  } else if (spinCapacity(s) === 0 && hiveLots(s).length >= 3) {
    w.push({ kind: 'spin', cost: 60, text: 'Comb crushed by hand: 40% of the honey lost', fix: `a Honey House (${BUILDINGS.honeyhouse.cost})` });
  }

  w.sort((a, b) => b.cost - a.cost);
  s.warnings = w.slice(0, 4).map((x) => ({ ...x, cost: Math.round(x.cost) }));
  return s.warnings;
}

export { FLIGHT_RANGE };
