// Labels pinned over the diorama with world.project(): each building's name and its most urgent
// status tags, "DEED 240" price labels on lots for sale, and visitors' speech bubbles.
// Labels that would overlap are hidden, most important first, so the village never drowns in text.

import { groundHeight } from '../sim/layout.js';
import { BUILDINGS } from '../data/buildings.js';
import { coins, esc, el } from './numberFormat.js';

const ROOF = { tallhive: 3.6, markethall: 3.4, chandlery: 3.4, honeyhouse: 3.0, tearoom: 2.8, bakehouse: 2.8, wasptrap: 3.4,
  coachstop: 2.4, meadery: 2.0, stall: 2.4, boxhive: 2.2, skep: 1.8, orchard: 2.8, sunflower: 2.4 };
const TONE_RANK = { bad: 3, warn: 2, info: 1, good: 1 };
const MAX_BUBBLES = 6;
const PANELS = '.strip, .dayledger, .inspector, .rule-head, .rule-formula, .rule-event, .avoidable, .buildbar, .floor-panel, .floor-side';

function tagHtml(lot, state, full) {
  const b = lot.b;
  const tags = (b.tags || []).slice(0, full ? 2 : 1);
  const chips = tags.map((t) => `<span class="wt-chip ${t.tone || 'info'}">${esc(t.text)}</span>`).join('');
  return `<b>${esc(b.name || BUILDINGS[b.type]?.name || b.type)}</b>${chips}`;
}

function priorityOf(lot, state) {
  if (lot.id === state.selected) return 100;
  if (lot.id === state.hover) return 90;
  if (!lot.b) return 1;
  const worst = Math.max(0, ...(lot.b.tags || []).map((t) => TONE_RANK[t.tone] || 0));
  const group = BUILDINGS[lot.b.type]?.group;
  return 10 + worst * 12 + (group === 'shop' ? 6 : group === 'hive' ? 4 : 0);
}

export function createWorldTags(actions) {
  const root = el('div', 'world-tags');
  const tags = new Map();
  const bubbles = new Map();

  // labels are measured once per content change; re-measure after the web fonts arrive
  document.fonts?.ready.then(() => { for (const m of [tags, bubbles]) for (const t of m.values()) t.w = 0; });

  root.addEventListener('pointerdown', (e) => {
    const t = e.target.closest('.wtag[data-lot]');
    if (t) { e.stopPropagation(); actions.selectLot?.(t.dataset.lot); }
  });

  function entry(map, id, cls) {
    let t = map.get(id);
    if (!t) {
      t = { el: el('div', cls), key: '', w: 0, h: 0 };
      root.appendChild(t.el);
      map.set(id, t);
    }
    t.alive = true;
    return t;
  }

  function setContent(t, key, html, cls) {
    if (t.key === key) return;
    t.key = key;
    t.el.className = cls;
    t.el.innerHTML = html;
    t.w = t.el.offsetWidth;
    t.h = t.el.offsetHeight;
  }

  function update(state, world) {
    if (!world?.project) return;
    for (const t of tags.values()) t.alive = false;
    for (const t of bubbles.values()) t.alive = false;
    const placing = state.buildType ? BUILDINGS[state.buildType] : null;
    const placingZone = placing ? (placing.group === 'forage' || placing.group === 'hive' ? 'meadow' : placing.group === 'service' ? 'any' : 'street') : null;
    const items = [];

    const floor = state.mode === 'floor';
    for (const lot of state.lots || []) {
      const focus = lot.id === state.selected || lot.id === state.hover;
      if (floor && lot.id !== state.selected) continue;
      if (lot.b) {
        const t = entry(tags, lot.id, 'wtag');
        const full = focus || (lot.b.tags || []).some((x) => x.tone === 'bad');
        const key = `b|${lot.b.name}|${lot.b.type}|${full}|${focus}|${JSON.stringify(lot.b.tags || [])}`;
        setContent(t, key, tagHtml(lot, state, full), `wtag${focus ? ' focus' : ''}`);
        t.el.dataset.lot = lot.id;
        items.push({ t, lot, y: ROOF[lot.b.type] ?? 2.2, pri: priorityOf(lot, state) });
      } else if (!lot.owned) {
        const fits = placingZone && (placingZone === 'any' || placingZone === lot.zone);
        const t = entry(tags, lot.id, 'wtag deed');
        setContent(t, `d|${lot.price}|${fits}|${focus}`, `<span class="deed-k">DEED</span>${coins(lot.price)}`, `wtag deed${fits ? ' fits' : ''}${focus ? ' focus' : ''}`);
        t.el.dataset.lot = lot.id;
        items.push({ t, lot, y: 0.5, pri: focus ? 95 : fits ? 8 : 1 });
      } else if (placingZone && (placingZone === 'any' || placingZone === lot.zone)) {
        const t = entry(tags, lot.id, 'wtag deed');
        setContent(t, 'free', 'BUILD HERE', 'wtag deed fits free');
        t.el.dataset.lot = lot.id;
        items.push({ t, lot, y: 0.5, pri: 9 });
      }
    }

    let shown = 0;
    for (const v of state.visitors || []) {
      if (!v.bubble || shown >= (floor ? MAX_BUBBLES + 4 : MAX_BUBBLES)) continue;
      shown++;
      const t = entry(bubbles, v.id, 'wbubble');
      setContent(t, `${v.bubble.text}|${v.bubble.tone}`, esc(v.bubble.text), `wbubble ${v.bubble.tone || 'info'}`);
      items.push({ t, lot: v, y: 1.5, pri: 40 });
    }

    // most important first; anything that collides with an already placed label is hidden
    items.sort((a, b) => b.pri - a.pri);
    // HUD cards count as already placed, so no label peeks out half-covered from under a panel
    const W = root.clientWidth || window.innerWidth;
    const origin = root.getBoundingClientRect();
    const panels = [...(root.parentElement?.querySelectorAll(PANELS) || [])].map((n) => n.getBoundingClientRect())
      .filter((r) => r.width > 0).map((r) => ({ x: r.left - origin.left, y: r.top - origin.top, w: r.width, h: r.height }));
    const placed = [];
    const hits = (r, list) => list.some((q) => r.x < q.x + q.w + 3 && q.x < r.x + r.w + 3 && r.y < q.y + q.h + 2 && q.y < r.y + r.h + 2);
    for (const it of items) {
      if (!it.t.w) { it.t.w = it.t.el.offsetWidth; it.t.h = it.t.el.offsetHeight; }
      const p = world.project(it.lot.x, groundHeight(it.lot.x, it.lot.z) + it.y, it.lot.z);
      const r = { x: p.x - it.t.w / 2, y: p.y - it.t.h, w: it.t.w, h: it.t.h };
      const off = !p.visible || r.x < 0 || r.x + r.w > W || r.y < 0;
      // the selected / hovered lot may overlap other labels, but nothing hides under a panel
      const show = !off && !hits(r, panels) && (it.pri >= 90 || !hits(r, placed));
      if (show) placed.push(r);
      it.t.el.style.transform = `translate(${r.x.toFixed(1)}px, ${r.y.toFixed(1)}px)`;
      it.t.el.style.visibility = show ? 'visible' : 'hidden';
    }

    for (const map of [tags, bubbles]) {
      for (const [id, t] of map) if (!t.alive) { t.el.remove(); map.delete(id); }
    }
  }

  return { el: root, update };
}
