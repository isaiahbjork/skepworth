// Staff: every works, shop and warden post needs hands. One worker runs it at their skill;
// a second adds 80% of theirs. Keepers are shared across the hill (four hives each).

import { ROLES, STAFF_NAMES, SKILL_RATE } from '../data/sixStaffRoles.js';
import { BUILDINGS } from '../data/eighteenBuildingsThreeLevels.js';

export function workFactor(s, lot) {
  const crew = s.staff.filter((p) => p.lot === lot.id).sort((a, b) => b.skill - a.skill);
  return crew.reduce((a, p, i) => a + SKILL_RATE[p.skill] * (i === 0 ? 1 : 0.8), 0);
}

export function crewOf(s, lot) {
  return s.staff.filter((p) => p.lot === lot.id);
}

export function hire(s, role, lotId = null) {
  const r = ROLES[role];
  if (!r) return null;
  const used = new Set(s.staff.map((p) => p.name));
  const name = STAFF_NAMES.find((n) => !used.has(n)) || `Hand ${s.nextId}`;
  const skill = s.rng() < 0.2 ? 2 : 1;
  const p = { id: `p${s.nextId++}`, name, role, skill, wage: Math.round(r.wage * (skill === 2 ? 1.2 : 1)), lot: lotId, hiredOn: s.time.abs };
  s.staff.push(p);
  return p;
}

// training costs six days' wages and raises skill (and wage) by one
export function trainCost(p) {
  return p.wage * 6;
}

export function train(s, id) {
  const p = s.staff.find((x) => x.id === id);
  if (!p || p.skill >= 3) return false;
  const cost = trainCost(p);
  if (s.money < cost) return false;
  s.money -= cost;
  s.month.building += cost;
  p.skill += 1;
  p.wage = Math.round(p.wage * 1.2);
  return true;
}

export function dismissCrew(s, lotId) {
  s.staff = s.staff.filter((p) => p.lot !== lotId);
}

// wages and upkeep are paid by the hour, so the day's ledger moves as the day goes
export function payWagesAndUpkeep(s, share = 1) {
  // the winter rota: from Frost to Deepwinter hands work half days and the works stand cold
  const rota = s.time.season === 'winter' ? 0.5 : 1;
  const wages = s.staff.reduce((a, p) => a + p.wage, 0) * rota * share;
  let upkeep = 0;
  for (const l of s.lots) if (l.b) upkeep += BUILDINGS[l.b.type].upkeep * l.b.level;
  upkeep = upkeep * rota * share;
  s.money -= wages + upkeep;
  s.ledger.today.wages = (s.ledger.today.wages ?? 0) + wages;
  s.ledger.today.upkeep = (s.ledger.today.upkeep ?? 0) + upkeep;
  s.ledger.today.costs += wages + upkeep;
  s.ledger.today.net = s.ledger.today.income - s.ledger.today.costs;
  s.today.costs += wages + upkeep;
  s.month.wages += wages;
  s.month.upkeep += upkeep;
  return wages + upkeep;
}
