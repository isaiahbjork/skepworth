// The one inspector card on the right: everything about the selected lot and the decisions it
// offers. Hives show winter stores against need and how much honey to leave; shops show price
// against the fair price, the queue and the staff; every building offers its next upgrade.

import { BUILDINGS, GROUPS } from '../data/eighteenBuildingsThreeLevels.js';
import { ROLES } from '../data/sixStaffRoles.js';
import { HONEYS } from '../data/sixHoneys.js';
import { buildingIcon } from './buildingIcons.js';
import { icon, goodIcon, GOODS } from './drawnIcons.js';
import { coins, signed, pct, el, esc } from './numberFormat.js';

const STAFFED = ['works', 'shop', 'service'];

function money(n) {
  return `<span class="mny">${icon('coin', 'ico mny-coin')}${coins(n)}</span>`;
}

function bar(frac, tone, markerFrac) {
  const w = Math.max(0, Math.min(1, frac)) * 100;
  const m = markerFrac != null ? `<i class="bar-mark" style="left:${Math.min(100, markerFrac * 100).toFixed(1)}%"></i>` : '';
  return `<span class="bar"><span class="bar-fill ${tone}" style="width:${w.toFixed(1)}%"></span>${m}</span>`;
}

function stat(label, value, tone = '') {
  return `<span class="istat ${tone}"><small>${label}</small><b>${value}</b></span>`;
}

export function goodsSoldAt(b) {
  const def = BUILDINGS[b.type];
  const goods = [...(def.sells || [])];
  for (let i = 1; i < b.level; i++) {
    const also = def.levels[i]?.sellsAlso;
    if (also && !goods.includes(also)) goods.push(also);
  }
  return goods;
}

// the fair price's last 12 days as a tiny line, so shifting demand is visible at a glance
function fairSpark(history) {
  if (!history || history.length < 2) return '';
  const lo = Math.min(...history);
  const hi = Math.max(...history);
  const span = hi - lo || 1;
  const pts = history.map((v, i) => `${((i / (history.length - 1)) * 24).toFixed(1)},${(9 - ((v - lo) / span) * 8).toFixed(1)}`).join(' ');
  return `<svg class="fspark" viewBox="0 0 24 10" preserveAspectRatio="none"><polyline points="${pts}"/></svg>`;
}

function trendMark(delta) {
  if (!delta || Math.abs(delta) < 0.05) return '<i class="trend flat">•</i>';
  return delta > 0 ? '<i class="trend up">▲</i>' : '<i class="trend down">▼</i>';
}

// the rival apiary's price for the same good, red when they undercut you
function rivalMark(state, good, ours) {
  const theirs = state.rival?.prices?.[good];
  if (theirs == null) return '';
  return `<span class="rv ${theirs < ours ? 'under' : ''}" title="${esc(state.rival.name)}">${theirs.toFixed(1)}</span>`;
}

// price against the fair price: over by much and visitors walk away, under and you give coin away
export function priceRow(state, good) {
  const p = state.prices?.[good];
  const f = state.fair?.[good];
  if (p == null) return '';
  const d = f ? p / f - 1 : 0;
  const tone = d > 0.12 ? 'bad' : d < -0.12 ? 'info' : 'good';
  const verdict = d > 0.12 ? 'TOO DEAR' : d < -0.12 ? 'CHEAP' : 'FAIR';
  const num = (v) => (Number.isInteger(v) ? String(v) : v.toFixed(1));
  const short = GOODS.find((g) => g.id === good)?.short || good;
  return `<div class="prow" data-good="${good}">${goodIcon(good)}<span class="prow-name">${esc(short)}</span>
    <button class="step" data-act="price" data-good="${good}" data-d="-1">−</button><b class="prow-price">${num(p)}</b>
    <button class="step" data-act="price" data-good="${good}" data-d="1">+</button>
    <span class="prow-fair ${tone}"><em>${verdict}${Math.abs(d) >= 0.005 ? ' ' + signed(d * 100) + '%' : ''}</em>
      <span class="prow-mkt">${fairSpark(state.fairHistory?.[good])}fair ${f != null ? num(f) : '?'}${trendMark(state.fairTrend?.[good])}${rivalMark(state, good, p)}</span></span></div>`;
}

