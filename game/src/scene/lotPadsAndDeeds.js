// The 35 building lots as cells of the honeycomb the village stands on: each is a hexagon ringed by
// a raised wax rim. Owned cells have a warm honey-gold rim (empty ones show tilled earth or gravel
// and a "+"); cells still for sale have a pale wax rim and a deed post; the selected cell's rim
// glows and a curtain of light rises from it, and the hovered one brightens.

import * as THREE from '../../vendor/three.module.min.js';
import { LOTS } from '../data/thirtyFiveHoneycombLots.js';
import { groundHeight } from '../sim/hillAndHighStreetLayout.js';
import { Kit } from './toyKit.js';
import { CELL_R, hexPadGeometry, hexRimGeometry, hexPaverTexture } from './honeycombGeometry.js';

const PAD_R = CELL_R - 0.12;

function canvasTex(w, h, paint, repeat = 1) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  paint(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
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
  lawn: () => canvasTex(128, 128, (x, w, h) => {
    x.fillStyle = '#9dd062'; x.fillRect(0, 0, w, h);
    speckle(x, w, h, 260, ['#8cc451', '#b2dc78', '#a6d36a'], 2.2);
  }),
};

// the deed post at the front-left of a cell for sale (the HUD prints the price)
function deedPostFor(lot) {
  const kit = new Kit({ seed: lot.x * 7 + lot.z * 13 });
  const dx = -0.85, dz = 1.2;
  const y0 = groundHeight(lot.x + dx, lot.z + dz);
  kit.box('#8a5631', 0.1, 1.0, 0.1, dx, y0, dz);
  kit.box('#8a5631', 0.5, 0.06, 0.06, dx + 0.2, y0 + 0.93, dz);
  kit.box('#fff3d6', 0.44, 0.32, 0.04, dx + 0.26, y0 + 0.52, dz + 0.02, { vary: 0 });
  kit.box('#e0a32a', 0.48, 0.05, 0.05, dx + 0.26, y0 + 0.82, dz + 0.02, { vary: 0 });
  kit.box('#e0a32a', 0.48, 0.05, 0.05, dx + 0.26, y0 + 0.49, dz + 0.02, { vary: 0 });
  kit.cyl('#e8a52a', 0.07, 0.07, 0.03, dx + 0.26, y0 + 0.68, dz + 0.05, { rx: Math.PI / 2, seg: 6, vary: 0 });
  return kit.build(true);
}

// the "+" laid on an empty owned cell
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
  const paver = hexPaverTexture(14, ['#efe2c4', '#e6d6b2', '#f4e9d0', '#e9dbb9'], '#c7b28c', '#f2c45a', 21);
  paver.texture.repeat.set(1.6, 1.6);
  const mats = {
    tilled: new THREE.MeshLambertMaterial({ map: TEX.tilled() }),
    gravel: new THREE.MeshLambertMaterial({ map: TEX.gravel() }),
    paved: new THREE.MeshLambertMaterial({ map: paver.texture }),
    lawn: new THREE.MeshLambertMaterial({ map: TEX.lawn() }),
    snow: new THREE.MeshLambertMaterial({ color: '#f6f9fc' }),
  };
  // wax rims: warm honey for your cells, pale wax for cells for sale, glowing for the selected one
  const wax = (color, emissive = '#000000', ei = 0) => new THREE.MeshPhongMaterial({
    color, emissive: new THREE.Color(emissive), emissiveIntensity: ei, shininess: 38, specular: new THREE.Color('#5a4320'), side: THREE.DoubleSide,
  });
  const rims = {
    owned: wax('#f0ae2a', '#c26a00', 0.18),
    sale: wax('#f1e6c8', '#6a5a3a', 0.05),
    hover: wax('#ffd86a', '#e0a020', 0.35),
    selected: wax('#ffd23f', '#ffb000', 0.6),
  };
  const curtainMat = new THREE.MeshBasicMaterial({
    map: canvasTex(4, 64, (x) => {
      const g = x.createLinearGradient(0, 0, 0, 64);
      g.addColorStop(0, 'rgba(255,214,90,0)');
      g.addColorStop(1, 'rgba(255,214,90,0.85)');
      x.fillStyle = g; x.fillRect(0, 0, 4, 64);
    }),
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  });
  // CylinderGeometry with six sides puts a corner at +z: the same pointy-top hexagon as the cells
  const curtainGeo = new THREE.CylinderGeometry(CELL_R + 0.02, CELL_R + 0.02, 1.0, 6, 1, true);
  curtainGeo.translate(0, 0.5, 0);
  // a thin slab on the ground: clicks on open ground land on the cell under the cursor
  const pickGeo = new THREE.CylinderGeometry(CELL_R + 0.08, CELL_R + 0.08, 0.5, 6);
  pickGeo.translate(0, 0.05, 0);
  const pickMat = new THREE.MeshBasicMaterial({ visible: false });

  const slots = new Map();
  const pickables = [];
  for (const lot of LOTS) {
    const g = new THREE.Group();
    g.position.set(lot.x, 0, lot.z);
    const pad = new THREE.Mesh(hexPadGeometry(lot, PAD_R), mats.gravel);
    pad.receiveShadow = true;
    const rim = new THREE.Mesh(hexRimGeometry(lot, CELL_R), rims.sale);
    rim.castShadow = true;
    rim.receiveShadow = true;
    const curtain = new THREE.Mesh(curtainGeo, curtainMat);
    curtain.position.y = groundHeight(lot.x, lot.z);
    const deed = deedPostFor(lot);
    const plus = plusFor(lot);
    const pick = new THREE.Mesh(pickGeo, pickMat);
    pick.position.y = groundHeight(lot.x, lot.z);
    pick.userData.lotId = lot.id;
    pickables.push(pick);
    g.add(pad, rim, curtain, deed, plus, pick);
    scene.add(g);
    slots.set(lot.id, { lot, pad, rim, curtain, deed, plus, key: '' });
  }

  function sync(state) {
    const winter = state.time?.season === 'winter';
    for (const lot of state.lots) {
      const s = slots.get(lot.id);
      if (!s) continue;
      const b = lot.b;
      const sel = state.selected === lot.id, hov = state.hover === lot.id;
      const key = `${lot.owned ? 1 : 0}|${b ? b.type : ''}|${sel ? 1 : 0}|${hov ? 1 : 0}|${winter}`;
      if (key === s.key) continue;
      s.key = key;
      const empty = lot.owned && !b;
      s.deed.visible = !lot.owned;
      s.plus.visible = empty;
      s.pad.visible = lot.owned;
      if (lot.zone === 'street') s.pad.material = b ? mats.paved : mats.gravel;
      else s.pad.material = !b ? mats.tilled : (b.type === 'skep' || b.type === 'boxhive' || b.type === 'tallhive') ? mats.lawn : mats.tilled;
      if (winter && (lot.zone === 'meadow' || !b)) s.pad.material = mats.snow;
      s.rim.material = sel ? rims.selected : hov ? rims.hover : lot.owned ? rims.owned : rims.sale;
      s.curtain.visible = sel;
    }
  }

  function animate(t) {
    const p = 0.5 + 0.5 * Math.sin(t * 4.2);
    rims.selected.emissiveIntensity = 0.45 + 0.45 * p;
    curtainMat.opacity = 0.5 + 0.35 * p;
  }

  return { sync, animate, pickables };
}
