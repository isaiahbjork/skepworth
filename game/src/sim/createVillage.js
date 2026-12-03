// A new village: the charter you pick sets starting coin, what is cheap, and the royal-warrant goal.

import { LOTS, STARTING_LOTS } from '../data/thirtyFiveHoneycombLots.js';
import { BUILD_ORDER } from '../data/eighteenBuildingsThreeLevels.js';
import { MEDALS } from '../data/thirtyKeeperMedals.js';
import { BASE_PRICE } from '../data/twelveBloomMonths.js';
import { makeRng } from './seededRandom.js';
import { syncCalendar, lightAt, DAY_START } from './clockAndCalendar.js';
import { startWeather } from './weatherAndForecast.js';
import { planMonthEvents } from './eventsThatShiftDemand.js';
import { refreshFairPrices } from './demandAndFairPrice.js';

export const CHARTERS = [
  { id: 'lavendervale', name: 'Lavender Vale', money: 2600, desc: 'A warm valley on the coach road. Easy summers, hungry winters.',
    perks: ['2,600 coin to start', 'Lavender Rows cost 25% less', 'Deepwinter is long'], mods: { cost: { lavender: 0.75 }, visitors: 1.0, eat: 1.1 } },
  { id: 'heathermoor', name: 'Heather Moor', money: 2000, desc: 'A windy upland where the heather flow is the richest in the shire.',
    perks: ['Heather gives +40%', 'Visitors -15%', 'Meadow deeds half price'], mods: { bloom: { heather: 1.4 }, visitors: 0.85, deeds: { meadow: 0.5 } } },
  { id: 'orchardgate', name: 'Orchard Gate', money: 2200, desc: 'Old orchards by the market cross: many visitors, little forage.',
    perks: ['Visitors +25%', 'Blossom Orchards cost 30% less', 'Meadow deeds +50%'], mods: { cost: { orchard: 0.7 }, visitors: 1.25, deeds: { meadow: 1.5 } } },
];

export const GOAL = { worth: 60000, stars: 4, byAbs: 144 };

export function createVillage(charterId = 'lavendervale', seed = 1) {
  const charter = CHARTERS.find((c) => c.id === charterId) || CHARTERS[0];
  const s = {
    seed, rng: makeRng(seed), charter, charters: CHARTERS,
    mode: 'play',
    time: { abs: 1, hour: DAY_START, speed: 1, light: lightAt(DAY_START) },
    money: charter.money, worth: charter.money, stars: 2.5,
    goal: { label: 'ROYAL WARRANT: worth 60,000 & 4 stars by Deepwinter, Year 3', target: GOAL.worth, progress: 0 },
    stock: { jars: 30, wax: 4, candles: 0, mead: 0, cakes: 0, apples: 0, sugar: 0, meadAging: 0 },
    casks: [],
    prices: { ...BASE_PRICE }, fair: { ...BASE_PRICE },
    weather: null, tomorrow: null, event: null, monthEvents: [],
    lots: LOTS.map((l) => ({ ...l, owned: STARTING_LOTS.includes(l.id), b: null })),
    links: [], visitors: [], staff: [], fx: [],
    ledger: { today: blankDay(), days: [], months: [] },
    month: blankMonth(),
    warnings: [], rule: { headline: '', formula: '' },
    selected: null, hover: null, buildType: null,
    today: blankToday(), totals: blankTotals(),
    medals: MEDALS.map((m) => ({ id: m.id, name: m.name, desc: m.desc, got: false })),
    counts: { buildings: BUILD_ORDER.length, upgrades: BUILD_ORDER.length * 2, goods: 6, honeys: 6, lots: 35, visitorKinds: 8, roles: 6, weathers: 10, months: 12, events: 12, medals: MEDALS.length, years: 3 },
    nextId: 1, log: [],
  };
  // deeds that the charter makes cheaper or dearer
  for (const lot of s.lots) lot.price = Math.round(lot.price * (charter.mods.deeds?.[lot.zone] ?? 1));
  syncCalendar(s);
  startWeather(s);
  planMonthEvents(s);
  refreshFairPrices(s);
  return s;
}

export function blankDay() {
  return { income: 0, costs: 0, net: 0, byLot: {}, byGood: {}, wages: 0, upkeep: 0, building: 0 };
}

export function blankToday() {
  return { sold: { jars: 0, candles: 0, mead: 0, cakes: 0, tea: 0, apples: 0 }, served: 0, turnedAway: { price: 0, queue: 0, soldOut: 0 }, tooDearBy: {}, soldOutBy: {}, income: 0, costs: 0, honeyKg: 0 };
}

export function blankMonth() {
  return { income: 0, costs: 0, byGood: {}, byLot: {}, wages: 0, upkeep: 0, building: 0, sugar: 0, deeds: 0, losses: [], turnedPrice: 0, turnedSoldOut: 0, lostToPrice: 0, lostToSoldOut: 0 };
}

function blankTotals() {
  return { sold: { jars: 0, candles: 0, mead: 0, cakes: 0, tea: 0, apples: 0 }, wintersAllAlive: 0, raidsRepelled: 0, fairMonths: 0, sugarFreeWinters: 0, ordersFilled: 0, tasterStars: 0, starved: 0, served: 0 };
}
