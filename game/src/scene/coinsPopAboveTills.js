// Every sale the sim reports (an fx item of kind 'coin') pops a little fountain of spinning gold
// coins up out of that lot's till; they arc, glint and shrink away. Ids are remembered so each
// sale pops exactly once, and the fx already waiting when the world starts are skipped.

import * as THREE from '../../vendor/three.module.min.js';
import { lotById } from '../data/lots.js';
import { groundHeight } from '../sim/layout.js';

const MAX = 120;
const LIFE = 1.25;
const dummy = new THREE.Object3D();

export function createCoinsPopAboveTills(scene) {
  const geo = new THREE.CylinderGeometry(0.17, 0.17, 0.05, 16).rotateX(Math.PI / 2);
  const mat = new THREE.MeshLambertMaterial({ color: '#ffc93a', emissive: new THREE.Color('#a86a00'), emissiveIntensity: 0.55 });
  const coins = new THREE.InstancedMesh(geo, mat, MAX);
  coins.count = 0;
  coins.frustumCulled = false;
  coins.castShadow = false;
  scene.add(coins);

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
      c.vx = (Math.random() - 0.5) * 1.6; c.vz = (Math.random() - 0.5) * 1.6; c.vy = 3.4 + Math.random() * 1.4;
      c.age = -i * 0.07;
      c.spin = Math.random() * 6;
    }
  }

  function update(state, dt) {
    const fx = state.fx || [];
    for (let i = 0; i < fx.length; i++) {
      const f = fx[i];
      if (f.kind !== 'coin' || seen.has(f.id)) continue;
      seen.add(f.id);
      if (!primed) continue;
      const lot = f.lot ? lotById(f.lot) : null;
      const x = f.x ?? lot?.x ?? 0, z = f.z ?? lot?.z ?? 0;
      spawn(x, groundHeight(x, z) + 1.9, z, 3);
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
      c.vy -= 9 * dt;
      c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt;
      c.spin += dt * 12;
      const fade = c.age > LIFE * 0.7 ? 1 - (c.age - LIFE * 0.7) / (LIFE * 0.3) : Math.min(1, c.age * 8);
      dummy.position.set(c.x, c.y, c.z);
      dummy.rotation.set(0, c.spin, 0);
      dummy.scale.setScalar(Math.max(0.01, fade) * 1.1);
      dummy.updateMatrix();
      coins.setMatrixAt(n++, dummy.matrix);
    }
    coins.count = n;
    coins.instanceMatrix.needsUpdate = true;
  }

  return { update };
}
