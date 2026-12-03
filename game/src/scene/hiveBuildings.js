// The three hives, each a different silhouette on the meadow: a row of golden straw skeps on a
// bench under a high thatched shelter, a row of pastel box hives that grow taller with each level,
// and the Tall Hive tower under its pitched copper roof. A dead colony greys out (the kit does that).

import { PAL } from './toyKit.js';

const PASTELS = [PAL.mint, PAL.pink, PAL.powder, PAL.butter, PAL.lilac];

// one coiled-straw skep standing on y: stacked straw rings closing into a dome
function skep(kit, x, y, z, size = 1, eke = false, hackle = false) {
  let base = y;
  if (eke) {
    kit.cyl('#c9963d', 0.33 * size, 0.34 * size, 0.12 * size, x, base, z, { seg: 14 });
    base += 0.12 * size;
  }
  kit.dome('#dca447', 0.33 * size, x, base, z, { sy: 1.7, seg: 14 });
  for (let i = 0; i < 6; i++) {
    const f = i / 6.4;
    const r = 0.34 * size * Math.sqrt(1 - f * f);
    kit.torus(i % 2 ? '#e8b95a' : '#d39a3a', r, 0.062 * size, x, base + 0.05 * size + i * 0.092 * size, z, { rx: Math.PI / 2, seg: 16 });
  }
  kit.ball('#e8b95a', 0.11 * size, x, base + 0.6 * size, z, { seg: 10, rings: 6 });
  // the little door at the foot, facing the lane
  kit.box('#4a2e1a', 0.13 * size, 0.08 * size, 0.06, x, base + 0.01, z + 0.31 * size, { vary: 0 });
  if (hackle) {
    kit.cone('#c48a35', 0.42 * size, 0.34 * size, x, base + 0.46 * size, z, { seg: 10 });
    kit.cone('#d9a447', 0.3 * size, 0.26 * size, x, base + 0.56 * size, z, { seg: 10 });
    if (kit.winter) kit.cone('#fbfdff', 0.24 * size, 0.18 * size, x, base + 0.68 * size, z, { seg: 10, vary: 0 });
  } else if (kit.winter) {
    kit.dome('#fbfdff', 0.2 * size, x, base + 0.5 * size, z, { sy: 0.7, vary: 0 });
  }
}

export function buildSkep(kit, lv) {
  // the shelter: four posts, a high thatched roof that sits behind the skeps so they stay in view
  for (const x of [-1.25, 1.25]) {
    kit.box(PAL.wood, 0.12, 1.7, 0.12, x, 0, -0.95);
    kit.box(PAL.wood, 0.12, 1.45, 0.12, x, 0, -0.2);
  }
  kit.box('#d4a24a', 2.9, 0.16, 1.25, 0, 1.5, -0.58, { rx: -0.32 });
  kit.box('#b98633', 2.95, 0.1, 0.18, 0, 1.36, 0.0, { rx: -0.32 });
  if (kit.winter) kit.box('#fbfdff', 2.85, 0.07, 1.15, 0, 1.64, -0.6, { rx: -0.32, vary: 0 });
  // wattle back screen
  for (let i = 0; i < 4; i++) kit.box(i % 2 ? '#a77846' : '#8f6236', 2.5, 0.12, 0.06, 0, 0.18 + i * 0.16, -0.98);
  // the long bench
  kit.box(PAL.timber, 2.6, 0.09, 0.66, 0, 0.36, 0.1);
  for (const x of [-1.1, 0, 1.1]) kit.box(PAL.woodDark, 0.1, 0.36, 0.5, x, 0, 0.1);
  const n = lv === 1 ? 2 : 3;
  const xs = n === 2 ? [-0.55, 0.55] : [-0.86, 0, 0.86];
  xs.forEach((x) => skep(kit, x, 0.45, 0.1, 1, lv >= 3, lv >= 2));
  if (lv >= 3) {
    // a fourth skep on its own stool by the path, and a hand-painted honey board
    kit.cyl(PAL.woodDark, 0.3, 0.3, 0.3, 0.85, 0, 0.98, { seg: 10 });
    skep(kit, 0.85, 0.3, 0.98, 0.85, true, true);
    kit.box(PAL.wood, 0.07, 0.75, 0.07, -0.95, 0, 1.05);
    kit.box(PAL.honey, 0.55, 0.32, 0.05, -0.95, 0.5, 1.09, { vary: 0 });
    kit.box('#7a4a20', 0.32, 0.06, 0.02, -0.95, 0.64, 1.12, { vary: 0 });
  }
  // a pot of lavender at each end
  for (const x of [-1.3, 1.3]) {
    kit.cyl(PAL.terracotta, 0.14, 0.1, 0.2, x, 0, 0.75, { seg: 8 });
    kit.ball(kit.winter ? '#9aa58e' : '#9b7fd1', 0.15, x, 0.3, 0.75, { sy: 1.2, seg: 8 });
  }
  return { entrances: xs.map((x) => [x, 0.55, 0.45]) };
}

