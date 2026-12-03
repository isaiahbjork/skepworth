// The toy-maker's bench: every building is assembled from simple painted parts (boxes, cylinders,
// cones, domes, prisms) and then baked into a few vertex-coloured meshes, so a whole lot costs one
// or two draw calls. Windows and lamps bake into their own meshes so dusk can light them.

import * as THREE from '../../vendor/three.module.min.js';

// shared materials: one painted body, one for glass that glows at dusk, one for lamp flames
export const MATS = {
  paint: new THREE.MeshLambertMaterial({ vertexColors: true }),
  window: new THREE.MeshLambertMaterial({ vertexColors: true, emissive: new THREE.Color('#ffc46b'), emissiveIntensity: 0 }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
  lamp: new THREE.MeshLambertMaterial({ vertexColors: true, emissive: new THREE.Color('#ffb648'), emissiveIntensity: 0.3 }),
};

// dusk 0 (bright afternoon) .. 1 (deep golden evening): windows and lamps light up
export function setDuskGlow(dusk) {
  MATS.window.emissiveIntensity = 0.12 + dusk * 1.15;
  MATS.lamp.emissiveIntensity = 0.35 + dusk * 1.6;
}

const tmpColor = new THREE.Color();
const tmpEuler = new THREE.Euler();
const tmpQuat = new THREE.Quaternion();
const tmpScale = new THREE.Vector3();
const tmpPos = new THREE.Vector3();

// a small deterministic random so a lot always gets the same little variations
export function seeded(seed) {
  let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

export function hashOf(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

// a triangular prism lying along x: the classic gable roof (w along the ridge, d across, h tall)
export function prismGeometry(w, h, d) {
  const x = w / 2, z = d / 2;
  const v = [
    -x, 0, z, x, 0, z, x, h, 0, -x, 0, z, x, h, 0, -x, h, 0, // front slope
    x, 0, -z, -x, 0, -z, -x, h, 0, x, 0, -z, -x, h, 0, x, h, 0, // back slope
    -x, 0, -z, -x, 0, z, -x, h, 0, // west gable
    x, 0, z, x, 0, -z, x, h, 0, // east gable
    -x, 0, -z, x, 0, -z, x, 0, z, -x, 0, -z, x, 0, z, -x, 0, z, // underside
  ];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
}

// A Kit collects parts in a building's local space (front faces +z, ground at y = 0)
export class Kit {
  constructor({ seed = 1, winter = false, dead = false } = {}) {
    this.parts = [];
    this.keepers = [];
    this.rand = seeded(seed);
    this.winter = winter;
    this.dead = dead;
  }

  // slight colour wobble so repeated parts don't look stamped
  tint(hex, amount = 0.05) {
    tmpColor.set(hex);
    if (this.dead) {
      const g = tmpColor.r * 0.3 + tmpColor.g * 0.59 + tmpColor.b * 0.11;
      tmpColor.lerp(new THREE.Color(g * 0.9, g * 0.9, g * 0.95), 0.75);
    }
    if (amount > 0) {
      const k = 1 + (this.rand() - 0.5) * 2 * amount;
      tmpColor.multiplyScalar(k);
    }
    return tmpColor.clone();
  }

  add(geo, color, x, y, z, o = {}) {
    tmpEuler.set(o.rx || 0, o.ry || 0, o.rz || 0);
    tmpQuat.setFromEuler(tmpEuler);
    tmpScale.set(o.sx || 1, o.sy || 1, o.sz || 1);
    tmpPos.set(x, y, z);
    const m = new THREE.Matrix4().compose(tmpPos, tmpQuat, tmpScale);
    const c = color instanceof THREE.Color ? color : this.tint(color, o.vary ?? 0.04);
    this.parts.push({ geo, m, c, mat: o.mat || 'paint' });
    return this;
  }

  // box sitting on y (its base), centred on x/z
  box(color, w, h, d, x, y, z, o = {}) {
    const g = new THREE.BoxGeometry(w, h, d);
    g.translate(0, h / 2, 0);
    return this.add(g, color, x, y, z, o);
  }

  // cylinder / cone frustum standing on y
  cyl(color, rt, rb, h, x, y, z, o = {}) {
    const g = new THREE.CylinderGeometry(rt, rb, h, o.seg || 12, 1, false, o.t0 || 0, o.tl || Math.PI * 2);
    g.translate(0, h / 2, 0);
    return this.add(g, color, x, y, z, o);
  }

  cone(color, r, h, x, y, z, o = {}) {
    const g = new THREE.ConeGeometry(r, h, o.seg || 12);
    g.translate(0, h / 2, 0);
    return this.add(g, color, x, y, z, o);
  }

  // sphere centred at y (use sx/sy/sz to squash)
  ball(color, r, x, y, z, o = {}) {
    const g = new THREE.SphereGeometry(r, o.seg || 12, o.rings || 8);
    return this.add(g, color, x, y, z, o);
  }

  // half sphere sitting on y
  dome(color, r, x, y, z, o = {}) {
    const g = new THREE.SphereGeometry(r, o.seg || 16, o.rings || 8, 0, Math.PI * 2, 0, Math.PI / 2);
    return this.add(g, color, x, y, z, o);
  }

  torus(color, r, tube, x, y, z, o = {}) {
    const g = new THREE.TorusGeometry(r, tube, o.tseg || 6, o.seg || 18, o.arc || Math.PI * 2);
    return this.add(g, color, x, y, z, o);
  }

  // gable roof: ridge along x by default (ry to turn); adds a snow cap in winter
  gable(color, w, h, d, x, y, z, o = {}) {
    this.add(prismGeometry(w, h, d), color, x, y, z, o);
    if (this.winter && !o.noSnow) this.add(prismGeometry(w * 1.01, h * 0.5, d * 0.52), '#fbfdff', x, y + h * 0.52, z, { ...o, vary: 0 });
    return this;
  }

  // four-sided pyramid roof (w x d footprint)
  pyramid(color, w, h, d, x, y, z, o = {}) {
    const g = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1);
    g.rotateY(Math.PI / 4);
    g.scale(w, h, d);
    g.translate(0, h / 2, 0);
    this.add(g, color, x, y, z, o);
    if (this.winter && !o.noSnow) {
      const s = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1);
      s.rotateY(Math.PI / 4);
      s.scale(w * 0.56, h * 0.52, d * 0.56);
      s.translate(0, h * 0.26, 0);
      this.add(s, '#fbfdff', x, y + h * 0.49, z, { ...o, vary: 0 });
    }
    return this;
  }

  // a window pane that glows at dusk, set into a wall facing +z (or turned with ry)
  window(w, h, x, y, z, o = {}) {
    this.box('#fff6e0', w + 0.08, h + 0.08, 0.05, x, y - 0.04, z, { ...o, vary: 0 });
    return this.box('#46607a', w, h, 0.07, x, y, z, { ...o, mat: 'window', vary: 0.02 });
  }

  // an unmerged mesh for parts that move (drums, flags, wheels)
  keep(mesh) {
    mesh.castShadow = true;
    mesh.userData.keep = true;
    this.keepers.push(mesh);
    return mesh;
  }

  // bake every part into one mesh per material
  build(shadows = true) {
    const group = new THREE.Group();
    const byMat = {};
    for (const p of this.parts) (byMat[p.mat] ||= []).push(p);
    for (const key of Object.keys(byMat)) {
      const mesh = new THREE.Mesh(bake(byMat[key]), MATS[key]);
      mesh.castShadow = shadows && key !== 'glow';
      mesh.receiveShadow = true;
      group.add(mesh);
    }
    for (const k of this.keepers) group.add(k);
    this.parts = [];
    return group;
  }
}

function bake(parts) {
  let count = 0;
  const flat = parts.map((p) => {
    const g = p.geo.index ? p.geo.toNonIndexed() : p.geo;
    g.applyMatrix4(p.m);
    count += g.attributes.position.count;
    return g;
  });
  const pos = new Float32Array(count * 3);
  const nor = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  let o = 0;
  flat.forEach((g, i) => {
    const n = g.attributes.position.count;
    pos.set(g.attributes.position.array, o * 3);
    nor.set(g.attributes.normal.array, o * 3);
    const c = parts[i].c;
    for (let k = 0; k < n; k++) {
      col[(o + k) * 3] = c.r;
      col[(o + k) * 3 + 1] = c.g;
      col[(o + k) * 3 + 2] = c.b;
    }
    o += n;
    g.dispose();
    if (parts[i].geo !== g) parts[i].geo.dispose();
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeBoundingSphere();
  return geo;
}

// free a lot's meshes when it is rebuilt
export function disposeGroup(group) {
  group.traverse((o) => {
    if (o.isMesh || o.isInstancedMesh) o.geometry.dispose();
  });
}

// the storybook palette every builder paints from
export const PAL = {
  honey: '#f2b632', honeyDeep: '#de9420', cream: '#fff3d6', paper: '#f6e7c4', white: '#fffaf0',
  meadow: '#86c552', leaf: '#5fae45', leafDeep: '#3f8f3a', sky: '#8fd3f4',
  terracotta: '#d9693e', roofRed: '#c8553a', brick: '#cf6f45', stone: '#e2d6bd', stoneDark: '#b9ab90',
  timber: '#a8683a', wood: '#8a5631', woodDark: '#6b4226', straw: '#e4b14c', strawDeep: '#c98f2c',
  slate: '#7d8aa0', copper: '#d2804a', verdigris: '#6fbfa6', steel: '#c3ced3', soil: '#9a6a45',
  mint: '#9ed9c5', pink: '#f4b6c2', powder: '#a8d8f0', butter: '#f7e08b', lilac: '#c9b6e8', red: '#d6453a',
};
