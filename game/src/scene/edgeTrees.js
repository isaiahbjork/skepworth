// The woods and hedgerow trees that frame Skepworth: round broadleaf trees and a few dark pines
// scattered over the hills outside the walls, thicker near the village edge. All instanced; the
// seasons module recolours the crowns (or strips them bare for winter).

import * as THREE from '../../vendor/three.module.min.js';
import { terrainHeight, insideVillage } from './hillsideAndLane.js';
import { LANE_Z } from '../sim/hillAndHighStreetLayout.js';
import { seeded } from './toyKit.js';
import { WINDMILL, ABBEY } from './landmarksOnTheHills.js';

const dummy = new THREE.Object3D();

function okSpot(x, z) {
  if (insideVillage(x, z)) return false;
  if (Math.abs(z - LANE_Z) < 2.6 && (x < -15 || x > 15)) return false; // keep the road clear
  // nothing tall between the camera and the village: the south foreground stays open
  if (z > 9.4 && x > -19.5) return false;
  if (x > 15.6 && x < 19.5 && z > -3) return false;
  // clearings round the windmill and the abbey
  if (Math.hypot(x - WINDMILL.x, z - WINDMILL.z) < 3.4 || Math.hypot(x - ABBEY.x, z - ABBEY.z) < 4.2) return false;
  return true;
}

export function createEdgeTrees(scene) {
  const rand = seeded(424242);
  const trees = [];
  const pines = [];
  // a ring of trees hugging the walls, then looser woods out over the hills
  let tries = 0;
  while ((trees.length < 230 || pines.length < 45) && tries++ < 6000) {
    const near = rand() < 0.55;
    const x = near ? -21 + rand() * 42 : -55 + rand() * 110;
    const z = near ? -20 + rand() * 34 : -70 + rand() * 95;
    if (!okSpot(x, z)) continue;
    // fewer trees in the open fields far out; clumps near the edge
    const edgeDist = Math.max(0, Math.abs(x) - 16, -14 - z, z - 9.6);
    if (edgeDist > 4 && rand() < 0.55) continue;
    if (z > 16 && rand() < 0.7) continue; // keep the foreground (under the build bar) light
    const t = { x, z, y: terrainHeight(x, z), s: 0.75 + rand() * 0.6, r: rand(), lean: (rand() - 0.5) * 0.12 };
    if (rand() < 0.17 && pines.length < 45) pines.push(t);
    else if (trees.length < 230) trees.push(t);
  }
  // a few big village trees just inside the walls
  for (const [x, z] of [[-14.6, -6.3], [-14.4, -11.8], [14.6, -4.2], [14.4, -10.6], [-14.7, 7.6], [14.5, 7.9], [-14.6, -0.6], [14.6, 0.0]]) {
    trees.push({ x, z, y: terrainHeight(x, z), s: 0.95 + rand() * 0.3, r: rand(), lean: 0 });
  }

  const mat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  const trunkMat = new THREE.MeshLambertMaterial({ color: '#8a5a34' });
  const trunkGeo = new THREE.CylinderGeometry(0.1, 0.16, 1.2, 6).translate(0, 0.6, 0);
  const crownGeo = new THREE.IcosahedronGeometry(1, 1);
  const branchGeo = new THREE.CylinderGeometry(0.025, 0.06, 0.9, 4).translate(0, 0.45, 0);
  const pineGeo = new THREE.ConeGeometry(1, 1, 7).translate(0, 0.5, 0);
  const pineSnowGeo = new THREE.ConeGeometry(1, 1, 7).translate(0, 0.5, 0);

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, trees.length + pines.length);
  const crowns = new THREE.InstancedMesh(crownGeo, mat, trees.length * 3);
  const branches = new THREE.InstancedMesh(branchGeo, trunkMat, trees.length * 3);
  const pineCones = new THREE.InstancedMesh(pineGeo, mat, pines.length * 2);
  const pineSnow = new THREE.InstancedMesh(pineSnowGeo, new THREE.MeshLambertMaterial({ color: '#fbfdff' }), pines.length * 2);
  for (const m of [trunks, crowns, pineCones]) { m.castShadow = true; m.receiveShadow = true; }
  branches.castShadow = true;

  let ti = 0;
  const crownSlots = [];
  trees.forEach((t, i) => {
    dummy.position.set(t.x, t.y - 0.05, t.z);
    dummy.rotation.set(t.lean, 0, t.lean);
    dummy.scale.set(t.s, t.s, t.s);
    dummy.updateMatrix();
    trunks.setMatrixAt(ti++, dummy.matrix);
    const puffs = [[0, 1.75, 0, 0.95], [0.5, 1.45, 0.2, 0.68], [-0.42, 1.5, -0.25, 0.7]];
    puffs.forEach(([dx, dy, dz, r], k) => {
      dummy.position.set(t.x + dx * t.s, t.y + dy * t.s, t.z + dz * t.s);
      dummy.rotation.set(t.r * 3, t.r * 5, 0);
      dummy.scale.setScalar(r * t.s);
      dummy.updateMatrix();
      crowns.setMatrixAt(i * 3 + k, dummy.matrix);
      crownSlots.push(dummy.matrix.clone());
      // bare branches for winter, hidden inside the crown in other seasons
      dummy.position.set(t.x, t.y + 1.0 * t.s, t.z);
      dummy.rotation.set((k - 1) * 0.6, k * 2.1 + t.r, 0.55);
      dummy.scale.setScalar(t.s);
      dummy.updateMatrix();
      branches.setMatrixAt(i * 3 + k, dummy.matrix);
    });
  });
  pines.forEach((t, i) => {
    dummy.position.set(t.x, t.y - 0.05, t.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(t.s * 0.8, t.s * 0.8, t.s * 0.8);
    dummy.updateMatrix();
    trunks.setMatrixAt(ti++, dummy.matrix);
    for (let k = 0; k < 2; k++) {
      dummy.position.set(t.x, t.y + (0.55 + k * 0.85) * t.s, t.z);
      dummy.scale.set((0.95 - k * 0.3) * t.s, (1.5 - k * 0.2) * t.s, (0.95 - k * 0.3) * t.s);
      dummy.updateMatrix();
      pineCones.setMatrixAt(i * 2 + k, dummy.matrix);
      dummy.position.y += 0.75 * t.s * (1.5 - k * 0.2) * 0.62;
      dummy.scale.multiplyScalar(0.5);
      dummy.updateMatrix();
      pineSnow.setMatrixAt(i * 2 + k, dummy.matrix);
    }
  });
  pineSnow.visible = false;
  branches.visible = false;
  scene.add(trunks, crowns, branches, pineCones, pineSnow);

  const col = new THREE.Color();
  // recolour for a season: a palette of crown colours, or bare for winter
  function paint(palette, pinePalette, bare) {
    crowns.visible = !bare;
    branches.visible = bare;
    pineSnow.visible = bare;
    trees.forEach((t, i) => {
      for (let k = 0; k < 3; k++) {
        col.set(palette[Math.floor(((t.r * 7.31 + k * 0.13) % 1) * palette.length)]);
        col.multiplyScalar(0.92 + k * 0.06);
        crowns.setColorAt(i * 3 + k, col);
      }
    });
    pines.forEach((t, i) => {
      for (let k = 0; k < 2; k++) pineCones.setColorAt(i * 2 + k, col.set(pinePalette[(i + k) % pinePalette.length]));
    });
    crowns.instanceColor.needsUpdate = true;
    pineCones.instanceColor.needsUpdate = true;
  }

  return { paint };
}
