// The four works on the high street, each its own shape: the red-doored Honey House barn with
// its spinning extractor drum, the narrow timber-framed Chandlery under a candle chimney, the
// grassy half-sunk Mead Cellar with its barrels, and the round domed Bakehouse with a smoking flue.

import * as THREE from '../../vendor/three.module.min.js';
import { PAL } from './toyKit.js';

const steel = new THREE.MeshLambertMaterial({ color: '#9fb0b8' });

// an extractor drum: open steel tub with a reel that spins while the house is busy
function extractor(kit, x, z, spinners) {
  kit.cyl('#c9d4d8', 0.3, 0.27, 0.52, x, 0, z, { seg: 14 });
  kit.torus('#e4ecef', 0.3, 0.035, x, 0.52, z, { rx: Math.PI / 2, seg: 16 });
  kit.cyl('#5e4630', 0.26, 0.26, 0.02, x, 0.46, z, { seg: 14 });
  for (const dx of [-0.3, 0.3]) kit.box(PAL.woodDark, 0.05, 0.75, 0.05, x + dx, 0, z);
  kit.box(PAL.woodDark, 0.7, 0.05, 0.05, x, 0.72, z);
  const reel = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.26, 0.05), steel);
  const reel2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.26, 0.42), steel);
  reel.add(reel2);
  reel.position.set(x, 0.62, z);
  kit.keep(reel);
  spinners.push(reel);
}

export function buildHoneyHouse(kit, lv) {
  const spinners = [];
  const chimneys = [];
  kit.box(PAL.stone, 2.15, 0.16, 2.15, 0, -0.06, -0.35);
  // the barn: plank walls, ridge running back from the lane so the big doors sit in the gable
  kit.box('#e2a958', 1.95, 1.25, 2.0, 0, 0.1, -0.35);
  for (let i = -3; i <= 3; i++) kit.box('#c98a42', 0.03, 1.22, 0.02, i * 0.27, 0.12, 0.66, { vary: 0 });
  kit.gable('#c8553a', 2.5, 1.05, 2.3, 0, 1.35, -0.35, { ry: Math.PI / 2 });
  // big red double doors with white cross braces
  for (const dx of [-0.3, 0.3]) {
    kit.box('#b8442f', 0.56, 0.98, 0.06, dx, 0.12, 0.67);
    kit.box(PAL.white, 0.56, 0.06, 0.03, dx, 0.6, 0.71, { vary: 0, rz: dx > 0 ? 0.95 : -0.95 });
    kit.box(PAL.white, 0.6, 0.05, 0.03, dx, 1.06, 0.7, { vary: 0 });
  }
  // hay-loft hatch and the honey-drip sign hanging over the doors
  kit.box('#8c3b2a', 0.4, 0.4, 0.05, 0, 1.48, 0.67);
  kit.cyl(PAL.honey, 0.3, 0.3, 0.06, 0, 1.15, 0.78, { seg: 6, rx: Math.PI / 2, vary: 0 });
  kit.cone(PAL.honeyDeep, 0.09, 0.2, 0, 0.98, 0.82, { rx: Math.PI, vary: 0 });
  kit.ball(PAL.honeyDeep, 0.07, 0, 0.82, 0.82, { vary: 0 });
  // side windows, east and west
  for (const dz of [-0.85, 0.05]) {
    kit.window(0.34, 0.36, 0.99, 0.55, dz - 0.35 + 0.35, { ry: Math.PI / 2 });
    kit.window(0.34, 0.36, -0.99, 0.55, dz, { ry: -Math.PI / 2 });
  }
  extractor(kit, 0.95, 1.0, spinners);
  // crates of full jars by the door
  for (const [x, z] of [[-1.0, 0.95], [-1.0, 1.25]]) {
    kit.box('#b98653', 0.42, 0.22, 0.26, x, 0, z);
    for (let k = 0; k < 3; k++) kit.cyl(PAL.honey, 0.05, 0.05, 0.12, x - 0.12 + k * 0.12, 0.22, z, { seg: 8, vary: 0.08 });
  }
  if (lv >= 2) extractor(kit, 0.25, 1.15, spinners);
  if (lv >= 3) {
    // the steam uncapping boiler, copper, with its own little stack
    kit.cyl(PAL.copper, 0.24, 0.24, 0.62, -1.18, 0.0, -0.2, { seg: 12 });
    kit.dome(PAL.copper, 0.24, -1.18, 0.62, -0.2);
    kit.cyl('#5a5a5a', 0.06, 0.06, 0.75, -1.18, 0.75, -0.2, { seg: 8 });
    chimneys.push([-1.18, 1.55, -0.2]);
  }
  return { spinners, chimneys };
}

