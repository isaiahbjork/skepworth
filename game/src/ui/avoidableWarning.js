// The red-edged warning above the build bar: the most urgent loss you can still avoid, what to do
// about it and what it will cost if you don't ("AVOIDABLE: Tall Hive 3 is 8 kg short for winter —
// leave 30 kg or lose 520"). Clicking it selects the lot it is about.

import { icon } from './drawnIcons.js';
import { coins, el, esc } from './numberFormat.js';

export function createAvoidableWarning(actions) {
  const root = el('div', 'avoidable hidden');
  let lot = null;
  let lastKey = '';
  root.addEventListener('click', () => { if (lot) actions.selectLot?.(lot); });

  function update(state) {
    const list = state.warnings || [];
    const w = list[0];
    const key = w ? `${w.text}|${w.fix}|${w.cost}|${list.length}` : '';
    if (key === lastKey) return;
    lastKey = key;
    root.classList.toggle('hidden', !w);
    if (!w) return;
    lot = w.lot || null;
    const more = list.length > 1 ? `<span class="av-more">+${list.length - 1} more</span>` : '';
    root.innerHTML = `${icon('warn', 'ico av-ico')}<span class="av-k">AVOIDABLE</span>
      <span class="av-txt">${esc(w.text)}${w.fix ? ` — <b>${esc(w.fix)}</b>` : ''}${w.cost ? ` or lose <em>${coins(w.cost)}</em>` : ''}</span>${more}`;
  }

  return { el: root, update };
}
