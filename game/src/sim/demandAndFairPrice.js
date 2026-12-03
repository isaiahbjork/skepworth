// Demand that shifts: the fair price of every good moves with the month (honey is cheap in the
// summer flow, candles dear at midwinter), with events, and with the village's stars. How many
// visitors come moves with the month, the weather, the coach stop, your shops and your stars.

import { MONTHS, BASE_PRICE } from '../data/twelveBloomMonths.js';
import { BUILDINGS } from '../data/eighteenBuildingsThreeLevels.js';
import { WEATHERS } from '../data/tenWeathers.js';

export function refreshFairPrices(s) {
  const m = MONTHS[s.time.month];
  const starMult = 0.88 + 0.05 * s.stars;
  for (const good of Object.keys(BASE_PRICE)) {
    const ev = s.event?.fx?.price?.[good] ?? 1;
    s.fair[good] = round1(BASE_PRICE[good] * (m.price[good] ?? 1) * ev * starMult);
  }
  // the jars on the shelf carry their flowers: heather honey fetches more than sunflower
  s.fair.jars = round1(s.fair.jars * (s.jarPremium ?? 1));
  // the market's memory: twelve days of fair prices per good, for the trend arrows
  s.fairHistory = s.fairHistory ?? {};
  s.fairTrend = {};
  for (const good of Object.keys(BASE_PRICE)) {
    const h = (s.fairHistory[good] = [...(s.fairHistory[good] ?? []), s.fair[good]].slice(-12));
    s.fairTrend[good] = h.length > 1 ? round1(h[h.length - 1] - h[h.length - 2]) : 0;
  }
}

// tomorrow, as the almanac sees it: the weather, the visitors it will bring and a projected net
export function forecastTomorrow(s, nextEvent) {
  const days = s.ledger.days.slice(-3);
  const avgNet = days.length ? days.reduce((a, d) => a + d.net, 0) / days.length : 0;
  const w = WEATHERS[s.tomorrow.id];
  const factor = w.visit / Math.max(0.3, s.weather.visit);
  s.forecast = {
    weather: s.tomorrow.name, icon: s.tomorrow.icon,
    visitors: Math.round((s.dayVisitors ?? 0) * factor),
    projectedNet: Math.round(avgNet * (0.5 + 0.5 * factor)),
    fly: w.fly, nextEvent,
  };
  return s.forecast;
}

// visitors expected today, before the hourly arrival curve spreads them out
export function visitorsToday(s) {
  const m = MONTHS[s.time.month];
  let shopPull = 0;
  let coach = 0;
  for (const l of s.lots) {
    if (!l.b) continue;
    const st = BUILDINGS[l.b.type].levels[l.b.level - 1];
    if (l.b.group === 'shop' || l.b.type === 'bakehouse') shopPull += st.pull ?? 0.6;
    if (l.b.type === 'coachstop') coach += st.visitors;
  }
  const ev = s.event?.fx?.visitors ?? 1;
  const stars = 0.55 + 0.11 * s.stars;
  const shops = Math.min(2.2, 0.55 + 0.22 * shopPull);
  return Math.round(m.visitors * s.weather.visit * ev * (s.charter.mods.visitors ?? 1) * stars * shops * (1 + coach));
}

// how much a good is wanted this month (weddings want mead, midwinter wants candles, rain wants tea)
export function wantMult(s, good) {
  let w = s.event?.fx?.want?.[good] ?? 1;
  if (good === 'tea') w *= s.weather.tea;
  if (good === 'candles' && s.time.season === 'winter') w *= 1.6;
  if (good === 'apples' && s.stock.apples <= 0) w = 0;
  return w;
}

// the shops that sell a good, and what each sells
export function goodsSoldBy(lot) {
  const def = BUILDINGS[lot.b.type];
  const lv = def.levels[lot.b.level - 1];
  const goods = [...(def.sells ?? [])];
  if (lv.sellsAlso) goods.push(lv.sellsAlso);
  return goods;
}

export const round1 = (x) => Math.round(x * 10) / 10;
