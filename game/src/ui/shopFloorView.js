// The shop floor: the camera zooms onto one shop and a panel on the left shows who is in it —
// each customer's name, what they want, what they will pay against your price, their mood and
// what they said — plus the staff roster (skill stars, wage, train, hire) and the price controls.

import { BUILDINGS } from '../data/eighteenBuildingsThreeLevels.js';
import { ROLES } from '../data/sixStaffRoles.js';
import { VISITOR_KINDS } from '../data/eightVisitorKinds.js';
import { buildingIcon } from './buildingIcons.js';
import { icon, goodIcon, moodFace, GOODS } from './drawnIcons.js';
import { coins, el, esc } from './numberFormat.js';
import { goodsSoldAt, priceRow } from './lotInspector.js';

const MAX_CUSTOMERS = 6;
const short = (g) => GOODS.find((x) => x.id === g)?.short || g;

function customersAt(state, lot) {
  const all = state.visitors || [];
  // at the counter first, then the queue, then anyone with something to say
  const rank = (v) => (v.state === 'buy' ? 0 : v.state === 'queue' ? 1 : v.saw ? 2 : 3);
  const here = all.filter((v) => (v.lot ?? v.target) === lot.id && !v.gone).sort((a, b) => rank(a) - rank(b));
  if (here.length) return here;
  return all.map((v) => ({ v, d: Math.hypot(v.x - lot.x, v.z - lot.z) })).filter((e) => e.d < 4.5)
    .sort((a, b) => a.d - b.d).map((e) => e.v);
}

const DOING = { walk: 'walking in', queue: 'in the queue', buy: 'at the counter', sit: 'at a table', leave: 'leaving' };

// what a visitor will pay: the sim's figure once they reach the counter, else their purse x the fair price
function purseOf(state, v) {
  if (v.pay) return v.pay;
  const fair = state.fair?.[v.wants];
  const purse = VISITOR_KINDS[v.kind]?.purse;
  return fair && purse ? fair * purse : 0;
}

function customerRow(state, v) {
  const kind = VISITOR_KINDS[v.kind]?.name || v.kind;
  const price = state.prices?.[v.wants];
  const pay = purseOf(state, v);
  const dear = price != null && pay > 0 && pay < price;
  const said = v.saw || (dear ? 'Too dear!' : '');
  const tone = /dear|long|no |sold out/i.test(said) ? 'bad' : said ? 'good' : 'quiet';
  // until the sim gives a mood, the face reads what they said, else the price against the purse
  const mood = v.mood ? v.mood : tone === 'bad' ? -0.6 : tone === 'good' ? 0.6 : dear ? -0.6 : pay ? 0.4 : 0;
  return `<div class="crow">${moodFace(mood, 'ico crow-mood')}
    <span class="crow-who"><b>${esc(v.name || 'Visitor')}</b><small style="color:${esc(v.color || '')}">${esc(kind)}</small></span>
    <span class="crow-want">${v.wants ? goodIcon(v.wants) : ''}${esc(short(v.wants || ''))}</span>
    <span class="crow-pay ${dear ? 'bad' : ''}"><small>will pay</small>${pay ? pay.toFixed(1) : '—'}</span>
    <span class="crow-said ${tone}">${esc(said || DOING[v.state] || '')}</span></div>`;
}

function staffRow(s) {
  const role = ROLES[s.role]?.name || s.role;
  const skill = s.skill || 1;
  return `<div class="frow">${icon('person')}<span class="frow-who"><b>${esc(s.name)}</b><small>${esc(role)}</small></span>
    <span class="skill">${'★'.repeat(skill)}<i>${'★'.repeat(3 - skill)}</i></span><span class="frow-wage">${coins(s.wage)}/day</span>
    ${skill < 3 ? `<button class="ibtn small" data-act="train" data-id="${esc(s.id)}">Train</button>` : '<span class="frow-max">MASTER</span>'}</div>`;
}

