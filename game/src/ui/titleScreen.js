// The title screen over the village's pretty angle: the drawn SKEPWORTH wordmark with its bee,
// the one rule as a tagline, the size of the game in numbers, the menu, and the three village
// charters to start a run from. "How to play" opens a five-step card in place.

import { icon } from './drawnIcons.js';
import { coins, el, esc } from './numberFormat.js';

const CLAIMS = [
  ['buildings', 'BUILDINGS'], ['upgrades', 'UPGRADES'], ['goods', 'GOODS'], ['honeys', 'HONEYS'], ['lots', 'LOTS'], ['visitorKinds', 'VISITOR KINDS'],
  ['roles', 'STAFF ROLES'], ['weathers', 'WEATHERS'], ['months', 'BLOOM MONTHS'], ['years', 'YEARS'],
];

const HOW_TO = [
  ['Plant the meadow', 'Flowers feed every hive whose bees can reach them. Each flower blooms in its own months.'],
  ['Keep hives', 'Hives turn bloom into honey. A Honey House spins it into jars and wax.'],
  ['Work and sell', 'Works make candles, mead and cakes; shops on the high street sell to visitors.'],
  ['Price it fair', 'Too dear and visitors walk away; too cheap and you give coin away. Demand moves every month.'],
  ['Mind the winter', 'In autumn, LEAVE enough honey in every hive. Take too much and it starves in Deepwinter.'],
];

function wordmark() {
  const bee = icon('bee').replace(/<svg[^>]*>|<\/svg>/g, '');
  return `<svg class="wordmark" viewBox="0 0 860 200" aria-label="Skepworth">
    <defs>
      <linearGradient id="wm-gold" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ffe7a0"/><stop offset="0.45" stop-color="#f7bd34"/><stop offset="1" stop-color="#d9890b"/>
      </linearGradient>
    </defs>
    <path class="wm-trail" d="M24 150 C 70 96, 130 196, 190 128 S 300 30, 352 70 S 520 40, 612 20" fill="none"/>
    <text x="430" y="172" text-anchor="middle" class="wm-shadow">SKEPWORTH</text>
    <text x="430" y="164" text-anchor="middle" class="wm-text" fill="url(#wm-gold)">SKEPWORTH</text>
    <g transform="translate(606 -6) rotate(14) scale(2.5)">${bee}</g>
  </svg>`;
}

export function createTitleScreen(actions) {
  const root = el('div', 'screen title-screen off');
  root.innerHTML = `
    <div class="title-veil"></div>
    <div class="title-top">
      ${wordmark()}
      <div class="ribbon"><span>BLOOM FEEDS THE HIVE</span><i>·</i><span>THE HIVE FEEDS THE STREET</span></div>
      <div class="claims"></div>
    </div>
    <div class="title-bottom">
      <div class="title-menu">
        <button class="tbtn gold" data-act="new">${icon('bee')}NEW VILLAGE</button>
        <button class="tbtn" data-act="continue">CONTINUE</button>
        <button class="tbtn" data-act="how">HOW TO PLAY</button>
        <button class="tbtn" data-act="almanac">ALMANAC</button>
      </div>
      <div class="charters"></div>
    </div>
    <div class="howto card off">
      <div class="howto-h">HOW TO PLAY<button class="iclose" data-act="how-close">×</button></div>
      <ol>${HOW_TO.map(([h, t]) => `<li><b>${h}</b><span>${t}</span></li>`).join('')}</ol>
      <p class="howto-rule">Honey sells, but honey also keeps the hive alive through winter.</p>
    </div>`;

  const claims = root.querySelector('.claims');
  const charters = root.querySelector('.charters');
  const howto = root.querySelector('.howto');
  let picked = null;
  let lastKey = '';
  let list = [];

  root.addEventListener('click', (e) => {
    const card = e.target.closest('.charter');
    const btn = e.target.closest('[data-act]');
    if (btn?.dataset.act === 'begin' && card) { actions.newRun?.(card.dataset.id); return; }
    if (card) { picked = card.dataset.id; paintPicked(); return; }
    if (!btn) return;
    const a = btn.dataset.act;
    if (a === 'new') actions.newRun?.(picked || list[0]?.id);
    else if (a === 'continue') actions.continueRun?.();
    else if (a === 'almanac') actions.openAlmanac?.();
    else if (a === 'how') howto.classList.toggle('off');
    else if (a === 'how-close') howto.classList.add('off');
  });

  function paintPicked() {
    for (const c of charters.querySelectorAll('.charter')) c.classList.toggle('on', c.dataset.id === picked);
  }

  function update(state) {
    list = state.charters || [];
    const counts = state.counts || {};
    const key = `${list.map((c) => c.id + c.money).join()}|${JSON.stringify(counts)}`;
    if (key === lastKey) return;
    lastKey = key;
    claims.innerHTML = CLAIMS.filter(([k]) => counts[k] != null).map(([k, label]) => `<span><b>${counts[k]}</b> ${label}</span>`).join('<i>·</i>');
    if (!picked && list.length) picked = list[0].id;
    charters.innerHTML = list.slice(0, 3).map((c) => `<div class="charter card" data-id="${esc(c.id)}">
        <div class="charter-h"><b>${esc(c.name)}</b><span class="mny">${icon('coin', 'ico mny-coin')}${coins(c.money)}</span></div>
        <p>${esc(c.desc)}</p>
        <ul>${(c.perks || []).slice(0, 3).map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
        <button class="tbtn small" data-act="begin">BEGIN HERE</button></div>`).join('');
    paintPicked();
  }

  return { el: root, update, open: () => howto.classList.add('off') };
}
