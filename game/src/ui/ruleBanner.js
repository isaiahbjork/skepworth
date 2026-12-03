// The banner under the top strip: the game's core rule as a headline, and today's numbers as a
// formula ("HONEY TODAY 42 kg = 9 HIVES x BLOOM 0.86 x FLIGHT 1.10") split into tiles so each
// number reads on its own. A running village event hangs under it with its days-left countdown.
// Headline and formula shrink to fit the gap between the ledger and the inspector card.

import { el, esc } from './numberFormat.js';
import { icon } from './drawnIcons.js';

// wrap every number in <b> so the figures stand out from the words
function emphasiseNumbers(text) {
  return esc(text).replace(/([+−-]?\d[\d,]*(?:\.\d+)?%?)/g, '<b>$1</b>');
}

const tile = (t, cls = '') => `<span class="ftile ${cls}">${emphasiseNumbers(t)}</span>`;

// "A = B x C x D" -> [A] = [B] × [C] × [D];  "A · B · C" -> [A] [B] [C];  anything else is one tile
export function formulaTiles(formula) {
  const text = String(formula || '').trim();
  if (!text) return '';
  const sides = text.split(/\s=\s/);
  if (sides.length === 2) {
    const rhs = sides[1].split(/\s[x×*]\s/i).map((f) => tile(f)).join('<span class="fop">×</span>');
    return `${tile(sides[0], 'ftile-result')}<span class="fop">=</span>${rhs}`;
  }
  const parts = text.split(/\s·\s/);
  if (parts.length > 1) return parts.map((p, i) => tile(p, i ? '' : 'ftile-result')).join('<span class="fop dot">·</span>');
  return tile(text);
}

// scale an element's font down (never up) until its natural width fits the space it has
function fitWidth(node, maxWidth) {
  node.style.removeProperty('--fit');
  const w = node.scrollWidth;
  if (w > maxWidth && maxWidth > 0) node.style.setProperty('--fit', Math.max(0.55, (maxWidth / w) * 0.98).toFixed(3));
}

export function createRuleBanner() {
  const root = el('div', 'rule-banner');
  root.innerHTML = `<div class="rule-head"></div><div class="rule-formula"></div><div class="rule-event"></div>`;
  const head = root.querySelector('.rule-head');
  const formula = root.querySelector('.rule-formula');
  const event = root.querySelector('.rule-event');
  let lastKey = '';

  // stacked (full HUD): each line fits on its own; one row (compact HUD): the row fits as a whole
  function fit() {
    for (const n of [root, head, formula, event]) n.style.removeProperty('--fit');
    const max = root.clientWidth;
    if (getComputedStyle(root).flexDirection === 'row') {
      const gap = parseFloat(getComputedStyle(root).columnGap) || 0;
      const w = head.scrollWidth + formula.scrollWidth + gap;
      if (w > max && max > 0) root.style.setProperty('--fit', Math.max(0.5, (max / w) * 0.97).toFixed(3));
      return;
    }
    fitWidth(head, max);
    fitWidth(formula, max);
    fitWidth(event, max);
  }
  document.fonts?.ready.then(() => { lastKey = ''; });

  function update(state) {
    const r = state.rule || {};
    const ev = state.event;
    const key = `${r.headline}|${r.formula}|${ev ? ev.id + ev.daysLeft : ''}|${!!state.selected}`;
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
    fit();
    if (!root.clientWidth) lastKey = ''; // hidden (another screen is up): fit again once it shows
  }

  return { el: root, update };
}
