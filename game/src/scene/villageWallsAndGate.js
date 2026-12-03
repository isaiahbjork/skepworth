// What frames the village: a dry-stone wall round the meadow hill, a hedgerow along the south,
// the arched coach gate where the lane comes in from the west, and the street lamps whose lanterns
// glow (with a soft halo) as the light goes golden.

import * as THREE from '../../vendor/three.module.min.js';
import { LANE_Z } from '../sim/hillAndHighStreetLayout.js';
import { Kit } from './toyKit.js';
import { terrainHeight } from './hillsideAndLane.js';
import { bunting } from './shopBuildings.js';
import { hexPadGeometry, hexRimGeometry, hexPaverTexture } from './honeycombGeometry.js';

const STONES = ['#d9cfbb', '#cbbfa6', '#e6dcc7', '#bfb299', '#d3c6ab'];

// a dry-stone wall along a polyline: two courses of rough stones and a row of cap stones
function wall(kit, pts) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    const ry = -Math.atan2(bz - az, bx - ax);
    const n = Math.ceil(len / 0.42);
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n;
      const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      const y = terrainHeight(x, z) - 0.05;
      const w = len / n;
      kit.box(STONES[(k * 3 + i) % 5], w * 0.98, 0.24, 0.42, x, y, z, { ry, vary: 0.06 });
      kit.box(STONES[(k * 7 + 2) % 5], w * 0.9, 0.2, 0.36, x + (k % 2 ? 0.05 : -0.05), y + 0.24, z, { ry, vary: 0.06 });
      kit.box(STONES[(k + 1) % 5], w * 0.7, 0.11, 0.3, x, y + 0.44, z, { ry: ry + (k % 2 ? 0.3 : -0.3), vary: 0.08 });
    }
  }
}

