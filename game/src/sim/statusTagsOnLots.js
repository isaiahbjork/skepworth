// The short tags each building shows in the world: what it is doing, and why, in one line, so cause
// and effect read on the map ("+16.5 kg from lavender", "+1,885 · queue 4", "133 kg → 261 jars").

import { BUILDINGS, FLIGHT_RANGE } from '../data/eighteenBuildingsThreeLevels.js';
import { workFactor } from './staffAndWages.js';
import { dist } from './hillAndHighStreetLayout.js';

const n0 = (x) => Math.round(x).toLocaleString('en-US');

// the flower that gives a hive most of its nectar today
function mainFlower(s, lot) {
  let best = null;
  for (const l of s.links) {
    if (l.hive !== lot.id) continue;
    if (!best || l.w > best.w) best = l;
  }
  if (!best) return null;
  const f = s.lots.find((x) => x.id === best.forage);
  return f?.b ? BUILDINGS[f.b.type].name.split(' ')[0].toLowerCase() : null;
}

export function refreshTags(s) {
  for (const lot of s.lots) {
    const b = lot.b;
    if (!b) continue;
    const tags = [];
    if (b.group === 'hive') {
      const flower = mainFlower(s, lot);
      if (!b.alive) tags.push({ text: 'STARVED', tone: 'bad' });
      else if (b.short > 0.5 && (s.time.season !== 'spring')) tags.push({ text: `${Math.round(b.stores)}/${Math.round(b.need)} kg for winter`, tone: 'bad' });
      else if (s.time.season === 'winter' || s.time.season === 'autumn') tags.push({ text: `${Math.round(b.stores)} kg kept`, tone: 'good' });
      else if ((b.madeToday ?? 0) > 0.05) tags.push({ text: `+${b.madeToday.toFixed(1)} kg${flower ? ` from ${flower}` : ''}`, tone: 'good' });
      else tags.push({ text: 'no bloom in reach', tone: 'warn' });
      if (b.alive && b.swarmRisk > 0.25) tags.push({ text: 'may swarm', tone: 'warn' });
      if (b.alive && s.event?.fx?.wasps && !b.guarded) tags.push({ text: 'wasps!', tone: 'bad' });
    } else if (b.group === 'forage') {
      tags.push(b.inBloom ? { text: `bloom ${Math.round(b.bloom * 100)}% · feeds ${b.feeds ?? 0} hives`, tone: 'good' } : { text: 'not in flower', tone: 'info' });
      if (b.inBloom && b.feeds === 0) tags.push({ text: 'no hive near', tone: 'warn' });
    } else if (b.group === 'works') {
      if (b.idle) tags.push({ text: b.idle, tone: b.idle === 'no staff' ? 'bad' : 'warn' });
      else if (b.type === 'honeyhouse') tags.push({ text: `${n0(b.spunToday ?? 0)} kg → ${n0((b.spunToday ?? 0) / 0.5)} jars`, tone: 'good' });
      else if (b.type === 'bakehouse') tags.push({ text: `+${n0(b.madeToday ?? 0)} cakes${b.queue?.length > 1 ? ` · queue ${b.queue.length}` : ''}`, tone: 'good' });
      else if (b.type === 'chandlery') tags.push({ text: `+${n0(b.madeToday ?? 0)} candles · wax ${n0(s.stock.wax)} kg`, tone: 'good' });
      else if (b.type === 'meadery') tags.push({ text: `+${n0(b.madeToday ?? 0)} casks · ${n0(s.stock.meadAging)} ageing`, tone: 'good' });
      else tags.push({ text: `+${n0(b.madeToday ?? 0)} today`, tone: 'good' });
    } else if (b.group === 'shop') {
      const q = b.queue?.length ?? 0;
      if (workFactor(s, lot) <= 0) tags.push({ text: 'no seller', tone: 'bad' });
      else if (b.tooDear > Math.max(3, (b.servedToday ?? 0) * 0.5)) tags.push({ text: `+${n0(b.earnedToday ?? 0)} · ${b.tooDear} too dear`, tone: 'warn' });
      else if (b.earnedToday > 0) tags.push({ text: `+${n0(b.earnedToday)}${q > 0 ? ` · queue ${q}` : ` · ${b.servedToday} served`}`, tone: 'good' });
      else tags.push({ text: 'open', tone: 'info' });
      if (q > 6) tags.push({ text: `queue ${q}`, tone: 'bad' });
    } else if (b.type === 'wasptrap') {
      const g = BUILDINGS.wasptrap.levels[b.level - 1].guard;
      const covered = s.lots.filter((l) => l.b && l.b.group === 'hive' && dist(l, lot) <= g).length;
      tags.push(s.event?.fx?.wasps ? { text: `raid repelled · ${covered} hives`, tone: 'good' } : { text: `guards ${covered} hives`, tone: 'info' });
    } else if (b.type === 'coachstop') {
      tags.push({ text: `+${Math.round(BUILDINGS.coachstop.levels[b.level - 1].visitors * 100)}% visitors · ${n0(s.dayVisitors ?? 0)} today`, tone: 'good' });
    }
    // one status per building keeps the hill readable; a second only for a real problem
    b.tags = tags.slice(0, 1);
    const alarm = tags.slice(1).find((t) => t.tone === 'bad');
    if (alarm) b.tags.push(alarm);
    b.tagPriority = tags.some((t) => t.tone === 'bad') ? 3 : b.group === 'shop' || b.group === 'hive' ? 2 : 1;
  }
}

export { FLIGHT_RANGE };
