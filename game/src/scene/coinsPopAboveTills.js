// Every sale the sim reports (an fx item of kind 'coin') pops a little fountain of spinning gold
// coins up out of that shop's till, with its takings ("+8") rising in gold beside them. Each
// fountain is a pure function of its age, so a page that opens on a staged scene can show every
// recent sale already mid-flight, and a frozen scene (a screenshot, the title backdrop) keeps
// replaying its latest sales in a staggered loop so coins are always in the air.

import * as THREE from '../../vendor/three.module.min.js';
import { lotById } from '../data/thirtyFiveHoneycombLots.js';
import { groundHeight } from '../sim/hillAndHighStreetLayout.js';

const MAX = 320;
const LIFE = 1.3;             // seconds a fountain stays in the air
const SECONDS_PER_HOUR = 3;   // how long a game hour lasts at 1x (for ageing sales already on the books)
const REPLAY_IN_AIR = 11;     // fountains aloft at once while a frozen scene replays its sales
const GRAVITY = -8;
const MAX_TEXTS = 9;

const dummy = new THREE.Object3D();

function sparkTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,240,180,0.9)');
  g.addColorStop(0.35, 'rgba(255,200,60,0.35)');
  g.addColorStop(1, 'rgba(255,190,40,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}

// "+8" in honey gold with a brown outline, cached per text
const textCache = new Map();
function textTexture(text) {
  let t = textCache.get(text);
  if (t) return t;
  const c = document.createElement('canvas');
  c.width = 128; c.height = 64;
  const x = c.getContext('2d');
  x.font = '800 46px Fraunces, Georgia, serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.lineJoin = 'round';
  x.lineWidth = 9;
  x.strokeStyle = '#5a3216';
  x.strokeText(text, 64, 34);
  x.fillStyle = '#ffd23f';
  x.fillText(text, 64, 34);
  t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  textCache.set(text, t);
  return t;
}

// a repeatable 0..1 from an fx id and a salt
function jitter(id, salt) {
  const v = Math.sin((Number(id) || 0) * 12.9898 + salt * 78.233) * 43758.5453;
  return v - Math.floor(v);
}

export function createCoinsPopAboveTills(scene) {
  // bright faces and a darker milled edge, so a spinning coin flickers like a real one
  const geo = new THREE.CylinderGeometry(0.34, 0.34, 0.09, 18).rotateX(Math.PI / 2);
  const face = new THREE.MeshLambertMaterial({ color: '#ffd23f', emissive: new THREE.Color('#e09a10'), emissiveIntensity: 0.75 });
  const edge = new THREE.MeshLambertMaterial({ color: '#b97408', emissive: new THREE.Color('#6a3d00'), emissiveIntensity: 0.4 });
  const coins = new THREE.InstancedMesh(geo, [edge, face, face], MAX);
  coins.count = 0;
  coins.frustumCulled = false;
  scene.add(coins);
  // a warm sparkle riding on each coin
  const glowPos = new Float32Array(MAX * 3);
  const glowGeo = new THREE.BufferGeometry();
  glowGeo.setAttribute('position', new THREE.BufferAttribute(glowPos, 3));
  const glow = new THREE.Points(glowGeo, new THREE.PointsMaterial({
    color: '#ffd45a', size: 10 * Math.min(window.devicePixelRatio || 1, 2), sizeAttenuation: false, map: sparkTexture(),
    transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  glow.frustumCulled = false;
  scene.add(glow);
  const texts = Array.from({ length: MAX_TEXTS }, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: textTexture('+1'), transparent: true, depthWrite: false, depthTest: false }));
    s.renderOrder = 5;
    s.visible = false;
    scene.add(s);
    return s;
  });

  const born = new Map();   // fx id -> real time of the sale
  let now = 0, still = 0, lastClock = null;
  let n = 0, tn = 0, size = 1, textH = 1;

  // where a sale's coins spring from: the counter at the front of the shop
  function tillOf(f) {
    const lot = f.lot ? lotById(f.lot) : null;
    // spread a busy shop's sales along its counter so fountains don't stack into one blob
    const x = (lot ? lot.x : f.x ?? 0) + (jitter(f.id, 31) - 0.5) * 2.2;
    const z = (lot ? (lot.zone === 'street' ? lot.z + 1.5 : lot.z + 0.6) : f.z ?? 0) + (jitter(f.id, 37) - 0.5) * 0.4;
    return { x, y: groundHeight(x, z) + 1.5, z };
  }

  // draw one fountain at a given age: 3-5 coins leaving a beat apart, plus its takings
  function fountain(f, age) {
    const p = tillOf(f);
    const count = 3 + Math.floor(jitter(f.id, 1) * 3);
    for (let k = 0; k < count && n < MAX; k++) {
      const t = age - k * 0.08;
      if (t < 0 || t > LIFE) continue;
      const vx = (jitter(f.id, 2 + k) - 0.5) * 1.8, vz = (jitter(f.id, 9 + k) - 0.5) * 1.0, vy = 4.4 + jitter(f.id, 17 + k) * 1.1;
      const x = p.x + vx * t, y = p.y + vy * t + 0.5 * GRAVITY * t * t, z = p.z + vz * t;
      const fade = t > LIFE * 0.72 ? 1 - (t - LIFE * 0.72) / (LIFE * 0.28) : Math.min(1, t * 9);
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, t * 12 + k, 0);
      dummy.scale.setScalar(Math.max(0.01, fade) * 1.1 * size);
      dummy.updateMatrix();
      glowPos[n * 3] = x; glowPos[n * 3 + 1] = y; glowPos[n * 3 + 2] = z;
      coins.setMatrixAt(n++, dummy.matrix);
    }
    if (tn < MAX_TEXTS && f.text && age < LIFE && jitter(f.id, 5) < 0.7) {
      const s = texts[tn++];
      const k = age / LIFE;
      s.visible = true;
      s.material.map = textTexture(f.text);
      s.material.opacity = k < 0.12 ? k / 0.12 : k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1;
      s.position.set(p.x + 0.55 * size, p.y + 0.5 + k * 1.3, p.z);
      s.scale.set(textH * 2, textH, 1);
    }
  }

  function update(state, dt, viewHalf = 14) {
    now += dt;
    size = 0.55 + 0.45 * Math.max(0, Math.min(1, (viewHalf - 4) / 9));
    textH = viewHalf * 0.068;
    // a scene whose clock has stopped: a staged screenshot, or the title backdrop
    if (state.clock === lastClock) still += dt; else still = 0;
    lastClock = state.clock;
    const replay = state.shotView != null || (state.mode === 'title' && still > 1);
    n = 0; tn = 0;
    const fx = state.fx || [];
    if (replay) {
      // stagger the latest sales round a loop so a steady dozen fountains are always aloft
      const list = [];
      for (let i = fx.length - 1; i >= 0 && list.length < 60; i--) if (fx[i].kind === 'coin') list.push(fx[i]);
      const N = list.length;
      // a close view of one shop shows only a few fountains at a time
      const inAir = viewHalf < 8 ? 3 : REPLAY_IN_AIR;
      const period = Math.max(2.4, (LIFE * N) / inAir);
      for (let i = 0; i < N; i++) {
        const age = (now + (i * period) / N) % period;
        if (age < LIFE) fountain(list[i], age);
      }
    } else {
      for (let i = 0; i < fx.length; i++) {
        const f = fx[i];
        if (f.kind !== 'coin') continue;
        // a sale seen for the first time is aged by how long ago it happened on the sim clock
        if (!born.has(f.id)) born.set(f.id, now - Math.max(0, ((state.clock ?? 0) - (f.t0 ?? state.clock ?? 0)) * SECONDS_PER_HOUR));
        const age = now - born.get(f.id);
        if (age < LIFE) fountain(f, age);
      }
      if (born.size > 500) {
        const keep = new Set(fx.map((f) => f.id));
        for (const id of born.keys()) if (!keep.has(id)) born.delete(id);
      }
    }
    coins.count = n;
    coins.instanceMatrix.needsUpdate = true;
    glowGeo.setDrawRange(0, n);
    glowGeo.attributes.position.needsUpdate = true;
    for (let i = tn; i < MAX_TEXTS; i++) texts[i].visible = false;
  }

  return { update };
}