// which flowers today's honey came from, and what that blend does to the fair jar price
function honeyMixRow(state) {
  const mix = Object.entries(state.honeyMix || {}).filter(([, v]) => v > 0.04).sort((a, b) => b[1] - a[1]).slice(0, 2);
  if (!mix.length || !state.jarPremium) return '';
  const parts = mix.map(([f, v]) => `<span><i style="background:${HONEYS[f]?.color || '#f2b632'}"></i>${esc((HONEYS[f]?.name || f).replace(/ honey$/i, ''))} ${Math.round(v * 100)}%</span>`).join('');
  const tone = state.jarPremium >= 1 ? 'good' : 'bad';
  return `<div class="honeymix">${parts}<b class="${tone}">→ jars ×${state.jarPremium.toFixed(2)}</b></div>`;
}

// the crew on one line: skill stars and first names, and a Hire button for one more
function staffBlock(state, lot, def) {
  if (!def.role) return '';
  const crew = (state.staff || []).filter((s) => s.lot === lot.id);
  const role = ROLES[def.role] || { name: def.role, wage: 0 };
  const names = crew.slice(0, 3).map((s) => `<i>${'★'.repeat(s.skill || 1)}</i>${esc(s.name.split(' ')[0])}`).join(' · ');
  return `<div class="isec"><div class="isec-h">STAFF<span>${crew.length ? `${crew.length} ${esc(role.name.toLowerCase())}${crew.length > 1 ? 's' : ''} · ${coins(crew.reduce((a, s) => a + (s.wage || 0), 0))}/day` : ''}</span></div>
    <div class="staff-line">${icon('person')}<span>${names || '<em>nobody working: idle</em>'}</span>
    <button class="ibtn small" data-act="hire" data-role="${def.role}">Hire +${coins(role.wage)}/d</button></div></div>`;
}

function hiveBody(state, lot) {
  const b = lot.b;
  if (b.alive === false) {
    return `<div class="ialert bad">${icon('alarm')}<b>COLONY LOST</b><span>It starved: too little honey was left in the hive.</span></div>`;
  }
  const stores = b.stores || 0;
  const need = b.need || 0;
  const scale = Math.max(need * 1.25, stores, 1);
  const short = need - stores;
  const tone = short > 0 ? 'bad' : stores < need * 1.15 ? 'warn' : 'good';
  const leave = b.leave ?? need;
  return `<div class="isec">
      <div class="isec-h">WINTER STORES<span class="${tone}">${short > 0 ? 'SHORT ' + Math.ceil(short) + ' kg' : 'SAFE +' + Math.floor(-short) + ' kg'}</span></div>
      ${bar(stores / scale, tone, need / scale)}
      <div class="bar-legend"><span><b>${stores.toFixed(0)} kg</b> in hive</span><span>needs <b>${need.toFixed(0)} kg</b></span></div>
    </div>
    <div class="istats">${stat('BEES', pct(b.bees), b.bees < 0.5 ? 'bad' : '')}${stat('BLOOM', '×' + (b.bloomFactor ?? 0).toFixed(2), (b.bloomFactor ?? 0) < 0.5 ? 'warn' : 'good')}${stat('SWARM', pct(b.swarmRisk), b.swarmRisk > 0.3 ? 'bad' : '')}</div>
    <div class="isec leave ${leave < need ? 'warn' : ''}"><div class="isec-h">LEAVE FOR WINTER<span>${leave < need ? 'less than it needs!' : 'the rest is sold'}</span></div>
      <div class="stepper"><button class="step" data-act="leave" data-d="-2">−</button><b>${Math.round(leave)} kg</b><button class="step" data-act="leave" data-d="2">+</button></div></div>`;
}

function forageBody(state, lot) {
  const b = lot.b;
  const bloom = b.bloom || 0;
  return `<div class="isec"><div class="isec-h">BLOOM NOW<span class="${b.inBloom ? 'good' : 'info'}">${b.inBloom ? 'IN BLOOM' : 'RESTING'}</span></div>
      ${bar(bloom, bloom > 0.5 ? 'good' : 'warn')}</div>
    <div class="istats">${stat('BLOOM', pct(bloom))}${stat('FEEDS', `${b.feeds ?? 0} hives`)}${stat('NECTAR', (b.nectar ?? 0).toFixed(1))}</div>`;
}

// the sim's exact stock-out forecasts ("Honey jars run out at 16:40") for the goods this shop sells
function goodOfWarning(w) {
  if (w.good) return w.good;
  const t = String(w.text || '').toLowerCase();
  return GOODS.find((g) => t.includes(g.short.toLowerCase()))?.id;
}

