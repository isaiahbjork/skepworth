// The village steward: an autopilot that plays Skepworth the way a sensible keeper would (build the
// next thing on the plan when it can afford it, keep prices a touch over fair, leave each hive its
// winter, hire keepers and sellers as the hill grows). The demo mode and the staged screenshots
// run it; a "greedy" steward over-harvests in the first autumn to show what that costs.

import { BUILDINGS } from '../data/eighteenBuildingsThreeLevels.js';
import { BASE_PRICE } from '../data/twelveBloomMonths.js';
import { build, buyLot, upgrade, setLeave, buySugar, hireAt, costToBuild, lotOf } from './playerActions.js';
import { hiveLots } from './hivesMakeAndEatHoney.js';
import { step } from './tickTheVillage.js';

// the one hive a greedy first autumn strips bare
const GREEDY_HIVES = ['M10'];

export const PLAN = [
  ['M2', 'boxhive'], ['M1', 'clover'], ['S1', 'stall'], ['M3', 'lavender'], ['M8', 'skep'], ['S9', 'honeyhouse'],
  ['S2', 'bakehouse'], ['M9', 'orchard'], ['M10', 'boxhive'], ['M4', 'tallhive'], ['M5', 'sunflower'], ['S3', 'tearoom'],
  ['S5', 'chandlery'], ['M11', 'wasptrap'], ['M12', 'wildflower'], ['S8', 'coachstop'], ['S10', 'meadery'], ['M6', 'boxhive'],
  ['M7', 'heather'], ['S4', 'markethall'], ['M13', 'skep'], ['M14', 'lavender'], ['S6', 'stall'], ['M15', 'heather'],
  ['M16', 'tallhive'], ['S12', 'tearoom'], ['M17', 'wildflower'], ['S11', 'wasptrap'], ['M18', 'boxhive'], ['M19', 'sunflower'],
  ['S7', 'stall'], ['S13', 'honeyhouse'], ['M20', 'clover'],
];

export function stewardDawn(s, opts = {}) {
  const reserve = opts.reserve ?? 250;
  // prices: a touch over fair keeps most visitors and the stars
  // prices: start a touch over fair; climb while shelves empty, ease off when visitors say "Too dear!"
  s.markup = s.markup ?? { ...Object.fromEntries(Object.keys(BASE_PRICE).map((g) => [g, opts.markup ?? 1.04])) };
  const y = s.lastDay;
  for (const g of Object.keys(BASE_PRICE)) {
    if (y && y.tooDearBy) {
      const out = y.soldOutBy[g] ?? 0;
      const dear = y.tooDearBy[g] ?? 0;
      const sold = y.sold?.[g] ?? 0;
      if (out > dear + 3 && out > sold * 0.15) s.markup[g] = Math.min(1.22, s.markup[g] + 0.04);
      else if (dear > Math.max(4, sold * 0.12)) s.markup[g] = Math.max(0.95, s.markup[g] - 0.05);
    }
    const hoard = opts.hoard !== false && ['Bramble', 'Ivy'].includes(s.time.monthName) && g !== 'tea' ? 1.28 : 1;
    s.prices[g] = Math.round(s.fair[g] * Math.max(s.markup[g], hoard) * 10) / 10;
  }
  // build down the plan
  for (let tries = 0; tries < 3; tries++) {
    const next = PLAN.find(([id]) => !lotOf(s, id).b);
    if (!next) break;
    const [id, type] = next;
    if (opts.stopAt && PLAN.indexOf(next) >= opts.stopAt) break;
    const lot = lotOf(s, id);
    const cost = costToBuild(s, type) + (lot.owned ? 0 : lot.price);
    if (s.money < cost + reserve) break;
    if (!lot.owned) buyLot(s, id);
    build(s, type, id);
  }
  // upgrades once the plan's first half stands
  if (PLAN.slice(0, 14).every(([id]) => lotOf(s, id).b)) {
    const cands = s.lots.filter((l) => l.b && l.b.level < 3).map((l) => ({ l, c: BUILDINGS[l.b.type].levels[l.b.level].cost }))
      .sort((a, b) => a.c - b.c);
    for (const { l, c } of cands.slice(0, 2)) if (s.money > c + reserve * 3) upgrade(s, l.id);
  }
  // keepers and second sellers
  const hives = hiveLots(s).length;
  const keepers = s.staff.filter((p) => p.role === 'keeper').length;
  if (hives > keepers * 4 && s.money > 400) hireAt(s, 'keeper', null);
  for (const l of s.lots) {
    if (!l.b || l.b.group !== 'shop') continue;
    const crew = s.staff.filter((p) => p.lot === l.id).length;
    if ((l.b.peakQueue ?? 0) > 5 && crew < 2 && s.money > 600) hireAt(s, 'seller', l.id);
    l.b.peakQueue = 0;
  }
  // winter: leave each hive its need, or (greedy, first year) take almost everything
  const greedyList = opts.greedy?.[s.time.year] ?? (opts.greedyYear === s.time.year ? GREEDY_HIVES : []);
  const greedy = greedyList.length > 0;
  for (const h of hiveLots(s)) {
    if (!h.b.alive) continue;
    const want = greedyList.includes(h.id) ? h.b.need * 0.3 : h.b.need + 3;
    setLeave(s, h.id, Math.ceil(want));
  }
  if (s.time.season === 'winter') {
    const short = hiveLots(s).reduce((a, h) => a + (h.b.alive && !greedyList.includes(h.id) ? h.b.short ?? 0 : 0), 0);
    if (short > s.stock.sugar) buySugar(s, Math.ceil(short - s.stock.sugar) + 2);
  }
  // rebuild a starved hive in spring
  if (s.time.season === 'spring') {
    for (const h of hiveLots(s)) if (!h.b.alive && s.money > costToBuild(s, h.b.type) + 150) { const t = h.b.type; h.b = null; build(s, t, h.id); }
  }
}

// run the steward for `days` days (headless), calling it at each dawn; profit pages are skipped
export function runSteward(s, days, opts = {}) {
  const target = s.time.abs + days;
  stewardDawn(s, opts);
  let lastAbs = s.time.abs;
  let guard = 0;
  while (s.time.abs < target && s.mode !== 'ended' && guard++ < 100000) {
    if (s.mode === 'profit') s.mode = 'play';
    for (const l of s.lots) if (l.b?.queue) l.b.peakQueue = Math.max(l.b.peakQueue ?? 0, l.b.queue.length);
    step(s, 0.25);
    if (s.time.abs !== lastAbs) { lastAbs = s.time.abs; stewardDawn(s, opts); }
  }
  if (s.mode === 'profit') s.mode = 'play';
  return s;
}

// run to a given hour of the current day
export function runToHour(s, hour, opts = {}) {
  let guard = 0;
  while (s.time.hour < hour && guard++ < 2000) {
    if (s.mode === 'profit') s.mode = 'play';
    step(s, Math.min(0.1, hour - s.time.hour));
  }
  return s;
}
