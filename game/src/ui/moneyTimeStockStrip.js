// The one strip across the top of the play screen: money, time, weather, stock, stars and speed.
// Everything the player checks every few seconds lives here, in one row, nowhere else.

import { icon, weatherIcon, starRow } from './drawnIcons.js';
import { signed, clock, setText, el } from './numberFormat.js';

const SEASON_COLORS = ['#7cc35a', '#f2b632', '#e0793a', '#8cb8d9'];
const STOCK = [
  { id: 'jars', icon: 'jar', label: 'JARS' },
  { id: 'wax', icon: 'wax', label: 'WAX' },
  { id: 'candles', icon: 'candle', label: 'CANDLES' },
  { id: 'mead', icon: 'mead', label: 'MEAD' },
  { id: 'cakes', icon: 'cake', label: 'CAKES' },
  { id: 'sugar', icon: 'sugar', label: 'SUGAR' },
];
const SPEEDS = [0, 1, 2, 4];

// a little dial: four season wedges and a hand pointing at this month
function seasonDial(month) {
  const r = 10;
  let wedges = '';
  for (let i = 0; i < 4; i++) {
    const a0 = (i / 4) * Math.PI * 2 - Math.PI / 2;
    const a1 = ((i + 1) / 4) * Math.PI * 2 - Math.PI / 2;
    const p = (a) => `${(12 + r * Math.cos(a)).toFixed(2)} ${(12 + r * Math.sin(a)).toFixed(2)}`;
    wedges += `<path d="M12 12L${p(a0)}A${r} ${r} 0 0 1 ${p(a1)}z" fill="${SEASON_COLORS[i]}"/>`;
  }
  const a = ((month + 0.5) / 12) * Math.PI * 2 - Math.PI / 2;
  const hx = (12 + 8.4 * Math.cos(a)).toFixed(2);
  const hy = (12 + 8.4 * Math.sin(a)).toFixed(2);
  return `<svg class="dial" viewBox="0 0 24 24" aria-hidden="true">${wedges}
    <circle cx="12" cy="12" r="${r}" fill="none" stroke="#3b2414" stroke-width="1.5"/>
    <path d="M12 12L${hx} ${hy}" stroke="#3b2414" stroke-width="2.2" stroke-linecap="round"/>
    <circle cx="12" cy="12" r="2" fill="#3b2414"/></svg>`;
}

export function createMoneyTimeStockStrip(actions) {
  const root = el('div', 'strip card');
  root.innerHTML = `
    <div class="strip-logo">${icon('bee', 'ico logo-bee')}<span class="logo-txt"><b>SKEPWORTH</b><span class="strip-stars"></span></span></div>
    <div class="strip-cell strip-money" title="Money">
      <span class="till">${icon('coin', 'ico till-coin')}<b class="money-value">0</b></span>
      <span class="money-today"></span>
    </div>
    <div class="strip-cell strip-time">
      <span class="dial-slot"></span>
      <span class="time-text"><b class="time-date"></b><span class="time-clock"></span></span>
      <span class="frost hidden">${icon('frost', 'ico frost-ico')}<span><small>FROST IN</small><b></b></span></span>
    </div>
    <div class="strip-cell strip-weather">
      <span class="wx-now"></span>
      <span class="wx-text"><b class="wx-name"></b><span class="wx-next"></span></span>
    </div>
    <div class="strip-cell strip-stock">${STOCK.map((g) => `
      <span class="chip" data-good="${g.id}" title="${g.label}">${icon(g.icon)}<b>0</b><i></i></span>`).join('')}
    </div>
    <div class="strip-cell strip-speed">${SPEEDS.map((n) => `
      <button class="spd" data-speed="${n}" title="${n ? n + 'x speed' : 'Pause (Space)'}">${n ? `${n}<small>×</small>` : icon('pause')}</button>`).join('')}
    </div>`;

  const $ = (s) => root.querySelector(s);
  const parts = {
    moneyValue: $('.money-value'), moneyToday: $('.money-today'), dial: $('.dial-slot'), date: $('.time-date'),
    clock: $('.time-clock'), frost: $('.frost'), wxNow: $('.wx-now'), wxName: $('.wx-name'), wxNext: $('.wx-next'), stars: $('.strip-stars'),
  };
  const chips = Object.fromEntries(STOCK.map((g) => [g.id, root.querySelector(`[data-good="${g.id}"]`)]));
  const speedButtons = [...root.querySelectorAll('.spd')];
  root.querySelector('.strip-speed').addEventListener('click', (e) => {
    const b = e.target.closest('.spd');
    if (b) actions.speed?.(Number(b.dataset.speed));
  });

  const memo = {};
  function once(key, value, fn) {
    if (memo[key] === value) return;
    memo[key] = value;
    fn(value);
  }

  function update(state) {
    const t = state.time || {};
    const today = state.ledger?.today?.net ?? ((state.today?.income || 0) - (state.today?.costs || 0));
    once('today', Math.round(today), (v) => {
      parts.moneyToday.className = `money-today ${v >= 0 ? 'good' : 'bad'}`;
      parts.moneyToday.textContent = `${signed(v)} today`;
    });
    once('month', t.month, (m) => (parts.dial.innerHTML = seasonDial(m || 0)));
    setText(parts.date, `${(t.monthName || '').toUpperCase()} ${t.dayOfMonth || 1}/4`);
    setText(parts.clock, `YEAR ${t.year || 1} · ${clock(t.hour)}`);
    const w = state.weather || {};
    const tm = state.tomorrow || {};
    once('wx', `${w.id}|${tm.id}`, () => {
      parts.wxNow.innerHTML = weatherIcon(w, 'ico wx-big');
      parts.wxName.textContent = w.name || '';
      parts.wxNext.innerHTML = `then ${weatherIcon(tm, 'ico wx-small')}`;
      parts.wxNext.title = `Tomorrow: ${tm.name || ''}`;
    });
    // the countdown that frames the winter-stores decision: days until the Frost month
    const frostIn = t.season === 'winter' ? null : t.frostIn;
    once('frost', frostIn, (d) => {
      parts.frost.classList.toggle('hidden', !(d > 0));
      parts.frost.classList.toggle('near', d > 0 && d <= 8);
      parts.frost.querySelector('b').textContent = `${d} ${d === 1 ? 'DAY' : 'DAYS'}`;
    });
    const s = state.stock || {};
    for (const g of STOCK) {
      const n = Math.floor(s[g.id] || 0);
      const aging = g.id === 'mead' ? Math.floor(s.meadAging || 0) : 0;
      once(`st_${g.id}`, `${n}|${aging}`, () => {
        const chip = chips[g.id];
        chip.querySelector('b').textContent = n >= 10000 ? `${Math.round(n / 1000)}k` : String(n);
        chip.querySelector('i').textContent = aging ? `+${aging}` : '';
        chip.classList.toggle('empty', n <= 0);
      });
    }
    once('stars', Math.round((state.stars || 0) * 2), (v) => (parts.stars.innerHTML = starRow(v / 2)));
    once('speed', t.speed, (sp) => speedButtons.forEach((b) => b.classList.toggle('on', Number(b.dataset.speed) === sp)));
  }

  return { el: root, update, moneyEl: parts.moneyValue, tillEl: root.querySelector('.till') };
}
