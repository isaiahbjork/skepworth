// The month-end profit ledger: a full paper page with the month's PROFIT (or LOSS) in huge type,
// income by good and by building, every cost, a bar chart of every month so far with the worst
// month called out, the losses you could have avoided (and how), and what next month brings.

import { MONTHS } from '../data/twelveBloomMonths.js';
import { icon, goodIcon, GOODS } from './drawnIcons.js';
import { coins, signed, el, esc } from './numberFormat.js';

const COST_ORDER = ['Wages', 'Upkeep', 'Winter sugar', 'Sugar', 'New buildings', 'Building', 'Deeds'];

function goodIdFor(label) {
  const l = label.toLowerCase();
  return GOODS.find((g) => l.includes(g.short.toLowerCase().replace(/s$/, '')) || l === g.name.toLowerCase())?.id;
}

// costs may arrive signed either way; the ledger prints sizes and lets the colour carry the sign
function barRows(lines, tone, withIcons) {
  const max = Math.max(1, ...lines.map((l) => Math.abs(l.amount)));
  return lines.map((l) => {
    const gid = withIcons ? goodIdFor(l.label) : null;
    const a = Math.abs(l.amount);
    return `<div class="lrow">${gid ? goodIcon(gid) : ''}<span class="lrow-name">${esc(l.label)}</span>
      <span class="lrow-bar"><i class="${tone}" style="width:${((a / max) * 100).toFixed(1)}%"></i></span>
      <b class="${tone}">${tone === 'bad' ? '−' : '+'}${coins(a)}</b></div>`;
  }).join('');
}

function monthChart(months, current) {
  if (!months.length) return '';
  // the zero line sits where the biggest profit and the biggest loss share the height between them
  const up = Math.max(1, ...months.map((m) => m.net));
  const dn = Math.max(up * 0.28, ...months.map((m) => -m.net));
  // the month to call out: the loss you could most have avoided (not the first month's building costs)
  const losing = months.filter((m, i) => m.net < 0 && (i > 0 || months.length === 1));
  const worst = losing.length ? losing.reduce((a, m) => ((m.avoidableTotal ?? 0) > (a.avoidableTotal ?? 0) ? m : a), losing[0]) : months[0];
  const n = Math.max(12, months.length);
  const cols = months.map((m, i) => {
    const h = (Math.abs(m.net) / (m.net >= 0 ? up : dn)) * 100;
    const isWorst = m === worst && m.net < 0;
    const isNow = m === current;
    const flip = i >= n - 2 ? 'flip' : i < 2 ? 'flipl' : '';
    const label = isWorst ? `<span class="mc-call ${flip}"><b>${esc(m.monthName.toUpperCase())} Y${m.year}</b>${signed(m.net)}${m.avoidable?.length ? '<em>AVOIDABLE</em>' : ''}</span>` : '';
    return `<div class="mc-col ${isNow ? 'now' : ''} ${m.month === 0 && i ? 'newyear' : ''}">
      <div class="mc-up">${m.net >= 0 ? `<i class="good" style="height:${h.toFixed(1)}%"></i>` : ''}</div>
      <div class="mc-down">${m.net < 0 ? `<i class="bad ${isWorst ? 'worst' : ''}" style="height:${h.toFixed(1)}%"></i>${label}` : ''}</div>
      <span class="mc-lbl">${esc(m.monthName.slice(0, 1))}</span></div>`;
  }).join('');
  const pad = '<div class="mc-col empty"><div class="mc-up"></div><div class="mc-down"></div><span class="mc-lbl"></span></div>'.repeat(n - months.length);
  return `<div class="mchart" style="--up:${up.toFixed(0)};--dn:${dn.toFixed(0)}">${cols}${pad}</div>`;
}

function forecast(m) {
  const next = MONTHS[(m.month + 1) % 12];
  const dear = Object.entries(next.price).filter(([, v]) => v >= 1.1).sort((a, b) => b[1] - a[1]).slice(0, 3)
    .map(([g, v]) => `${esc(GOODS.find((x) => x.id === g)?.short || g)} ×${v.toFixed(2).replace(/0$/, '')}`);
  const full = Object.entries(next.bloom).filter(([, v]) => v >= 0.8).map(([f]) => f);
  const some = Object.entries(next.bloom).filter(([, v]) => v > 0).map(([f]) => f);
  const bloomTxt = full.length ? `${full.join(' & ')} in full bloom` : some.length ? `first flowers: ${some.join(', ')}` : 'no forage at all';
  return `<b>NEXT: ${esc(next.name.toUpperCase())}</b> ${esc(next.note)} <span>${bloomTxt}${dear.length ? ' · dear: ' + dear.join(', ') : ''} · ${next.visitors} visitors a day</span>`;
}

// the run's goal: every month's profit compounds into the village's worth
function goalBox(state) {
  const g = state.goal;
  if (!g) return '';
  const p = Math.max(0, Math.min(1, g.progress || 0));
  return `<div class="lp-goal"><small>THE RUN'S GOAL</small><b>${esc(g.label)}</b>
    <span class="bar"><span class="bar-fill warn" style="width:${(p * 100).toFixed(1)}%"></span></span>
    <span class="lp-goal-n"><b>${Math.round(p * 100)}%</b> · worth ${coins(state.worth || 0)}${g.target ? ' of ' + coins(g.target) : ''}</span></div>`;
}

