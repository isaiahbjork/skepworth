// The thin line under the build cards that counts how far the village has come: lots owned,
// building kinds raised, medals, events seen, honeys, staff and visitors served (state.progress).

import { coins, el } from './numberFormat.js';

const PARTS = [
  (p) => p.lotsTotal && [`${p.lots}`, ` OF ${p.lotsTotal} LOTS`],
  (p) => p.kindsTotal && [`${p.kinds}`, ` OF ${p.kindsTotal} BUILDING KINDS`],
  (p) => p.levelsMax && [`${p.levels}`, ` OF ${p.levelsMax} LEVELS`],
  (p) => p.medalsTotal && [`${p.medals}`, ` OF ${p.medalsTotal} MEDALS`],
  (p) => p.eventsTotal && [`${p.events}`, ` OF ${p.eventsTotal} EVENTS`],
  (p) => p.honeys != null && [`${p.honeys}`, ' HONEYS'],
  (p) => p.staff != null && [`${p.staff}`, ' STAFF'],
  (p) => p.served != null && [coins(p.served), ' VISITORS SERVED'],
];

export function createProgressLine() {
  const root = el('div', 'progress-line');
  let lastKey = '';

  function update(state) {
    const p = state.progress;
    const key = p ? JSON.stringify(p) : '';
    if (key === lastKey) return;
    lastKey = key;
    if (!p) { root.innerHTML = ''; return; }
    root.innerHTML = PARTS.map((f) => f(p)).filter(Boolean).map(([n, label]) => `<span><b>${n}</b>${label}</span>`).join('<i>·</i>');
  }

  return { el: root, update };
}
