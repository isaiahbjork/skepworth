// The three shops facing the lane: the Honey Stall (gold-and-white striped awning over a pyramid
// of jars), the powder-blue Tea Room with its bay window, tables and parasols, and the Market Hall,
// the biggest thing in town: open arches below, a clock gable above, bunting along the eaves.

import { PAL } from './toyKit.js';

const BUNTING = ['#d6453a', '#f2b632', '#5aa9e6', '#7cc46a', '#f39ab4', '#ffffff'];

// a string of little pennants between two points at height y
export function bunting(kit, ax, az, bx, bz, y, sag = 0.12, n = 9, size = 1) {
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
    const yy = y - Math.sin(t * Math.PI) * sag;
    const ry = Math.atan2(-(bz - az), bx - ax);
    kit.cone(BUNTING[i % BUNTING.length], 0.08 * size, 0.18 * size, x, yy, z, { rz: Math.PI, seg: 3, sz: 0.25, ry, vary: 0 });
  }
  const len = Math.hypot(bx - ax, bz - az);
  kit.box('#fff6e0', len, 0.015, 0.015, (ax + bx) / 2, y - sag * 0.6, (az + bz) / 2, { ry: -Math.atan2(bz - az, bx - ax), vary: 0 });
}

// a honey jar with a red-gingham lid
function jar(kit, x, y, z) {
  kit.cyl('#f0a51e', 0.07, 0.07, 0.15, x, y, z, { seg: 8, vary: 0.06 });
  kit.cyl('#d6453a', 0.075, 0.075, 0.04, x, y + 0.15, z, { seg: 8, vary: 0 });
}

export function buildStall(kit, lv) {
  // the counter, its front skirt striped gold and white
  kit.box(PAL.wood, 2.3, 0.08, 0.75, 0, 0.74, 0.35);
  for (let i = 0; i < 10; i++) kit.box(i % 2 ? PAL.white : PAL.honey, 0.23, 0.72, 0.05, -1.035 + i * 0.23, 0.02, 0.73, { vary: 0 });
  kit.box('#c9935a', 2.2, 0.72, 0.6, 0, 0.02, 0.33);
  // corner posts and the big striped awning sloping toward the lane
  for (const x of [-1.15, 1.15]) {
    kit.box(PAL.woodDark, 0.09, 1.95, 0.09, x, 0, -0.35);
    kit.box(PAL.woodDark, 0.09, 1.6, 0.09, x, 0, 0.78);
  }
  const stripes = 10;
  for (let i = 0; i < stripes; i++) {
    const c = i % 2 ? PAL.white : '#f2a81c';
    kit.box(c, 2.6 / stripes, 0.05, 1.6, -1.3 + (i + 0.5) * (2.6 / stripes), 1.74, 0.3, { rx: 0.3, vary: 0 });
    // scalloped valance along the front edge
    kit.cyl(c, 0.13, 0.13, 0.03, -1.3 + (i + 0.5) * (2.6 / stripes), 1.42, 1.07, { rx: Math.PI / 2, tl: Math.PI, t0: -Math.PI / 2, seg: 8, vary: 0 });
  }
  if (kit.winter) kit.box('#fbfdff', 2.55, 0.05, 1.5, 0, 1.8, 0.28, { rx: 0.3, vary: 0 });
  // the jar pyramid
  for (let row = 0; row < 4; row++) {
    for (let k = 0; k <= 3 - row; k++) jar(kit, -0.3 + (k - (3 - row) / 2) * 0.17, 0.82 + row * 0.19, 0.38);
  }
  // shelves of jars behind, and a crate on the ground
  kit.box(PAL.wood, 2.1, 0.05, 0.3, 0, 1.0, -0.25);
  for (let k = 0; k < 9; k++) jar(kit, -0.9 + k * 0.22, 1.05, -0.25);
  kit.box('#b98653', 0.5, 0.3, 0.36, 1.0, 0, 1.15);
  for (let k = 0; k < 3; k++) jar(kit, 0.85 + k * 0.15, 0.3, 1.15);
  if (lv >= 2) {
    // bundles of candles join the honey
    for (let k = 0; k < 5; k++) kit.cyl('#fff6e2', 0.035, 0.035, 0.32, 0.5 + k * 0.09, 0.82, 0.4, { seg: 6 });
    kit.box(PAL.honey, 0.7, 0.24, 0.04, 0, 2.15, 0.78, { vary: 0 });
    kit.box(PAL.woodDark, 0.05, 0.4, 0.05, 0, 1.75, 0.78);
  }
  if (lv >= 3) {
    // the tasting barrel with its spoons, and bunting across the front
    kit.cyl('#a8703f', 0.22, 0.25, 0.55, -1.0, 0, 1.15, { seg: 12 });
    kit.cyl(PAL.honey, 0.2, 0.2, 0.03, -1.0, 0.55, 1.15, { seg: 12, vary: 0 });
    for (let k = 0; k < 3; k++) kit.box('#e7e7e7', 0.03, 0.02, 0.18, -1.08 + k * 0.08, 0.6, 1.15, { vary: 0 });
    bunting(kit, -1.15, 1.2, 1.15, 1.2, 1.5, 0.15, 10);
  }
  return {};
}

