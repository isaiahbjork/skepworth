// The two service buildings: the Wasp Warden Post, a stilted watchtower with a big catching net
// and a red flag that streams in the wind, and the Coach Stop, a green shelter with a fingerpost
// and a red-wheeled coach waiting at the kerb with its horse.

import * as THREE from '../../vendor/three.module.min.js';
import { PAL } from './toyKit.js';

const flagMat = new THREE.MeshLambertMaterial({ color: '#e0392f', side: THREE.DoubleSide });

function flag(kit, x, y, z, w = 0.55, h = 0.34) {
  const g = new THREE.PlaneGeometry(w, h, 4, 1);
  g.translate(w / 2, 0, 0);
  const m = new THREE.Mesh(g, flagMat);
  m.position.set(x, y, z);
  kit.keep(m);
  return m;
}

export function buildWaspTrap(kit, lv) {
  const flags = [];
  const tx = -0.35, tz = -0.25;
  // four splayed legs up to the lookout platform
  for (const dx of [-0.45, 0.45]) for (const dz of [-0.45, 0.45]) {
    kit.box(PAL.wood, 0.1, 1.55, 0.1, tx + dx, 0, tz + dz, { rz: -dx * 0.12, rx: dz * 0.12 });
  }
  kit.box(PAL.woodDark, 0.85, 0.05, 0.05, tx, 0.65, tz + 0.48, { vary: 0, rz: 0.75 });
  kit.box(PAL.woodDark, 0.85, 0.05, 0.05, tx, 0.65, tz + 0.48, { vary: 0, rz: -0.75 });
  kit.box('#b07a45', 1.05, 0.09, 1.05, tx, 1.5, tz);
  // a little lookout hut with a red pitched roof
  for (const dx of [-0.42, 0.42]) for (const dz of [-0.42, 0.42]) kit.box(PAL.woodDark, 0.07, 0.8, 0.07, tx + dx, 1.58, tz + dz);
  for (let k = 0; k < 2; k++) {
    kit.box('#d9b27a', 0.92, 0.07, 0.04, tx, 1.75 + k * 0.17, tz + 0.43);
    kit.box('#d9b27a', 0.04, 0.07, 0.92, tx + 0.43, 1.75 + k * 0.17, tz);
  }
  kit.pyramid('#d6453a', 1.25, 0.6, 1.25, tx, 2.38, tz);
  kit.cyl(PAL.woodDark, 0.025, 0.025, 0.75, tx, 2.8, tz, { seg: 4 });
  flags.push(flag(kit, tx + 0.02, 3.38, tz));
  // the ladder up the front
  for (const dx of [-0.16, 0.16]) kit.box(PAL.wood, 0.05, 1.62, 0.05, tx + 0.15 + dx, 0, tz + 0.75, { rx: -0.2 });
  for (let k = 0; k < 6; k++) kit.box(PAL.wood, 0.34, 0.04, 0.05, tx + 0.15, 0.2 + k * 0.25, tz + 0.72 - k * 0.05);
  // the great wasp net: a long pole, a hoop and a white bag
  const nx = 0.95, nz = 0.75;
  kit.cyl(PAL.wood, 0.03, 0.035, 1.9, nx, 0, nz, { seg: 6, rz: 0.12 });
  kit.torus('#6b4226', 0.32, 0.03, nx - 0.25, 1.95, nz, { seg: 16, ry: 0.3 });
  kit.cone('#fbf7ef', 0.31, 0.6, nx - 0.25, 1.35, nz, { seg: 12, rz: 0, vary: 0 });
  // a wasp-warning board: yellow and black
  kit.box(PAL.woodDark, 0.06, 0.7, 0.06, 0.95, 0, -0.95);
  for (let k = 0; k < 4; k++) kit.box(k % 2 ? '#2d2a26' : '#f5c430', 0.1, 0.32, 0.04, 0.8 + k * 0.1, 0.5, -0.92, { vary: 0 });
  // a hay bale
  kit.cyl('#e7c269', 0.25, 0.25, 0.45, -1.05, 0.25, 0.9, { rz: Math.PI / 2, seg: 12 });
  if (lv >= 2) {
    // bottle traps on a line between posts, amber glass catching the sun
    for (const x of [-1.2, 0.4]) kit.box(PAL.woodDark, 0.06, 0.9, 0.06, x, 0, 1.15);
    kit.box('#fff6e0', 1.6, 0.02, 0.02, -0.4, 0.86, 1.15, { vary: 0 });
    for (let k = 0; k < 5; k++) {
      kit.cyl('#e8a23a', 0.06, 0.06, 0.18, -1.0 + k * 0.28, 0.6, 1.15, { seg: 8, vary: 0.05 });
      kit.cyl('#e8a23a', 0.025, 0.04, 0.08, -1.0 + k * 0.28, 0.78, 1.15, { seg: 6, vary: 0 });
    }
  }
  if (lv >= 3) {
    // the hornet net screen on its frame
    for (const z of [-0.95, 0.35]) kit.box(PAL.woodDark, 0.06, 1.4, 0.06, 1.25, 0, z);
    for (let k = 0; k < 6; k++) kit.box('#f4f1ea', 0.02, 0.02, 1.3, 1.25, 0.25 + k * 0.22, -0.3, { vary: 0 });
    for (let k = 0; k < 6; k++) kit.box('#f4f1ea', 0.02, 1.15, 0.02, 1.25, 0.25, -0.85 + k * 0.22, { vary: 0 });
    flags.push(flag(kit, 1.25, 1.55, -0.95, 0.35, 0.22));
  }
  return { flags };
}