export function buildChandlery(kit, lv) {
  const spinners = [];
  const x0 = -0.35;
  kit.box(PAL.stone, 1.5, 0.14, 1.6, x0, -0.04, -0.3);
  // ground floor and a jettied upper floor, cream plaster in dark timber frames
  kit.box('#f8ecd2', 1.3, 1.1, 1.4, x0, 0.1, -0.3);
  kit.box('#fbf1dc', 1.5, 1.0, 1.6, x0, 1.2, -0.3);
  const beam = '#6e4528';
  for (const y of [0.1, 1.15, 1.2, 2.17]) kit.box(beam, y > 1.1 ? 1.52 : 1.32, 0.06, 0.03, x0, y, y > 1.1 ? 0.51 : 0.41, { vary: 0 });
  for (const dx of [-0.73, 0, 0.73]) kit.box(beam, 0.06, 1.0, 0.03, x0 + dx, 1.2, 0.51, { vary: 0 });
  kit.box(beam, 0.05, 0.75, 0.03, x0 + 0.37, 1.32, 0.52, { rz: 0.7, vary: 0 });
  kit.box(beam, 0.05, 0.75, 0.03, x0 - 0.37, 1.32, 0.52, { rz: -0.7, vary: 0 });
  for (const dz of [-0.75, 0.15]) kit.box(beam, 0.03, 1.0, 0.06, x0 + 0.76, 1.2, dz, { vary: 0 });
  // a steep slate-blue roof
  kit.gable('#6f82a8', 1.75, 1.15, 1.85, x0, 2.2, -0.3);
  // windows and a honey-yellow door
  kit.window(0.36, 0.34, x0 - 0.36, 1.48, 0.51);
  kit.window(0.36, 0.34, x0 + 0.36, 1.48, 0.51);
  kit.window(0.42, 0.4, x0 - 0.3, 0.45, 0.41);
  kit.box(PAL.honey, 0.36, 0.75, 0.05, x0 + 0.33, 0.12, 0.41);
  kit.window(0.3, 0.3, x0 + 0.76, 1.48, -0.3, { ry: Math.PI / 2 });
  // the candle chimney: a tall white taper with a lit flame
  const cx = x0 + 0.42, cz = -0.65;
  kit.cyl('#fffaf0', 0.15, 0.17, 1.55, cx, 2.15, cz, { seg: 12 });
  kit.torus('#f6ead2', 0.16, 0.04, cx, 3.62, cz, { rx: Math.PI / 2, seg: 12 });
  kit.ball('#fff5df', 0.07, cx + 0.13, 3.5, cz + 0.08, { sy: 1.6, vary: 0 });
  kit.cyl('#3a2a1a', 0.015, 0.015, 0.08, cx, 3.7, cz, { seg: 4, vary: 0 });
  kit.ball('#ffd166', 0.08, cx, 3.85, cz, { sy: 1.7, mat: 'glow', vary: 0 });
  kit.ball('#ff9b3d', 0.04, cx, 3.8, cz, { sy: 1.4, mat: 'glow', vary: 0 });
  const chimneys = [[cx, 3.95, cz]];
  // the dipping rack: an A-frame by the side door hung with drying candles
  const rx = 0.9;
  for (const z of [-0.55, 0.75]) {
    kit.box(PAL.wood, 0.07, 1.15, 0.07, rx - 0.22, 0, z, { rz: 0.18 });
    kit.box(PAL.wood, 0.07, 1.15, 0.07, rx + 0.22, 0, z, { rz: -0.18 });
  }
  kit.box(PAL.wood, 0.06, 0.06, 1.42, rx, 1.08, 0.1);
  for (let i = 0; i < 6; i++) {
    const z = -0.4 + i * 0.2;
    kit.cyl('#fff6e2', 0.035, 0.03, 0.42, rx - 0.06, 0.64, z, { seg: 6, vary: 0.02 });
    kit.cyl('#fff1cf', 0.035, 0.03, 0.36, rx + 0.06, 0.7, z, { seg: 6, vary: 0.02 });
  }
  kit.box('#c98a42', 0.5, 0.25, 0.4, rx, 0, 1.1);
  if (lv >= 2) {
    // the dipping wheel: a hoop of candles that turns
    const wheel = new THREE.Group();
    const hoopMat = new THREE.MeshLambertMaterial({ color: '#8a5631' });
    const waxMat = new THREE.MeshLambertMaterial({ color: '#fff4dc' });
    wheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.03, 5, 18).rotateX(Math.PI / 2), hoopMat));
    for (let i = 0; i < 8; i++) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.025, 0.3, 6), waxMat);
      c.position.set(Math.cos(i * Math.PI / 4) * 0.32, -0.18, Math.sin(i * Math.PI / 4) * 0.32);
      wheel.add(c);
    }
    wheel.position.set(x0 - 0.15, 0.95, 1.05);
    kit.keep(wheel);
    spinners.push(wheel);
    kit.box(PAL.woodDark, 0.06, 1.15, 0.06, x0 - 0.15, 0, 1.05);
  }
  if (lv >= 3) {
    // a hanging candle sign and a second, shorter taper chimney
    kit.box(beam, 0.6, 0.05, 0.05, x0 - 0.55, 1.95, 0.75);
    kit.box(PAL.cream, 0.36, 0.42, 0.04, x0 - 0.7, 1.45, 0.78, { vary: 0 });
    kit.box(PAL.honeyDeep, 0.08, 0.26, 0.02, x0 - 0.7, 1.5, 0.81, { vary: 0 });
    kit.cyl('#fffaf0', 0.11, 0.13, 0.9, x0 - 0.45, 2.3, -0.2, { seg: 10 });
    kit.ball('#ffd166', 0.06, x0 - 0.45, 3.3, -0.2, { sy: 1.7, mat: 'glow', vary: 0 });
  }
  return { spinners, chimneys };
}