// where tea drinkers sit, in tea-room local space: three tables, a seat in front and behind each
export const TEA_TABLES = [-0.95, 0, 0.95];
export const TEA_SEATS = TEA_TABLES.flatMap((x) => [[x, 1.2, Math.PI], [x, 0.5, 0]]);

export function buildTearoom(kit, lv) {
  const wz = -0.78;
  // the cottage: powder-blue walls, cream corners, a rosy roof and a chimney
  kit.box('#f3e6cc', 2.25, 0.12, 1.32, 0, -0.04, wz);
  kit.box('#8fc4e6', 2.1, 1.2, 1.15, 0, 0.08, wz);
  for (const x of [-1.05, 1.05]) for (const z of [wz - 0.58, wz + 0.58]) kit.box(PAL.cream, 0.1, 1.2, 0.1, x, 0.08, z, { vary: 0 });
  kit.gable('#e2735a', 2.45, 0.9, 1.5, 0, 1.28, wz);
  kit.box('#c4583a', 0.28, 0.7, 0.28, 0.7, 1.55, wz - 0.25);
  kit.box('#e6d4b6', 0.34, 0.06, 0.34, 0.7, 2.25, wz - 0.25);
  // the bay window: three glazed faces under a little lead roof
  const bay = lv >= 3 ? 1.0 : 0.85;
  const bz = wz + 0.75;
  kit.box(PAL.cream, bay, 0.3, 0.36, -0.45, 0.08, bz);
  kit.window(bay * 0.8, 0.55, -0.45, 0.42, bz + 0.18);
  for (const sd of [-1, 1]) kit.window(0.24, 0.55, -0.45 + sd * bay * 0.5, 0.42, bz, { ry: sd * Math.PI / 2 });
  kit.box(PAL.cream, bay + 0.08, 0.08, 0.42, -0.45, 1.0, bz);
  kit.pyramid('#7d8aa0', bay + 0.12, 0.22, 0.44, -0.45, 1.08, bz);
  // the door, a round tea-cup sign, and a window box of pink flowers
  kit.box('#e2735a', 0.4, 0.8, 0.05, 0.55, 0.08, wz + 0.59);
  kit.box(PAL.cream, 0.5, 0.06, 0.12, 0.55, 0.9, wz + 0.63);
  kit.window(0.32, 0.34, -0.7, 0.55, wz - 0.59, { ry: Math.PI });
  kit.window(0.3, 0.3, 1.05, 0.55, wz, { ry: Math.PI / 2 });
  kit.box(PAL.woodDark, 0.04, 0.04, 0.3, 0.98, 1.05, wz + 0.72);
  kit.cyl(PAL.cream, 0.17, 0.17, 0.04, 0.98, 0.85, wz + 0.88, { rx: Math.PI / 2, seg: 14, vary: 0 });
  kit.cyl('#5aa9e6', 0.08, 0.06, 0.05, 0.98, 0.85, wz + 0.92, { rx: Math.PI / 2, seg: 10, vary: 0 });
  for (let k = 0; k < 5; k++) kit.ball(kit.winter ? '#e8eef2' : k % 2 ? '#f39ab4' : '#fff0f5', 0.07, -0.73 + k * 0.14, 0.42, bz + 0.26, { seg: 6, rings: 5 });
  // the tea garden: three tables with a chair in front and behind, parasols leaning back
  const shades = ['#f4a7b9', '#9ed9c5', '#f7e08b'];
  TEA_TABLES.forEach((x, i) => {
    const z = 0.85;
    kit.cyl(PAL.white, 0.24, 0.24, 0.04, x, 0.45, z, { seg: 14, vary: 0 });
    kit.cyl('#9a9a9a', 0.03, 0.05, 0.45, x, 0, z, { seg: 6, vary: 0 });
    for (const dz of [-0.36, 0.36]) {
      kit.box(PAL.white, 0.2, 0.04, 0.2, x, 0.26, z + dz, { vary: 0 });
      kit.box(PAL.white, 0.2, 0.26, 0.04, x, 0.26, z + dz * 1.32, { vary: 0 });
    }
    kit.cyl('#f8f4ec', 0.04, 0.03, 0.06, x + 0.07, 0.49, z + 0.05, { seg: 6, vary: 0 });
    kit.cyl('#f8f4ec', 0.04, 0.03, 0.06, x - 0.08, 0.49, z - 0.04, { seg: 6, vary: 0 });
    if (lv >= 2 || i === 1) {
      kit.cyl('#e6e6e6', 0.02, 0.02, 1.35, x + 0.2, 0, z - 0.55, { seg: 4, vary: 0 });
      kit.cone(kit.winter ? '#fbfdff' : shades[i % 3], 0.4, 0.22, x + 0.2, 1.3, z - 0.55, { seg: 8 });
      kit.ball(PAL.white, 0.04, x + 0.2, 1.53, z - 0.55, { vary: 0 });
    }
  });
  if (lv >= 2) {
    // a white picket fence round the tea garden
    for (let i = 0; i < 13; i++) kit.box(PAL.white, 0.06, 0.3, 0.05, -1.3 + i * 0.217, 0, 1.46, { vary: 0 });
    kit.box(PAL.white, 2.7, 0.05, 0.04, 0, 0.2, 1.46, { vary: 0 });
  }
  if (lv >= 3) {
    // lanterns and bunting along the eaves
    bunting(kit, -1.15, wz + 0.7, 1.15, wz + 0.7, 1.25, 0.1, 10);
    kit.box('#3d3d3d', 0.03, 0.25, 0.03, 0.15, 0.95, wz + 0.68);
    kit.box('#ffcf6e', 0.12, 0.15, 0.12, 0.15, 0.8, wz + 0.68, { mat: 'lamp', vary: 0 });
  }
  return {};
}