export function createShopFloorView(actions) {
  const root = el('div', 'screen floor-screen off');
  root.innerHTML = '<div class="floor-panel card"></div><div class="floor-side card"></div>';
  const panel = root.querySelector('.floor-panel');
  const side = root.querySelector('.floor-side');
  let lot = null;
  let lastKey = '';

  root.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b || !lot) return;
    const a = b.dataset.act;
    if (a === 'price') actions.setPrice?.(b.dataset.good, Number(b.dataset.d));
    else if (a === 'train') actions.train?.(b.dataset.id);
    else if (a === 'hire') actions.hire?.(b.dataset.role, lot.id);
    else if (a === 'back') actions.close?.();
  });

  function update(state) {
    lot = state.lots?.find((l) => l.id === state.selected) || null;
    if (!lot?.b) {
      panel.innerHTML = '<p class="inote">Pick a shop, then press O.</p><button class="tbtn" data-act="back">BACK</button>';
      side.innerHTML = '';
      lastKey = '';
      return;
    }
    const def = BUILDINGS[lot.b.type];
    const crowd = customersAt(state, lot);
    const crew = (state.staff || []).filter((s) => s.lot === lot.id);
    const away = state.today?.turnedAway || {};
    const b = lot.b;
    const queue = Array.isArray(b.queue) ? b.queue.length : b.queue ?? 0;
    const key = [lot.id, b.level, queue, b.servedToday, Math.round(b.earnedToday || 0), JSON.stringify(state.prices),
      crowd.slice(0, MAX_CUSTOMERS).map((v) => `${v.id}${v.saw}${Math.round((v.mood || 0) * 4)}`).join(), crew.map((s) => s.id + s.skill).join(),
      away.price, away.queue].join('|');
    if (key === lastKey) return;
    lastKey = key;
    const role = def.role ? ROLES[def.role] : null;
    panel.innerHTML = `
      <div class="fp-head">${buildingIcon(b.type, 'bico fp-ico')}<div class="fp-title"><small>ON THE FLOOR</small><b>${esc(b.name || def.name)}</b></div>
        <button class="ibtn small" data-act="back"><kbd>ESC</kbd>Village</button></div>
      <div class="istats">
        <span class="istat ${queue > 8 ? 'warn' : ''}"><small>QUEUE</small><b>${queue}</b></span>
        <span class="istat"><small>SERVED</small><b>${b.servedToday ?? 0}</b></span>
        <span class="istat good"><small>EARNED</small><b>${coins(b.earnedToday ?? 0)}</b></span>
        <span class="istat bad"><small>WALKED OUT</small><b>${(away.price || 0) + (away.queue || 0)}</b></span>
      </div>
      <div class="fp-why">${icon('warn')}<span><b>${away.price || 0}</b> left over price · <b>${away.queue || 0}</b> over the queue today</span></div>
      <div class="isec"><div class="isec-h">CUSTOMERS<span>${crowd.length} here now</span></div>
        <div class="clist">${crowd.slice(0, MAX_CUSTOMERS).map((v) => customerRow(state, v)).join('') || '<p class="inote">Nobody in the shop right now.</p>'}</div></div>`;
    side.innerHTML = `
      <div class="isec"><div class="isec-h">STAFF ROSTER<span>${crew.length} on shift</span></div>${crew.slice(0, 4).map(staffRow).join('') || '<p class="inote bad">Nobody serving: the counter is shut.</p>'}
        ${role ? `<button class="ibtn small" data-act="hire" data-role="${role.id}">${icon('person')}Hire ${esc(role.name.toLowerCase())} · ${coins(role.wage)}/day</button>` : ''}</div>
      <div class="isec"><div class="isec-h">YOUR PRICE<span>vs the fair price</span></div>${goodsSoldAt(b).slice(0, 4).map((g) => priceRow(state, g)).join('')}</div>`;
  }

  return { el: root, update };
}
