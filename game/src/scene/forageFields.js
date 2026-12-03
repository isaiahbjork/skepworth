// The six flower fields, planted as instanced plants so a whole lot is a handful of draw calls.
// Each field reads its own bloom: heads swell and colour up as lot.b.bloom rises, close to green
// buds out of season, the orchard fruits in autumn, and everything goes bare under snow in winter.

import * as THREE from '../../vendor/three.module.min.js';
import { CELL_R, insideHex } from './honeycombGeometry.js';

// flowers fill the hexagonal bed inside the cell's wax rim
const BED_R = CELL_R - 0.36;

const plantMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
const GEO = {
  ball: new THREE.SphereGeometry(1, 8, 6),
  lowBall: new THREE.SphereGeometry(1, 6, 4),
  stalk: new THREE.CylinderGeometry(0.03, 0.04, 1, 5).translate(0, 0.5, 0),
  trunk: new THREE.CylinderGeometry(0.07, 0.1, 1, 6).translate(0, 0.5, 0),
  disc: new THREE.CylinderGeometry(1, 1, 0.25, 12).rotateX(Math.PI / 2),
  blade: new THREE.ConeGeometry(0.06, 1, 4).translate(0, 0.5, 0),
};

const dummy = new THREE.Object3D();
const cA = new THREE.Color();
const cB = new THREE.Color();
const BUD = new THREE.Color('#6fae48');
const DRY = new THREE.Color('#b59a62');

// one instanced layer: each plant keeps its own position, size and full-bloom colour
class Layer {
  constructor(group, geo, items, { shadow = false, grow = true } = {}) {
    this.items = items;
    this.grow = grow;
    this.mesh = new THREE.InstancedMesh(geo, plantMat, Math.max(1, items.length));
    this.mesh.count = items.length;
    this.mesh.castShadow = shadow;
    this.mesh.receiveShadow = true;
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, items.length) * 3), 3);
    group.add(this.mesh);
  }

  // k: 0 closed .. 1 open; tint: colour to blend toward when closed
  paint(k, closed = BUD, hide = false) {
    const m = this.mesh;
    this.items.forEach((it, i) => {
      const s = hide ? 0.0001 : this.grow ? 0.35 + 0.65 * k : 1;
      dummy.position.set(it.x, it.y, it.z);
      dummy.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0);
      dummy.scale.set(it.sx * s, it.sy * s, it.sz * s);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
      cA.set(it.c);
      cB.copy(closed);
      m.setColorAt(i, cB.lerp(cA, k));
    });
    m.instanceMatrix.needsUpdate = true;
    m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }
}

// jittered grid of points filling the hexagonal bed (n is roughly how many land inside)
function scatter(rand, n) {
  const pts = [];
  const half = BED_R;
  const side = Math.ceil(Math.sqrt(n * 1.5));
  const step = (half * 2) / side;
  for (let i = 0; i < side; i++) for (let j = 0; j < side; j++) {
    const x = -half + (i + 0.5) * step + (rand() - 0.5) * step * 0.9;
    const z = -half + (j + 0.5) * step + (rand() - 0.5) * step * 0.9;
    if (insideHex(x, z, BED_R)) pts.push([x, z]);
  }
  return pts;
}

const pick = (rand, arr) => arr[Math.floor(rand() * arr.length)];
const item = (x, y, z, s, c, o = {}) => ({ x, y, z, sx: o.sx ?? s, sy: o.sy ?? s, sz: o.sz ?? s, c, rx: o.rx, ry: o.ry, rz: o.rz });

