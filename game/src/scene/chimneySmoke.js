// Soft white puffs from the chimneys of busy works: the bakehouse flue always smokes a little
// while it bakes, the chandlery's candle chimney and the steam boiler when they are busy. Puffs
// swell as they rise, lean with the wind and thin away.

import * as THREE from '../../vendor/three.module.min.js';

const MAX = 160;
const LIFE = 2.8;
const dummy = new THREE.Object3D();

export function createChimneySmoke(scene) {
  const geo = new THREE.IcosahedronGeometry(1, 1);
  const mat = new THREE.MeshLambertMaterial({ color: '#fbf7f0', transparent: true, opacity: 0.82, depthWrite: false });
  const puffs = new THREE.InstancedMesh(geo, mat, MAX);
  puffs.count = 0;
  puffs.frustumCulled = false;
  scene.add(puffs);
  const pool = Array.from({ length: MAX }, () => ({ live: false, x: 0, y: 0, z: 0, age: 0, s: 1 }));
  const debt = new Map();
  const emitters = [];
  let next = 0;

  function update(buildings, state, dt) {
    const wind = state.weather?.wind ?? 0.2;
    const wet = (state.weather?.rain || 0) > 0.6 ? 0.5 : 1;
    buildings.smokers(state, emitters);
    for (let i = 0; i < emitters.length; i++) {
      const e = emitters[i];
      const key = e.pos.x * 1000 + e.pos.z;
      let d = (debt.get(key) || 0) + dt * e.rate * 2.2 * wet;
      while (d >= 1) {
        d -= 1;
        const p = pool[next];
        next = (next + 1) % MAX;
        p.live = true;
        p.x = e.pos.x + (Math.random() - 0.5) * 0.08;
        p.y = e.pos.y;
        p.z = e.pos.z + (Math.random() - 0.5) * 0.08;
        p.age = 0;
        p.s = 0.8 + Math.random() * 0.4;
      }
      debt.set(key, d);
    }
    let n = 0;
    for (const p of pool) {
      if (!p.live) continue;
      p.age += dt;
      if (p.age > LIFE) { p.live = false; continue; }
      const k = p.age / LIFE;
      p.y += dt * (0.75 - k * 0.3);
      p.x += dt * (0.25 + wind * 0.9);
      p.z -= dt * 0.1;
      const size = (0.1 + k * 0.32) * p.s * (k > 0.75 ? 1 - (k - 0.75) * 3.2 : 1);
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(k * 2, k * 3, 0);
      dummy.scale.setScalar(Math.max(0.01, size));
      dummy.updateMatrix();
      puffs.setMatrixAt(n++, dummy.matrix);
    }
    puffs.count = n;
    puffs.instanceMatrix.needsUpdate = true;
  }

  return { update };
}
