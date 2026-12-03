// The signature sight of Skepworth: bees. For every hive-to-flower link the sim reports, a stream
// of glowing gold bees loops out along a high arc and home along a lower one, over a faint dotted
// flight line that shows which hive works which field. More weight, more bees; rain, snow and
// dusk ground them. Round each live hive a few more bees dance at the door.

import * as THREE from '../../vendor/three.module.min.js';
import { lotById } from '../data/lots.js';
import { groundHeight } from '../sim/layout.js';

const MAX_BEES = 700;
const MAX_DOTS = 640;
const DOTS_PER_LINK = 18;

const dummy = new THREE.Object3D();

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,230,140,0.9)');
  g.addColorStop(0.4, 'rgba(255,200,60,0.35)');
  g.addColorStop(1, 'rgba(255,190,40,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}
const P0 = new THREE.Vector3(), P1 = new THREE.Vector3(), C = new THREE.Vector3(), Q = new THREE.Vector3();

// point on a quadratic arc a -> b bowed through control c
function arc(a, c, b, s, out) {
  const u = 1 - s;
  return out.set(u * u * a.x + 2 * u * s * c.x + s * s * b.x, u * u * a.y + 2 * u * s * c.y + s * s * b.y, u * u * a.z + 2 * u * s * c.z + s * s * b.z);
}

export function createBeesFlyToBloom(scene) {
  const beeMat = new THREE.MeshBasicMaterial({ color: '#ffd02e' });
  const beeGeo = new THREE.SphereGeometry(1, 6, 5);
  const bees = new THREE.InstancedMesh(beeGeo, beeMat, MAX_BEES);
  bees.count = 0;
  bees.frustumCulled = false;
  const dotMat = new THREE.MeshBasicMaterial({ color: '#ffbf1f', transparent: true, opacity: 0.95, depthWrite: false });
  const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 5, 4), dotMat, MAX_DOTS);
  dots.count = 0;
  dots.frustumCulled = false;
  dots.renderOrder = 2;
  // a soft additive glow riding on every bee, so streams read as threads of light
  const glowPos = new Float32Array(MAX_BEES * 3);
  const glowGeo = new THREE.BufferGeometry();
  glowGeo.setAttribute('position', new THREE.BufferAttribute(glowPos, 3));
  const glowMat = new THREE.PointsMaterial({
    color: '#ffc21a', size: 9 * Math.min(window.devicePixelRatio || 1, 2), sizeAttenuation: false, map: glowTexture(),
    transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const glow = new THREE.Points(glowGeo, glowMat);
  glow.frustumCulled = false;
  // and a fainter glow along each dotted flight line
  const lineGlowPos = new Float32Array(MAX_DOTS * 3);
  const lineGlowGeo = new THREE.BufferGeometry();
  lineGlowGeo.setAttribute('position', new THREE.BufferAttribute(lineGlowPos, 3));
  const lineGlow = new THREE.Points(lineGlowGeo, new THREE.PointsMaterial({
    color: '#ffb000', size: 7 * Math.min(window.devicePixelRatio || 1, 2), sizeAttenuation: false, map: glowMat.map,
    transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  lineGlow.frustumCulled = false;
  scene.add(bees, dots, glow, lineGlow);

  // per-link flight geometry, cached by hive/forage pair
  const paths = new Map();
  function pathFor(link) {
    const key = link.hive + '>' + link.forage;
    let p = paths.get(key);
    if (p) return p;
    const h = lotById(link.hive), f = lotById(link.forage);
    if (!h || !f) return null;
    const a = new THREE.Vector3(h.x, groundHeight(h.x, h.z) + 0.75, h.z + 0.35);
    const b = new THREE.Vector3(f.x, groundHeight(f.x, f.z) + 0.45, f.z);
    const d = a.distanceTo(b);
    const side = new THREE.Vector3(-(b.z - a.z), 0, b.x - a.x).normalize();
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const out = mid.clone().addScaledVector(side, 0.45).add(new THREE.Vector3(0, 1.4 + d * 0.16, 0));
    const back = mid.clone().addScaledVector(side, -0.45).add(new THREE.Vector3(0, 0.7 + d * 0.08, 0));
    p = { a, b, out, back, d, seed: paths.size * 0.37 };
    paths.set(key, p);
    return p;
  }

  function update(state, extra, t) {
    const w = state.weather || {};
    const light = state.time?.light ?? 1;
    const flying = Math.max(0, Math.min(1.3, w.fly ?? 1)) * (light < 0.5 ? 0 : Math.min(1, (light - 0.5) * 4)) * (1 - Math.min(1, (w.rain || 0) * 2 + (w.snow || 0) * 2));
    let n = 0, dn = 0;
    // seen from far out, dots and bees are drawn bigger so the streams survive a small screenshot
    const zoomK = Math.max(0, Math.min(1, ((extra.viewHalf ?? 14) - 4) / 9));
    const dotGrow = 1 + 0.85 * zoomK, beeGrow = 1 + 0.5 * zoomK;
    const links = state.links || [];
    // a crowded hill shares the bees out, so streams stay threads and never a haze
    const perLink = Math.max(3, Math.min(11, 120 / Math.max(1, links.length)));
    for (let li = 0; li < links.length; li++) {
      const link = links[li];
      const p = pathFor(link);
      if (!p) continue;
      // the dotted flight line, with a shimmer travelling from hive to field
      if (flying > 0.05 && link.w > 0.05) {
        for (let k = 0; k < DOTS_PER_LINK && dn < MAX_DOTS; k++) {
          const s = (k + 0.5) / DOTS_PER_LINK;
          arc(p.a, p.out, p.b, s, Q);
          const wave = 0.5 + 0.5 * Math.sin(s * 9 - t * 3 + p.seed);
          dummy.position.copy(Q);
          dummy.scale.setScalar((0.045 + wave * 0.03) * dotGrow);
          lineGlowPos[dn * 3] = Q.x; lineGlowPos[dn * 3 + 1] = Q.y; lineGlowPos[dn * 3 + 2] = Q.z;
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          dots.setMatrixAt(dn++, dummy.matrix);
        }
      }
      const count = Math.round(Math.min(1, link.w) * flying * perLink);
      const speed = 0.16 / Math.max(1, p.d / 5);
      for (let k = 0; k < count && n < MAX_BEES; k++) {
        const u = (t * speed + k / count + p.seed) % 1;
        if (u < 0.5) arc(p.a, p.out, p.b, u * 2, Q);
        else arc(p.b, p.back, p.a, (u - 0.5) * 2, Q);
        const j = k * 2.3 + li;
        Q.x += Math.sin(t * 11 + j) * 0.07;
        Q.y += Math.sin(t * 17 + j * 1.7) * 0.06;
        Q.z += Math.cos(t * 13 + j) * 0.07;
        // bees shrink into the hive mouth and into the flowers
        const edge = Math.min(1, Math.min(u % 0.5, 0.5 - (u % 0.5)) * 14);
        dummy.position.copy(Q);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set((0.075 * edge + 0.02) * beeGrow, (0.06 * edge + 0.02) * beeGrow, (0.075 * edge + 0.02) * beeGrow);
        dummy.updateMatrix();
        glowPos[n * 3] = Q.x; glowPos[n * 3 + 1] = Q.y; glowPos[n * 3 + 2] = Q.z;
        bees.setMatrixAt(n++, dummy.matrix);
      }
    }
    // only the streaming bees carry a glow; the door dancers stay small
    const streamed = n;
    // bees dancing at each hive's door
    const hives = extra.hives || [];
    for (const h of hives) {
      const busy = Math.round((1 + h.bees * 3.5) * Math.max(0.2, flying));
      for (let e = 0; e < h.entrances.length; e++) {
        const base = h.entrances[e];
        for (let k = 0; k < busy && n < MAX_BEES; k++) {
          const a = t * (2.2 + (k % 3) * 0.7) + k * 2.1 + e;
          dummy.position.set(base.x + Math.cos(a) * (0.22 + (k % 2) * 0.12), base.y + 0.15 + Math.sin(a * 1.7) * 0.12 + (k % 3) * 0.08, base.z + 0.15 + Math.sin(a) * 0.18);
          dummy.scale.setScalar(0.055);
          dummy.updateMatrix();
          bees.setMatrixAt(n++, dummy.matrix);
        }
      }
    }
    bees.count = n;
    dots.count = dn;
    glowGeo.setDrawRange(0, streamed);
    lineGlowGeo.setDrawRange(0, dn);
    lineGlowGeo.attributes.position.needsUpdate = true;
    glowGeo.attributes.position.needsUpdate = true;
    bees.instanceMatrix.needsUpdate = true;
    dots.instanceMatrix.needsUpdate = true;
    dotMat.opacity = 0.6 + 0.35 * Math.min(1, flying);
    glowMat.opacity = 0.5 * Math.min(1, 0.4 + flying);
  }

  return { update };
}
