// The village's heartbeat. Time moves in small steps: visitors walk and queue continuously, the
// works and warnings update each hour, and each dusk closes the day (wages, stars, medals, ledger).
// Each dawn brings the weather, the month's events, the bloom, the hives' honey and the harvest.

import { computeBloom } from './bloomFeedsTheHive.js';
import { hivesAtDawn } from './hivesMakeAndEatHoney.js';
import { harvestHoney } from './honeyHouseSpinsTheFrames.js';
import { worksHour, worksAtDawn } from './worksTurnHoneyIntoGoods.js';
import { spawnVisitors, moveVisitors, serveQueues } from './visitorsWalkQueueAndBuy.js';
import { refreshFairPrices, visitorsToday, forecastTomorrow } from './demandAndFairPrice.js';
import { closeDay, closeMonth, computeWorth, computeProgress, recordLoss, pushFx } from './ledgerAndMonthClose.js';
import { computeWarnings } from './avoidableLossWarnings.js';
import { computeRule, computeChain } from './ruleBannerFormula.js';
import { payWagesAndUpkeep } from './staffAndWages.js';
import { planMonthEvents, eventsAtDawn, nextEvent } from './eventsThatShiftDemand.js';
import { advanceWeather } from './weatherAndForecast.js';
import { updateStars, checkMedals, updateGoal } from './medalsAndStars.js';
import { refreshTags } from './statusTagsOnLots.js';
import { inheritStartingVillage } from './playerActions.js';
import { rivalAtDawn, rivalAtMonthEnd } from './rivalApiaryUndercuts.js';
import { DAY_START, DAY_END, LAST_DAY, syncCalendar, lightAt, isMonthEnd } from './clockAndCalendar.js';

const SUBSTEP = 0.04;

// advance the village by dt game-hours; returns 'month' when a month has just closed
export function step(s, dt) {
  if (s.mode !== 'play' && s.mode !== 'floor') return null;
  let left = dt;
  while (left > 1e-9) {
    const d = Math.min(SUBSTEP, left);
    left -= d;
    const before = Math.floor(s.time.hour);
    s.time.hour += d;
    s.clock = (s.clock ?? 0) + d;
    spawnVisitors(s, d);
    moveVisitors(s, d);
    serveQueues(s, d);
    if (Math.floor(s.time.hour) !== before) hourly(s);
    if (s.time.hour >= DAY_END) {
      const rec = endOfDay(s);
      if (rec) return 'month';
    }
  }
  s.time.light = lightAt(s.time.hour);
  return null;
}

export function hourly(s) {
  if (s.time.hour > DAY_START + 0.5) payWagesAndUpkeep(s, 1 / (DAY_END - DAY_START));
  worksHour(s);
  refreshTags(s);
  computeWarnings(s);
  computeRule(s);
  computeChain(s);
  computeWorth(s);
  computeProgress(s);
  forecastTomorrow(s, nextEvent(s));
  for (const k in s.stock) if (s.stock[k] < 1e-6) s.stock[k] = 0;
}

function endOfDay(s) {
  payWagesAndUpkeep(s, 1 / (DAY_END - DAY_START));
  updateStars(s);
  computeWorth(s);
  const medals = checkMedals(s);
  for (const m of medals) pushFx(s, { kind: 'medal', text: m.name, tone: 'good' });
  updateGoal(s);
  closeDay(s);
  let rec = null;
  if (isMonthEnd(s)) { rec = closeMonth(s); rivalAtMonthEnd(s); }
  s.visitors = [];
  for (const l of s.lots) if (l.b) l.b.queue = [];
  if (s.time.abs >= LAST_DAY) {
    s.mode = 'ended';
    return rec;
  }
  s.time.abs += 1;
  dawn(s);
  if (rec) s.mode = 'profit';
  return rec;
}

export function dawn(s) {
  s.time.hour = DAY_START;
  syncCalendar(s);
  if (s.time.dayOfMonth === 1) planMonthEvents(s);
  const forced = eventsAtDawn(s);
  advanceWeather(s, forced);
  refreshFairPrices(s);
  rivalAtDawn(s);
  computeBloom(s);
  s.lastHoneyKg = hivesAtDawn(s);
  harvestHoney(s);
  worksAtDawn(s);
  fillOrders(s);
  s.dayVisitors = visitorsToday(s);
  s.spawnAcc = 0;
  s.time.light = lightAt(s.time.hour);
  hourly(s);
}

// the abbey's candle order is filled at once from stock, or missed
function fillOrders(s) {
  const o = s.event?.fx?.order;
  if (!o || s.event.filled) return;
  s.event.filled = true;
  const coins = o.qty * s.fair[o.good] * o.mult;
  if (s.stock[o.good] >= o.qty) {
    s.stock[o.good] -= o.qty;
    s.money += coins;
    s.ledger.today.income += coins;
    s.month.income += coins;
    s.month.byGood[o.good] = (s.month.byGood[o.good] ?? 0) + coins;
    s.totals.ordersFilled += 1;
    s.log.push(`Abbey order filled: +${Math.round(coins)}`);
  } else {
    recordLoss(s, 'order', `Missed the abbey's ${o.qty}-candle order`, 'a Chandlery stocked ahead', coins);
  }
}

// start the first day of a new village (after createVillage)
export function startVillage(s) {
  inheritStartingVillage(s);
  dawn(s);
  return s;
}

export { DAY_START, DAY_END };
