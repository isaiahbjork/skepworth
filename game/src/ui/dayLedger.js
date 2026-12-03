// The slim live ledger in the top-left corner: today's takings by building, today's costs, the
// day's NET and a tiny bar chart of recent days (red bars lost money); then what tomorrow should
// bring (state.forecast), the next village event's countdown, and what the rival apiary took.
// Click it (or press L) for the full profit ledger.

import { BUILDINGS } from '../data/eighteenBuildingsThreeLevels.js';
import { icon, weatherIcon } from './drawnIcons.js';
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

const dayCount = (n) => `${n} ${n === 1 ? 'DAY' : 'DAYS'}`;

// village events as countdown chips: the one running now (days left), then the next (days to go)
function eventChips(state) {
  const now = state.event;
  const next = state.forecast?.nextEvent;
  const chip = (ev, when, cls) => `<div class="dl-event ${cls}" title="${esc(ev.desc || '')}">${icon('clock')}<b>${esc(ev.name)}</b><em>${when}</em></div>`;
  return (now ? chip(now, now.daysLeft != null ? `${dayCount(now.daysLeft)} LEFT` : 'NOW', 'now') : '')
    + (next && next.name !== now?.name ? chip(next, next.inDays <= 0 ? 'TODAY' : `IN ${dayCount(next.inDays)}`, 'next') : '');
}

function tomorrowRows(f) {
  if (!f) return '';
  const net = f.projectedNet ?? 0;
  return `<div class="dl-ahead"><span>${weatherIcon({ icon: f.icon, id: f.icon })}TOMORROW</span><b class="${net >= 0 ? 'good' : 'bad'}">≈ ${signed(net)}</b></div>
    <div class="dl-small">${esc(f.weather || '')}${f.visitors != null ? ` · ${coins(f.visitors)} visitors` : ''}</div>`;
}

function rivalRows(state) {
  const r = state.rival;
  if (!r) return '';
  const theirs = r.prices?.jars;
  const ours = state.prices?.jars;
  const cheaper = theirs != null && ours != null && theirs < ours;
  return `<div class="dl-rival"><span><small>RIVAL</small>${esc(r.name)}</span><b class="${r.took ? 'bad' : ''}">took ${coins(r.took || 0)}</b></div>
    ${theirs != null ? `<div class="dl-small">their jars <b class="${cheaper ? 'bad' : ''}">${theirs.toFixed(1)}</b> · yours ${ours != null ? ours.toFixed(1) : '—'}</div>` : ''}`;
}

export function createDayLedger(actions) {
  const root = el('div', 'dayledger card');
  root.title = 'Profit ledger (L)';
  root.addEventListener('click', () => actions.openProfit?.());
  let lastKey = '';

  function update(state) {
    const t = state.ledger?.today || {};
    const income = t.income ?? state.today?.income ?? 0;
    const costs = Math.abs(t.costs ?? state.today?.costs ?? 0);
    const net = t.net ?? income - costs;
    const byLot = Object.entries(t.byLot || {}).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 3);
    const dayList = state.ledger?.days || [];
    const f = state.forecast;
    const r = state.rival;
    const key = [Math.round(income), Math.round(costs), byLot.map((e) => `${e[0]}:${Math.round(e[1])}`).join(), dayList.length, dayList.at(-1)?.net,
      state.event && `${state.event.name}${state.event.daysLeft}`,
      f && `${f.weather}${f.visitors}${Math.round(f.projectedNet || 0)}${f.nextEvent?.name}${f.nextEvent?.inDays}`,
      r && `${r.took}${r.prices?.jars}`, state.prices?.jars].join('|');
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
      ${spark(dayList)}${tomorrowRows(f)}${eventChips(state)}${rivalRows(state)}`;
  }

  return { el: root, update };
}
