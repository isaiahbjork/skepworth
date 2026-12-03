// Skepworth's sounds, all synthesised (no files): a soft coin clink for every sale at the till,
// a low bee hum that swells with the number of bees flying, a wooden thunk when something is built,
// and a bell when a month's ledger closes. The audio starts on the first click or key; M mutes.

let ctx = null;
let master = null;
let hum = null;
let muted = false;
let lastClink = 0;
let seenFx = 0;

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  hum = beeHum();
  return ctx;
}

// two detuned saws through a low-pass, wobbling like a hive at the door
function beeHum() {
  const g = ctx.createGain();
  g.gain.value = 0;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 520;
  for (const f of [196, 199.5]) {
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = f;
    const wob = ctx.createOscillator();
    const wg = ctx.createGain();
    wob.frequency.value = 5.5;
    wg.gain.value = 3;
    wob.connect(wg).connect(o.frequency);
    o.connect(lp);
    o.start();
    wob.start();
  }
  lp.connect(g).connect(master);
  return g;
}

function clink(pitch = 1) {
  const t = ctx.currentTime;
  for (const [f, d] of [[2093 * pitch, 0.12], [3136 * pitch, 0.08]]) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.value = f;
    g.gain.setValueAtTime(0.08, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + d + 0.02);
  }
}

export function thunk() {
  if (!ensure() || muted) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(180, t);
  o.frequency.exponentialRampToValueAtTime(70, t + 0.18);
  g.gain.setValueAtTime(0.3, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + 0.3);
}

export function monthBell() {
  if (!ensure() || muted) return;
  const t = ctx.currentTime;
  for (const [f, v] of [[659, 0.12], [988, 0.06], [1318, 0.03]]) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = f;
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + 1.7);
  }
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

// called every frame: clink for new sales (at most ~7 a second), hum with the bees in flight
export function soundsFollowTheVillage(s) {
  if (!ctx || muted) return;
  const now = ctx.currentTime;
  for (const fx of s.fx) {
    if (fx.id <= seenFx) continue;
    seenFx = fx.id;
    if (fx.kind === 'coin' && now - lastClink > 0.14) {
      lastClink = now;
      clink(0.9 + Math.random() * 0.25);
    }
  }
  const flying = (s.mode === 'play' || s.mode === 'floor') && s.time.light > 0.7 ? s.links.reduce((a, l) => a + l.w, 0) * s.weather.fly : 0;
  hum.gain.setTargetAtTime(Math.min(0.05, flying * 0.004), now, 0.6);
}

export function wakeAudioOnFirstGesture() {
  const go = () => { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume(); };
  window.addEventListener('pointerdown', go, { once: true });
  window.addEventListener('keydown', go, { once: true });
}
