// Staged moments for the screenshots (?shot=...). Each one plays a real village forward with the
// steward autopilot from a fixed seed, then stops at a chosen month and hour. Nothing is faked:
// the state on screen is the state the sim reached.

import { createVillage } from './sim/createVillage.js';
import { startVillage, hourly } from './sim/tickTheVillage.js';
import { runSteward, runToHour } from './sim/autoKeeper.js';
import { computeBloom } from './sim/bloomFeedsTheHive.js';

// day number of a given year / month (0-11) / day of month
const dayOf = (year, month, day = 1) => (year - 1) * 48 + month * 4 + day;

// the steward over-harvests one hive in year 1 (it starves that winter) and one tall hive in year 2
const GREEDY = { 1: ['M10'], 2: ['M4'] };

const GREEDY3 = { 1: ['M10'], 3: ['M4'] };

const SCENES = {
  // the cover: Lavender month of the second year, the street busy at mid-afternoon
  play: { charter: 'lavendervale', to: dayOf(2, 4, 4), hour: 14.5, select: 'S4', view: 'overview', screen: 'play', greedy: GREEDY },
  // the title screen over the same village at golden hour
  title: { charter: 'lavendervale', to: dayOf(2, 4, 3), hour: 17.6, view: 'title', screen: 'title', mode: 'title', greedy: GREEDY },
  // the profit page at the close of the big Lavender month
  profit: { charter: 'lavendervale', to: dayOf(2, 5, 1), hour: 6.2, view: 'overview', screen: 'profit', mode: 'profit', greedy: GREEDY },
  // customers and staff inside the market hall
  floor: { charter: 'lavendervale', to: dayOf(2, 4, 4), hour: 13.2, select: 'S4', view: 'floor', screen: 'floor', mode: 'floor', greedy: GREEDY },
  // the first autumn: the leave-for-winter decision, with hives at risk
  autumn: { charter: 'lavendervale', to: dayOf(1, 7, 2), hour: 12.5, select: 'M4', view: 'overview', screen: 'play', greedy: GREEDY },
  // midwinter: the hungry month
  winter: { charter: 'lavendervale', to: dayOf(1, 11, 2), hour: 11.5, select: 'M4', view: 'overview', screen: 'play', greedy: GREEDY },
  // the same village a year later (third-year cover candidate): Lavender month, wedding season
  play3: { charter: 'lavendervale', to: dayOf(3, 4, 1), hour: 14.5, select: 'S4', view: 'overview', screen: 'play', greedy: GREEDY3 },
  floor3: { charter: 'lavendervale', to: dayOf(3, 4, 1), hour: 13.2, select: 'S4', view: 'floor', screen: 'floor', mode: 'floor', greedy: GREEDY3 },
  title3: { charter: 'lavendervale', to: dayOf(3, 4, 2), hour: 17.6, view: 'title', screen: 'title', mode: 'title', greedy: GREEDY3 },
  profit3: { charter: 'lavendervale', to: dayOf(3, 5, 1), hour: 6.2, view: 'overview', screen: 'profit', mode: 'profit', greedy: GREEDY3 },
  // almanac over the village
  almanac: { charter: 'lavendervale', to: dayOf(2, 4, 2), hour: 12, view: 'overview', screen: 'almanac', mode: 'almanac', greedy: GREEDY },
};

export function stageShot(name, seed, params) {
  const sc = { ...(SCENES[name] ?? SCENES.play) };
  if (params?.get('to')) sc.to = Number(params.get('to'));
  if (params?.get('hour')) sc.hour = Number(params.get('hour'));
  if (params?.get('select')) sc.select = params.get('select');
  const s = startVillage(createVillage(sc.charter, seed));
  runSteward(s, sc.to - s.time.abs, { greedy: sc.greedy });
  runToHour(s, sc.hour);
  computeBloom(s);
  hourly(s);
  s.selected = sc.select ?? null;
  s.mode = sc.mode ?? 'play';
  s.time.speed = 1;
  s.shotView = sc.view;
  s.shotLot = sc.select ?? null;
  s.shotScreen = sc.screen;
  window.__shotReady = false;
  setTimeout(() => { window.__shotReady = true; }, 1800);
  return s;
}
