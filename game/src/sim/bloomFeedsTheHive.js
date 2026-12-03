// Bloom feeds the hive: each flower field gives this month's nectar, shared between every hive
// whose bees can reach it, in proportion to how many mouths each hive has (its load).
// A hive's bloom factor is the nectar it gets over the nectar it needs (capped at 1.2).

import { BUILDINGS, FLIGHT_RANGE } from '../data/eighteenBuildingsThreeLevels.js';
import { MONTHS } from '../data/twelveBloomMonths.js';
import { dist } from './hillAndHighStreetLayout.js';

export function nectarOf(s, lot) {
  const b = lot.b;
  const lv = BUILDINGS[b.type].levels[b.level - 1];
  const monthBloom = MONTHS[s.time.month].bloom[b.type] ?? 0;
  const frost = s.event?.fx?.bloom?.[b.type] ?? 1;
  return lv.cap * monthBloom * frost;
}

export function computeBloom(s) {
  const forage = s.lots.filter((l) => l.b && l.b.group === 'forage');
  const hives = s.lots.filter((l) => l.b && l.b.group === 'hive' && l.b.alive);
  const links = [];
  for (const h of hives) h.b.got = 0;
  for (const f of forage) {
    const nectar = nectarOf(s, f);
    f.b.nectar = nectar;
    f.b.bloom = MONTHS[s.time.month].bloom[f.b.type] ?? 0;
    f.b.inBloom = f.b.bloom > 0.3;
    const near = hives.filter((h) => dist(h, f) <= FLIGHT_RANGE);
    const mouths = near.reduce((a, h) => a + loadOf(h), 0);
    f.b.feeds = near.length;
    if (!mouths || nectar <= 0) continue;
    for (const h of near) {
      const share = nectar * (loadOf(h) / mouths);
      h.b.got += share;
      links.push({ hive: h.id, forage: f.id, w: Math.min(1, share / loadOf(h)) });
    }
  }
  for (const h of hives) h.b.bloomFactor = Math.min(1.2, h.b.got / loadOf(h));
  s.links = links;
  // the honey mix: which flowers today's nectar came from
  const mix = {};
  let total = 0;
  for (const l of links) {
    const f = s.lots.find((x) => x.id === l.forage);
    mix[f.b.type] = (mix[f.b.type] ?? 0) + l.w;
    total += l.w;
  }
  for (const k in mix) mix[k] = mix[k] / total;
  s.honeyMix = total > 0 ? mix : s.honeyMix ?? {};
}

export const loadOf = (h) => BUILDINGS[h.b.type].levels[h.b.level - 1].load * (0.5 + 0.5 * h.b.bees);
