// The 35 building lots as the player sees them on the ground: owned empty lots are tilled or
// gravelled pads ringed by a dashed honey-gold line with a "+" to build on; unowned lots sit behind
// a little rope fence with a deed post; the selected lot glows gold and the hovered one lightens.

import * as THREE from '../../vendor/three.module.min.js';
import { LOTS } from '../data/lots.js';
import { groundHeight } from '../sim/layout.js';
import { Kit } from './toyKit.js';

const HALF = 1.45;

function canvasTex(w, h, paint) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  paint(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function speckle(x, w, h, n, colors, size) {
  let s = 11;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) {
    x.fillStyle = colors[i % colors.length];
    x.beginPath();
    x.arc(r() * w, r() * h, size * (0.5 + r()), 0, Math.PI * 2);
    x.fill();
  }
}

const TEX = {
  tilled: () => canvasTex(128, 128, (x, w, h) => {
    x.fillStyle = '#b57c4f'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) {
      x.fillStyle = '#c98f5c'; x.fillRect(0, i * 16 + 2, w, 8);
      x.fillStyle = '#9c6640'; x.fillRect(0, i * 16 + 11, w, 3);
    }
    speckle(x, w, h, 60, ['#d8a26b', '#8f5c39'], 1.4);
  }),
  gravel: () => canvasTex(128, 128, (x, w, h) => {
    x.fillStyle = '#e6d6b4'; x.fillRect(0, 0, w, h);
    speckle(x, w, h, 420, ['#d2bf98', '#f4e8cd', '#c4ae86', '#efe0c0'], 1.8);
  }),
  paved: () => canvasTex(128, 128, (x, w, h) => {
    x.fillStyle = '#cbbb9b'; x.fillRect(0, 0, w, h);
    let s = 5;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        const l = 0.92 + r() * 0.12;
        x.fillStyle = `rgb(${Math.round(240 * l)},${Math.round(228 * l)},${Math.round(204 * l)})`;
        x.fillRect(col * 32 + (row % 2) * 16 - 16 + 2, row * 32 + 2, 28, 28);
        x.fillRect(col * 32 + (row % 2) * 16 + 112 + 2, row * 32 + 2, 28, 28);
      }
    }
  }),
  lawn: () => canvasTex(128, 128, (x, w, h) => {
    x.fillStyle = '#9dd062'; x.fillRect(0, 0, w, h);
    speckle(x, w, h, 260, ['#8cc451', '#b2dc78', '#a6d36a'], 2.2);
  }),
};

// a 3x3 grid that hugs the hill
function padGeometry(lot) {
  const g = new THREE.PlaneGeometry(HALF * 2, HALF * 2, 6, 6);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, groundHeight(lot.x + p.getX(i), lot.z + p.getZ(i)) + 0.035);
  g.computeVertexNormals();
  return g;
}

