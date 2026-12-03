// Keyboard shortcuts for every screen. Each key we handle calls preventDefault() so main.js
// (which skips e.defaultPrevented) never acts on it twice. Digits are building keys, never speed.

import { BUILDINGS, BUILD_ORDER } from '../data/eighteenBuildingsThreeLevels.js';

const SPEED_STEPS = [0, 1, 2, 4];
const SHOP_GROUPS = ['shop', 'works'];

export function bindKeyboard(actions, getState, getScreen) {
  let lastRunningSpeed = 1;
  const keyToType = {};
  for (const t of BUILD_ORDER) if (BUILDINGS[t].key) keyToType[BUILDINGS[t].key.toUpperCase()] = t;

  function selectedLot(state) {
    return state.selected ? state.lots?.find((l) => l.id === state.selected) : null;
  }

  function onKey(e) {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    const state = getState();
    if (!state) return;
    const screen = getScreen();
    const k = e.key.length === 1 ? e.key.toUpperCase() : e.key;
    const speed = state.time?.speed ?? 1;
    if (speed) lastRunningSpeed = speed;
    let handled = true;

    if (k === 'Escape') actions.close?.();
    else if (screen === 'title') handled = false;
    else if (k === ' ') actions.speed?.(speed ? 0 : lastRunningSpeed);
    else if (k === '+' || k === '=') actions.speed?.(SPEED_STEPS[Math.min(3, SPEED_STEPS.indexOf(speed) + 1)] ?? 1);
    else if (k === '-' || k === '_') actions.speed?.(SPEED_STEPS[Math.max(0, SPEED_STEPS.indexOf(speed) - 1)] ?? 0);
    else if (k === 'L') (screen === 'profit' ? actions.close?.() : actions.openProfit?.());
    else if (k === 'H') (screen === 'almanac' ? actions.close?.() : actions.openAlmanac?.());
    else if (k === 'O') {
      const lot = selectedLot(state);
      if (screen === 'floor') actions.close?.();
      else if (lot?.b && SHOP_GROUPS.includes(BUILDINGS[lot.b.type]?.group)) actions.openFloor?.(lot.id);
      else handled = false;
    } else if (k === 'U') {
      if (state.selected) actions.upgrade?.(state.selected);
      else handled = false;
    } else if (screen === 'play' && keyToType[k]) actions.build?.(keyToType[k]);
    else handled = false;

    if (handled) e.preventDefault();
  }

  window.addEventListener('keydown', onKey);
  return () => window.removeEventListener('keydown', onKey);
}
