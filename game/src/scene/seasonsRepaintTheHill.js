// The seasons repaint the land. The whole countryside is one painted canvas laid over the terrain:
// mottled village grass, a patchwork of hedged fields with crop rows, a winding stream. Spring is
// fresh green with blossom trees, summer gold, autumn amber stubble and woods, winter snow with bare
// trees and white-capped pines. Repainting happens once per season change.

import * as THREE from '../../vendor/three.module.min.js';
import { LANE_Z } from '../sim/hillAndHighStreetLayout.js';
import { seeded } from './toyKit.js';

const PALETTES = {
  spring: {
    grass: '#97d462', dark: '#86c654', light: '#aee07a',
    fields: ['#9fd66a', '#b8e27c', '#8ccf5a', '#f4e05e', '#c8e68a', '#a8db70', '#93cf63'], rows: 0.1, hedge: '#4f9a3f',
    trees: ['#8fd16a', '#7cc458', '#a3d873', '#f6c6d8', '#fbe0ea', '#8fd16a'], pines: ['#3f8f50', '#4b9a5a'], water: '#79c8ea',
  },
  summer: {
    grass: '#9bd05a', dark: '#89c24f', light: '#b2dc74',
    fields: ['#a7cf5c', '#f0d36c', '#9cc958', '#cddb6c', '#e8c55c', '#b4d466', '#f2dc84'], rows: 0.12, hedge: '#4a9440',
    trees: ['#5fae45', '#6bb84c', '#4f9e3e', '#78be52', '#5aa848'], pines: ['#357f48', '#3f8a50'], water: '#6cc2ea',
  },
  autumn: {
    grass: '#b5c162', dark: '#a3b257', light: '#c8cf74',
    fields: ['#d8b25a', '#c2b75e', '#b9874a', '#a9bc5f', '#e4b85c', '#c99a4a', '#9a6e44'], rows: 0.16, hedge: '#8f8a3a',
    trees: ['#e08a3a', '#e8b23a', '#d0602f', '#c9a43a', '#9fb04a', '#f0c24a'], pines: ['#3f7f4a', '#4a8a52'], water: '#7cbfd8',
  },
  winter: {
    grass: '#f2f6fa', dark: '#e3eaf2', light: '#ffffff',
    fields: ['#f5f8fc', '#ecf1f7', '#f0f4f9', '#f8fafd', '#e8eef5'], rows: 0.05, hedge: '#a89c88',
    trees: ['#ffffff'], pines: ['#4f8a63', '#5a9468'], water: '#b9dcec',
  },
};

const SIZE = 150, Z0 = -87, X0 = -75, PX = 2048;
const S = PX / SIZE;
const VILLAGE = { x0: -16.6, x1: 16.2, z0: -14.6, z1: 10.0 };

// canvas pixel for a world point
const px = (x) => (x - X0) * S;
const pz = (z) => (z - Z0) * S;

function shade(hex, k) {
  const c = new THREE.Color(hex);
  c.offsetHSL(0, 0, k);
  return '#' + c.getHexString();
}