export function buildMarketHall(kit, lv) {
  // stone floor raised on a plinth, arches of cream columns
  kit.box('#d8c8a8', 2.9, 0.22, 2.6, 0, -0.06, -0.15);
  kit.box('#eadcbf', 2.75, 0.04, 2.45, 0, 0.16, -0.15);
  const colsX = [-1.25, -0.42, 0.42, 1.25];
  for (const x of colsX) for (const z of [-1.22, 0.92]) kit.cyl('#f3e7cf', 0.09, 0.11, 1.05, x, 0.18, z, { seg: 8 });
  for (const z of [-0.15]) for (const x of [-1.25, 1.25]) kit.cyl('#f3e7cf', 0.09, 0.11, 1.05, x, 0.18, z, { seg: 8 });
  // the timber-framed upper floor
  kit.box('#f1cf8c', 2.8, 0.72, 2.45, 0, 1.22, -0.15);
  kit.box('#7a4b2a', 2.86, 0.08, 2.5, 0, 1.2, -0.15);
  for (const x of [-1.38, -0.7, 0, 0.7, 1.38]) kit.box('#7a4b2a', 0.06, 0.72, 0.03, x, 1.22, 1.06, { vary: 0 });
  for (const x of [-1.05, -0.35, 0.35, 1.05]) kit.window(0.32, 0.3, x, 1.42, 1.06);
  for (const z of [-0.85, 0.0, 0.7]) kit.window(0.3, 0.3, 1.4, 1.42, z, { ry: Math.PI / 2 });
  kit.gable('#c4513f', 3.15, 1.0, 2.8, 0, 1.94, -0.15);
  // the clock gable over the middle of the front
  const ch = lv >= 3 ? 1.45 : 1.05;
  kit.box('#f1cf8c', 0.95, ch - 0.3, 0.3, 0, 1.94, 1.05);
  kit.gable('#c4513f', 0.6, 0.45, 1.15, 0, 1.64 + ch, 1.0, { ry: Math.PI / 2 });
  kit.cyl(PAL.white, 0.27, 0.27, 0.05, 0, 1.94 + (ch - 0.3) * 0.55, 1.2, { rx: Math.PI / 2, seg: 18, vary: 0 });
  kit.torus(PAL.honey, 0.28, 0.03, 0, 1.94 + (ch - 0.3) * 0.55, 1.25, { seg: 18, vary: 0 });
  kit.box('#3a2a1a', 0.03, 0.2, 0.02, 0, 1.94 + (ch - 0.3) * 0.55, 1.27, { vary: 0 });
  kit.box('#3a2a1a', 0.15, 0.03, 0.02, 0.06, 1.94 + (ch - 0.3) * 0.55, 1.27, { vary: 0 });
  // stalls under the arches: crates of colourful goods
  const goods = ['#f2b632', '#e2694f', '#7cc46a', '#fff1cf', '#9a6b4a'];
  for (let i = 0; i < 4; i++) {
    const x = -1.0 + i * 0.66;
    kit.box('#b98653', 0.5, 0.4, 0.42, x, 0.2, 0.1);
    for (let k = 0; k < 3; k++) kit.ball(goods[(i + k) % goods.length], 0.08, x - 0.14 + k * 0.14, 0.66, 0.1, { seg: 6, rings: 5 });
  }
  // bunting along the front eaves
  bunting(kit, -1.4, 1.1, 1.4, 1.1, 1.18, 0.14, 12);
  if (lv >= 2) {
    bunting(kit, 1.45, 1.0, 1.45, -1.3, 1.18, 0.12, 10);
    bunting(kit, -1.45, 1.0, -1.45, -1.3, 1.18, 0.12, 10);
    // a bell cupola on the ridge
    kit.box(PAL.cream, 0.42, 0.4, 0.42, -0.8, 2.7, -0.15);
    kit.ball(PAL.honey, 0.11, -0.8, 2.9, -0.15, { vary: 0 });
    kit.pyramid('#c4513f', 0.6, 0.45, 0.6, -0.8, 3.1, -0.15);
  }
  if (lv >= 3) {
    // a weathervane and flags at the gable
    kit.cyl(PAL.woodDark, 0.02, 0.02, 0.6, 0, 2.05 + ch, 1.0, { seg: 4 });
    kit.box(PAL.honey, 0.34, 0.12, 0.02, 0.15, 2.5 + ch, 1.0, { vary: 0 });
    for (const x of [-1.45, 1.45]) {
      kit.cyl(PAL.woodDark, 0.02, 0.02, 0.9, x, 1.94, 1.05, { seg: 4 });
      kit.box(PAL.red, 0.3, 0.18, 0.02, x + 0.15, 2.6, 1.05, { vary: 0 });
    }
  }
  return {};
}
