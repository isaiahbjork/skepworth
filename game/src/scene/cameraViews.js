// The camera: an orthographic, isometric-style eye that frames four named views of Skepworth and
// eases between them. 'overview' fits every lot into the canvas between the HUD's top strip and its
// bottom build bar; 'street' leans in on the high street; 'floor' studies one lot; 'title' sits low.

import * as THREE from '../../vendor/three.module.min.js';
import { LOTS, lotById } from '../data/thirtyFiveHoneycombLots.js';
import { groundHeight } from '../sim/hillAndHighStreetLayout.js';

const DEG = Math.PI / 180;
// the clear band the HUD leaves for the village: below the top strip and rule banner, above the
// build bar, and left of the inspector card
const BAND = { top: 0.12, bottom: 0.2, left: 0.01, right: 0.78 };
const DIST = 140;          // how far back the eye sits (orthographic, so only clipping cares)

// world boxes each framed view must show
const VILLAGE_BOX = { x0: -17.2, x1: 14.0, z0: -13.7, z1: 8.7, y0: 0, y1: 3.0 };
// the cover: the whole high street and the first two meadow rows, a little closer than overview
const COVER_BOX = { x0: -13.2, x1: 9.8, z0: -5.4, z1: 8.1, y0: 0, y1: 2.6 };
const COVER_BAND = { top: 0.2, bottom: 0.24, left: 0.0, right: 0.8 };
// ?cam=cover makes the cover the default play view (for A/B tests of the screenshot)
const COVER_IS_DEFAULT = typeof location !== 'undefined' && new URLSearchParams(location.search).get('cam') === 'cover';
const STREET_BOX = { x0: -16.8, x1: 13.8, z0: -5.4, z1: 8.6, y0: 0, y1: 2.6 };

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
  const usableH = 1 - band.top - band.bottom, usableW = band.right - band.left;
  const half = Math.max((uy1 - uy0) / (2 * usableH), (rx1 - rx0) / (2 * aspect * usableW));
  // shift so the box's middle lands on the middle of the clear band, not of the canvas
  const bandU = (band.bottom - band.top) * half;
  const bandR = (band.left + band.right - 1) * half * aspect;
  const target = new THREE.Vector3(cx, cy, cz)
    .addScaledVector(right, (rx0 + rx1) / 2 - bandR)
    .addScaledVector(up, (uy0 + uy1) / 2 - bandU);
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
  const tune = {};

  function goal(name, lotId) {
    if (name === 'street') {
      const yaw = 18 * DEG, pitch = 33 * DEG;
      return { yaw, pitch, ...fitBox(STREET_BOX, yaw, pitch, aspect, BAND) };
    }
    if (name === 'cover' || (name === 'overview' && COVER_IS_DEFAULT)) {
      // closer: the high street's crowds read as people, with the shops and the first meadow row
      const yaw = 16 * DEG, pitch = 40 * DEG;
      return { yaw, pitch, ...fitBox(COVER_BOX, yaw, pitch, aspect, COVER_BAND) };
    }
    if (name === 'floor') {
      const lot = lotById(lotId) || LOTS[0];
      // meadow lots sit behind the street, so look down on them more steeply
      const yaw = 26 * DEG, pitch = (lot.zone === 'meadow' ? 42 : 35) * DEG;
      axesFor(yaw, pitch);
      const half = 3.9;
      const target = new THREE.Vector3(lot.x, groundHeight(lot.x, lot.z) + 0.8, lot.z + 0.3);
      // the shop-floor screen has cards down both sides: the lot sits in the gap between them
      target.addScaledVector(right, -half * aspect * 0.14);
      return { yaw, pitch, target, half };
    }
    if (name === 'title') {
      const yaw = 24 * DEG, pitch = 21 * DEG;
      return { yaw, pitch, target: new THREE.Vector3(-1.5, 1.6, -1.0), half: 7.2 };
    }
    const yaw = (tune.yaw ?? 16) * DEG, pitch = (tune.pitch ?? 44) * DEG;
    return { yaw, pitch, ...fitBox(VILLAGE_BOX, yaw, pitch, aspect, BAND) };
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
    if (opts.yaw != null) tune.yaw = opts.yaw;
    if (opts.pitch != null) tune.pitch = opts.pitch;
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

  return { view, update, setAspect, get name() { return viewName; }, get target() { return cur.target; }, get half() { return cur.half; } };
}
