// Every sale the sim reports (an fx item of kind 'coin') pops a little fountain of spinning gold
// coins up out of that lot's till; they arc, glint and shrink away. Ids are remembered so each
// sale pops exactly once, and the fx already waiting when the world starts are skipped.

import * as THREE from '../../vendor/three.module.min.js';
import { lotById } from '../data/lots.js';
import { groundHeight, doorOf } from '../sim/layout.js';

const MAX = 120;
const LIFE = 1.6;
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

export function createCoinsPopAboveTills(scene) {
  const geo = new THREE.CylinderGeometry(0.3, 0.3, 0.08, 18).rotateX(Math.PI / 2);
  const mat = new THREE.MeshLambertMaterial({ color: '#ffcc33', emissive: new THREE.Color('#d48a00'), emissiveIntensity: 0.7 });
  const coins = new THREE.InstancedMesh(geo, mat, MAX);
  coins.count = 0;
  coins.frustumCulled = false;
  coins.castShadow = false;
  scene.add(coins);
  // a warm sparkle riding on each coin
  const glowPos = new Float32Array(MAX * 3);
  const glowGeo = new THREE.BufferGeometry();
  glowGeo.setAttribute('position', new THREE.BufferAttribute(glowPos, 3));
  const glow = new THREE.Points(glowGeo, new THREE.PointsMaterial({
    color: '#ffd45a', size: 18 * Math.min(window.devicePixelRatio || 1, 2), sizeAttenuation: false, map: sparkTexture(),
    transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  glow.frustumCulled = false;
  scene.add(glow);

  const pool = Array.from({ length: MAX }, () => ({ live: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, age: 0, spin: 0 }));
  const seen = new Set();
  let primed = false;
  let next = 0;

  function spawn(x, y, z, n) {
    for (let i = 0; i < n; i++) {
      const c = pool[next];
      next = (next + 1) % MAX;
      c.live = true;
      c.x = x + (Math.random() - 0.5) * 0.4; c.y = y; c.z = z + (Math.random() - 0.5) * 0.4;
      c.vx = (Math.random() - 0.5) * 1.8; c.vz = (Math.random() - 0.5) * 1.2; c.vy = 4.2 + Math.random() * 1.4;
      c.age = -i * 0.08;
      c.spin = Math.random() * 6;
    }
  }

  function update(state, dt, viewHalf = 14) {
    const size = 0.55 + 0.45 * Math.max(0, Math.min(1, (viewHalf - 4) / 9));
    const fx = state.fx || [];
    for (let i = 0; i < fx.length; i++) {
      const f = fx[i];
      if (f.kind !== 'coin' || seen.has(f.id)) continue;
      seen.add(f.id);
      if (!primed) continue;
      // coins spring from the till at the shop's door
      const lot = f.lot ? lotById(f.lot) : null;
      const till = lot && lot.zone === 'street' ? doorOf(lot) : null;
      const x = till ? till.x : f.x ?? lot?.x ?? 0, z = till ? (till.z + lot.z) / 2 : f.z ?? lot?.z ?? 0;
      spawn(x, groundHeight(x, z) + 1.4, z, 4);
    }
    primed = true;
    if (seen.size > 600) {
      seen.clear();
      for (const f of fx) seen.add(f.id);
    }
    let n = 0;
    for (const c of pool) {
      if (!c.live) continue;
      c.age += dt;
      if (c.age < 0) continue;
      if (c.age > LIFE) { c.live = false; continue; }
      c.vy -= 8 * dt;
      c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt;
      c.spin += dt * 12;
      const fade = c.age > LIFE * 0.7 ? 1 - (c.age - LIFE * 0.7) / (LIFE * 0.3) : Math.min(1, c.age * 8);
      dummy.position.set(c.x, c.y, c.z);
      dummy.rotation.set(0, c.spin, 0);
      dummy.scale.setScalar(Math.max(0.01, fade) * 1.1 * size);
      dummy.updateMatrix();
      glowPos[n * 3] = c.x; glowPos[n * 3 + 1] = c.y; glowPos[n * 3 + 2] = c.z;
      coins.setMatrixAt(n++, dummy.matrix);
    }
    coins.count = n;
    glowGeo.setDrawRange(0, n);
    glowGeo.attributes.position.needsUpdate = true;
    coins.instanceMatrix.needsUpdate = true;
  }

  return { update };
}