// flat quads around the lot's edge, following the ground; dashed or solid
function ringGeometry(lot, half, thick, lift, dash, gap) {
  const verts = [];
  const quad = (ax, az, bx, bz) => {
    const nx = az === bz ? 0 : thick / 2, nz = az === bz ? thick / 2 : 0;
    const pts = [[ax - nx, az - nz], [ax + nx, az + nz], [bx + nx, bz + nz], [bx - nx, bz - nz]]
      .map(([x, z]) => [x, groundHeight(lot.x + x, lot.z + z) + lift, z]);
    verts.push(...pts[0], ...pts[2], ...pts[1], ...pts[0], ...pts[3], ...pts[2]);
  };
  const sides = [[-half, -half, half, -half], [half, -half, half, half], [half, half, -half, half], [-half, half, -half, -half]];
  for (const [ax, az, bx, bz] of sides) {
    const len = Math.hypot(bx - ax, bz - az);
    const step = dash + gap;
    const n = dash ? Math.floor((len + gap) / step) : 1;
    const used = dash ? n * step - gap : len;
    const start = (len - used) / 2;
    for (let i = 0; i < n; i++) {
      const t0 = (start + i * step) / len, t1 = dash ? (start + i * step + dash) / len : 1;
      quad(ax + (bx - ax) * t0, az + (bz - az) * t0, ax + (bx - ax) * t1, az + (bz - az) * t1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  g.computeVertexNormals();
  return g;
}

// rope fence on short posts with a deed post at the front corner (the HUD prints the price)
function fenceFor(lot) {
  const kit = new Kit({ seed: lot.x * 7 + lot.z * 13 });
  const h = (x, z) => groundHeight(lot.x + x, lot.z + z);
  const posts = [];
  const e = HALF - 0.1;
  for (const [x, z] of [[-e, -e], [0, -e], [e, -e], [e, 0], [e, e], [0, e], [-e, e], [-e, 0]]) {
    posts.push([x, z]);
    kit.cyl('#9a6a3e', 0.045, 0.055, 0.42, x, h(x, z), z, { seg: 6 });
    kit.cyl('#f0e2c4', 0.06, 0.05, 0.04, x, h(x, z) + 0.42, z, { seg: 6 });
  }
  for (let i = 0; i < posts.length; i++) {
    const [ax, az] = posts[i], [bx, bz] = posts[(i + 1) % posts.length];
    const len = Math.hypot(bx - ax, bz - az);
    const y = (h(ax, az) + h(bx, bz)) / 2 + 0.3;
    kit.cyl('#f2dfb0', 0.022, 0.022, len, (ax + bx) / 2, y, (az + bz) / 2,
      { seg: 4, rz: az === bz ? Math.PI / 2 : 0, rx: az === bz ? 0 : Math.PI / 2, vary: 0 });
  }
  // the deed post: a tall stake with a little hanging board facing the lane
  const dx = -e + 0.05, dz = e;
  const y0 = h(dx, dz);
  kit.box('#8a5631', 0.09, 0.95, 0.09, dx, y0, dz);
  kit.box('#8a5631', 0.5, 0.06, 0.06, dx + 0.2, y0 + 0.88, dz);
  kit.box('#fff3d6', 0.42, 0.3, 0.04, dx + 0.26, y0 + 0.5, dz + 0.02, { vary: 0 });
  kit.box('#e0a32a', 0.46, 0.05, 0.05, dx + 0.26, y0 + 0.78, dz + 0.02, { vary: 0 });
  kit.box('#e0a32a', 0.46, 0.05, 0.05, dx + 0.26, y0 + 0.47, dz + 0.02, { vary: 0 });
  kit.ball('#c94b3a', 0.05, dx + 0.26, y0 + 0.66, dz + 0.06, { seg: 8, rings: 6 });
  return kit.build(true);
}

// the "+" laid on an empty owned pad
function plusFor(lot) {
  const kit = new Kit({ seed: 3 });
  const y = groundHeight(lot.x, lot.z) + 0.05;
  kit.box('#fff3d6', 0.86, 0.07, 0.3, 0, y, 0, { vary: 0 });
  kit.box('#fff3d6', 0.3, 0.07, 0.86, 0, y, 0, { vary: 0 });
  kit.box('#f0aa1c', 0.7, 0.09, 0.16, 0, y, 0, { vary: 0 });
  kit.box('#f0aa1c', 0.16, 0.09, 0.7, 0, y, 0, { vary: 0 });
  return kit.build(false);
}

export function createLotPadsAndDeeds(scene) {
  const mats = {
    tilled: new THREE.MeshLambertMaterial({ map: TEX.tilled() }),
    gravel: new THREE.MeshLambertMaterial({ map: TEX.gravel() }),
    paved: new THREE.MeshLambertMaterial({ map: TEX.paved() }),
    lawn: new THREE.MeshLambertMaterial({ map: TEX.lawn() }),
    snow: new THREE.MeshLambertMaterial({ color: '#f6f9fc' }),
  };
  const dashMat = new THREE.MeshBasicMaterial({ color: '#ffc23a', side: THREE.DoubleSide });
  const selMat = new THREE.MeshBasicMaterial({ color: '#ffd24a', transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const hoverMat = new THREE.MeshBasicMaterial({ color: '#fff4d2', transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide });
  const curtainMat = new THREE.MeshBasicMaterial({
    map: canvasTex(4, 64, (x) => {
      const g = x.createLinearGradient(0, 0, 0, 64);
      g.addColorStop(0, 'rgba(255,214,90,0)');
      g.addColorStop(1, 'rgba(255,214,90,0.85)');
      x.fillStyle = g; x.fillRect(0, 0, 4, 64);
    }),
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  });
  const curtainGeo = new THREE.CylinderGeometry(HALF * Math.SQRT2 + 0.05, HALF * Math.SQRT2 + 0.05, 0.9, 4, 1, true);
  curtainGeo.rotateY(Math.PI / 4);
  curtainGeo.translate(0, 0.45, 0);
  // a thin slab on the ground: clicks on open ground land on the lot under the cursor
  const pickGeo = new THREE.BoxGeometry(HALF * 2 + 0.2, 0.5, HALF * 2 + 0.2);
  pickGeo.translate(0, 0.05, 0);
  const pickMat = new THREE.MeshBasicMaterial({ visible: false });

  const slots = new Map();
  const pickables = [];
  for (const lot of LOTS) {
    const g = new THREE.Group();
    g.position.set(lot.x, 0, lot.z);
    const pad = new THREE.Mesh(padGeometry(lot), mats.gravel);
    pad.receiveShadow = true;
    const dash = new THREE.Mesh(ringGeometry(lot, HALF - 0.08, 0.13, 0.06, 0.34, 0.18), dashMat);
    const sel = new THREE.Mesh(ringGeometry(lot, HALF + 0.04, 0.2, 0.08, 0, 0), selMat);
    const hov = new THREE.Mesh(ringGeometry(lot, HALF + 0.02, 0.14, 0.075, 0, 0), hoverMat);
    const curtain = new THREE.Mesh(curtainGeo, curtainMat);
    curtain.position.y = groundHeight(lot.x, lot.z);
    const fence = fenceFor(lot);
    const plus = plusFor(lot);
    const pick = new THREE.Mesh(pickGeo, pickMat);
    pick.position.y = groundHeight(lot.x, lot.z);
    pick.userData.lotId = lot.id;
    pickables.push(pick);
    g.add(pad, dash, sel, hov, curtain, fence, plus, pick);
    scene.add(g);
    slots.set(lot.id, { lot, pad, dash, sel, hov, curtain, fence, plus, key: '' });
  }

  function sync(state) {
    for (const lot of state.lots) {
      const s = slots.get(lot.id);
      if (!s) continue;
      const b = lot.b;
      const winter = state.time?.season === 'winter';
      const key = `${lot.owned ? 1 : 0}|${b ? b.type : ''}|${state.selected === lot.id ? 1 : 0}|${state.hover === lot.id ? 1 : 0}|${winter}`;
      if (key === s.key) continue;
      s.key = key;
      const empty = lot.owned && !b;
      s.fence.visible = !lot.owned;
      s.dash.visible = empty;
      s.plus.visible = empty;
      s.pad.visible = lot.owned;
      if (lot.zone === 'street') s.pad.material = b ? mats.paved : mats.gravel;
      else s.pad.material = !b ? mats.tilled : (b.type === 'skep' || b.type === 'boxhive' || b.type === 'tallhive') ? mats.lawn : mats.tilled;
      if (winter && (lot.zone === 'meadow' || !b)) s.pad.material = mats.snow;
      s.sel.visible = state.selected === lot.id;
      s.curtain.visible = s.sel.visible;
      s.hov.visible = !s.sel.visible && state.hover === lot.id;
    }
  }

  function animate(t) {
    const p = 0.5 + 0.5 * Math.sin(t * 4.2);
    selMat.opacity = 0.75 + 0.25 * p;
    curtainMat.opacity = 0.55 + 0.35 * p;
    dashMat.color.setRGB(1, 0.72 + 0.06 * Math.sin(t * 2.4), 0.16);
  }

  return { sync, animate, pickables };
}
