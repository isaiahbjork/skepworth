// The bottom build bar: every one of the 18 buildings as a slim card with its drawing, name, cost
// and hotkey, grouped Flowers | Hives | Works | Shops | Service. Click (or press the key) to place.
// Cards you cannot afford are greyed; the one you are placing is lifted and outlined in gold.
// Under the cards runs the village's progress line, with the first keys to learn at its right end.

import { BUILDINGS, BUILD_ORDER, GROUPS } from '../data/eighteenBuildingsThreeLevels.js';
import { buildingIcon, SHORT_NAME } from './buildingIcons.js';
import { icon } from './drawnIcons.js';
import { coins, el, esc } from './numberFormat.js';
import { keyHintsHtml } from './keyHints.js';
import { createProgressLine } from './progressLine.js';

const GROUP_ORDER = ['forage', 'hive', 'works', 'shop', 'service'];

export function createBuildBar(actions) {
  const root = el('div', 'buildbar card');
  const groupsHtml = GROUP_ORDER.map((g) => {
    const types = BUILD_ORDER.filter((t) => BUILDINGS[t].group === g);
    const cards = types.map((t) => {
      const b = BUILDINGS[t];
      return `<button class="bcard" data-type="${t}" title="${esc(b.name)} — ${esc(b.desc)}">
        <kbd>${esc(b.key || '')}</kbd>${buildingIcon(t)}
        <span class="bname">${esc(SHORT_NAME[t] || b.name)}</span>
        <span class="bcost">${icon('coin', 'ico cost-coin')}${coins(b.cost)}</span></button>`;
    }).join('');
    return `<div class="bgroup bgroup-${g}"><span class="bgroup-tab">${GROUPS[g].name.toUpperCase()}</span>${cards}</div>`;
  }).join('');
  root.innerHTML = `<div class="bgroups">${groupsHtml}</div><div class="barfoot"><div class="keyhints">${keyHintsHtml()}</div></div>`;
  const progress = createProgressLine();
  root.querySelector('.barfoot').prepend(progress.el);

  const cards = [...root.querySelectorAll('.bcard')];
  root.addEventListener('click', (e) => {
    const c = e.target.closest('.bcard');
    if (c) actions.build?.(c.dataset.type);
  });

  let lastKey = '';
  function update(state) {
    progress.update(state);
    const money = Math.floor(state.money || 0);
    const key = `${state.buildType}|${money}`;
    if (key === lastKey) return;
    lastKey = key;
    for (const c of cards) {
      const t = c.dataset.type;
      c.classList.toggle('on', state.buildType === t);
      c.classList.toggle('poor', money < BUILDINGS[t].cost);
    }
  }

  return { el: root, update };
}