const PLANTERS = {
  clover(ctx, lv) {
    const { rand, h } = ctx;
    const leaves = scatter(rand, 70 + lv * 10).map(([x, z]) => item(x, h(x, z) + 0.04, z, 0.2, pick(rand, ['#6dbb4a', '#7cc455', '#5fae45']), { sy: 0.07 }));
    const heads = scatter(rand, 90 + lv * 25).map(([x, z]) => item(x, h(x, z) + 0.13 + rand() * 0.05, z, 0.075, pick(rand, ['#ffffff', '#fff5f8', '#f6c6d8', '#ef9cc0'])));
    return { layers: { leaves: [GEO.lowBall, leaves, { grow: false }], heads: [GEO.ball, heads, {}] } };
  },
  lavender(ctx, lv) {
    const { rand, h } = ctx;
    const rows = lv >= 2 ? 7 : 6, bushes = [], spikes = [];
    for (let r = 0; r < rows; r++) {
      const z = -1.4 + (r * 2.8) / (rows - 1);
      for (let k = 0; k < 11; k++) {
        const x = -1.5 + k * 0.3 + (rand() - 0.5) * 0.05;
        if (!insideHex(x, z, BED_R)) continue;
        bushes.push(item(x, h(x, z) + 0.1, z, 0.22, pick(rand, ['#8fae86', '#9cb893', '#86a57e']), { sy: 0.17 }));
        spikes.push(item(x, h(x, z) + 0.27, z, 0.19, pick(rand, ['#9b7fd1', '#8a6cc8', '#a98ce0', '#7f63bf']), { sy: 0.16, sx: 0.2 }));
      }
    }
    return { layers: { bushes: [GEO.ball, bushes, { grow: false }], heads: [GEO.ball, spikes, {}] } };
  },
  heather(ctx, lv) {
    const { rand, h } = ctx;
    const humps = [], dots = [];
    const spots = [[-0.8, -0.8], [0.35, -0.95], [-0.95, 0.25], [0.15, 0.05], [0.95, -0.05], [-0.4, 0.95], [0.75, 0.9]];
    if (lv >= 2) spots.push([1.05, -1.05], [-1.1, -0.15]);
    for (const [x, z] of spots) {
      const s = 0.42 + rand() * 0.15;
      humps.push(item(x, h(x, z), z, s, pick(rand, ['#7c8f4a', '#86924f', '#6f8546']), { sy: s * 0.62 }));
      for (let k = 0; k < 22; k++) {
        const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * s * 0.92;
        const dx = Math.cos(a) * r, dz = Math.sin(a) * r;
        const top = Math.sqrt(Math.max(0, 1 - (r / s) ** 2)) * s * 0.62;
        dots.push(item(x + dx, h(x, z) + top + 0.01, z + dz, 0.085, pick(rand, ['#c9579a', '#e07ab8', '#b8458c', '#d96aa8'])));
      }
    }
    return { layers: { humps: [GEO.ball, humps, { grow: false, shadow: true }], heads: [GEO.lowBall, dots, {}] } };
  },
  orchard(ctx, lv) {
    const { rand, h } = ctx;
    const trunks = [], crowns = [], fruit = [];
    const spots = [[-0.68, -0.7], [0.72, -0.65], [-0.7, 0.68], [0.7, 0.72]];
    for (const [x, z] of spots) {
      const y = h(x, z), th = 0.75 + rand() * 0.15 + lv * 0.08;
      trunks.push(item(x, y, z, 1, '#8a5631', { sy: th, sx: 1, sz: 1 }));
      for (let k = 0; k < 4; k++) {
        const a = k * 1.7 + rand(), r = k === 0 ? 0 : 0.26;
        crowns.push(item(x + Math.cos(a) * r, y + th + (k === 0 ? 0.25 : 0.05), z + Math.sin(a) * r, 0.36 + lv * 0.03, pick(rand, ['#ffd3e2', '#fbe7ef', '#f6b6cf', '#ffffff'])));
        fruit.push(item(x + Math.cos(a) * 0.38, y + th + 0.1 + rand() * 0.25, z + Math.sin(a) * 0.38, 0.07, pick(rand, ['#e0392f', '#d9542e', '#f2b632'])));
      }
    }
    // windfall grass under the trees
    const grass = scatter(rand, 26).map(([x, z]) => item(x, h(x, z), z, 1, pick(rand, ['#7cc455', '#8ccf5f']), { sx: 1.6, sz: 1.6, sy: 0.22 + rand() * 0.1 }));
    return {
      layers: { trunks: [GEO.trunk, trunks, { grow: false, shadow: true }], crowns: [GEO.ball, crowns, { shadow: true, grow: false }], fruit: [GEO.lowBall, fruit, { grow: false }], grass: [GEO.blade, grass, { grow: false }] },
    };
  },
  sunflower(ctx, lv) {
    const { rand, h } = ctx;
    const stalks = [], leaves = [], heads = [], eyes = [];
    const rows = 4 + (lv >= 2 ? 1 : 0), per = 7;
    for (let r = 0; r < rows; r++) {
      const z = -1.3 + (r * 2.6) / (rows - 1);
      for (let k = 0; k < per; k++) {
        const x = -1.4 + k * 0.46 + (r % 2) * 0.12 + (rand() - 0.5) * 0.08;
        if (!insideHex(x, z, BED_R - 0.1)) continue;
        const y = h(x, z), tall = 0.95 + rand() * 0.35 + lv * 0.08 - r * 0.04;
        stalks.push(item(x, y, z, 1, '#5d9e3a', { sy: tall }));
        leaves.push(item(x + 0.08, y + tall * 0.45, z, 0.16, '#6fb244', { sy: 0.05, sz: 0.09, rz: 0.4 }));
        leaves.push(item(x - 0.08, y + tall * 0.65, z, 0.14, '#6fb244', { sy: 0.05, sz: 0.08, rz: -0.4 }));
        heads.push(item(x, y + tall, z + 0.04, 0.21, pick(rand, ['#f7c623', '#f9d33a', '#f2b51c']), { rx: -0.35 }));
        eyes.push(item(x, y + tall + 0.025, z + 0.1, 0.1, '#6b3d1f', { rx: -0.35, sz: 0.12 }));
      }
    }
    return {
      layers: { stalks: [GEO.stalk, stalks, { grow: false, shadow: true }], leaves: [GEO.ball, leaves, { grow: false }], heads: [GEO.disc, heads, { shadow: true }], eyes: [GEO.disc, eyes, {}] },
    };
  },
  wildflower(ctx, lv) {
    const { rand, h } = ctx;
    const grass = scatter(rand, 60 + lv * 10).map(([x, z]) => item(x, h(x, z), z, 1, pick(rand, ['#7cc455', '#94cf62', '#a9d36a', '#6bb24a']), { sx: 1.2, sz: 1.2, sy: 0.3 + rand() * 0.25 }));
    const heads = scatter(rand, 110 + lv * 25).map(([x, z]) => item(x, h(x, z) + 0.22 + rand() * 0.22, z, 0.07 + rand() * 0.025,
      pick(rand, ['#e8433a', '#e8433a', '#5a7fe0', '#ffffff', '#f7d23a', '#f39ab4', '#a77ee0', '#ff8c3a'])));
    return { layers: { grass: [GEO.blade, grass, { grow: false }], heads: [GEO.ball, heads, {}] } };
  },
};

