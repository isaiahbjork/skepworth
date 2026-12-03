// The two short tags each building shows in the world: what it is doing and what it needs.

import { BUILDINGS } from '../data/buildings.js';
import { workFactor } from './staffAndWages.js';

export function refreshTags(s) {
  for (const lot of s.lots) {
    const b = lot.b;
    if (!b) continue;
    const tags = [];
    if (b.group === 'hive') {
      if (!b.alive) tags.push({ text: 'STARVED', tone: 'bad' });
      else if (s.time.season === 'winter' || s.time.season === 'autumn') {
        tags.push(b.short > 0.5 ? { text: `${Math.round(b.stores)}/${Math.round(b.need)} kg`, tone: 'bad' } : { text: `${Math.round(b.stores)} kg kept`, tone: 'good' });
      } else if ((b.madeToday ?? 0) > 0.05) tags.push({ text: `+${b.madeToday.toFixed(1)} kg`, tone: 'good' });
      else tags.push({ text: 'no bloom', tone: 'warn' });
      if (b.alive && b.swarmRisk > 0.25) tags.push({ text: 'may swarm', tone: 'warn' });
      if (b.alive && s.event?.fx?.wasps && !b.guarded) tags.push({ text: 'wasps!', tone: 'bad' });
    } else if (b.group === 'forage') {
      tags.push(b.inBloom ? { text: `bloom ${Math.round(b.bloom * 100)}%`, tone: 'good' } : { text: 'not in flower', tone: 'info' });
      if (b.inBloom && b.feeds === 0) tags.push({ text: 'no hive near', tone: 'warn' });
    } else if (b.group === 'works') {
      if (b.idle) tags.push({ text: b.idle, tone: b.idle === 'no staff' ? 'bad' : 'warn' });
      else if (b.type === 'honeyhouse') tags.push({ text: `spun ${Math.round(b.spunToday ?? 0)} kg`, tone: 'good' });
      else tags.push({ text: `+${Math.round(b.madeToday ?? 0)} today`, tone: 'good' });
      if (b.type === 'bakehouse' && b.queue?.length > 2) tags.push({ text: `queue ${b.queue.length}`, tone: 'info' });
    } else if (b.group === 'shop') {
      if (workFactor(s, lot) <= 0) tags.push({ text: 'no seller', tone: 'bad' });
      else if (b.earnedToday > 0) tags.push({ text: `+${Math.round(b.earnedToday)} today`, tone: 'good' });
      else tags.push({ text: 'open', tone: 'info' });
      if (b.queue?.length > 4) tags.push({ text: `queue ${b.queue.length}`, tone: b.queue.length > 6 ? 'bad' : 'warn' });
      else if (b.tooDear > Math.max(3, (b.servedToday ?? 0) * 0.5)) tags.push({ text: 'Too dear!', tone: 'bad' });
    } else if (b.type === 'wasptrap') {
      tags.push(s.event?.fx?.wasps ? { text: 'raid repelled', tone: 'good' } : { text: `guards ${BUILDINGS.wasptrap.levels[b.level - 1].guard} m`, tone: 'info' });
    } else if (b.type === 'coachstop') {
      tags.push({ text: `+${Math.round(BUILDINGS.coachstop.levels[b.level - 1].visitors * 100)}% visitors`, tone: 'good' });
    }
    // one status per building keeps the hill readable; a second only for a real problem
    b.tags = tags.slice(0, 1);
    const alarm = tags.slice(1).find((t) => t.tone === 'bad' && t.text !== 'Too dear!');
    if (alarm) b.tags.push(alarm);
    b.tagPriority = tags.some((t) => t.tone === 'bad') ? 3 : b.group === 'shop' || b.group === 'hive' ? 2 : 1;
  }
}
