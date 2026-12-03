// The hive's year. Each dawn a hive turns yesterday's bloom into honey, eats its keep, and the
// honey house takes everything above the "leave" line into the village stock. In winter there is
// no bloom: the colony lives on what you left it, then on sugar, then it starves.

import { BUILDINGS, FLIGHT_RANGE } from '../data/eighteenBuildingsThreeLevels.js';
import { EAT_SHARE, winterDaysAhead, MONTHS } from '../data/twelveBloomMonths.js';
import { ROLES } from '../data/sixStaffRoles.js';
import { flightToday } from './weatherAndForecast.js';
import { dist } from './hillAndHighStreetLayout.js';
import { recordLoss } from './ledgerAndMonthClose.js';

export const KG_PER_JAR = 0.5;

const statsOf = (lot) => BUILDINGS[lot.b.type].levels[lot.b.level - 1];

export const hiveLots = (s) => s.lots.filter((l) => l.b && l.b.group === 'hive');

// keepers tend four hives each; the rest go untended
export function tendedHives(s) {
  const keepers = s.staff.filter((p) => p.role === 'keeper');
  const cap = keepers.reduce((a, p) => a + ROLES.keeper.tends * (p.skill === 3 ? 1.25 : 1), 0);
  const hives = hiveLots(s).filter((l) => l.b.alive);
  hives.forEach((h, i) => { h.b.tended = i < Math.floor(cap); });
  return { cap: Math.floor(cap), count: hives.length };
}

export function winterNeed(s, lot) {
  return statsOf(lot).eat * (s.charter.mods.eat ?? 1) * winterDaysAhead(s.time.abs);
}

export function hivesAtDawn(s) {
  tendedHives(s);
  const fly = flightToday(s);
  const season = s.time.season;
  const raid = s.event?.fx?.wasps ?? 0;
  const posts = s.lots.filter((l) => l.b && l.b.type === 'wasptrap' && s.staff.some((p) => p.lot === l.id));
  let madeKg = 0;
  for (const lot of hiveLots(s)) {
    const b = lot.b;
    if (!b.alive) continue;
    const st = statsOf(lot);
    const tendFactor = b.tended ? 1 : 0.6;
    const made = season === 'winter' ? 0 : st.make * (b.bloomFactor ?? 0) * fly * tendFactor * (0.5 + 0.5 * b.bees);
    const eat = st.eat * (s.charter.mods.eat ?? 1) * EAT_SHARE[season];
    b.madeToday = made;
    b.stores += made - eat;
    madeKg += made;

    // wasps: a guarded hive (warden post within reach) loses nothing
    if (raid) {
      const guarded = posts.some((p) => dist(p, lot) <= statsOf(p).guard);
      b.guarded = guarded;
      if (!guarded) {
        const lost = Math.min(b.stores, raid * (0.6 + 0.4 * st.load));
        b.stores -= lost;
        b.bees = Math.max(0.15, b.bees - 0.05);
        if (lost > 0) recordLoss(s, 'wasps', `Wasps robbed ${b.name} of ${lost.toFixed(1)} kg`, 'a Wasp Warden Post within reach', lost / KG_PER_JAR * s.fair.jars);
      }
    }

    // the colony grows on good forage, shrinks in winter
    const health = wildHealth(s, lot);
    if (season === 'spring' || season === 'summer') b.bees = Math.min(1, b.bees + 0.035 * (b.bloomFactor ?? 0) + health);
    else if (season === 'winter') b.bees = Math.max(0.3, b.bees - 0.012);

    // swarming: a strong, untended hive in swarm season may leave
    b.swarmRisk = b.tended ? Math.max(0, (b.bees - 0.85) * 0.6) : Math.max(0, (b.bees - 0.6) * 1.6);
    const swarmMult = s.event?.fx?.swarm ?? (MONTHS[s.time.month].name === 'Clover' ? 1 : 0.15);
    if (s.rng() < b.swarmRisk * 0.12 * swarmMult) {
      const lostKg = b.stores * 0.3;
      b.stores -= lostKg;
      b.bees *= 0.5;
      recordLoss(s, 'swarm', `${b.name} swarmed: half the bees left`, 'a keeper to tend it before Clover month', st.make * 18 / KG_PER_JAR * s.fair.jars * 0.5);
    }

    // out of winter a hungry colony only weakens; in winter it eats stores, then sugar, then starves
    if (b.stores < 0 && season !== 'winter') {
      b.stores = 0;
      b.bees = Math.max(0.2, b.bees - 0.04);
    }
    if (b.stores < 0) {
      const need = -b.stores;
      const fed = Math.min(need, s.stock.sugar);
      s.stock.sugar -= fed;
      s.month.sugarFed = (s.month.sugarFed ?? 0) + fed;
      b.stores += fed;
      if (b.stores < -0.01) {
        b.alive = false;
        b.bees = 0;
        b.stores = 0;
        s.totals.starved += 1;
        s.month.starvedThisWinter = true;
        recordLoss(s, 'starved', `${b.name} starved in ${MONTHS[s.time.month].name}`, `leaving ${Math.ceil(b.need)} kg for winter`, BUILDINGS[b.type].cost + b.spent * 0.5);
        s.log.push(`${b.name} starved.`);
      }
    }
    b.need = winterNeed(s, lot);
    b.short = Math.max(0, b.need - b.stores);
  }
  s.today.honeyKg = madeKg;
  return madeKg;
}

// wildflower meadows near a hive keep its colony healthy
function wildHealth(s, hive) {
  let h = 0;
  for (const l of s.lots) {
    if (l.b && l.b.type === 'wildflower' && dist(l, hive) <= FLIGHT_RANGE) h += statsOf(l).health ?? 0;
  }
  return Math.min(0.06, h);
}
