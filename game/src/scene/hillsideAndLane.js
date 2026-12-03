// The land itself: the meadow hill rising north of the high street, rolling patchwork hills beyond
// the village walls, the cobbled lane from the coach gate east along z = 3.6, and the worn footpaths
// that join the street to the hives.

import * as THREE from '../../vendor/three.module.min.js';
import { groundHeight, LANE_Z } from '../sim/layout.js';

const SIZE = 150;
const SEGS = 150;
const CORE = { x0: -16.2, x1: 15.8, z0: -14.2, z1: 9.6 };

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// height of any ground point: the village's own hill inside the walls, rolling country outside
export function terrainHeight(x, z) {
  const core = groundHeight(clamp(x, CORE.x0, CORE.x1), clamp(z, CORE.z0, CORE.z1));
  const dx = Math.max(0, CORE.x0 - x, x - CORE.x1);
  const dn = Math.max(0, CORE.z0 - z);
  const ds = Math.max(0, z - CORE.z1);
  const d = Math.hypot(dx, dn, ds);
  if (d <= 0) return core;
  const rolling = 0.9 * Math.sin(x * 0.19 + 1.3) * Math.sin(z * 0.16 + 0.4) + 0.55 * Math.sin(x * 0.083 - z * 0.121 + 2.0);
  const rise = dn * 0.3 + dx * 0.16 + ds * 0.02;
  // the road out of the gate stays level
  const road = smooth(1.7, 4.2, Math.abs(z - LANE_Z));
  return core + smooth(0, 7, d) * (rolling * (0.6 + d * 0.05) + rise) * road;
}

// field colour on the open country: a patchwork of hedged fields, picked per season
export function fieldPatch(x, z) {
  // fields on a square grid so their edges run straight along the terrain mesh
  const cu = Math.floor((x + 3) / 8), cv = Math.floor((z + 1) / 6);
  const h = Math.abs(Math.sin(cu * 12.9898 + cv * 78.233) * 43758.5453) % 1;
  const ex = Math.abs(((x + 3) / 8) - Math.round((x + 3) / 8)) * 8;
  const ez = Math.abs(((z + 1) / 6) - Math.round((z + 1) / 6)) * 6;
  return { pick: h, hedge: Math.min(ex, ez) < 0.5 };
}

export function insideVillage(x, z) {
  return x > CORE.x0 && x < CORE.x1 && z > CORE.z0 && z < CORE.z1;
}

function buildTerrain() {
  const g = new THREE.PlaneGeometry(SIZE, SIZE, SEGS, SEGS);
  g.rotateX(-Math.PI / 2);
  g.translate(0, 0, -12);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, terrainHeight(pos.getX(i), pos.getZ(i)));
  g.computeVertexNormals();
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(pos.count * 3).fill(1), 3));
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const mesh = new THREE.Mesh(g, mat);
  mesh.receiveShadow = true;
  mesh.name = 'terrain';
  return mesh;
}

// a canvas of rounded cobbles for the lane, warm and pale so walkers read against it
function cobbleTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#b9a88c';
  x.fillRect(0, 0, 256, 128);
  let seed = 7;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let row = 0; row < 8; row++) {
    const off = row % 2 ? 8 : 0;
    for (let col = -1; col < 17; col++) {
      const cx = col * 16 + off + (r() - 0.5) * 3, cy = row * 16 + 8 + (r() - 0.5) * 2;
      const l = 0.85 + r() * 0.25;
      const base = [232 * l, 216 * l, 186 * l].map((v) => Math.min(255, Math.round(v)));
      x.fillStyle = `rgb(${base[0]},${base[1]},${base[2]})`;
      x.beginPath();
      x.ellipse(cx, cy, 6.6 + r(), 6.0 + r() * 0.6, r(), 0, Math.PI * 2);
      x.fill();
      x.fillStyle = 'rgba(255,255,255,0.22)';
      x.beginPath();
      x.ellipse(cx - 1.5, cy - 2, 3, 2, 0, 0, Math.PI * 2);
      x.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

// a flat ribbon laid over the ground between two points (paths, kerbs)
export function groundStrip(points, width, color, lift = 0.02, steps = 2) {
  const verts = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, az] = points[i], [bx, bz] = points[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    const n = Math.max(1, Math.ceil(len / steps));
    const nx = -(bz - az) / len * width / 2, nz = (bx - ax) / len * width / 2;
    for (let k = 0; k < n; k++) {
      const t0 = k / n, t1 = (k + 1) / n;
      const x0 = ax + (bx - ax) * t0, z0 = az + (bz - az) * t0;
      const x1 = ax + (bx - ax) * t1, z1 = az + (bz - az) * t1;
      const p = [[x0 - nx, z0 - nz], [x0 + nx, z0 + nz], [x1 + nx, z1 + nz], [x1 - nx, z1 - nz]]
        .map(([x, z]) => [x, terrainHeight(x, z) + lift, z]);
      verts.push(...p[0], ...p[1], ...p[2], ...p[0], ...p[2], ...p[3]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  g.computeVertexNormals();
  // ribbons are wound either way round: show both sides
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide }));
  m.receiveShadow = true;
  return m;
}

export function createHillsideAndLane(scene) {
  const terrain = buildTerrain();
  scene.add(terrain);

  // the cobbled high street, running out through the gate to the west
  const laneW = 2.7;
  const laneG = new THREE.PlaneGeometry(60, laneW, 1, 1);
  laneG.rotateX(-Math.PI / 2);
  const tex = cobbleTexture();
  tex.repeat.set(60 / 2.2, laneW / 1.1);
  const lane = new THREE.Mesh(laneG, new THREE.MeshLambertMaterial({ map: tex }));
  lane.position.set(-12, 0.02, LANE_Z);
  lane.receiveShadow = true;
  scene.add(lane);

  // pale kerbstones on both sides of the lane
  const kerbG = new THREE.BoxGeometry(60, 0.08, 0.16);
  const kerbM = new THREE.MeshLambertMaterial({ color: '#efe4cc' });
  for (const side of [-1, 1]) {
    const k = new THREE.Mesh(kerbG, kerbM);
    k.position.set(-12, 0.04, LANE_Z + side * (laneW / 2 + 0.06));
    k.receiveShadow = true;
    scene.add(k);
  }

  // worn footpaths: a back track behind the street row, and a path up the middle of the hill
  const dirt = '#d7b98a';
  scene.add(groundStrip([[-15.4, -1.55], [15.2, -1.55]], 0.75, dirt, 0.025));
  scene.add(groundStrip([[-1.7, -1.55], [-1.7, -5.6], [-1.75, -9.6], [-1.7, -13.4]], 0.62, dirt, 0.03, 1));
  scene.add(groundStrip([[-15.4, -5.6], [15.2, -5.6]], 0.5, '#d9c08f', 0.03, 1));
  scene.add(groundStrip([[-15.4, -9.6], [15.2, -9.6]], 0.5, '#d9c08f', 0.03, 1));
  // little lanes from the street to the back track
  for (const x of [-9.3, 5.9]) scene.add(groundStrip([[x, 2.25], [x, -1.55]], 0.55, dirt, 0.025, 1));
  // the road beyond the gate meets the open country
  scene.add(groundStrip([[-60, LANE_Z], [-41.5, LANE_Z]], laneW, '#c8b28c', 0.02, 2));

  return { terrain, lane };
}
