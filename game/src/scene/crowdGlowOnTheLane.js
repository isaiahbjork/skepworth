// A faint warm glow on the cobbles wherever the crowd is thickest, so the flow of visitors along
// the high street reads as a stream of light even when each walker is only a few pixels tall.
// Visitor positions are splatted into a small density grid a few times a second and eased in.

import * as THREE from '../../vendor/three.module.min.js';
import { LANE_Z } from '../sim/hillAndHighStreetLayout.js';

const X0 = -17.5, X1 = 17.5, W = 96;
const Z_HALF = 1.9, H = 12;
const EVERY = 0.15;

export function createCrowdGlowOnTheLane(scene) {
  const data = new Uint8Array(W * H * 4);
  const target = new Float32Array(W * H);
  const shown = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) { data[i * 4] = 255; data[i * 4 + 1] = 196; data[i * 4 + 2] = 92; }
  const tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  const geo = new THREE.PlaneGeometry(X1 - X0, Z_HALF * 2);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.5 });
  const glow = new THREE.Mesh(geo, mat);
  glow.position.set((X0 + X1) / 2, 0.035, LANE_Z);
  glow.renderOrder = 1;
  scene.add(glow);
  let clock = 0;

  function splat(x, z, w) {
    const fx = ((x - X0) / (X1 - X0)) * W, fz = ((LANE_Z + Z_HALF - z) / (Z_HALF * 2)) * H; // texture rows run south to north
    const cx = Math.floor(fx), cz = Math.floor(fz);
    for (let dz = -2; dz <= 2; dz++) {
      for (let dx = -3; dx <= 3; dx++) {
        const gx = cx + dx, gz = cz + dz;
        if (gx < 0 || gx >= W || gz < 0 || gz >= H) continue;
        const d2 = (gx + 0.5 - fx) ** 2 / 4 + (gz + 0.5 - fz) ** 2 / 1.5;
        target[gz * W + gx] += w * Math.exp(-d2);
      }
    }
  }

  function update(state, dt, dusk) {
    clock += dt;
    if (clock >= EVERY) {
      clock = 0;
      target.fill(0);
      for (const v of state.visitors || []) {
        if (Math.abs(v.z - LANE_Z) > Z_HALF + 0.5) continue;
        splat(v.x, v.z, v.state === 'walk' || v.state === 'leave' ? 0.22 : 0.32);
      }
    }
    const k = 1 - Math.exp(-dt * 3);
    let any = false;
    for (let i = 0; i < W * H; i++) {
      shown[i] += (Math.min(1, target[i]) - shown[i]) * k;
      // fade the glow out toward the lane's edges so it never draws a hard rectangle
      const row = Math.floor(i / W), edge = 1 - Math.abs((row + 0.5) / H * 2 - 1);
      const a = Math.round(shown[i] * 255 * Math.min(1, edge * 1.8));
      if (data[i * 4 + 3] !== a) { data[i * 4 + 3] = a; any = true; }
    }
    if (any) tex.needsUpdate = true;
    mat.opacity = 0.42 + dusk * 0.35;
  }

  return { update };
}