export function createSeasonPainter({ terrain, trees, others = [] }) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = PX;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  terrain.material.map = tex;
  terrain.material.needsUpdate = true;
  let season = '';

  function paint(p) {
    const rand = seeded(1234);
    ctx.fillStyle = p.grass;
    ctx.fillRect(0, 0, PX, PX);
    // soft mottling so no stretch of grass is flat
    for (let i = 0; i < 2600; i++) {
      ctx.fillStyle = rand() < 0.5 ? p.dark : p.light;
      ctx.globalAlpha = 0.18 + rand() * 0.2;
      ctx.beginPath();
      ctx.arc(rand() * PX, rand() * PX, (0.6 + rand() * 1.8) * S, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // inside the walls the grass is mown in a honeycomb: the whole village stands on the comb
    honeycombLawn(p);

    // the patchwork of fields beyond the walls
    const CW = 9, CH = 7;
    for (let cx = -9; cx < 9; cx++) {
      for (let cz = -12; cz < 9; cz++) {
        const x0 = cx * CW - 2.5 + ((cz * 3) % 4), z0 = cz * CH - 1;
        const x1 = x0 + CW, z1 = z0 + CH;
        if (x1 > VILLAGE.x0 - 1.5 && x0 < VILLAGE.x1 + 1.5 && z1 > VILLAGE.z0 - 1.5 && z0 < VILLAGE.z1 + 1.5) continue;
        if (z1 > LANE_Z - 2 && z0 < LANE_Z + 2 && (x1 < VILLAGE.x0 || x0 > VILLAGE.x1)) continue;
        const h = Math.abs(Math.sin(cx * 12.9898 + cz * 78.233) * 43758.5453) % 1;
        if (h < 0.18) continue; // a rough pasture left as grass
        const col = p.fields[Math.floor(h * 997) % p.fields.length];
        const ix0 = px(x0 + 0.35), iz0 = pz(z0 + 0.35), w = (CW - 0.7) * S, d = (CH - 0.7) * S;
        ctx.fillStyle = col;
        ctx.fillRect(ix0, iz0, w, d);
        // crop rows on ploughed or sown fields
        if (h > 0.45) {
          ctx.strokeStyle = shade(col, -p.rows);
          ctx.lineWidth = 0.18 * S;
          ctx.beginPath();
          const across = h > 0.72;
          const n = across ? Math.floor(CW / 0.6) : Math.floor(CH / 0.6);
          for (let k = 1; k < n; k++) {
            if (across) { ctx.moveTo(ix0 + k * 0.6 * S, iz0); ctx.lineTo(ix0 + k * 0.6 * S, iz0 + d); }
            else { ctx.moveTo(ix0, iz0 + k * 0.6 * S); ctx.lineTo(ix0 + w, iz0 + k * 0.6 * S); }
          }
          ctx.stroke();
        }
        // hedgerow round the field: a dark line with bushy lumps
        ctx.strokeStyle = p.hedge;
        ctx.lineWidth = 0.42 * S;
        ctx.strokeRect(px(x0 + 0.2), pz(z0 + 0.2), (CW - 0.4) * S, (CH - 0.4) * S);
        ctx.fillStyle = p.hedge;
        for (let k = 0; k < 12; k++) {
          const t = rand();
          const side = Math.floor(rand() * 4);
          const bx = side < 2 ? x0 + 0.2 + t * (CW - 0.4) : side === 2 ? x0 + 0.2 : x1 - 0.2;
          const bz = side >= 2 ? z0 + 0.2 + t * (CH - 0.4) : side === 0 ? z0 + 0.2 : z1 - 0.2;
          ctx.beginPath();
          ctx.arc(px(bx), pz(bz), (0.35 + rand() * 0.25) * S, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // a winding stream down the east side, under willow banks
    const stream = [[30, -80], [26, -50], [31, -32], [24, -16], [27, 0], [22, 14], [26, 30], [21, 60]];
    for (const [w, c] of [[2.6, shade(p.water, 0.16)], [1.7, p.water], [0.5, shade(p.water, 0.1)]]) {
      ctx.strokeStyle = c;
      ctx.lineWidth = w * S;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(px(stream[0][0]), pz(stream[0][1]));
      for (let i = 1; i < stream.length - 1; i++) {
        const mx = (stream[i][0] + stream[i + 1][0]) / 2, mz = (stream[i][1] + stream[i + 1][1]) / 2;
        ctx.quadraticCurveTo(px(stream[i][0]), pz(stream[i][1]), px(mx), pz(mz));
      }
      ctx.stroke();
    }

    // the far country softens toward the haze so the village stays the focus
    const g = ctx.createRadialGradient(px(0), pz(-3), 30 * S, px(0), pz(-3), 80 * S);
    g.addColorStop(0, 'rgba(238,244,230,0)');
    g.addColorStop(1, 'rgba(238,244,230,0.45)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, PX, PX);
    tex.needsUpdate = true;
  }

  function honeycombLawn(p) {
    const a = 0.62 * S, h = Math.sqrt(3) * a;
    ctx.save();
    ctx.beginPath();
    ctx.rect(px(VILLAGE.x0 + 0.4), pz(VILLAGE.z0 + 0.4), (VILLAGE.x1 - VILLAGE.x0 - 0.8) * S, (VILLAGE.z1 - VILLAGE.z0 - 0.8) * S);
    ctx.clip();
    ctx.strokeStyle = shade(p.light, 0.06);
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = Math.max(1, 0.07 * S);
    ctx.beginPath();
    const x0 = px(VILLAGE.x0), x1 = px(VILLAGE.x1), z0 = pz(VILLAGE.z0), z1 = pz(VILLAGE.z1);
    for (let i = 0, cx = x0; cx < x1 + a; i++, cx += 1.5 * a) {
      for (let cy = z0 + (i % 2 ? h / 2 : 0); cy < z1 + h; cy += h) {
        for (let k = 0; k < 6; k++) {
          const ang = (k * Math.PI) / 3;
          const X = cx + a * Math.cos(ang), Y = cy + a * Math.sin(ang);
          if (k) ctx.lineTo(X, Y); else ctx.moveTo(X, Y);
        }
        ctx.closePath();
      }
    }
    ctx.stroke();
    ctx.restore();
  }

  function set(name) {
    if (name === season || !PALETTES[name]) return;
    season = name;
    const p = PALETTES[name];
    paint(p);
    trees.paint(p.trees, p.pines, name === 'winter');
    for (const o of others) o.setSeason(name);
  }

  return { set };
}
