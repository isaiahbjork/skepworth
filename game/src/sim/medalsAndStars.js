// Stars rise with visitors who leave happy and fall with every "Too dear!" and sold-out shelf;
// more stars bring more visitors and a higher fair price. Medals are checked every dusk.

import { MEDALS } from '../data/thirtyKeeperMedals.js';
import { GOAL } from './createVillage.js';

export function updateStars(s) {
  const t = s.today;
  const served = t.served;
  const turned = t.turnedAway.price + t.turnedAway.soldOut * 0.35 + t.turnedAway.queue * 0.6;
  const visits = served + turned;
  if (visits < 3) return;
  const mood = served ? (t.moodSum ?? 0) / served : 0;
  const happy = served / visits;
  const target = Math.max(0.5, Math.min(5, 1 + happy * 3 + mood * 2.2));
  s.stars += (target - s.stars) * 0.12;
  if (s.event?.fx?.critic && s.prices.jars <= s.fair.jars && s.stock.jars > 5) {
    s.stars = Math.min(5, s.stars + 0.4);
    s.totals.tasterStars += 1;
    s.log.push("The Queen's taster nodded: +0.4 stars.");
  }
  s.stars = Math.round(s.stars * 100) / 100;
}

export function checkMedals(s) {
  const got = [];
  for (const m of MEDALS) {
    const rec = s.medals.find((x) => x.id === m.id);
    if (rec.got) continue;
    let ok = false;
    try { ok = m.test(s); } catch { ok = false; }
    if (ok) { rec.got = true; rec.on = s.time.abs; got.push(rec); }
  }
  return got;
}

export function updateGoal(s) {
  const p = Math.min(1, s.worth / GOAL.worth) * 0.75 + Math.min(1, s.stars / GOAL.stars) * 0.25;
  s.goal.progress = Math.round(p * 1000) / 1000;
}
