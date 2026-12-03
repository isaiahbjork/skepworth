// Labels pinned over the diorama with world.project(): one small pill per building (its name and
// its one status), "DEED 240" prices on lots you could build on while a building is in hand, and a
// few visitors' speech bubbles. At most ~9 labels show, the most urgent first (lot.b.tagPriority),
// never overlapping each other or a HUD card, so the village itself stays the picture.

import { groundHeight } from '../sim/hillAndHighStreetLayout.js';
import { BUILDINGS } from '../data/eighteenBuildingsThreeLevels.js';
import { coins, esc, el } from './numberFormat.js';

const ROOF = { tallhive: 3.6, markethall: 3.4, chandlery: 3.4, honeyhouse: 3.0, tearoom: 2.8, bakehouse: 2.8, wasptrap: 3.4,
  coachstop: 2.4, meadery: 2.0, stall: 2.4, boxhive: 2.2, skep: 1.8, orchard: 2.8, sunflower: 2.4 };
const MAX_TAGS = 7;        // building pills on screen at once (the selected one always shows)
const MAX_BUBBLES = 2;     // speech bubbles, each with a different line
const MAX_FLOOR_BUBBLES = 6;
const PANELS = '.strip, .dayledger, .inspector, .rule-banner > *, .avoidable, .buildbar, .floor-panel, .floor-side';

function pillHtml(lot) {
  const b = lot.b;
  const t = (b.tags || [])[0];
  const status = t ? `<span class="wt-chip ${t.tone || 'info'}">${esc(t.text)}</span>` : '';
  return `<b>${esc(b.name || BUILDINGS[b.type]?.name || b.type)}</b>${status}`;
}

// selected and hovered first, then the sim's own urgency, bad news above good
function priorityOf(lot, state) {
  if (lot.id === state.selected) return 100;
  if (lot.id === state.hover) return 90;
  const t = (lot.b.tags || [])[0];
  return 10 * (lot.b.tagPriority ?? 1) + (t?.tone === 'bad' ? 5 : t?.tone === 'warn' ? 3 : 0);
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

  function collect(state) {
    const placing = state.buildType ? BUILDINGS[state.buildType] : null;
    const zone = placing ? (placing.group === 'forage' || placing.group === 'hive' ? 'meadow' : placing.group === 'service' ? 'any' : 'street') : null;
    const fitsZone = (lot) => zone && (zone === 'any' || zone === lot.zone);
    const floor = state.mode === 'floor';
    const items = [];
    for (const lot of state.lots || []) {
      const focus = lot.id === state.selected || lot.id === state.hover;
      if (floor && lot.id !== state.selected) continue;
      if (lot.b) {
        const tone = (lot.b.tags || [])[0]?.tone;
        // flowers speak only when something is wrong (or when you point at them)
        if (!focus && BUILDINGS[lot.b.type]?.group === 'forage' && tone !== 'bad') continue;
        const t = entry(tags, lot.id, 'wtag');
        setContent(t, `b|${lot.b.name}|${focus}|${JSON.stringify((lot.b.tags || [])[0] || null)}`, pillHtml(lot), `wtag${focus ? ' focus' : ''}`);
        t.el.dataset.lot = lot.id;
        items.push({ t, lot, y: ROOF[lot.b.type] ?? 2.2, pri: priorityOf(lot, state), kind: 'tag' });
      } else if (focus || fitsZone(lot)) {
        // deeds and free plots only while a building is in hand, or under the pointer
        const t = entry(tags, lot.id, 'wtag deed');
        const html = lot.owned ? 'BUILD HERE' : `<span class="deed-k">DEED</span>${coins(lot.price)}`;
        setContent(t, `d|${lot.owned}|${lot.price}|${focus}`, html, `wtag deed fits${lot.owned ? ' free' : ''}${focus ? ' focus' : ''}`);
        t.el.dataset.lot = lot.id;
        items.push({ t, lot, y: 0.5, pri: focus ? 95 : 8, kind: 'deed' });
      }
    }
    const said = new Set();
    for (const v of state.visitors || []) {
      if (!v.bubble || said.has(v.bubble.text) || said.size >= (floor ? MAX_FLOOR_BUBBLES : MAX_BUBBLES)) continue;
      said.add(v.bubble.text);
      const t = entry(bubbles, v.id, 'wbubble');
      setContent(t, `${v.bubble.text}|${v.bubble.tone}`, esc(v.bubble.text), `wbubble ${v.bubble.tone || 'info'}`);
      items.push({ t, lot: v, y: 1.5, pri: 25, kind: 'bubble' });
    }
    return items;
  }

  function update(state, world) {
    if (!world?.project) return;
    for (const t of tags.values()) t.alive = false;
    for (const t of bubbles.values()) t.alive = false;
    const items = collect(state).sort((a, b) => b.pri - a.pri);

    // HUD cards count as already placed, so no label peeks out half-covered from under a panel
    const W = root.clientWidth || window.innerWidth;
    const origin = root.getBoundingClientRect();
    const panels = [...(root.parentElement?.querySelectorAll(PANELS) || [])].map((n) => n.getBoundingClientRect())
      .filter((r) => r.width > 0).map((r) => ({ x: r.left - origin.left, y: r.top - origin.top, w: r.width, h: r.height }));
    const placed = [];
    const hits = (r, list) => list.some((q) => r.x < q.x + q.w + 4 && q.x < r.x + r.w + 4 && r.y < q.y + q.h + 3 && q.y < r.y + r.h + 3);
    let pills = 0;
    for (const it of items) {
      if (!it.t.w) { it.t.w = it.t.el.offsetWidth; it.t.h = it.t.el.offsetHeight; }
      const p = world.project(it.lot.x, groundHeight(it.lot.x, it.lot.z) + it.y, it.lot.z);
      const r = { x: p.x - it.t.w / 2, y: p.y - it.t.h, w: it.t.w, h: it.t.h };
      const off = !p.visible || r.x < 0 || r.x + r.w > W || r.y < 0;
      const room = it.kind !== 'tag' || it.pri >= 90 || pills < MAX_TAGS;
      const show = room && !off && !hits(r, panels) && !hits(r, placed);
      if (show) { placed.push(r); if (it.kind === 'tag') pills++; }
      it.t.el.style.transform = `translate(${r.x.toFixed(1)}px, ${r.y.toFixed(1)}px)`;
      it.t.el.style.visibility = show ? 'visible' : 'hidden';
    }

    for (const map of [tags, bubbles]) {
      for (const [id, t] of map) if (!t.alive) { t.el.remove(); map.delete(id); }
    }
  }

  return { el: root, update };
}