// a hive of stacked boxes on its stand; returns the entrance point
function boxStack(kit, x, z, boxes, color, lidColor) {
  for (const lx of [-0.24, 0.24]) for (const lz of [-0.24, 0.24]) kit.box(PAL.woodDark, 0.07, 0.3, 0.07, x + lx, 0, z + lz);
  kit.box(PAL.wood, 0.74, 0.07, 0.74, x, 0.3, z);
  kit.box('#e9dfc9', 0.36, 0.03, 0.18, x, 0.36, z + 0.42, { vary: 0 });
  let y = 0.37;
  for (let i = 0; i < boxes; i++) {
    const h = i === 0 ? 0.36 : 0.26;
    kit.box(i % 2 ? color : kit.tint(color, 0).offsetHSL(0, 0, 0.06), 0.62, h, 0.62, x, y, z, { vary: 0.03 });
    kit.box('#ffffff', 0.65, 0.025, 0.65, x, y + h - 0.012, z, { vary: 0 });
    y += h;
  }
  kit.box('#3c2a1c', 0.3, 0.045, 0.04, x, 0.41, z + 0.31, { vary: 0 });
  kit.box(lidColor, 0.74, 0.09, 0.74, x, y, z);
  kit.box(lidColor, 0.5, 0.05, 0.5, x, y + 0.09, z);
  if (kit.winter) kit.box('#fbfdff', 0.7, 0.07, 0.7, x, y + 0.1, z, { vary: 0 });
  return [x, 0.45, z + 0.4];
}

export function buildBoxHive(kit, lv, ctx) {
  const boxes = lv + 1;
  const start = Math.floor(ctx.rand() * PASTELS.length);
  const spots = [[-0.86, -0.25], [0.0, -0.05], [0.86, -0.25]];
  const entrances = spots.map(([x, z], i) => boxStack(kit, x, z, boxes - (i === 1 ? 0 : 0), PASTELS[(start + i) % PASTELS.length], i === 1 ? '#f4efe4' : '#e8e0cf'));
  // a low picket fence along the front and a beekeeper's tool chest
  for (let i = -6; i <= 6; i++) kit.box(PAL.white, 0.07, 0.36, 0.05, i * 0.2, 0, 1.2, { vary: 0.02 });
  kit.box(PAL.white, 2.6, 0.05, 0.04, 0, 0.26, 1.2, { vary: 0 });
  kit.box(PAL.white, 2.6, 0.05, 0.04, 0, 0.1, 1.2, { vary: 0 });
  if (lv >= 3) {
    kit.box('#b0703f', 0.5, 0.3, 0.32, 1.05, 0, 0.75);
    kit.box(PAL.honey, 0.52, 0.05, 0.34, 1.05, 0.3, 0.75);
  }
  if (lv >= 2) for (const x of [-1.25, 1.25]) kit.ball(kit.winter ? '#a2ae96' : '#f6c6d8', 0.18, x, 0.15, 0.8, { sy: 0.8, seg: 8 });
  return { entrances };
}

export function buildTallHive(kit, lv) {
  const boxes = 3 + lv;
  kit.box(PAL.stone, 1.3, 0.28, 1.3, 0, -0.1, -0.1);
  kit.box('#cfc2a6', 1.15, 0.08, 1.15, 0, 0.18, -0.1);
  let y = 0.26;
  for (let i = 0; i < boxes; i++) {
    const h = 0.34;
    kit.box(i % 2 ? '#f5dfb6' : '#d98d55', 0.92, h, 0.92, 0, y, -0.1, { vary: 0.03 });
    kit.box('#fff4dc', 0.96, 0.035, 0.96, 0, y + h - 0.02, -0.1, { vary: 0 });
    // a little window slot on each box
    kit.box('#5a3a22', 0.26, 0.05, 0.04, 0, y + 0.08, 0.37, { vary: 0 });
    y += h;
  }
  kit.box('#e9dfc9', 0.4, 0.03, 0.2, 0, 0.3, 0.45, { vary: 0 });
  // the pitched copper roof (wooden shingles at level 1), with a finial
  const roof = lv >= 2 ? PAL.copper : '#a8693e';
  kit.box(PAL.woodDark, 1.12, 0.06, 1.12, 0, y, -0.1);
  kit.pyramid(roof, 1.35, 0.75, 1.35, 0, y + 0.06, -0.1);
  kit.cyl(PAL.verdigris, 0.03, 0.03, 0.24, 0, y + 0.78, -0.1, { seg: 6 });
  kit.ball(lv >= 2 ? PAL.honey : PAL.wood, 0.08, 0, y + 1.04, -0.1, { seg: 8 });
  if (lv >= 3) {
    // a ladder for the top storeys and a pennant
    for (const dx of [-0.17, 0.17]) kit.box(PAL.wood, 0.05, y - 0.1, 0.05, 0.68 + dx, 0, 0.35, { rz: 0.0, rx: -0.12 });
    for (let k = 0; k < 7; k++) kit.box(PAL.wood, 0.36, 0.04, 0.05, 0.68, 0.25 + k * 0.3, 0.35 - k * 0.036);
    kit.box(PAL.red, 0.03, 0.5, 0.03, 0, y + 1.1, -0.1);
    kit.box(PAL.red, 0.3, 0.16, 0.02, 0.16, y + 1.42, -0.1);
  }
  // a smoker on a stump and flower pots round the plinth
  kit.cyl(PAL.woodDark, 0.18, 0.2, 0.3, -0.95, 0, 0.75, { seg: 10 });
  kit.cyl(PAL.steel, 0.09, 0.09, 0.22, -0.95, 0.3, 0.75, { seg: 10 });
  kit.cone(PAL.steel, 0.09, 0.1, -0.95, 0.52, 0.75, { seg: 10 });
  for (const [x, z, c] of [[0.95, 0.85, '#f39ab4'], [-1.05, -0.9, '#9b7fd1'], [1.05, -0.95, '#f7d14a']]) {
    kit.cyl(PAL.terracotta, 0.15, 0.11, 0.2, x, 0, z, { seg: 8 });
    kit.ball(kit.winter ? '#a2ae96' : c, 0.17, x, 0.3, z, { seg: 8 });
  }
  return { entrances: [[0, 0.4, 0.5]], top: y + 0.8 };
}
