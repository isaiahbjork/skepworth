// The keeper's almanac: the whole catalogue on one page. Every building with its cost, upkeep and
// three level names; which flower blooms in which month; what each kind of visitor wants and
// will pay; and the thirty medals, won or still to win.

import { BUILDINGS, BUILD_ORDER, GROUPS } from '../data/eighteenBuildingsThreeLevels.js';
import { MONTHS } from '../data/twelveBloomMonths.js';
import { VISITOR_KINDS } from '../data/eightVisitorKinds.js';
import { buildingIcon } from './buildingIcons.js';
import { icon, goodIcon } from './drawnIcons.js';
import { coins, el, esc } from './numberFormat.js';

const FLOWERS = ['orchard', 'clover', 'wildflower', 'lavender', 'sunflower', 'heather'];
// calendar ink for flowers whose catalog colour is too pale to read as a heat cell
const CAL_COLOR = { clover: '#d9739f', orchard: '#e0709c' };

function buildingCard(t) {
  const b = BUILDINGS[t];
  const levels = b.levels.map((lv, i) => `<li><i>${i + 1}</i><span>${esc(lv.name)}</span>${i ? `<b>${coins(lv.cost)}</b>` : ''}</li>`).join('');
  return `<div class="acard acard-${b.group}">${buildingIcon(t, 'bico acard-ico')}
    <b class="acard-name">${esc(b.name)}</b>
    <span class="acard-cost">${icon('coin', 'ico')}<b>${coins(b.cost)}</b><small>+${b.upkeep}/day</small></span>
    <p class="acard-desc">${esc(b.desc)}</p>
    <ol>${levels}</ol></div>`;
}

function bloomCalendar() {
  const head = MONTHS.map((m) => `<span class="cal-m">${esc(m.name.slice(0, 3))}</span>`).join('');
  const rows = FLOWERS.map((f) => {
    const cells = MONTHS.map((m) => {
      const v = m.bloom[f] || 0;
      return `<span class="cal-c" style="--v:${v.toFixed(2)};--c:${CAL_COLOR[f] || BUILDINGS[f].color}" title="${esc(m.name)} ${Math.round(v * 100)}%"></span>`;
    }).join('');
    return `<div class="cal-row">${buildingIcon(f, 'bico cal-ico')}<span class="cal-name">${esc(BUILDINGS[f].name.split(' ')[0])}</span>${cells}</div>`;
  }).join('');
  return `<div class="cal"><div class="cal-row cal-head"><span class="cal-ico"></span><span class="cal-name"></span>${head}</div>${rows}
    <div class="cal-row cal-seasons"><span class="cal-ico"></span><span class="cal-name"></span>${MONTHS.map((m) => `<span class="cal-s cal-${m.season}"></span>`).join('')}</div></div>`;
}

function visitorRows() {
  return Object.values(VISITOR_KINDS).map((k) => {
    const wants = Object.entries(k.wants).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([g]) => goodIcon(g)).join('');
    return `<div class="vrow"><i style="background:${k.color}"></i><span>${esc(k.name)}</span><span class="vrow-wants">${wants}</span>
      <b title="pays up to this much over the fair price">×${k.purse.toFixed(2)}</b>${k.coach ? '<small>by coach</small>' : '<small></small>'}</div>`;
  }).join('');
}

function medalGrid(medals) {
  return medals.map((m) => `<span class="medal ${m.got ? 'got' : ''}" title="${esc(m.name)}: ${esc(m.desc)}">${icon(m.got ? 'crown' : 'starEmpty')}</span>`).join('');
}

export function createAlmanac(actions) {
  const root = el('div', 'screen almanac-screen off');
  const groups = ['forage', 'hive', 'works', 'shop', 'service'];
  const legend = groups.map((g) => `<span class="alg alg-${g}">${GROUPS[g].name}</span>`).join('');
  root.innerHTML = `<div class="almanac-page card">
      <div class="al-head"><b>THE KEEPER'S ALMANAC</b><span class="al-legend">${legend}</span>
        <button class="ibtn small" data-act="close"><kbd>ESC</kbd>Back</button></div>
      <div class="al-grid">
        <section class="al-buildings"><h3>18 BUILDINGS · 36 UPGRADES</h3><div class="acards">${BUILD_ORDER.map(buildingCard).join('')}</div></section>
        <section class="al-side">
          <h3>BLOOM CALENDAR <span>nectar by month</span></h3>${bloomCalendar()}
          <h3>VISITORS <span>want · will pay over fair</span></h3><div class="vrows">${visitorRows()}</div>
          <h3>MEDALS <span class="medal-count"></span></h3><div class="medals"></div>
        </section>
      </div></div>`;
  const medals = root.querySelector('.medals');
  const medalCount = root.querySelector('.medal-count');
  let lastKey = '';
  root.addEventListener('click', (e) => { if (e.target.closest('[data-act="close"]')) actions.close?.(); });

  function update(state) {
    const list = state.medals || [];
    const key = list.map((m) => (m.got ? 1 : 0)).join('');
    if (key === lastKey) return;
    lastKey = key;
    medals.innerHTML = medalGrid(list);
    medalCount.textContent = `${list.filter((m) => m.got).length} of ${list.length} won`;
  }

  return { el: root, update };
}
