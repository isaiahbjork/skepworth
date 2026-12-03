// The seasons repaint the land: fresh spring green with blossom trees, golden summer fields,
// amber autumn woods and stubble, and a winter of snow with bare trees and white-capped pines.
// Changes cross-fade over a second so a new month feels like a turning page, not a cut.

import * as THREE from '../../vendor/three.module.min.js';
import { fieldPatch, insideVillage } from './hillsideAndLane.js';

const PALETTES = {
  spring: {
    village: '#93d35f', meadow: '#8fd05a',
    fields: ['#9fd66a', '#b6e07a', '#8ccf5a', '#f2df5a', '#c8e68a', '#a8db70'], hedge: '#5fa846',
    trees: ['#8fd16a', '#7cc458', '#a3d873', '#f6c6d8', '#fbe0ea', '#8fd16a'], pines: ['#3f8f50', '#4b9a5a'],
  },
  summer: {
    village: '#9ccd57', meadow: '#94c853',
    fields: ['#a7cf5c', '#ecd06a', '#9cc958', '#c7d76a', '#e3c25a', '#b4d466'], hedge: '#4f9a3f',
    trees: ['#5fae45', '#6bb84c', '#4f9e3e', '#78be52', '#5aa848'], pines: ['#357f48', '#3f8a50'],
  },
  autumn: {
    village: '#b7bf5e', meadow: '#b0ba58',
    fields: ['#d4ad55', '#c2b75e', '#b98a4c', '#a9bc5f', '#e0b45a', '#c99a4a'], hedge: '#9a8a3c',
    trees: ['#e08a3a', '#e8b23a', '#d0602f', '#c9a43a', '#9fb04a', '#f0c24a'], pines: ['#3f7f4a', '#4a8a52'],
  },
  winter: {
    village: '#f1f5f9', meadow: '#eef3f8',
    fields: ['#f4f7fb', '#e9eff6', '#eef3f8', '#f7f9fc'], hedge: '#b5aa96',
    trees: ['#ffffff'], pines: ['#4f8a63', '#5a9468'],
  },
};

const col = new THREE.Color();
const tint = new THREE.Color();

export function createSeasonPainter({ terrain, trees, hedges }) {
  const pos = terrain.geometry.attributes.position;
  const colors = terrain.geometry.attributes.color;
  const target = new Float32Array(colors.array.length);
  let season = '';
  let fade = 1;

  // a tiny value noise so the grass is never one flat green
  const noise = (x, z) => Math.sin(x * 0.9 + Math.sin(z * 0.7) * 1.3) * Math.sin(z * 1.1 + x * 0.3) * 0.5
    + Math.sin(x * 0.23 - z * 0.31) * 0.5;

  function paintTargets(p) {
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const n = noise(x, z);
      if (insideVillage(x, z)) {
        col.set(z < -1.2 ? p.meadow : p.village);
        col.multiplyScalar(1 + n * 0.05);
      } else {
        const f = fieldPatch(x, z);
        if (f.hedge) col.set(p.hedge);
        else col.set(p.fields[Math.floor(f.pick * p.fields.length)]);
        // the further fields fade a touch toward the haze, so the village stays the focus
        const far = Math.min(1, Math.max(0, (Math.hypot(x, (z + 3) * 1.2) - 26) / 50));
        col.multiplyScalar(1 + n * 0.04);
        tint.set('#eef4e6');
        col.lerp(tint, far * 0.35);
      }
      target[i * 3] = col.r; target[i * 3 + 1] = col.g; target[i * 3 + 2] = col.b;
    }
  }

  function set(name, instant = false) {
    if (name === season || !PALETTES[name]) return;
    const first = !season;
    season = name;
    const p = PALETTES[name];
    paintTargets(p);
    trees.paint(p.trees, p.pines, name === 'winter');
    if (hedges) {
      hedges.traverse((o) => {
        if (o.isMesh) {
          o.material = o.material.clone();
          o.material.color.set(name === 'winter' ? '#e3e8ec' : name === 'autumn' ? '#e3d79a' : '#ffffff');
        }
      });
    }
    fade = instant || first ? 1 : 0;
    if (fade >= 1) {
      colors.array.set(target);
      colors.needsUpdate = true;
    }
  }

  function update(dt) {
    if (fade >= 1) return;
    fade = Math.min(1, fade + dt * 1.2);
    const a = colors.array;
    const k = fade >= 1 ? 1 : Math.min(1, dt * 4);
    for (let i = 0; i < a.length; i++) a[i] += (target[i] - a[i]) * (fade >= 1 ? 1 : k);
    colors.needsUpdate = true;
  }

  return { set, update, get season() { return season; } };
}