// the month's calls: which building carried it and which dragged, by takings
function bestWorst(m) {
  const rows = (m.lines || []).filter((l) => l.by === 'building').sort((a, b) => b.amount - a.amount);
  if (rows.length < 2) return '';
  const best = rows[0];
  const worst = rows[rows.length - 1];
  return `<div class="lp-calls"><div class="lp-call best"><small>BEST</small><b>${esc(best.label)}</b><em>+${coins(best.amount)}</em></div>
    <div class="lp-call worst"><small>WEAKEST</small><b>${esc(worst.label)}</b><em>+${coins(worst.amount)}</em></div></div>`;
}

function finalWord(state) {
  const won = (state.medals || []).filter((x) => x.got).length;
  return `<b>THREE YEARS DONE.</b> Skepworth is worth ${coins(state.worth || 0)}. <span>${won} of ${(state.medals || []).length} medals · ${(state.stars || 0).toFixed(1)} stars${state.goal ? ` · goal ${Math.round((state.goal.progress || 0) * 100)}%` : ''}</span>`;
}

export function createProfitScreen(actions) {
  const root = el('div', 'screen profit-screen off');
  root.innerHTML = '<div class="ledger-page card"></div>';
  const page = root.firstElementChild;
  let lastKey = '';
  let ended = false;
  // after the last month of the run the button goes back to the title instead of on to next month
  root.addEventListener('click', (e) => {
    if (!e.target.closest('[data-act="continue"]')) return;
    if (ended && actions.title) actions.title();
    else actions.close?.();
  });

  function update(state) {
    const months = state.ledger?.months || [];
    const m = months.at(-1);
    ended = state.mode === 'ended';
    const key = `${months.length}|${m?.net}|${m?.lines?.length}|${Math.round((state.goal?.progress || 0) * 100)}|${ended}`;
    if (key === lastKey) return;
    lastKey = key;
    if (!m) {
      page.innerHTML = `<div class="lp-empty">No month has closed yet. The ledger opens after the first month's last day.</div>
        <button class="tbtn gold lp-continue" data-act="continue">CONTINUE</button>`;
      return;
    }
    const lines = m.lines || [];
    const big = (a, b) => Math.abs(b.amount) - Math.abs(a.amount);
    const byGood = lines.filter((l) => l.kind === 'income' && l.by === 'good').sort(big).slice(0, 6);
    const byBuilding = lines.filter((l) => l.kind === 'income' && l.by === 'building').sort(big).slice(0, 5);
    const costs = lines.filter((l) => l.kind === 'cost')
      .sort((a, b) => (COST_ORDER.indexOf(a.label) + 99) % 99 - (COST_ORDER.indexOf(b.label) + 99) % 99 || big(a, b)).slice(0, 6);
    const worst = months.reduce((a, x) => (x.net < a.net ? x : a), months[0]);
    const avoid = m.avoidable?.length ? { month: m, list: m.avoidable } : worst.avoidable?.length ? { month: worst, list: worst.avoidable } : null;
    const lost = avoid ? avoid.list.reduce((a, x) => a + Math.abs(x.cost || 0), 0) : 0;
    const profit = m.net >= 0;

    page.innerHTML = `
      <div class="lp-head">
        <div class="lp-title"><small>${ended ? 'THE RUN IS OVER · FINAL LEDGER' : 'THE SKEPWORTH LEDGER'}</small><b>${esc(m.monthName)}, Year ${m.year}</b>
          <span>income <b class="good">${coins(m.income)}</b> − costs <b class="bad">${coins(m.costs)}</b></span></div>
        <div class="lp-big ${profit ? 'good' : 'bad'}"><small>${profit ? 'PROFIT' : 'LOSS'}</small>${signed(m.net)}</div>
      </div>
      <div class="lp-grid">
        <section class="lp-col"><h3>INCOME BY GOOD</h3>${barRows(byGood, 'good', true)}
          <h3>INCOME BY BUILDING</h3>${barRows(byBuilding, 'good', false)}</section>
        <section class="lp-col"><h3>COSTS</h3>${barRows(costs, 'bad', false)}
          ${goalBox(state)}
          ${bestWorst(m)}
          <div class="lp-sums"><div class="lp-sum"><span>Income</span><b class="good">+${coins(m.income)}</b></div>
          <div class="lp-sum"><span>Costs</span><b class="bad">−${coins(m.costs)}</b></div>
          <div class="lp-sum net ${profit ? 'good' : 'bad'}"><span>NET</span><b>${signed(m.net)}</b></div></div></section>
        <section class="lp-col lp-chart"><h3>EVERY MONTH <span>net profit, ${months.length} months</span></h3>${monthChart(months, m)}
          ${avoid ? `<div class="lp-avoid"><div class="lp-avoid-h">${icon('warn')}<b>AVOIDABLE LOSSES</b><span>${esc(avoid.month.monthName)} Y${avoid.month.year}</span><em>−${coins(lost)}</em></div>
            ${avoid.list.slice(0, 3).map((a) => `<div class="lp-avoid-row"><span>${esc(a.text)}</span><b>${esc(a.fix || '')}</b><em>−${coins(Math.abs(a.cost || 0))}</em></div>`).join('')}</div>` : ''}
        </section>
      </div>
      <div class="lp-foot"><div class="lp-next">${ended ? finalWord(state) : forecast(m)}</div>
        <button class="tbtn gold lp-continue" data-act="continue">${ended ? 'TO THE TITLE' : 'CONTINUE<kbd>ESC</kbd>'}</button></div>`;
  }

  return { el: root, update };
}
