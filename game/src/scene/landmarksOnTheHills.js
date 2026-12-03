// Two landmarks on the hills outside the walls, so the village sits in a real countryside: a
// white windmill on the eastern rise whose sails turn with the wind, and the little abbey chapel
// to the west where the monks and pilgrims walk in from.

import * as THREE from '../../vendor/three.module.min.js';
import { Kit } from './toyKit.js';
import { terrainHeight } from './hillsideAndLane.js';

const PALGOLD = '#f2b632';

export const WINDMILL = { x: 19.8, z: -8.0 };
export const ABBEY = { x: -22.0, z: -3.2 };

function windmillBody(winter) {
  const kit = new Kit({ seed: 31, winter });
  kit.cyl('#d9ccb0', 1.35, 1.5, 0.35, 0, 0, 0, { seg: 16 });
  kit.cyl('#fbf6ea', 0.85, 1.2, 3.6, 0, 0.35, 0, { seg: 16 });
  for (const yy of [1.3, 2.6]) kit.window(0.28, 0.4, 0, 0.35 + yy, 1.08 - yy * 0.1, { rx: -0.1 });
  kit.box('#8a5631', 0.5, 0.85, 0.08, 0, 0.35, 1.17, { rx: -0.08 });
  kit.cyl('#c8553a', 0.12, 1.0, 1.0, 0, 3.95, 0, { seg: 16 });
  kit.ball('#f2b632', 0.14, 0, 5.0, 0, { vary: 0 });
  kit.box('#6b4226', 0.12, 0.12, 0.8, 0, 3.9, 0.95);
  if (winter) kit.cyl('#fbfdff', 0.1, 0.62, 0.5, 0, 4.45, 0, { seg: 16, vary: 0 });
  return kit.build(true);
}

function windmill(scene, bodies) {
  const { x, z } = WINDMILL;
  const y = terrainHeight(x, z) - 0.1;
  for (const winter of [false, true]) {
    const body = windmillBody(winter);
    body.position.set(x, y, z);
    body.rotation.y = 0.5;
    body.visible = !winter;
    body.userData.winter = winter;
    scene.add(body);
    bodies.push(body);
  }

  // the sails: four lattice blades on a hub, turning together
  const sails = new THREE.Group();
  const frame = new THREE.MeshLambertMaterial({ color: '#8a5631' });
  const cloth = new THREE.MeshLambertMaterial({ color: '#fff6e2', side: THREE.DoubleSide });
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.0, 0.08), frame);
    spar.position.y = 1.5;
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 2.4), cloth);
    sheet.position.set(0.36, 1.75, 0.02);
    arm.add(spar, sheet);
    arm.rotation.z = (i * Math.PI) / 2;
    sails.add(arm);
  }
  sails.add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), frame));
  sails.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  const hub = new THREE.Group();
  hub.position.set(x, y + 3.95, z);
  hub.rotation.y = 0.5;
  sails.position.set(0, 0, 1.38);
  sails.rotation.x = 0;
  hub.add(sails);
  scene.add(hub);
  return sails;
}

function abbeyBody(winter) {
  const kit = new Kit({ seed: 17, winter });
  const stone = '#e6dcc4';
  // the nave and its steep slate roof
  kit.box(stone, 2.0, 1.7, 3.6, 0, 0, 0);
  kit.gable('#6f82a8', 4.0, 1.3, 2.3, 0, 1.7, 0, { ry: Math.PI / 2 });
  for (const dz of [-1.0, 0.0, 1.0]) {
    kit.window(0.26, 0.6, 1.0, 0.6, dz, { ry: Math.PI / 2 });
  }
  // the bell tower at the front with a little spire
  kit.box('#ded2b8', 1.25, 3.4, 1.25, 0, 0, 2.1);
  kit.box('#cfc2a4', 1.4, 0.16, 1.4, 0, 3.4, 2.1);
  kit.window(0.3, 0.45, 0, 2.6, 2.74);
  kit.box('#7a4b28', 0.55, 0.9, 0.06, 0, 0, 2.74);
  kit.pyramid('#6f82a8', 1.35, 1.6, 1.35, 0, 3.56, 2.1);
  kit.cyl(PALGOLD, 0.03, 0.03, 0.5, 0, 5.1, 2.1, { seg: 4 });
  kit.box(PALGOLD, 0.32, 0.05, 0.05, 0, 5.4, 2.1);
  // a walled garden of beehives beside it, as abbeys kept
  for (let k = 0; k < 3; k++) {
    kit.dome('#dca447', 0.25, -1.9, 0.3, -0.8 + k * 0.7, { sy: 1.6 });
    kit.box('#8a5631', 0.5, 0.3, 0.5, -1.9, 0, -0.8 + k * 0.7);
  }
  return kit.build(true);
}

function abbey(scene, bodies) {
  const { x, z } = ABBEY;
  const y = terrainHeight(x, z) - 0.1;
  for (const winter of [false, true]) {
    const body = abbeyBody(winter);
    body.position.set(x, y, z);
    body.rotation.y = 0.35;
    body.visible = !winter;
    body.userData.winter = winter;
    scene.add(body);
    bodies.push(body);
  }
}


export function createLandmarksOnTheHills(scene) {
  const bodies = [];
  const sails = windmill(scene, bodies);
  abbey(scene, bodies);
  function update(dt, wind) {
    sails.rotation.z -= dt * (0.35 + wind * 1.4);
  }
  // a snowy coat for each landmark in winter
  function setSeason(season) {
    for (const b of bodies) b.visible = b.userData.winter === (season === 'winter');
  }
  return { update, setSeason };
}
