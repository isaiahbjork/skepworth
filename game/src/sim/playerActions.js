// Everything the player can do: buy a deed, build, upgrade, demolish, set a price, set how much
// honey each hive keeps for winter, hire and train staff, buy winter sugar.

import { BUILDINGS, GROUPS } from '../data/eighteenBuildingsThreeLevels.js';
import { BASE_PRICE } from '../data/twelveBloomMonths.js';
import { hire, train as trainStaff, dismissCrew, crewOf } from './staffAndWages.js';
import { winterNeed } from './hivesMakeAndEatHoney.js';
import { bookCost, pushFx } from './ledgerAndMonthClose.js';

export const SUGAR_PRICE = 3;

export const lotOf = (s, id) => s.lots.find((l) => l.id === id);

export function costToBuild(s, type) {
  return Math.round(BUILDINGS[type].cost * (s.charter.mods.cost?.[type] ?? 1));
}

export function canBuildOn(lot, type) {
  const zone = GROUPS[BUILDINGS[type].group].zone;
  return lot.owned && !lot.b && (zone === 'any' || zone === lot.zone);
}

export function buyLot(s, id) {
  const lot = lotOf(s, id);
  if (!lot || lot.owned || s.money < lot.price) return false;
  bookCost(s, 'deeds', lot.price, `Deed ${lot.id}`);
  lot.owned = true;
  pushFx(s, { kind: 'float', lot: lot.id, x: lot.x, z: lot.z, text: `DEED -${lot.price}`, tone: 'info' });
  return true;
}

export function build(s, type, id) {
  const lot = lotOf(s, id);
  const def = BUILDINGS[type];
  const cost = costToBuild(s, type);
  if (!lot || !def || !canBuildOn(lot, type) || s.money < cost) return false;
  bookCost(s, 'building', cost, `Built ${def.name}`);
  lot.b = {
    type, group: def.group, level: 1, name: def.name, built: s.time.abs, spent: 0, alive: true,
    queue: [], servedToday: 0, earnedToday: 0, tags: [],
  };
  if (def.group === 'hive') {
    Object.assign(lot.b, { stores: 4, bees: 0.75, leave: 0, need: 0, swarmRisk: 0, bloomFactor: 0 });
    lot.b.leave = Math.ceil(Math.max(6, winterNeed(s, lot) + 2));
  }
  if (def.role && def.role !== 'keeper') hire(s, def.role, lot.id);
  if (def.role === 'keeper') hire(s, 'keeper', lot.id);
  if (def.group === 'hive' && needsKeeper(s)) hire(s, 'keeper', null);
  numberSameKind(s);
  pushFx(s, { kind: 'float', lot: lot.id, x: lot.x, z: lot.z, text: `-${cost}`, tone: 'info' });
  return true;
}

// one keeper per four hives is hired for you; more are up to you
function needsKeeper(s) {
  const hives = s.lots.filter((l) => l.b && l.b.group === 'hive').length;
  const keepers = s.staff.filter((p) => p.role === 'keeper').length;
  return hives > keepers * 4 && keepers < 1;
}

export function upgrade(s, id) {
  const lot = lotOf(s, id);
  if (!lot || !lot.b || lot.b.level >= 3) return false;
  const next = BUILDINGS[lot.b.type].levels[lot.b.level];
  if (s.money < next.cost) return false;
  bookCost(s, 'building', next.cost, `Upgraded ${lot.b.name}`);
  lot.b.level += 1;
  lot.b.spent += next.cost;
  numberSameKind(s);
  pushFx(s, { kind: 'float', lot: lot.id, x: lot.x, z: lot.z, text: next.name.toUpperCase(), tone: 'good' });
  return true;
}

export function demolish(s, id) {
  const lot = lotOf(s, id);
  if (!lot || !lot.b) return false;
  const refund = Math.round((BUILDINGS[lot.b.type].cost + lot.b.spent) * 0.25);
  s.money += refund;
  dismissCrew(s, id);
  for (const v of s.visitors) if (v.target === id) v.target = null;
  lot.b = null;
  if (s.selected === id) s.selected = id;
  numberSameKind(s);
  return true;
}

// names: "Box Hive 3", "Honey Stall 2" so tags and the ledger can tell them apart
function numberSameKind(s) {
  const seen = {};
  for (const l of s.lots) {
    if (!l.b) continue;
    const t = l.b.type;
    seen[t] = (seen[t] ?? 0) + 1;
    const lv = BUILDINGS[t].levels[l.b.level - 1];
    l.b.name = `${BUILDINGS[t].name}${seen[t] > 1 || countOf(s, t) > 1 ? ' ' + seen[t] : ''}`;
    l.b.levelName = lv.name;
  }
}

const countOf = (s, t) => s.lots.filter((l) => l.b && l.b.type === t).length;

export function setPrice(s, good, delta) {
  if (!(good in s.prices)) return false;
  const base = BASE_PRICE[good];
  s.prices[good] = Math.max(base * 0.4, Math.min(base * 3, Math.round((s.prices[good] + delta) * 10) / 10));
  return true;
}

export function setLeave(s, id, kg) {
  const lot = lotOf(s, id);
  if (!lot || !lot.b || lot.b.group !== 'hive') return false;
  lot.b.leave = Math.max(0, Math.min(80, Math.round(kg)));
  return true;
}

export function hireAt(s, role, id) {
  const p = hire(s, role, id ?? null);
  return !!p;
}

export function train(s, staffId) {
  return trainStaff(s, staffId);
}

export function buySugar(s, kg) {
  const cost = kg * SUGAR_PRICE;
  if (s.money < cost) return false;
  bookCost(s, 'sugar', cost, `Sugar ${kg} kg`);
  s.stock.sugar += kg;
  return true;
}

// a new village inherits a clover patch, a straw skep among it and a honey stall by the gate
export function inheritStartingVillage(s) {
  for (const [id, type] of [['M1', 'clover'], ['M8', 'skep'], ['S1', 'stall']]) {
    s.money += costToBuild(s, type);
    build(s, type, id);
    s.month.building -= costToBuild(s, type);
    s.ledger.today.costs -= costToBuild(s, type);
    s.today.costs -= costToBuild(s, type);
  }
  s.ledger.today.net = 0;
  s.fx = [];
}

export function staffAt(s, id) {
  const lot = lotOf(s, id);
  return lot ? crewOf(s, lot) : [];
}