// a barrel lying on its side along z, hoops and all
function barrel(kit, x, y, z) {
  kit.cyl('#a8703f', 0.21, 0.21, 0.46, x, y, z - 0.23, { rx: Math.PI / 2, seg: 12 });
  for (const dz of [-0.17, 0.17]) kit.torus('#4e3a2a', 0.215, 0.022, x, y, z + dz, { seg: 14 });
  kit.cyl('#d7a565', 0.17, 0.17, 0.02, x, y, z + 0.235, { rx: Math.PI / 2, seg: 12, vary: 0 });
}

export function buildMeadery(kit, lv) {
  // the grassy mound, half-sunk, with a stone front and an arched oak door
  const grass = kit.winter ? '#f4f8fb' : '#7fbf52';
  kit.dome(grass, 1.4, 0, -0.1, -0.35, { sy: 0.72, sz: 0.95, seg: 18, rings: 8 });
  kit.dome(kit.winter ? '#e9f0f4' : '#94cc63', 0.8, -0.35, 0.3, -0.5, { sy: 0.6, seg: 12 });
  const stone = ['#e3d5b8', '#d2c3a2', '#eadfc6'];
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 8; i++) {
      const x = -1.15 + i * 0.33 + (row % 2) * 0.16;
      if (Math.abs(x) < 0.4 || x > 1.2) continue;
      kit.box(stone[(row + i) % 3], 0.31, 0.2, 0.3, x, row * 0.21, 0.5);
    }
  }
  kit.box('#cdbd9b', 2.5, 0.1, 0.36, 0, 0.84, 0.5);
  // arch: a stone ring round a round-topped door
  kit.torus('#bfae8c', 0.42, 0.09, 0, 0.5, 0.62, { arc: Math.PI, seg: 12 });
  for (const dx of [-0.42, 0.42]) kit.box('#bfae8c', 0.18, 0.5, 0.2, dx, 0, 0.62);
  kit.box('#7a4b28', 0.68, 0.5, 0.06, 0, 0, 0.6);
  kit.cyl('#7a4b28', 0.34, 0.34, 0.06, 0, 0.5, 0.57, { rx: Math.PI / 2, seg: 14, tl: Math.PI, t0: Math.PI / 2 });
  kit.box('#4e3220', 0.04, 0.8, 0.07, 0, 0, 0.61, { vary: 0 });
  kit.ball(PAL.honey, 0.04, 0.12, 0.4, 0.66, { vary: 0 });
  // an air vent on the mound
  kit.cyl('#cfc2a6', 0.13, 0.15, 0.4, 0.35, 0.75, -0.6, { seg: 8 });
  kit.cone('#9a6b4a', 0.2, 0.15, 0.35, 1.15, -0.6, { seg: 8 });
  // barrels: a stack by the door, more with the oak casks upgrade
  barrel(kit, 0.95, 0.21, 0.95);
  barrel(kit, 1.38, 0.21, 0.95);
  barrel(kit, 1.16, 0.58, 0.95);
  if (lv >= 2) {
    barrel(kit, -0.95, 0.21, 0.95);
    barrel(kit, -1.38, 0.21, 0.95);
    kit.cyl('#a8703f', 0.2, 0.17, 0.42, -1.2, 0, 0.3, { seg: 12 });
  }
  if (lv >= 3) {
    // the cellar door is open for tasting: lanterns and a hanging sign
    for (const dx of [-0.62, 0.62]) {
      kit.box('#3d3d3d', 0.04, 0.3, 0.04, dx, 0.75, 0.72);
      kit.box('#ffcf6e', 0.14, 0.16, 0.14, dx, 0.6, 0.72, { mat: 'lamp', vary: 0 });
    }
    kit.box(PAL.woodDark, 0.05, 1.0, 0.05, -0.75, 0, 1.25);
    kit.box(PAL.woodDark, 0.45, 0.05, 0.05, -0.55, 0.98, 1.25);
    kit.box('#8c2f3d', 0.36, 0.3, 0.04, -0.5, 0.6, 1.27, { vary: 0 });
    kit.box(PAL.honey, 0.2, 0.06, 0.02, -0.5, 0.75, 1.3, { vary: 0 });
  }
  return { spinners: [], chimneys: [] };
}

