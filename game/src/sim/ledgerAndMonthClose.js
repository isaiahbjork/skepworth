// The ledger: every sale, wage and deed is booked by day and by month. At the end of each month it
// closes the books into a profit page, and lists the month's avoidable losses with what would have
// avoided each one and what it cost.

import { MONTHS, GOODS } from '../data/twelveBloomMonths.js';
import { BUILDINGS } from '../data/eighteenBuildingsThreeLevels.js';
import { blankDay, blankMonth, blankToday } from './createVillage.js';

let fxSeq = 1;

export function bookSale(s, lot, good, qty, coins, visitor) {
  s.money += coins;
  const d = s.ledger.today;
  d.income += coins;
  d.net = d.income - d.costs;
  d.byLot[lot.id] = (d.byLot[lot.id] ?? 0) + coins;
  d.byGood[good] = (d.byGood[good] ?? 0) + coins;
  s.month.income += coins;
  s.month.byGood[good] = (s.month.byGood[good] ?? 0) + coins;
  s.month.byLot[lot.id] = (s.month.byLot[lot.id] ?? 0) + coins;
  s.today.sold[good] = (s.today.sold[good] ?? 0) + qty;
  s.totals.sold[good] = (s.totals.sold[good] ?? 0) + qty;
  s.today.served += 1;
  s.totals.served += 1;
  s.today.income += coins;
  lot.b.servedToday = (lot.b.servedToday ?? 0) + 1;
  lot.b.earnedToday = (lot.b.earnedToday ?? 0) + coins;
  pushFx(s, { kind: 'coin', lot: lot.id, x: lot.x, z: lot.z, text: `+${Math.round(coins)}`, tone: 'good', visitor: visitor?.id });
}

export function bookCost(s, kind, coins, label) {
  s.money -= coins;
  s.ledger.today.costs += coins;
  s.ledger.today[kind] = (s.ledger.today[kind] ?? 0) + coins;
  s.ledger.today.net = s.ledger.today.income - s.ledger.today.costs;
  s.month[kind] = (s.month[kind] ?? 0) + coins;
  s.today.costs += coins;
  if (label) s.log.push(`${label}: -${Math.round(coins)}`);
}

export function pushFx(s, fx) {
  s.fx.push({ id: fxSeq++, t0: s.clock ?? 0, ...fx });
  if (s.fx.length > 60) s.fx.splice(0, s.fx.length - 60);
}

// a loss you could have avoided: merged by kind within the month
export function recordLoss(s, kind, text, fix, cost) {
  const have = s.month.losses.find((l) => l.kind === kind);
  if (have) {
    have.cost += cost;
    have.times += 1;
    if (kind === 'starved' || kind === 'swarm') have.text = `${have.times} ${kind === 'starved' ? 'colonies starved' : 'hives swarmed'}`;
    else if (kind === 'wasps') have.text = 'Wasps robbed unguarded hives';
    else have.text = text;
  } else {
    s.month.losses.push({ kind, text, fix, cost, times: 1 });
  }
}

export function closeDay(s) {
  const d = s.ledger.today;
  d.net = d.income - d.costs;
  s.ledger.days.push({ abs: s.time.abs, income: Math.round(d.income), costs: Math.round(d.costs), net: Math.round(d.net) });
  if (s.ledger.days.length > 60) s.ledger.days.shift();
  s.lastDay = { ...s.today, net: d.net, income: d.income, costs: d.costs };
  s.ledger.today = blankDay();
  s.today = blankToday();
  for (const l of s.lots) {
    if (!l.b) continue;
    l.b.servedToday = 0;
    l.b.earnedToday = 0;
    l.b.tooDear = 0;
    l.b.soldOutAt = null;
  }
}

