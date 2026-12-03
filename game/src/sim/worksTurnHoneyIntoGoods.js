// The works, hour by hour: the chandlery dips wax into candles, the mead cellar puts honey into
// casks that age for weeks before they sell, the bakehouse turns honey into cakes. Each needs staff
// and its inputs; a works with nothing to work on stands idle (and says so on its tag).

import { BUILDINGS } from '../data/eighteenBuildingsThreeLevels.js';
import { KG_PER_JAR } from './hivesMakeAndEatHoney.js';
import { workFactor } from './staffAndWages.js';
import { DAY_START, DAY_END } from './clockAndCalendar.js';
import { recordLoss } from './ledgerAndMonthClose.js';

const HOURS = DAY_END - DAY_START;
const lv = (lot) => BUILDINGS[lot.b.type].levels[lot.b.level - 1];

export function worksHour(s) {
  for (const lot of s.lots) {
    const b = lot.b;
    if (!b || b.group !== 'works') continue;
    const crew = workFactor(s, lot);
    b.busy = 0;
    if (crew <= 0) { b.idle = 'no staff'; continue; }
    const st = lv(lot);
    if (b.type === 'chandlery') {
      const want = (st.rate / HOURS) * crew;
      const can = Math.min(want, s.stock.wax / st.wax);
      if (can <= 0.01) { b.idle = 'no wax'; continue; }
      s.stock.wax -= can * st.wax;
      s.stock.candles += can;
      b.madeToday = (b.madeToday ?? 0) + can;
      b.busy = can / want;
      b.idle = null;
    } else if (b.type === 'meadery') {
      // only start casks while there are jars to spare (keep 20 for the shops)
      const want = (st.rate / HOURS) * crew;
      const jarsPer = st.honey / KG_PER_JAR;
      const can = Math.min(want, Math.max(0, s.stock.jars - 20) / jarsPer);
      if (can <= 0.01 || b.paused) { b.idle = b.paused ? 'paused' : 'no honey'; continue; }
      s.stock.jars -= can * jarsPer;
      const ready = s.time.abs + st.age;
      const last = s.casks[s.casks.length - 1];
      if (last && last.ready === ready) last.qty += can;
      else s.casks.push({ ready, qty: can, lot: lot.id });
      b.madeToday = (b.madeToday ?? 0) + can;
      b.busy = can / want;
      b.idle = null;
    } else if (b.type === 'bakehouse') {
      const want = (st.rate / HOURS) * crew;
      const jarsPer = st.honey / KG_PER_JAR;
      const room = Math.max(0, 60 - s.stock.cakes);
      const can = Math.min(want, s.stock.jars / jarsPer, room);
      if (can <= 0.01) { b.idle = room <= 0 ? 'shelves full' : 'no honey'; continue; }
      s.stock.jars -= can * jarsPer;
      s.stock.cakes += can;
      b.madeToday = (b.madeToday ?? 0) + can;
      b.busy = can / want;
      b.idle = null;
    }
  }
  s.stock.meadAging = Math.round(s.casks.reduce((a, c) => a + c.qty, 0));
}

// at dawn, casks that have aged long enough become bottles; orchards give apples in Bramble
export function worksAtDawn(s) {
  const ready = s.casks.filter((c) => c.ready <= s.time.abs);
  for (const c of ready) s.stock.mead += c.qty;
  s.casks = s.casks.filter((c) => c.ready > s.time.abs);
  s.stock.meadAging = Math.round(s.casks.reduce((a, c) => a + c.qty, 0));
  if (s.time.monthName === 'Bramble') {
    for (const lot of s.lots) {
      if (lot.b && lot.b.type === 'orchard') s.stock.apples += lv(lot).apples;
    }
  }
  // cakes go stale overnight: half of what is left is given to the pigs
  const stale = s.stock.cakes * 0.5;
  s.stock.cakes -= stale;
  if (stale >= 1) {
    s.month.staleCakes = (s.month.staleCakes ?? 0) + stale;
    recordLoss(s, 'stale', `${Math.round(s.month.staleCakes)} honey cakes went stale`, 'baking to the queue, not the shelf', stale * s.fair.cakes);
  }
  for (const lot of s.lots) if (lot.b && lot.b.group === 'works') lot.b.madeToday = 0;
}
