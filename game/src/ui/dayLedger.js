// The slim live ledger in the top-left corner: today's takings by building, today's costs, the
// day's NET, and a tiny bar chart of every recent day (red bars for days that lost money).
// Click it (or press L) for the full profit ledger.

import { BUILDINGS } from '../data/buildings.js';
import { coins, signed, el, esc } from './numberFormat.js';

const DAYS_SHOWN = 16;

function spark(days) {
  const list = days.slice(-DAYS_SHOWN);
  if (!list.length) return '';
  const max = Math.max(1, ...list.map((d) => Math.abs(d.net || 0)));
  const bw = 100 / DAYS_SHOWN;
  const bars = list.map((d, i) => {
    const v = d.net || 0;
    const h = Math.max(1.5, (Math.abs(v) / max) * 13);
    const x = (i + DAYS_SHOWN - list.length) * bw + 0.8;
    const y = v >= 0 ? 14 - h : 14;
    return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(bw - 1.6).toFixed(1)}" height="${h.toFixed(1)}" rx="0.6" class="${v >= 0 ? 'up' : 'down'}"/>`;
  }).join('');
  return `<svg class="spark" viewBox="0 0 100 28" preserveAspectRatio="none">${bars}<path d="M0 14H100" class="axis"/></svg>`;
}

export function createDayLedger(actions) {
  const root = el('div', 'dayledger card');
  root.title = 'Profit ledger (L)';
  root.addEventListener('click', () => actions.openProfit?.());
  let lastKey = '';

  function update(state) {
    const t = state.ledger?.today || {};
    const income = t.income ?? state.today?.income ?? 0;
    const costs = t.costs ?? state.today?.costs ?? 0;
    const net = t.net ?? income - costs;
    const byLot = Object.entries(t.byLot || {}).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 3);
    const days = state.ledger?.days || [];
    const key = `${Math.round(income)}|${Math.round(costs)}|${byLot.map((e) => e.join(':')).join()}|${days.length}|${days.at(-1)?.net}`;
    if (key === lastKey) return;
    lastKey = key;
    const rows = byLot.map(([id, v]) => {
      const lot = state.lots?.find((l) => l.id === id);
      const name = lot?.b ? lot.b.name || BUILDINGS[lot.b.type]?.name : id;
      return `<div class="dl-row"><span>${esc(name)}</span><b class="good">+${coins(v)}</b></div>`;
    }).join('');
    root.innerHTML = `<div class="dl-head"><span>TODAY'S LEDGER</span><kbd>L</kbd></div>
      ${rows || `<div class="dl-row"><span>Takings</span><b class="good">+${coins(income)}</b></div>`}
      <div class="dl-row"><span>Wages &amp; upkeep</span><b class="bad">−${coins(costs)}</b></div>
      <div class="dl-net ${net >= 0 ? 'good' : 'bad'}"><span>NET</span><b>${signed(net)}</b></div>
      ${spark(days)}`;
  }

  return { el: root, update };
}
