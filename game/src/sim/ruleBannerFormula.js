// The one rule, as today's arithmetic: in the flow, honey made = hives x bloom x flight x tending;
// in autumn, what you leave against the winter ahead; in winter, how long the stores will last.

import { hiveLots, tendedHives } from './hivesMakeAndEatHoney.js';
import { flightToday } from './weatherAndForecast.js';

const f2 = (x) => (Math.round(x * 100) / 100).toFixed(2);

// today's chain, link by link, with live numbers: bloom -> hives -> honey house -> works -> shops -> coin
export function computeChain(s) {
  const lots = s.lots.filter((l) => l.b);
  const made = (t) => Math.round(lots.filter((l) => l.b.type === t).reduce((a, l) => a + (l.b.madeToday ?? 0), 0));
  const forage = lots.filter((l) => l.b.group === 'forage');
  const blooming = forage.filter((l) => l.b.inBloom).length;
  s.chain = [
    { key: 'bloom', label: 'BLOOM', value: `${blooming}/${forage.length} fields` },
    { key: 'hives', label: 'HIVES', value: `${Math.round(s.lastHoneyKg ?? 0)} kg` },
    { key: 'honeyhouse', label: 'HONEY HOUSE', value: `${Math.round(s.today.jarsIn ?? 0)} jars` },
    { key: 'works', label: 'WORKS', value: `${made('bakehouse')} cakes · ${made('chandlery')} candles · ${made('meadery')} mead` },
    { key: 'shops', label: 'SHOPS', value: `${s.today.served} served` },
    { key: 'coin', label: 'COIN', value: `+${Math.round(s.today.income)}` },
  ];
  return s.chain;
}

export function computeRule(s) {
  const hives = hiveLots(s).filter((l) => l.b.alive);
  const n = hives.length;
  if (!n) {
    s.rule = { headline: 'BLOOM FEEDS THE HIVE · THE HIVE FEEDS THE STREET', formula: 'Plant flowers on the hill, set a hive among them, sell the honey on the high street' };
    return s.rule;
  }
  const bloom = hives.reduce((a, h) => a + Math.min(1, h.b.bloomFactor ?? 0), 0) / n;
  const fly = flightToday(s);
  const { cap } = tendedHives(s);
  const kept = Math.min(1, (Math.min(cap, n) + (n - Math.min(cap, n)) * 0.6) / n);
  const kg = s.lastHoneyKg ?? 0;
  const season = s.time.season;
  if (season === 'winter') {
    const stores = hives.reduce((a, h) => a + h.b.stores, 0);
    const eat = hives.reduce((a, h) => a + (h.b.need > 0 ? h.b.need : 0), 0);
    const short = hives.filter((h) => h.b.short > 0.5).length;
    s.rule = {
      headline: short ? `${short} HIVE${short > 1 ? 'S' : ''} WILL NOT SEE SPRING` : 'THE HIVE LIVES ON WHAT YOU LEFT IT',
      formula: `STORES ${Math.round(stores)} kg vs WINTER ${Math.round(eat)} kg · SUGAR ${Math.round(s.stock.sugar)} kg · ${n} HIVES`,
    };
  } else if (season === 'autumn') {
    const left = hives.reduce((a, h) => a + h.b.stores, 0);
    const need = hives.reduce((a, h) => a + h.b.need, 0);
    s.rule = {
      headline: 'HONEY SELLS · HONEY ALSO KEEPS THE HIVE ALIVE',
      formula: `LEFT ${Math.round(left)} kg FOR A ${Math.round(need)} kg WINTER = ${n} HIVES x BLOOM ${f2(bloom)} x FLIGHT ${f2(fly)}`,
    };
  } else {
    s.rule = {
      headline: 'BLOOM FEEDS THE HIVE · THE HIVE FEEDS THE STREET',
      formula: `HONEY TODAY ${Math.round(kg)} kg = ${n} HIVES x BLOOM ${f2(bloom)} x FLIGHT ${f2(fly)} x KEPT ${f2(kept)}`,
    };
  }
  return s.rule;
}
