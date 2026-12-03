// The camera: an orthographic, isometric-style eye that frames four named views of Skepworth and
// eases between them. 'overview' fits every lot into the canvas between the HUD's top strip and its
// bottom build bar; 'street' leans in on the high street; 'floor' studies one lot; 'title' sits low.

import * as THREE from '../../vendor/three.module.min.js';
import { LOTS, lotById } from '../data/lots.js';
import { groundHeight } from '../sim/layout.js';

const DEG = Math.PI / 180;
const HUD_TOP = 0.075;     // share of canvas height under the top strip
const HUD_BOTTOM = 0.165;  // share under the bottom build bar
const DIST = 140;          // how far back the eye sits (orthographic, so only clipping cares)

// world boxes each framed view must show
const VILLAGE_BOX = { x0: -13.0, x1: 13.4, z0: -13.3, z1: 8.3, y0: 0, y1: 2.6 };
const STREET_BOX = { x0: -16.5, x1: 13.6, z0: -5.3, z1: 8.3, y0: 0, y1: 2.4 };

const tmpV = new THREE.Vector3();
const right = new THREE.Vector3();
const up = new THREE.Vector3();
const back = new THREE.Vector3();

function axesFor(yaw, pitch) {
  // the camera looks from the south-east, down at pitch
  back.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  right.set(Math.cos(yaw), 0, -Math.sin(yaw));
  up.crossVectors(back, right);
}

// fit a world box into the usable band of the canvas; returns target + half-height
function fitBox(box, yaw, pitch, aspect, band) {
  axesFor(yaw, pitch);
  const cx = (box.x0 + box.x1) / 2, cy = (box.y0 + box.y1) / 2, cz = (box.z0 + box.z1) / 2;
  let rx0 = Infinity, rx1 = -Infinity, uy0 = Infinity, uy1 = -Infinity;
  for (let i = 0; i < 8; i++) {
    const x = i & 1 ? box.x1 : box.x0;
    const y = i & 2 ? box.y1 : box.y0;
    const z = i & 4 ? box.z1 : box.z0;
    tmpV.set(x - cx, y + groundHeight(x, z) - cy, z - cz);
    const r = tmpV.dot(right), u = tmpV.dot(up);
    rx0 = Math.min(rx0, r); rx1 = Math.max(rx1, r);
    uy0 = Math.min(uy0, u); uy1 = Math.max(uy1, u);
  }
  const usable = 1 - band.top - band.bottom;
  const half = Math.max((uy1 - uy0) / (2 * usable), (rx1 - rx0) / (2 * aspect * band.width));
  // the band's centre sits above the canvas middle when the bottom bar is taller than the top strip
  const bandMid = (band.bottom - band.top); // in units of half-height
  const midR = (rx0 + rx1) / 2;
  const midU = (uy0 + uy1) / 2 - bandMid * half;
  const target = new THREE.Vector3(cx, cy, cz).addScaledVector(right, midR).addScaledVector(up, midU);
  return { target, half };
}

export function createCameraViews(camera) {
  const cur = { target: new THREE.Vector3(0, 0, -2), yaw: 40 * DEG, pitch: 38 * DEG, half: 14 };
  const from = { target: new THREE.Vector3(), yaw: 0, pitch: 0, half: 0 };
  const to = { target: new THREE.Vector3(), yaw: 0, pitch: 0, half: 0 };
  let t = 1, dur = 0.9;
  let viewName = 'overview', viewLot = null;
  let aspect = 1.6;
  let drift = 0;

  function goal(name, lotId) {
    if (name === 'street') {
      const yaw = 30 * DEG, pitch = 33 * DEG;
      return { yaw, pitch, ...fitBox(STREET_BOX, yaw, pitch, aspect, { top: HUD_TOP, bottom: HUD_BOTTOM, width: 1.0 }) };
    }
    if (name === 'floor') {
      const lot = lotById(lotId) || LOTS[0];
      const yaw = 28 * DEG, pitch = 27 * DEG;
      const y = groundHeight(lot.x, lot.z);
      const box = { x0: lot.x - 2.3, x1: lot.x + 2.3, z0: lot.z - 2.0, z1: lot.z + 2.4, y0: y, y1: y + 2.4 };
      const fit = fitBox(box, yaw, pitch, aspect, { top: HUD_TOP, bottom: HUD_BOTTOM, width: 0.62 });
      // leave room on the right for the inspector card
      fit.target.addScaledVector(right, fit.half * aspect * 0.28);
      return { yaw, pitch, ...fit };
    }
    if (name === 'title') {
      const yaw = 24 * DEG, pitch = 21 * DEG;
      return { yaw, pitch, target: new THREE.Vector3(-1.5, 1.6, -1.0), half: 7.2 };
    }
    const yaw = 40 * DEG, pitch = 38 * DEG;
    return { yaw, pitch, ...fitBox(VILLAGE_BOX, yaw, pitch, aspect, { top: HUD_TOP, bottom: HUD_BOTTOM, width: 0.98 }) };
  }

  function apply() {
    axesFor(cur.yaw, cur.pitch);
    camera.position.copy(cur.target).addScaledVector(back, DIST);
    camera.up.set(0, 1, 0);
    camera.lookAt(cur.target);
    camera.left = -cur.half * aspect;
    camera.right = cur.half * aspect;
    camera.top = cur.half;
    camera.bottom = -cur.half;
    camera.near = 1;
    camera.far = DIST * 2 + 60;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  function view(name = 'overview', lotId = null, opts = {}) {
    viewName = name;
    viewLot = lotId;
    const g = goal(name, lotId);
    from.target.copy(cur.target); from.yaw = cur.yaw; from.pitch = cur.pitch; from.half = cur.half;
    to.target.copy(g.target); to.yaw = g.yaw; to.pitch = g.pitch; to.half = g.half;
    if (opts.instant) {
      t = 1;
      cur.target.copy(to.target); cur.yaw = to.yaw; cur.pitch = to.pitch; cur.half = to.half;
      apply();
    } else {
      t = 0;
      dur = name === 'title' ? 1.4 : 0.9;
    }
  }

  function setAspect(a) {
    aspect = a;
    // re-fit the current view at the new aspect without a tween
    const g = goal(viewName, viewLot);
    to.target.copy(g.target); to.yaw = g.yaw; to.pitch = g.pitch; to.half = g.half;
    if (t >= 1) { cur.target.copy(to.target); cur.yaw = to.yaw; cur.pitch = to.pitch; cur.half = to.half; }
    apply();
  }

  function update(dt) {
    if (t < 1) {
      t = Math.min(1, t + dt / dur);
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      cur.target.lerpVectors(from.target, to.target, e);
      cur.yaw = from.yaw + (to.yaw - from.yaw) * e;
      cur.pitch = from.pitch + (to.pitch - from.pitch) * e;
      cur.half = from.half + (to.half - from.half) * e;
    }
    // the title view breathes: a slow sway so the menu feels alive
    drift += dt;
    if (viewName === 'title' && t >= 1) cur.yaw = to.yaw + Math.sin(drift * 0.15) * 3 * DEG;
    apply();
  }

  return { view, update, setAspect, get name() { return viewName; }, get target() { return cur.target; } };
}
