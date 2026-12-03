// Skepworth boots here: the village sim, the 3D hill, the HUD, the clock and the mouse.

import { startVillage, step } from './sim/tickTheVillage.js';
import { createVillage } from './sim/createVillage.js';
import * as act from './sim/playerActions.js';
import { stewardDawn } from './sim/autoKeeper.js';
import { createWorld } from './scene/createWorld.js';
import { createHud } from './ui/createHud.js';
import { stageShot } from './shots.js';
import { soundsFollowTheVillage, wakeAudioOnFirstGesture, thunk, monthBell, toggleMute } from './audio/coinsAndBeeHum.js';

const SECONDS_PER_HOUR = 3; // at 1x a village day (06:00-20:00) lasts 42 seconds

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 12);
const canvas = document.getElementById('world');
if (params.get('hud') === 'compact') document.body.classList.add('hud-compact');
const world = createWorld(canvas);

let s = startVillage(createVillage('lavendervale', seed));
s.mode = 'title';
let demo = params.has('demo');
let lastAbs = s.time.abs;

const actions = {
  build: (type) => { s.buildType = s.buildType === type ? null : type; },
  selectLot: (id) => { s.selected = id; },
  buyLot: (id) => act.buyLot(s, id),
  upgrade: (id) => act.upgrade(s, id ?? s.selected),
  demolish: (id) => act.demolish(s, id ?? s.selected),
  setPrice: (good, delta) => act.setPrice(s, good, delta),
  setLeave: (id, kg) => act.setLeave(s, id, kg),
  hire: (role, id) => act.hireAt(s, role, id),
  train: (staffId) => act.train(s, staffId),
  buySugar: (kg) => act.buySugar(s, kg),
  speed: (n) => { s.time.speed = n; },
  openProfit: () => { if (s.ledger.months.length) { s.mode = 'profit'; hud.show('profit'); } },
  openFloor: (id) => { const lot = id ?? s.selected; if (lot) { s.mode = 'floor'; s.selected = lot; world.view('floor', lot); hud.show('floor'); } },
  openAlmanac: () => { s.prevMode = s.mode; s.mode = 'almanac'; hud.show('almanac'); },
  close: () => {
    if (s.mode === 'title') return;
    s.mode = 'play';
    s.buildType = null;
    world.view('overview');
    hud.show('play');
  },
  newRun: (charterId) => {
    s = startVillage(createVillage(charterId || 'lavendervale', seed));
    s.mode = 'play';
    lastAbs = s.time.abs;
    world.view('overview');
    hud.show('play');
  },
  continueRun: () => { s.mode = 'play'; world.view('overview'); hud.show('play'); },
  title: () => { s.mode = 'title'; world.view('title'); hud.show('title'); },
};

const hud = createHud(document.getElementById('hud'), actions);

// a handle for play-testing from the console: skepworth.state, skepworth.actions, skepworth.world
window.skepworth = { get state() { return s; }, actions, world };

// a staged scene for screenshots: ?shot=play|title|profit|floor|winter
const shot = params.get('shot');
if (shot) {
  s = stageShot(shot, seed, params);
  world.view(s.shotView ?? 'overview', s.shotLot ?? null, { instant: true });
  hud.show(s.shotScreen ?? 'play');
} else {
  world.view('title', null, { instant: true });
  hud.show('title');
}

// mouse: pick a lot; with a building in hand, buy the deed if needed and build
function lotAt(e) {
  return world.pick(e.clientX, e.clientY);
}
canvas.addEventListener('pointermove', (e) => { s.hover = lotAt(e); });
canvas.addEventListener('pointerdown', (e) => {
  if (s.mode !== 'play') return;
  const id = lotAt(e);
  if (!id) { s.selected = null; return; }
  const lot = act.lotOf(s, id);
  if (s.buildType) {
    if (!lot.owned && s.money >= lot.price + act.costToBuild(s, s.buildType)) act.buyLot(s, id);
    if (act.canBuildOn(lot, s.buildType) && act.build(s, s.buildType, id)) {
      thunk();
      if (!e.shiftKey) s.buildType = null;
      s.selected = id;
      return;
    }
  }
  s.selected = id;
});
canvas.addEventListener('contextmenu', (e) => { e.preventDefault(); s.buildType = null; });
window.addEventListener('keydown', (e) => {
  if (e.defaultPrevented) return;
  if (e.key === 'Escape') actions.close();
  if (e.key === 'p' || e.key === 'P') demo = !demo;
  if (e.key === 'm' || e.key === 'M') toggleMute();
});
window.addEventListener('resize', () => world.resize());
if (!params.get('shot')) wakeAudioOnFirstGesture();

const status = document.getElementById('status');
let prev = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - prev) / 1000);
  prev = now;
  if (!shot && (s.mode === 'play' || s.mode === 'floor')) {
    const hours = (dt * s.time.speed) / SECONDS_PER_HOUR;
    const res = step(s, hours);
    if (s.time.abs !== lastAbs) {
      lastAbs = s.time.abs;
      if (demo) stewardDawn(s);
      status.textContent = `${s.time.monthName} day ${s.time.dayOfMonth}, year ${s.time.year}: ${Math.round(s.money)} coin`;
    }
    if (res === 'month') {
      monthBell();
      if (demo) s.mode = 'play';
      else hud.show('profit');
    }
    if (s.mode === 'ended') hud.show('profit');
  }
  world.update(s, dt);
  hud.update(s, world);
  soundsFollowTheVillage(s);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
