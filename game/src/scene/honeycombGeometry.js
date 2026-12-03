// Skepworth is built on a honeycomb: every lot is a six-sided cell. These are the shared shapes:
// a hexagonal pad that hugs the hill, the raised wax rim round a cell, a test for "inside the
// cell" (so flower beds fill the hexagon), and a tileable canvas of hexagonal pavers.

import * as THREE from '../../vendor/three.module.min.js';
import { groundHeight } from '../sim/hillAndHighStreetLayout.js';

// cell size: pointy-top hexagons, flat sides facing east and west, so neighbours on a row sit
// side by side like comb cells
export const CELL_R = 2.0;
const SQ3 = Math.sqrt(3);

// corner k of a pointy-top hexagon of radius r (k = 0 is the south tip, toward the viewer)
export function hexCorner(r, k) {
  const a = Math.PI / 2 + (k * Math.PI) / 3;
  return [r * Math.cos(a), r * Math.sin(a)];
}

// is local point (x, z) inside a pointy-top hexagon of radius r?
export function insideHex(x, z, r) {
  const ax = Math.abs(x), az = Math.abs(z);
  return ax <= (SQ3 / 2) * r && az <= r - ax / SQ3;
}

// a hexagonal pad over the ground at a lot, each of its six wedges cut into small triangles
export function hexPadGeometry(lot, r, lift = 0.035, k = 5) {
  const pos = [], uv = [];
  const put = (x, z) => {
    pos.push(x, groundHeight(lot.x + x, lot.z + z) + lift, z);
    uv.push(x / (2 * r) + 0.5, 0.5 - z / (2 * r));
  };
  for (let s = 0; s < 6; s++) {
    const [ax, az] = hexCorner(r, s), [bx, bz] = hexCorner(r, s + 1);
    const P = (i, j) => [(ax * i + bx * j) / k, (az * i + bz * j) / k];
    for (let i = 0; i < k; i++) {
      for (let j = 0; j < k - i; j++) {
        const p0 = P(i, j), p1 = P(i + 1, j), p2 = P(i, j + 1);
        put(...p0); put(...p2); put(...p1);
        if (i + j < k - 1) {
          const p3 = P(i + 1, j + 1);
          put(...p1); put(...p2); put(...p3);
        }
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

// the raised wax rim round a cell: a flat-topped wall of width w and height h following the hill
export function hexRimGeometry(lot, r, w = 0.24, h = 0.16, steps = 6) {
  const pos = [];
  const gy = (x, z) => groundHeight(lot.x + x, lot.z + z);
  const quad = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let s = 0; s < 6; s++) {
    const [ox0, oz0] = hexCorner(r, s), [ox1, oz1] = hexCorner(r, s + 1);
    const [ix0, iz0] = hexCorner(r - w, s), [ix1, iz1] = hexCorner(r - w, s + 1);
    for (let k = 0; k < steps; k++) {
      const t0 = k / steps, t1 = (k + 1) / steps;
      const L = (a, b, t) => a + (b - a) * t;
      const o0 = [L(ox0, ox1, t0), L(oz0, oz1, t0)], o1 = [L(ox0, ox1, t1), L(oz0, oz1, t1)];
      const i0 = [L(ix0, ix1, t0), L(iz0, iz1, t0)], i1 = [L(ix0, ix1, t1), L(iz0, iz1, t1)];
      const top = (p, dy = 0) => [p[0], gy(p[0], p[1]) + h + dy, p[1]];
      const foot = (p) => [p[0], gy(p[0], p[1]) - 0.04, p[1]];
      // a gently rounded top: the inner edge sits a touch lower than the outer
      quad(top(o0), top(o1), top(i1, -0.025), top(i0, -0.025));
      quad(foot(o0), foot(o1), top(o1), top(o0));
      quad(top(i0, -0.025), top(i1, -0.025), foot(i1), foot(i0));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

// a tileable canvas of flat-top hexagonal pavers (side a px): 4 periods across, 6 down
export function hexPaverTexture(a, colors, mortar, gold = null, seed = 7) {
  const W = Math.round(12 * a), H = Math.round(6 * SQ3 * a);
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = mortar;
  x.fillRect(0, 0, W, H);
  let s = seed;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const hex = (cx, cy, side, fill) => {
    x.fillStyle = fill;
    x.beginPath();
    for (let k = 0; k < 6; k++) {
      const ang = (k * Math.PI) / 3;
      const px = cx + side * Math.cos(ang), py = cy + side * Math.sin(ang);
      if (k) x.lineTo(px, py); else x.moveTo(px, py);
    }
    x.closePath();
    x.fill();
  };
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 6; j++) {
      const cx = i * 1.5 * a, cy = j * SQ3 * a + (i % 2 ? (SQ3 / 2) * a : 0);
      const fill = gold && r() < 0.12 ? gold : colors[Math.floor(r() * colors.length)];
      const shine = r();
      // draw each paver at every wrapped position so the canvas tiles seamlessly
      for (const dx of [-W, 0, W]) for (const dy of [-H, 0, H]) {
        hex(cx + dx, cy + dy, a - 1.6, fill);
        x.globalAlpha = 0.18 + shine * 0.12;
        hex(cx + dx - a * 0.12, cy + dy - a * 0.14, a * 0.55, '#ffffff');
        x.globalAlpha = 1;
      }
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return { texture: t, periodX: 12 * a, periodY: 6 * SQ3 * a };
}