// a little coach: green body, gold trim, red wheels, luggage on the roof
function coach(kit, x, z, flip = 1) {
  const body = '#3f8a62';
  kit.box(body, 1.05, 0.62, 0.72, x, 0.36, z);
  kit.cyl(body, 0.36, 0.36, 1.05, x - 0.525, 0.98, z, { rz: -Math.PI / 2, tl: Math.PI, t0: Math.PI, seg: 10 });
  kit.box(PAL.honey, 1.08, 0.05, 0.75, x, 0.95, z, { vary: 0 });
  kit.box(PAL.honey, 1.08, 0.05, 0.75, x, 0.36, z, { vary: 0 });
  for (const dx of [-0.25, 0.25]) kit.window(0.28, 0.24, x + dx, 0.6, z + 0.36);
  for (const dx of [-0.38, 0.38]) for (const dz of [-0.4, 0.4]) {
    kit.torus('#c8453a', 0.21, 0.045, x + dx, 0.22, z + dz, { seg: 14 });
    kit.cyl('#f2b632', 0.05, 0.05, 0.08, x + dx, 0.22, z + dz - 0.04, { rx: Math.PI / 2, seg: 8, vary: 0 });
  }
  kit.box('#a26a3c', 0.38, 0.22, 0.4, x - 0.1, 1.32, z);
  kit.box('#d9a04a', 0.28, 0.16, 0.3, x + 0.24, 1.32, z);
  // driver's box and lamps
  kit.box(PAL.woodDark, 0.3, 0.3, 0.6, x + 0.62 * flip, 0.5, z);
  kit.box('#ffcf6e', 0.08, 0.12, 0.08, x + 0.55 * flip, 0.95, z + 0.4, { mat: 'lamp', vary: 0 });
  if (kit.winter) kit.box('#fbfdff', 0.7, 0.06, 0.6, x, 1.33, z, { vary: 0 });
}

function horse(kit, x, z) {
  const c = '#9a5a32';
  kit.box(c, 0.62, 0.32, 0.26, x, 0.42, z);
  for (const dx of [-0.24, 0.24]) for (const dz of [-0.09, 0.09]) kit.box('#6e3f22', 0.07, 0.43, 0.07, x + dx, 0, z + dz);
  kit.box(c, 0.16, 0.38, 0.18, x + 0.32, 0.62, z, { rz: -0.5 });
  kit.box(c, 0.3, 0.14, 0.16, x + 0.46, 0.88, z, { rz: -0.25 });
  kit.box('#3a2414', 0.08, 0.26, 0.04, x + 0.36, 0.7, z, { rz: -0.5, vary: 0 });
  kit.box('#3a2414', 0.06, 0.22, 0.06, x - 0.33, 0.45, z, { rz: 0.5, vary: 0 });
}

export function buildCoachStop(kit, lv) {
  // the shelter: green-painted boards, cream trim, a bench, a red roof
  const sx = -0.85, sz = -0.65;
  kit.box('#5c9a6a', 1.3, 1.15, 0.1, sx, 0, sz - 0.4);
  for (const dx of [-0.62, 0.62]) kit.box('#5c9a6a', 0.08, 1.15, 0.85, sx + dx, 0, sz);
  kit.box(PAL.cream, 1.34, 0.08, 0.92, sx, 1.13, sz, { vary: 0 });
  kit.gable('#c8553a', 1.6, 0.55, 1.2, sx, 1.2, sz);
  kit.box(PAL.wood, 1.1, 0.06, 0.3, sx, 0.38, sz - 0.2);
  kit.box(PAL.cream, 0.6, 0.35, 0.03, sx, 0.62, sz - 0.34, { vary: 0 });
  // the fingerpost
  kit.cyl(PAL.white, 0.05, 0.05, 1.7, 0.55, 0, -0.9, { seg: 8, vary: 0 });
  kit.box('#c8453a', 0.62, 0.16, 0.04, 0.82, 1.38, -0.9, { vary: 0 });
  kit.box(PAL.honey, 0.55, 0.16, 0.04, 0.33, 1.15, -0.9, { ry: 0.5, vary: 0 });
  kit.ball(PAL.honey, 0.07, 0.55, 1.74, -0.9, { vary: 0 });
  // the coach at the kerb with its horse
  coach(kit, -0.15, 0.75);
  horse(kit, 0.95, 0.75);
  if (lv >= 2) {
    // a painted round sign on the shelter and a bench of luggage
    kit.cyl(PAL.honey, 0.22, 0.22, 0.04, sx, 1.95, sz + 0.62, { rx: Math.PI / 2, seg: 14, vary: 0 });
    kit.cyl('#3f8a62', 0.15, 0.15, 0.05, sx, 1.95, sz + 0.64, { rx: Math.PI / 2, seg: 14, vary: 0 });
    for (let k = 0; k < 3; k++) kit.box(['#a26a3c', '#d9a04a', '#7d8aa0'][k], 0.24, 0.18, 0.18, 1.0 - k * 0.27, 0, -0.35);
  }
  if (lv >= 3) {
    // the timetable board and a lamp post for the evening coach
    kit.box(PAL.woodDark, 0.06, 0.9, 0.06, -1.3, 0, 0.1);
    kit.box(PAL.cream, 0.42, 0.34, 0.04, -1.3, 0.62, 0.13, { vary: 0 });
    for (let k = 0; k < 3; k++) kit.box('#5a4632', 0.3, 0.025, 0.01, -1.3, 0.7 + k * 0.08, 0.16, { vary: 0 });
    kit.cyl('#33463c', 0.03, 0.04, 1.5, 0.15, 0, -0.2, { seg: 6 });
    kit.box('#ffcf6e', 0.16, 0.2, 0.16, 0.15, 1.5, -0.2, { mat: 'lamp', vary: 0 });
    kit.pyramid('#33463c', 0.24, 0.12, 0.24, 0.15, 1.7, -0.2);
  }
  return { flags: [] };
}