// a soft radial halo for lamps at dusk
function haloTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,214,140,1)');
  g.addColorStop(0.35, 'rgba(255,190,100,0.45)');
  g.addColorStop(1, 'rgba(255,170,80,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function gateSign() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#f2b632'; x.fillRect(0, 0, 256, 64);
  x.strokeStyle = '#7a4a20'; x.lineWidth = 6; x.strokeRect(3, 3, 250, 58);
  x.fillStyle = '#5a3216';
  x.font = 'bold 38px Georgia, serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText('SKEPWORTH', 128, 35);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function createVillageWallsAndGate(scene) {
  const kit = new Kit({ seed: 99 });
  const W = -16.0, E = 15.6, N = -14.0;
  wall(kit, [[W, LANE_Z - 1.75], [W, N], [E, N], [E, LANE_Z - 1.75]]);
  wall(kit, [[W, LANE_Z + 1.75], [W, 9.4]]);
  wall(kit, [[E, LANE_Z + 1.75], [E, 9.4]]);

  // the coach gate: two stone piers, an arch over the lane, a honey-gold name board
  for (const z of [LANE_Z - 1.75, LANE_Z + 1.75]) {
    kit.box('#d8ccb2', 0.75, 2.3, 0.75, W, 0, z);
    kit.box('#efe5d0', 0.9, 0.16, 0.9, W, 2.3, z);
    kit.cone('#c8553a', 0.62, 0.55, W, 2.46, z, { seg: 4, ry: Math.PI / 4 });
    kit.ball('#f2b632', 0.11, W, 3.08, z, { vary: 0 });
  }
  kit.torus('#d8ccb2', 1.75, 0.2, W, 2.3, LANE_Z, { ry: Math.PI / 2, arc: Math.PI, seg: 20, tseg: 6 });
  kit.box('#6b4226', 0.06, 0.4, 0.06, W, 3.6, LANE_Z - 0.6);
  kit.box('#6b4226', 0.06, 0.4, 0.06, W, 3.6, LANE_Z + 0.6);
  // open gate leaves swung back against the wall
  for (const s of [-1, 1]) {
    for (let k = 0; k < 4; k++) kit.box('#a8703f', 0.07, 1.3, 0.12, W + 0.3 + k * 0.3, 0, LANE_Z + s * 1.4);
    kit.box('#8a5631', 1.2, 0.1, 0.08, W + 0.75, 0.35, LANE_Z + s * 1.4);
    kit.box('#8a5631', 1.2, 0.1, 0.08, W + 0.75, 1.05, LANE_Z + s * 1.4);
  }

  // street lamps along the lane, in the gaps between lots
  const lamps = [];
  const gaps = [-13.4, -9.3, -5.5, -1.7, 2.1, 5.9, 9.7, 13.6];
  gaps.forEach((x, i) => {
    const z = LANE_Z + (i % 2 ? 1.5 : -1.5);
    kit.cyl('#3e5a4c', 0.05, 0.07, 1.75, x, 0, z, { seg: 6 });
    kit.box('#3e5a4c', 0.3, 0.05, 0.05, x, 1.72, z);
    kit.box('#ffd37a', 0.2, 0.26, 0.2, x, 1.48, z, { mat: 'lamp', vary: 0 });
    kit.pyramid('#3e5a4c', 0.3, 0.16, 0.3, x, 1.74, z);
    lamps.push(new THREE.Vector3(x, 1.61, z));
  });
  // bunting zig-zags across the high street from lamp to lamp
  for (let i = 0; i < lamps.length - 1; i++) {
    const a = lamps[i], b = lamps[i + 1];
    bunting(kit, a.x + 0.12, a.z, b.x - 0.12, b.z, 1.74, 0.32, 16, 1.5);
  }
  // tubs of flowers at the foot of each lamp
  gaps.forEach((x, i) => {
    const z = LANE_Z + (i % 2 ? 1.5 : -1.5) + (i % 2 ? 0.0 : 0.0);
    kit.cyl('#a8703f', 0.2, 0.16, 0.24, x + 0.32, 0, z, { seg: 10 });
    kit.ball(['#f39ab4', '#f7d14a', '#e8433a', '#c9a6ef'][i % 4], 0.2, x + 0.32, 0.32, z, { sy: 0.75, seg: 8, rings: 6 });
  });

  // hedgerow along the south edge of the street, in a coat for each season
  const hedgeLooks = {
    green: { leaf: ['#5fae4a', '#55a443', '#68b552'], bloom: ['#f6b6c8', '#fff6f0', '#f6b6c8'] },
    autumn: { leaf: ['#a9a345', '#b59a3e', '#9aa043'], bloom: ['#d6453a', '#c9302c', '#e0602f'] },
    winter: { leaf: ['#4f8a5a', '#4a8455', '#57925f'], bloom: ['#fbfdff', '#fbfdff', '#fbfdff'] },
  };
  const hedgeSets = {};
  for (const [name, look] of Object.entries(hedgeLooks)) {
    const hedge = new Kit({ seed: 5 });
    for (let x = -15.5; x <= 15.2; x += 0.62) {
      const y = terrainHeight(x, 9.4);
      const k = Math.floor(((x * 3.1) % 3 + 3) % 3);
      hedge.ball(look.leaf[k], 0.5, x, y + 0.3, 9.5, { sx: 1.25, sy: 0.85, sz: 0.95, seg: 9, rings: 6, vary: 0.05 });
      if (name === 'winter') hedge.ball('#fbfdff', 0.46, x, y + 0.52, 9.5, { sx: 1.25, sy: 0.45, sz: 0.9, seg: 9, rings: 5, vary: 0 });
      else hedge.ball(look.bloom[k], 0.07, x + 0.2, y + 0.68, 9.3, { seg: 5, rings: 4, vary: 0 });
    }
    hedgeSets[name] = hedge.build(true);
    hedgeSets[name].visible = name === 'green';
    scene.add(hedgeSets[name]);
  }

  const walls = kit.build(true);
  scene.add(walls);

  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.42), new THREE.MeshLambertMaterial({ map: gateSign() }));
  sign.position.set(W + 0.04, 3.22, LANE_Z);
  sign.rotation.y = Math.PI / 2;
  scene.add(sign);
  const signBack = sign.clone();
  signBack.position.x = W - 0.04;
  signBack.rotation.y = -Math.PI / 2;
  scene.add(signBack);

  // the honey plaza inside the gate: a big hexagon of golden pavers in a low wax kerb, the first
  // cell of the comb every visitor steps onto
  const plazaAt = { x: -14.35, z: LANE_Z };
  const gold = hexPaverTexture(14, ['#f4d27a', '#efc45c', '#f7dc94', '#e9b84a'], '#b98a3a', '#fff0c0', 5);
  gold.texture.repeat.set(1.3, 1.3);
  const plaza = new THREE.Mesh(hexPadGeometry(plazaAt, 1.55, 0.04, 3), new THREE.MeshLambertMaterial({ map: gold.texture }));
  plaza.position.set(plazaAt.x, 0, plazaAt.z);
  plaza.receiveShadow = true;
  const kerb = new THREE.Mesh(hexRimGeometry(plazaAt, 1.68, 0.16, 0.07, 3),
    new THREE.MeshPhongMaterial({ color: '#f0ae2a', emissive: new THREE.Color('#c26a00'), emissiveIntensity: 0.18, shininess: 38, side: THREE.DoubleSide }));
  kerb.position.copy(plaza.position);
  kerb.receiveShadow = true;
  scene.add(plaza, kerb);

  const haloMat = new THREE.SpriteMaterial({ map: haloTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
  const halos = lamps.map((p) => {
    const s = new THREE.Sprite(haloMat);
    s.position.copy(p);
    s.scale.set(1.6, 1.6, 1);
    scene.add(s);
    return s;
  });

  function update(dusk) {
    haloMat.opacity = Math.max(0, dusk - 0.15) * 1.1;
    for (const h of halos) h.visible = haloMat.opacity > 0.01;
  }

  function setSeason(season) {
    const pick = season === 'winter' ? 'winter' : season === 'autumn' ? 'autumn' : 'green';
    for (const [name, g] of Object.entries(hedgeSets)) g.visible = name === pick;
  }

  return { update, setSeason };
}