// hurdle fences, signs and a scarecrow: the visible parts levels 2 and 3 add to any field
function fieldDressing(kit, lv, type) {
  if (lv >= 2) {
    // a bee hotel on a post: bundles of hollow stems under a little roof
    const x = type === 'orchard' ? -1.05 : 1.05, z = 0.85;
    kit.box('#8a5631', 0.07, 0.6, 0.07, x, 0, z);
    kit.box('#b07a45', 0.36, 0.3, 0.2, x, 0.6, z);
    for (let k = 0; k < 6; k++) kit.cyl('#e8c27a', 0.04, 0.04, 0.03, x - 0.11 + (k % 3) * 0.11, 0.68 + Math.floor(k / 3) * 0.12, z + 0.1, { rx: Math.PI / 2, seg: 6, vary: 0.08 });
    kit.gable('#c8553a', 0.46, 0.16, 0.3, x, 0.9, z);
  }
  if (lv >= 3) {
    // a scarecrow with a straw hat keeps watch over the best fields
    const x = type === 'orchard' ? 0 : 0.95, z = type === 'orchard' ? 0 : -1.05;
    kit.box('#8a5631', 0.05, 1.1, 0.05, x, 0, z);
    kit.box('#8a5631', 0.6, 0.05, 0.05, x, 0.75, z);
    kit.box('#d6453a', 0.28, 0.32, 0.18, x, 0.55, z);
    kit.ball('#f3dcb0', 0.11, x, 1.0, z);
    kit.cyl('#e4b14c', 0.2, 0.2, 0.03, x, 1.06, z, { seg: 10 });
    kit.cone('#e4b14c', 0.1, 0.12, x, 1.08, z, { seg: 8 });
  }
}

export function buildForage(type, lv, ctx, kit) {
  const planter = PLANTERS[type];
  const group = new THREE.Group();
  const spec = planter(ctx, lv);
  const layers = {};
  for (const [name, [geo, items, opts]] of Object.entries(spec.layers)) layers[name] = new Layer(group, geo, items, opts);
  fieldDressing(kit, lv, type);
  let last = '';

  // paint for the current bloom and season (cheap: only when the rounded state changes)
  function update(bloom, inBloom, season) {
    const k = season === 'winter' ? 0 : Math.round(Math.max(0, Math.min(1, inBloom ? Math.max(bloom, 0.35) : bloom * 0.6)) * 10) / 10;
    const key = `${k}|${season}`;
    if (key === last) return;
    last = key;
    const winter = season === 'winter', autumn = season === 'autumn';
    for (const [name, layer] of Object.entries(layers)) {
      if (name === 'heads') layer.paint(k, autumn && type === 'sunflower' ? DRY : BUD, winter && type !== 'heather');
      else if (name === 'crowns') {
        // orchard canopies: blossom in bloom, leaves after, amber in autumn, bare in winter
        const leaf = autumn ? cB.set('#d9a03a').clone() : cB.set('#6fb848').clone();
        layer.paint(k > 0.3 ? k : 0, leaf, winter);
      } else if (name === 'fruit') layer.paint(1, BUD, !autumn);
      else if (name === 'leaves' || name === 'bushes' || name === 'humps' || name === 'grass') layer.paint(1, BUD, false);
      else layer.paint(1, BUD, false);
      if (winter && (name === 'leaves' || name === 'bushes' || name === 'grass' || name === 'humps')) {
        layer.paint(0.25, cB.set('#a59a78').clone(), false);
      }
    }
  }

  return { group, update };
}
