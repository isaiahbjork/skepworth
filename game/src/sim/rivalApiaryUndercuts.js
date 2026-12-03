// Combe Hollow, the rival apiary over the hill. Every dawn it sets its own prices a little under or
// over the fair price (well under while its honey floods the market). Visitors at the coach gate
// compare: when yours are dearer, some turn round and buy from Combe Hollow instead.

import { between } from './seededRandom.js';
import { recordLoss } from './ledgerAndMonthClose.js';

const GOODS = ['jars', 'candles', 'mead', 'cakes'];

export function rivalAtDawn(s) {
  const r = (s.rival = s.rival ?? { name: 'Combe Hollow', prices: {}, took: 0, tookMonth: 0, history: [] });
  const flood = s.event?.id === 'rivalApiary' ? 0.8 : 1;
  for (const g of GOODS) r.prices[g] = Math.round(s.fair[g] * between(s.rng, 0.88, 1.06) * flood * 10) / 10;
  r.history = [...r.history, r.took].slice(-12);
  r.took = 0;
  return r;
}

// the share of visitors wanting `good` who go to Combe Hollow at today's prices
export function rivalPull(s, good) {
  const r = s.rival;
  if (!r || !(good in r.prices)) return 0;
  const ratio = s.prices[good] / Math.max(0.1, r.prices[good]);
  return Math.max(0, Math.min(0.4, (ratio - 1) * 1.1));
}

// called when a visitor steps off the coach: do they turn round for Combe Hollow?
export function lostToRival(s, good) {
  const p = rivalPull(s, good);
  if (p <= 0 || s.rng() >= p) return false;
  const r = s.rival;
  r.took += 1;
  r.tookMonth += 1;
  recordLoss(s, 'rival', `Combe Hollow took ${r.tookMonth} of your visitors`, `prices at or under theirs (jars ${r.prices.jars})`, s.fair[good] * 0.6);
  return true;
}

export function rivalAtMonthEnd(s) {
  if (s.rival) s.rival.tookMonth = 0;
}