function stockoutRow(state, goods) {
  const outs = (state.warnings || []).filter((w) => w.kind === 'stockout').map((w) => ({ w, good: goodOfWarning(w) }))
    .filter((o) => goods.includes(o.good));
  if (!outs.length) return '';
  if (outs.length === 1) return `<div class="istockout">${icon('alarm')}<span>${esc(outs[0].w.text)}</span></div>`;
  const when = outs.map(({ w, good }) => `<span class="iso-good">${goodIcon(good)}${(String(w.text).match(/\d{1,2}:\d{2}/) || ['soon'])[0]}</span>`).join('');
  return `<div class="istockout">${icon('alarm')}<span class="iso-k">OUT AT</span>${when}</div>`;
}

function shopBody(state, lot, def) {
  const b = lot.b;
  const goods = goodsSoldAt(b);
  const making = b.making ? `<div class="imaking">${goodIcon(b.making)}making <b>${esc(GOODS.find((g) => g.id === b.making)?.short || b.making)}</b>${bar(b.busy || 0, 'good')}</div>` : '';
  const aging = lot.b.type === 'meadery' && state.stock?.meadAging ? `<div class="imaking">${icon('cask')}<b>${Math.floor(state.stock.meadAging)}</b> casks ageing in the cellar</div>` : '';
  const mix = goods.includes('jars') ? honeyMixRow(state) : '';
  const prices = goods.length ? `<div class="isec"><div class="isec-h">YOUR PRICE<span>fair · <b class="rv-h">rival</b></span></div>${stockoutRow(state, goods)}${goods.map((g) => priceRow(state, g)).join('')}${mix}</div>` : '';
  const queue = Array.isArray(b.queue) ? b.queue.length : b.queue ?? 0;
  const counter = def.group === 'shop' || goods.length
    ? `<div class="istats">${stat('QUEUE', queue, queue > 8 ? 'warn' : '')}${stat('SERVED', b.servedToday ?? 0)}${stat('EARNED', coins(b.earnedToday ?? 0), 'good')}</div>`
    : '';
  return making + aging + prices + counter;
}

function serviceBody(state, lot, def) {
  const lv = def.levels[lot.b.level - 1];
  if (def.id === 'wasptrap') return `<div class="istats">${stat('GUARDS', `${lv.guard} m`)}${stat('HIVES', `${lot.b.guards ?? '—'}`)}</div>`;
  return `<div class="istats">${stat('VISITORS', '+' + pct(lv.visitors))}${stat('COACH', 'nobles')}</div>`;
}

function upgradeBlock(state, lot, def) {
  const b = lot.b;
  const next = def.levels[b.level];
  const del = `<button class="ibtn ghost" data-act="demolish">Demolish</button>`;
  if (!next) return `<div class="iactions"><span class="imax">${icon('crown')}LEVEL 3 · TOP</span>${del}</div>`;
  const poor = (state.money || 0) < next.cost;
  return `<div class="iactions"><button class="ibtn gold ${poor ? 'poor' : ''}" data-act="upgrade" data-cost="${next.cost}"><kbd>U</kbd>
    <span class="up-txt"><small>UPGRADE TO LV ${b.level + 1}</small>${esc(next.name)}</span>${money(next.cost)}</button>${del}</div>`;
}

function lotHeader(lot, def) {
  const b = lot.b;
  const pips = [1, 2, 3].map((n) => `<i class="${n <= b.level ? 'on' : ''}"></i>`).join('');
  const floor = def.group === 'shop' || def.sells ? `<button class="ifloor" data-act="floor"><kbd>O</kbd>floor</button>` : '';
  return `<div class="ihead">${buildingIcon(b.type, 'bico ihead-ico')}<div class="ihead-txt">
    <small>${esc(GROUPS[def.group]?.name || '')} · LOT ${esc(lot.id)}</small><b>${esc(b.name || def.name)}</b>
    <span class="pips">${pips}<em>LV ${b.level}</em>${floor}</span></div></div>`;
}