export function buildBakehouse(kit, lv) {
  const chimneys = [];
  // round brick walls under a terracotta dome
  kit.cyl('#f0d2ae', 1.05, 1.1, 0.95, 0, 0, -0.25, { seg: 20 });
  kit.cyl('#d77a4a', 1.12, 1.12, 0.14, 0, 0.88, -0.25, { seg: 20 });
  kit.dome('#cf6a3f', 1.08, 0, 0.98, -0.25, { sy: 0.85, seg: 20, rings: 9 });
  for (let i = 1; i < 4; i++) kit.torus('#b85a35', 1.08 * Math.cos(i * 0.36), 0.025, 0, 0.98 + 0.92 * Math.sin(i * 0.36), -0.25, { rx: Math.PI / 2, seg: 20 });
  if (kit.winter) kit.dome('#fbfdff', 0.75, 0, 1.45, -0.25, { sy: 0.65, vary: 0 });
  // brick chimney at the back of the dome
  kit.box('#c4583a', 0.34, 1.0, 0.34, 0.35, 1.45, -0.7);
  kit.box('#e6d4b6', 0.42, 0.08, 0.42, 0.35, 2.43, -0.7);
  chimneys.push([0.35, 2.6, -0.7]);
  // the oven mouth glowing in a brick arch, and the shop door beside it
  kit.torus('#b85a35', 0.3, 0.08, -0.35, 0.42, 0.86, { arc: Math.PI, seg: 10, ry: -0.35 });
  kit.box('#b85a35', 0.7, 0.42, 0.08, -0.35, 0, 0.86, { ry: -0.35 });
  kit.cyl('#ff9a3c', 0.24, 0.24, 0.04, -0.33, 0.4, 0.88, { rx: Math.PI / 2, tl: Math.PI, t0: Math.PI / 2, mat: 'glow', ry: -0.35, vary: 0 });
  kit.box('#ffb347', 0.48, 0.36, 0.04, -0.33, 0.04, 0.88, { mat: 'glow', ry: -0.35, vary: 0 });
  kit.box('#6b4226', 0.4, 0.75, 0.06, 0.45, 0, 0.82, { ry: 0.4 });
  kit.window(0.3, 0.26, 0.92, 0.5, 0.05, { ry: 1.3 });
  // log pile and a bread table out front
  for (let i = 0; i < 3; i++) for (let k = 0; k < 3 - i; k++) kit.cyl('#a26a3c', 0.08, 0.08, 0.6, -1.15 + k * 0.17 + i * 0.085, 0.08 + i * 0.15, 0.1, { rx: Math.PI / 2, seg: 8 });
  kit.box(PAL.wood, 0.7, 0.05, 0.4, 0.3, 0.45, 1.15);
  for (const dx of [-0.25, 0.25]) kit.box(PAL.woodDark, 0.05, 0.45, 0.3, 0.3 + dx, 0, 1.15);
  for (let k = 0; k < 4; k++) kit.ball('#e0a050', 0.09, 0.08 + k * 0.15, 0.55, 1.15, { sx: 0.8, sy: 0.6, sz: 1.3, vary: 0.08 });
  if (lv >= 2) {
    // a second oven: a smaller dome hut with its own flue
    kit.cyl('#f0d2ae', 0.55, 0.58, 0.6, 1.0, 0, -0.85, { seg: 14 });
    kit.dome('#cf6a3f', 0.58, 1.0, 0.6, -0.85, { sy: 0.85, seg: 14 });
    kit.cyl('#c4583a', 0.1, 0.12, 0.55, 1.15, 0.95, -0.95, { seg: 8 });
    chimneys.push([1.15, 1.6, -0.95]);
  }
  if (lv >= 3) {
    // the window counter under a striped awning
    for (let i = 0; i < 6; i++) kit.box(i % 2 ? '#fff3d6' : '#d6453a', 0.18, 0.05, 0.6, -0.2 + i * 0.18, 1.0, 0.95, { rx: 0.4, vary: 0 });
    kit.box(PAL.wood, 1.1, 0.08, 0.3, 0.25, 0.6, 1.0);
  }
  return { spinners: [], chimneys };
}