export function closeMonth(s) {
  const m = s.month;
  const name = MONTHS[s.time.month].name;
  const lines = [];
  for (const [good, amt] of Object.entries(m.byGood)) lines.push({ kind: 'income', by: 'good', label: GOODS[good].name, amount: Math.round(amt) });
  const byLot = Object.entries(m.byLot).sort((a, b) => b[1] - a[1]).slice(0, 6);
  for (const [id, amt] of byLot) {
    const lot = s.lots.find((l) => l.id === id);
    lines.push({ kind: 'income', by: 'building', label: lot?.b?.name ?? id, amount: Math.round(amt) });
  }
  const costRows = [['wages', 'Wages'], ['upkeep', 'Upkeep'], ['building', 'Building & upgrades'], ['deeds', 'Land deeds'], ['sugar', 'Winter sugar']];
  let costs = 0;
  for (const [k, label] of costRows) {
    const v = Math.round(m[k] ?? 0);
    costs += v;
    if (v) lines.push({ kind: 'cost', by: 'cost', label, amount: -v });
  }
  const avoidable = m.losses.map((l) => ({ text: l.text, fix: l.fix, cost: Math.round(l.cost) }));
  if (m.lostToPrice > 30) avoidable.push({ text: `${m.turnedPrice} visitors walked away: "Too dear!"`, fix: 'prices nearer the fair price', cost: Math.round(m.lostToPrice) });
  if (m.lostToSoldOut > 30) avoidable.push({ text: `${m.turnedSoldOut} visitors found a sold-out shelf`, fix: s.time.season === 'winter' ? 'jars kept back in autumn for winter prices' : 'more stock before the rush', cost: Math.round(m.lostToSoldOut) });
  if ((m.lostToQueue ?? 0) > 30) avoidable.push({ text: `${m.turnedQueue} left a queue too long`, fix: 'a second seller at the busiest shop', cost: Math.round(m.lostToQueue) });
  if ((m.crushLoss ?? 0) > 30) avoidable.push({ text: `${Math.round(m.crushedKg)} kg of comb crushed, not spun`, fix: 'a Honey House', cost: Math.round(m.crushLoss) });
  avoidable.sort((a, b) => b.cost - a.cost);
  const income = Math.round(m.income);
  const rec = {
    year: s.time.year, month: s.time.month, monthName: name, season: s.time.season,
    income, costs, net: income - costs, lines, avoidable,
    avoidableTotal: avoidable.reduce((a, x) => a + x.cost, 0),
    stars: Math.round(s.stars * 10) / 10, worth: Math.round(s.worth),
  };
  s.ledger.months.push(rec);
  if (m.turnedPrice === 0 && income > 0) s.totals.fairMonths += 1;
  if (name === 'Deepwinter') {
    if (!m.starvedThisWinter && !s.winterStarved) s.totals.wintersAllAlive += 1;
    if (!(s.winterSugar > 0)) s.totals.sugarFreeWinters += 1;
    s.winterStarved = false;
    s.winterSugar = 0;
  } else if (s.time.season === 'winter') {
    s.winterStarved = s.winterStarved || m.starvedThisWinter;
    s.winterSugar = (s.winterSugar ?? 0) + (m.sugarFed ?? 0);
  }
  s.month = blankMonth();
  return rec;
}

// how far the village has come, for the progress line under the build bar
export function computeProgress(s) {
  const built = s.lots.filter((l) => l.b);
  const flowers = new Set(built.filter((l) => l.b.group === 'forage').map((l) => l.b.type));
  s.progress = {
    lots: built.length, lotsTotal: s.lots.length,
    levels: built.reduce((a, l) => a + l.b.level, 0), levelsMax: built.length * 3,
    kinds: new Set(built.map((l) => l.b.type)).size, kindsTotal: 18,
    staff: s.staff.length, honeys: flowers.size, honeysTotal: 6,
    events: (s.eventsSeen ?? []).length, eventsTotal: 12,
    medals: s.medals.filter((m) => m.got).length, medalsTotal: s.medals.length,
    hives: built.filter((l) => l.b.group === 'hive' && l.b.alive).length,
    served: s.totals.served, jarsSold: Math.round(s.totals.sold.jars),
  };
  return s.progress;
}

// village worth: coin, plus what the buildings and stock would fetch
export function computeWorth(s) {
  let w = s.money;
  for (const l of s.lots) {
    if (l.owned) w += l.price * 0.8;
    if (l.b) w += (BUILDINGS[l.b.type].cost + l.b.spent) * 0.7;
  }
  w += s.stock.jars * s.fair.jars * 0.6 + s.stock.candles * s.fair.candles * 0.6 + s.stock.mead * s.fair.mead * 0.6 + s.stock.meadAging * s.fair.mead * 0.4;
  s.worth = Math.round(w);
  return s.worth;
}