function emptyLot(state, lot) {
  if (!lot.owned) {
    const poor = (state.money || 0) < lot.price;
    return `<div class="ihead"><div class="ihead-txt"><small>${lot.zone === 'street' ? 'HIGH STREET' : 'MEADOW HILL'} · LOT ${esc(lot.id)}</small><b>For sale</b></div></div>
      <p class="inote">Buy the deed, then build ${lot.zone === 'street' ? 'works, shops or service' : 'flowers or hives'} on it.</p>
      <div class="iactions"><button class="ibtn gold ${poor ? 'poor' : ''}" data-act="buy" data-cost="${lot.price}"><span class="up-txt"><small>BUY DEED</small>Lot ${esc(lot.id)}</span>${money(lot.price)}</button></div>`;
  }
  return `<div class="ihead"><div class="ihead-txt"><small>LOT ${esc(lot.id)} · YOURS</small><b>Empty lot</b></div></div>
    <p class="inote">Pick a building from the bar below: ${lot.zone === 'street' ? 'works, shops and service go on the street.' : 'flowers and hives go on the meadow.'}</p>`;
}

export function createLotInspector(actions) {
  const root = el('div', 'inspector card hidden');
  const body = el('div', 'inspector-body');
  const foot = el('div', 'inspector-foot');
  const close = el('button', 'iclose', '×');
  root.append(close, body, foot);
  let lot = null;
  let lastKey = '';
  let lastState = null;

  close.addEventListener('click', () => actions.selectLot?.(null));
  // pointerdown, not click: the card may re-render between press and release while coins arrive
  root.addEventListener('pointerdown', (e) => {
    const btn = e.target.closest('[data-act]');
    if (!btn || !lot) return;
    const a = btn.dataset.act;
    if (a === 'upgrade') actions.upgrade?.(lot.id);
    else if (a === 'demolish') actions.demolish?.(lot.id);
    else if (a === 'buy') actions.buyLot?.(lot.id);
    else if (a === 'hire') actions.hire?.(btn.dataset.role, lot.id);
    else if (a === 'price') actions.setPrice?.(btn.dataset.good, Number(btn.dataset.d));
    else if (a === 'leave') actions.setLeave?.(lot.id, Math.max(0, Math.round((lot.b.leave ?? lot.b.need ?? 0) + Number(btn.dataset.d))));
    else if (a === 'floor') actions.openFloor?.(lot.id);
  });

  // the body may clip on a small window; the foot (upgrade / buy) never does
  function render(state) {
    if (!lot.b) return { main: emptyLot(state, lot), foot: '' };
    const def = BUILDINGS[lot.b.type];
    let html = lotHeader(lot, def);
    if (def.group === 'hive') html += hiveBody(state, lot);
    else if (def.group === 'forage') html += forageBody(state, lot);
    else if (def.group === 'service') html += serviceBody(state, lot, def);
    else html += shopBody(state, lot, def);
    if (STAFFED.includes(def.group)) html += staffBlock(state, lot, def);
    return { main: html, foot: upgradeBlock(state, lot, def) };
  }

  function update(state) {
    lastState = state;
    lot = state.selected ? state.lots?.find((l) => l.id === state.selected) : null;
    root.classList.toggle('hidden', !lot);
    if (!lot) { lastKey = ''; return; }
    const b = lot.b || {};
    const crew = (state.staff || []).filter((s) => s.lot === lot.id).map((s) => s.id + s.skill).join();
    const key = [lot.id, lot.owned, b.type, b.level, b.alive, Math.round(b.stores || 0), Math.round(b.need || 0), b.leave,
      Math.round((b.bees || 0) * 100), (b.bloomFactor || 0).toFixed(2), Math.round((b.swarmRisk || 0) * 100), (b.bloom || 0).toFixed(2),
      Array.isArray(b.queue) ? b.queue.length : b.queue, b.servedToday, Math.round(b.earnedToday || 0), b.making, Math.round((b.busy || 0) * 20), crew,
      JSON.stringify(state.prices), JSON.stringify(state.fair), JSON.stringify(state.fairTrend), state.jarPremium,
      Object.values(state.honeyMix || {}).map((v) => Math.round(v * 100)).join(), state.stock?.meadAging,
      (state.warnings || []).filter((w) => w.kind === 'stockout').map((w) => w.text).join()].join('|');
    if (key !== lastKey) {
      lastKey = key;
      const r = render(state);
      body.innerHTML = r.main;
      foot.innerHTML = r.foot;
    }
    const cash = state.money || 0;
    for (const btn of root.querySelectorAll('[data-cost]')) btn.classList.toggle('poor', cash < Number(btn.dataset.cost));
  }

  return { el: root, update, get state() { return lastState; } };
}
