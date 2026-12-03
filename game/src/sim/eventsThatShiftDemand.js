// Village events: at the start of each month the almanac decides which events will come and on
// which day, so the HUD can warn you ("Wasp raid in 2 days"). An event runs for its days, then ends.

import { EVENTS } from '../data/twelveVillageEvents.js';
import { DAYS_PER_MONTH } from '../data/twelveBloomMonths.js';

export function planMonthEvents(s) {
  const plans = [];
  for (const ev of Object.values(EVENTS)) {
    if (!ev.months.includes(s.time.month)) continue;
    if (s.rng() > ev.odds) continue;
    const startDay = 1 + Math.floor(s.rng() * DAYS_PER_MONTH);
    plans.push({ id: ev.id, start: s.time.abs - s.time.dayOfMonth + startDay });
  }
  plans.sort((a, b) => a.start - b.start);
  s.monthEvents = plans;
}

// at dawn: end a finished event, start one whose day has come (one at a time)
export function eventsAtDawn(s) {
  if (s.event) {
    s.event.daysLeft -= 1;
    if (s.event.daysLeft <= 0) s.event = null;
  }
  if (!s.event) {
    const due = s.monthEvents.find((p) => p.start <= s.time.abs && !p.done);
    if (due) {
      due.done = true;
      const ev = EVENTS[due.id];
      s.event = { id: ev.id, name: ev.name, desc: ev.desc, daysLeft: ev.days, fx: ev.fx };
      s.eventsSeen = [...new Set([...(s.eventsSeen ?? []), ev.id])];
      s.log.push(`${ev.name}: ${ev.desc}`);
    }
  }
  return s.event?.fx?.weather ?? null;
}

// the next event the village can see coming, for the forecast card and warnings
export function nextEvent(s) {
  const p = s.monthEvents.find((x) => !x.done && x.start > s.time.abs);
  if (!p) return null;
  const ev = EVENTS[p.id];
  return { id: ev.id, name: ev.name, desc: ev.desc, inDays: p.start - s.time.abs };
}
