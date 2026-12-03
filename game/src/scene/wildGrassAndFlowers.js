// Long grass and wildflowers in every corner of the village nobody has built on yet: tufts and
// daisies, buttercups and poppies across the verges and the unowned meadow lots. When a deed is
// bought the wild plants on that lot are cleared; winter flattens them under the snow.

import * as THREE from '../../vendor/three.module.min.js';
import { LOTS } from '../data/thirtyFiveHoneycombLots.js';
import { groundHeight, LANE_Z } from '../sim/hillAndHighStreetLayout.js';
import { seeded } from './toyKit.js';

const dummy = new THREE.Object3D();
const col = new THREE.Color();

function onPath(x, z) {
  if (Math.abs(z - LANE_Z) < 1.6) return true;
  if (Math.abs(z + 1.55) < 0.5 || Math.abs(z + 5.6) < 0.35 || Math.abs(z + 9.6) < 0.35) return true;
  if (z < -1.4 && Math.abs(x + 1.7) < 0.45) return true;
  if (z > -1.6 && z < 2.3 && (Math.abs(x + 9.3) < 0.4 || Math.abs(x - 5.9) < 0.4)) return true;
  return false;
}

function lotAt(x, z) {
  for (const l of LOTS) if (Math.abs(x - l.x) < 1.52 && Math.abs(z - l.z) < 1.52) return l.id;
  return null;
}

export function createWildGrassAndFlowers(scene) {
  const rand = seeded(777);
  const tufts = [], blooms = [];
  let tries = 0;
  while (tufts.length < 950 && tries++ < 20000) {
    const x = -15.5 + rand() * 30.7, z = -13.6 + rand() * 22.6;
    if (onPath(x, z)) continue;
    const lot = lotAt(x, z);
    // street lots are mown short; meadow lots and verges grow long
    if (lot && lot[0] === 'S' && rand() < 0.6) continue;
    const y = groundHeight(x, z);
    tufts.push({ x, y, z, lot, s: 0.7 + rand() * 0.7, r: rand() * 6, c: ['#7cc04e', '#86c757', '#72b84a', '#8fcb5c'][Math.floor(rand() * 4)] });
    if (rand() < 0.38) {
      blooms.push({ x: x + (rand() - 0.5) * 0.2, y: y + 0.2 + rand() * 0.14, z: z + (rand() - 0.5) * 0.2, lot,
        c: ['#ffffff', '#ffffff', '#f7d23a', '#f7d23a', '#e8433a', '#c9a6ef', '#f39ab4'][Math.floor(rand() * 7)] });
    }
  }

  const bladeGeo = new THREE.ConeGeometry(0.07, 0.36, 4).translate(0, 0.18, 0);
  // three blades leaning apart make one tuft
  const tuftGeo = new THREE.BufferGeometry();
  {
    const parts = [-0.35, 0, 0.35].map((lean, i) => {
      const g = bladeGeo.clone().toNonIndexed();
      g.rotateZ(lean);
      g.rotateY(i * 2.1);
      g.translate(lean * 0.08, 0, 0);
      return g;
    });
    const n = parts.reduce((a, g) => a + g.attributes.position.count, 0);
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
    let o = 0;
    for (const g of parts) {
      pos.set(g.attributes.position.array, o * 3);
      nor.set(g.attributes.normal.array, o * 3);
      o += g.attributes.position.count;
    }
    tuftGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    tuftGeo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  }
  const grassMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  const flowerMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  const grass = new THREE.InstancedMesh(tuftGeo, grassMat, tufts.length);
  const flowers = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 6, 4), flowerMat, blooms.length);
  grass.receiveShadow = true;
  scene.add(grass, flowers);
  tufts.forEach((t, i) => grass.setColorAt(i, col.set(t.c)));
  blooms.forEach((b, i) => flowers.setColorAt(i, col.set(b.c)));

  let lastKey = null;
  let winter = false;

  function place(owned) {
    tufts.forEach((t, i) => {
      const hide = winter || (t.lot && owned.has(t.lot));
      dummy.position.set(t.x, t.y, t.z);
      dummy.rotation.set(0, t.r, 0);
      dummy.scale.setScalar(hide ? 0.0001 : t.s);
      dummy.updateMatrix();
      grass.setMatrixAt(i, dummy.matrix);
    });
    blooms.forEach((b, i) => {
      const hide = winter || (b.lot && owned.has(b.lot));
      dummy.position.set(b.x, b.y, b.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(hide ? 0.0001 : 1);
      dummy.updateMatrix();
      flowers.setMatrixAt(i, dummy.matrix);
    });
    grass.instanceMatrix.needsUpdate = true;
    flowers.instanceMatrix.needsUpdate = true;
  }

  function sync(state) {
    const season = state.time?.season || 'summer';
    let key = season;
    for (const l of state.lots) if (l.owned) key += l.id;
    if (key === lastKey) return;
    lastKey = key;
    winter = season === 'winter';
    grassMat.color.set(season === 'autumn' ? '#e6d79a' : season === 'spring' ? '#f0fff0' : '#ffffff');
    flowers.visible = season !== 'autumn';
    const owned = new Set(state.lots.filter((l) => l.owned).map((l) => l.id));
    place(owned);
  }

  return { sync };
}
