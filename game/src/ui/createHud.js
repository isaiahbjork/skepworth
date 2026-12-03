// The HUD's front door: builds every panel and screen once, routes each frame's state to the
// panels that are showing, and switches screens (title, play, profit, floor, almanac).
// API: createHud(root, actions) -> { update(state, world), show(screen) }

import { el } from './numberFormat.js';
import { createMoneyTimeStockStrip } from './moneyTimeStockStrip.js';
import { createRuleBanner } from './ruleBanner.js';
import { createBuildBar } from './buildBarWithCosts.js';
import { createLotInspector } from './lotInspector.js';
import { createWorldTags } from './worldTags.js';
import { createAvoidableWarning } from './avoidableWarning.js';
import { createDayLedger } from './dayLedger.js';
import { createCoinsFlyToTheTill } from './coinsFlyToTheTill.js';
import { createRisingCoinNumbers } from './risingCoinNumbers.js';
import { createTitleScreen } from './titleScreen.js';
import { createProfitScreen } from './profitScreen.js';
import { createShopFloorView } from './shopFloorView.js';
import { createAlmanac } from './almanac.js';
import { bindKeyboard } from './keyboardShortcuts.js';

const SCREENS = ['title', 'play', 'profit', 'floor', 'almanac'];
// which play-screen panels stay up on each screen (the strip keeps money and time in view on the floor)
const PLAY_PARTS = {
  play: ['strip', 'banner', 'ledger', 'inspector', 'warning', 'buildbar', 'tags', 'fx'],
  floor: ['strip', 'tags', 'fx'],
  title: [], profit: [], almanac: [],
};

export function createHud(root, actions = {}) {
  const hud = el('div', 'hud');
  root.appendChild(hud);

  const tags = createWorldTags(actions);
  const fxLayer = el('div', 'fx-layer');
  const strip = createMoneyTimeStockStrip(actions);
  const banner = createRuleBanner();
  const ledger = createDayLedger(actions);
  const inspector = createLotInspector(actions);
  const warning = createAvoidableWarning(actions);
  const buildbar = createBuildBar(actions);
  const till = createCoinsFlyToTheTill(fxLayer, strip);
  const rising = createRisingCoinNumbers(fxLayer);
  const parts = { tags, strip, banner, ledger, inspector, warning, buildbar, fx: { el: fxLayer } };

  const screens = {
    title: createTitleScreen(actions),
    profit: createProfitScreen(actions),
    floor: createShopFloorView(actions),
    almanac: createAlmanac(actions),
  };

  hud.append(tags.el, strip.el, banner.el, ledger.el, inspector.el, warning.el, buildbar.el);
  for (const s of Object.values(screens)) hud.appendChild(s.el);
  hud.appendChild(fxLayer);

  let current = null;
  let lastState = null;
  let lastWorld = null;
  let lastMode;

  function show(screen) {
    if (!SCREENS.includes(screen) || screen === current) return;
    current = screen;
    hud.dataset.screen = screen;
    const visible = PLAY_PARTS[screen];
    for (const [name, p] of Object.entries(parts)) p.el.classList.toggle('off', !visible.includes(name));
    for (const [name, s] of Object.entries(screens)) {
      s.el.classList.toggle('off', name !== screen);
      if (name === screen) s.open?.(lastState, lastWorld);
    }
  }

  function update(state, world) {
    if (!state) return;
    lastState = state;
    lastWorld = world || lastWorld;
    // follow state.mode when it changes (the sim opens the ledger at month end); an explicit
    // show() from main.js wins until the mode changes again. The camera is main.js's to move.
    if (lastMode === undefined) lastMode = state.mode;
    else if (state.mode !== lastMode) { lastMode = state.mode; show(state.mode); }
    if (!current) show(SCREENS.includes(state.mode) ? state.mode : 'play');
    const visible = PLAY_PARTS[current];
    hud.classList.toggle('has-inspector', current === 'play' && !!state.selected);
    for (const name of visible) if (name !== 'fx') parts[name].update(state, lastWorld);
    const onlyLot = current === 'floor' ? state.selected : null;
    till.update(state, lastWorld, visible.includes('fx'), onlyLot);
    rising.update(state, lastWorld, visible.includes('fx'), onlyLot);
    screens[current]?.update(state, lastWorld);
  }

  bindKeyboard(actions, () => lastState, () => current);

  return { update, show, el: hud };
}
