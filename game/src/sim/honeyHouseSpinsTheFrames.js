// Harvest: every dawn the honey above each hive's "leave" line comes off the hive. With a staffed
// Honey House the frames are spun whole (full yield, a little wax) up to what it can spin in a day;
// whatever it cannot spin waits on the hive. Without one the comb is crushed (60% yield, more wax).

import { BUILDINGS } from '../data/eighteenBuildingsThreeLevels.js';
import { hiveLots, KG_PER_JAR } from './hivesMakeAndEatHoney.js';
import { workFactor } from './staffAndWages.js';
import { HONEYS } from '../data/sixHoneys.js';

// a blend's premium: each flower's honey premium weighted by its share
export function premiumOf(mix) {
  let p = 0;
  let w = 0;
  for (const k in mix) { p += (HONEYS[k]?.premium ?? 1) * mix[k]; w += mix[k]; }
  return w > 0 ? Math.round((p / w) * 100) / 100 : 1;
}

export function spinCapacity(s) {
  let spin = 0;
  for (const h of s.lots) {
    if (h.b && h.b.type === 'honeyhouse') spin += BUILDINGS.honeyhouse.levels[h.b.level - 1].spin * workFactor(s, h);
  }
  return spin;
}

export function harvestHoney(s) {
  const spin = spinCapacity(s);
  const hasHouse = spin > 0;
  let spunKg = 0;
  let crushedKg = 0;
  let waiting = 0;
  for (const lot of hiveLots(s)) {
    const b = lot.b;
    if (!b.alive) continue;
    const spare = b.stores - b.leave;
    if (spare <= 0.2) continue;
    if (!hasHouse) {
      b.stores -= spare;
      crushedKg += spare;
      continue;
    }
    const take = Math.min(spare, spin - spunKg);
    b.stores -= take;
    spunKg += take;
    waiting += spare - take;
  }
  const jars = (spunKg + crushedKg * 0.6) / KG_PER_JAR;
  const today = premiumOf(s.honeyMix ?? {});
  const held = Math.max(0, s.stock.jars);
  s.jarPremium = held + jars > 0 ? ((s.jarPremium ?? 1) * held + today * jars) / (held + jars) : s.jarPremium ?? 1;
  s.stock.jars += jars;
  s.stock.wax += spunKg * 0.06 + crushedKg * 0.12;
  for (const h of s.lots) {
    if (h.b && h.b.type === 'honeyhouse') {
      h.b.busy = Math.min(1, spunKg / Math.max(1, spin));
      h.b.spunToday = spunKg;
    }
  }
  s.today.jarsIn = jars;
  s.today.spunKg = spunKg;
  s.today.crushedKg = crushedKg;
  s.today.waitingKg = waiting;
  if (crushedKg > 1) {
    s.month.crushedKg = (s.month.crushedKg ?? 0) + crushedKg;
    s.month.crushLoss = (s.month.crushLoss ?? 0) + crushedKg * 0.4 / KG_PER_JAR * s.fair.jars;
  }
  return jars;
}
