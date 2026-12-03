// The banner under the top strip: the game's core rule as a headline; the bloom-to-coin chain of
// linked chips with today's numbers; the honey formula ("HONEY TODAY 42 kg = 9 HIVES x BLOOM 0.86
// x FLIGHT 1.10") split into small tiles; and today's FLOW: visitors, served, turned away, lost to
// the rival, average spend. Each line shrinks to fit the gap between the ledger and the inspector.

import { coins, el, esc } from './numberFormat.js';
import { chainHtml } from './bloomToCoinChain.js';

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

// today's flow of people through the village, live: who came, who was served, who walked away
function flowLine(state) {
  const t = state.today || {};
  const served = t.served ?? 0;
  const parts = [];
  if (state.dayVisitors != null) parts.push([coins(state.dayVisitors), 'VISITORS TODAY']);
  parts.push([coins(served), 'SERVED']);
  if (t.turnedAway?.price) parts.push([coins(t.turnedAway.price), 'TOO DEAR', 'bad']);
  if (state.rival?.took) parts.push([coins(state.rival.took), `TURNED TO ${state.rival.name.toUpperCase()}`, 'bad']);
  if (served > 0 && t.income) parts.push([(t.income / served).toFixed(1), 'AVG SPEND', 'good']);
  if (!served && !state.dayVisitors) return '';
  return parts.map(([n, label, tone]) => `<span${tone ? ` class="${tone}"` : ''}><b>${n}</b> ${esc(label)}</span>`).join('<i>·</i>');
}

export function createRuleBanner() {
  const root = el('div', 'rule-banner');
  root.innerHTML = `<div class="rule-head"></div><div class="rule-chain"></div><div class="rule-formula"></div><div class="rule-flow"></div>`;
  const head = root.querySelector('.rule-head');
  const chain = root.querySelector('.rule-chain');
  const formula = root.querySelector('.rule-formula');
  const flow = root.querySelector('.rule-flow');
  let lastKey = '';

  // stacked (full HUD): each line fits on its own; compact HUD (a grid): headline + formula fit as one row
  function fit() {
    for (const n of [root, head, chain, formula, flow]) n.style.removeProperty('--fit');
    const max = root.clientWidth;
    if (getComputedStyle(root).display === 'grid') {
      const gap = parseFloat(getComputedStyle(root).columnGap) || 0;
      const second = chain.childElementCount ? chain : formula; // the compact row: headline + chain (or formula)
      const w = head.scrollWidth + second.scrollWidth + gap;
      if (w > max && max > 0) root.style.setProperty('--fit', Math.max(0.5, (max / w) * 0.97).toFixed(3));
      fitWidth(flow, max);
      return;
    }
    fitWidth(head, max);
    fitWidth(chain, max);
    fitWidth(formula, max);
    fitWidth(flow, max);
  }
  document.fonts?.ready.then(() => { lastKey = ''; });

  function update(state) {
    const r = state.rule || {};
    const flowHtml = flowLine(state);
    const chainRow = chainHtml(state.chain);
    const key = `${r.headline}|${r.formula}|${flowHtml}|${chainRow}|${!!state.selected}`;
    if (key === lastKey) return;
    lastKey = key;
    // "BLOOM FEEDS THE HIVE · THE HIVE FEEDS THE STREET": the compact HUD shows only the first clause
    const [first, ...rest] = String(r.headline || '').split(/\s·\s/);
    head.innerHTML = esc(first) + (rest.length ? `<span class="rule-head-more"> · ${esc(rest.join(' · '))}</span>` : '');
    chain.innerHTML = chainRow;
    chain.classList.toggle('hidden', !chainRow);
    root.classList.toggle('has-chain', !!chainRow);
    formula.innerHTML = formulaTiles(r.formula);
    flow.innerHTML = flowHtml;
    flow.classList.toggle('hidden', !flowHtml);
    root.classList.toggle('hidden', !r.headline && !r.formula);
    fit();
    if (!root.clientWidth) lastKey = ''; // hidden (another screen is up): fit again once it shows
  }

  return { el: root, update };
}
