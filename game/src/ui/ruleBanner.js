// The banner under the top strip: the game's core rule as a headline, and today's numbers as a
// formula ("HONEY TODAY 42 kg = 9 HIVES x BLOOM 0.86 x FLIGHT 1.10") split into tiles so each
// number reads on its own. A running village event hangs under it with its days-left countdown.

import { el, esc } from './numberFormat.js';
import { icon } from './drawnIcons.js';

// wrap every number in <b> so the figures stand out from the words
function emphasiseNumbers(text) {
  return esc(text).replace(/([+−-]?\d[\d,]*(?:\.\d+)?%?)/g, '<b>$1</b>');
}

// "A = B x C x D" -> [A] = [B] × [C] × [D]; anything else stays one tile
export function formulaTiles(formula) {
  const text = String(formula || '').trim();
  if (!text) return '';
  const sides = text.split(/\s=\s/);
  if (sides.length !== 2) return `<span class="ftile">${emphasiseNumbers(text)}</span>`;
  const factors = sides[1].split(/\s[x×*]\s/i);
  const rhs = factors.map((f) => `<span class="ftile">${emphasiseNumbers(f)}</span>`).join('<span class="fop">×</span>');
  return `<span class="ftile ftile-result">${emphasiseNumbers(sides[0])}</span><span class="fop">=</span>${rhs}`;
}

export function createRuleBanner() {
  const root = el('div', 'rule-banner');
  root.innerHTML = `<div class="rule-head"></div><div class="rule-formula"></div><div class="rule-event"></div>`;
  const head = root.querySelector('.rule-head');
  const formula = root.querySelector('.rule-formula');
  const event = root.querySelector('.rule-event');
  let lastKey = '';

  function update(state) {
    const r = state.rule || {};
    const ev = state.event;
    const key = `${r.headline}|${r.formula}|${ev ? ev.id + ev.daysLeft : ''}`;
    if (key === lastKey) return;
    lastKey = key;
    head.textContent = r.headline || '';
    formula.innerHTML = formulaTiles(r.formula);
    root.classList.toggle('hidden', !r.headline && !r.formula);
    if (ev) {
      const left = ev.daysLeft != null ? `${ev.daysLeft} ${ev.daysLeft === 1 ? 'DAY' : 'DAYS'} LEFT` : '';
      event.innerHTML = `${icon('clock')}<b>${esc(ev.name)}</b><span>${esc(ev.desc || '')}</span>${left ? `<em>${left}</em>` : ''}`;
      event.classList.remove('hidden');
    } else {
      event.classList.add('hidden');
    }
  }

  return { el: root, update };
}
