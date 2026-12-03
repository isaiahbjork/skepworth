// The visitors: chunky little people in their kind's bright colour, cream hats on top and a soft
// shadow underfoot so a crowd reads even on a small screenshot. Each glides toward the spot the sim
// gives it, bobbing as it walks; queuers face the counter, buyers give a happy hop, and tea
// drinkers take a chair at the tea-room tables.

import * as THREE from '../../vendor/three.module.min.js';
import { groundHeight, doorOf, LANE_Z } from '../sim/layout.js';
import { lotById } from '../data/lots.js';
import { TEA_SEATS } from './shopBuildings.js';

const MAX = 260;
const SKIN = ['#f6d2b4', '#e9b893', '#c98e64', '#8d5a3b', '#f3c9a6', '#dca47c'].map((c) => new THREE.Color(c));

// what each kind wears on its head and how tall they stand
const KIND_LOOK = {
  villager: { hat: 'brim', color: '#fbe7b5', scale: 1 },
  child: { hat: 'cap', color: '#fff3d6', scale: 0.74 },
  pilgrim: { hat: 'brim', color: '#f3e2c0', scale: 1, wide: true },
  noble: { hat: 'tall', color: '#2e2230', scale: 1.05 },
  herbalist: { hat: 'brim', color: '#f6e7b0', scale: 1 },
  baker: { hat: 'cap', color: '#ffffff', scale: 1 },
  traveller: { hat: 'brim', color: '#fff1cf', scale: 1 },
  monk: { hat: 'hood', color: '#8a6440', scale: 1 },
};

function lathe(points, seg = 10) {
  return new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), seg);
}

const GEO = {
  body: lathe([[0, 0], [0.15, 0.01], [0.19, 0.1], [0.18, 0.26], [0.13, 0.4], [0.06, 0.45], [0, 0.46]]),
  head: new THREE.SphereGeometry(0.145, 10, 8),
  brim: lathe([[0, 0], [0.23, 0], [0.23, 0.025], [0.12, 0.035], [0.11, 0.12], [0, 0.13]], 12),
  tall: lathe([[0, 0], [0.18, 0], [0.18, 0.025], [0.11, 0.035], [0.11, 0.25], [0, 0.255]], 12),
  cap: new THREE.SphereGeometry(0.155, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2),
  hood: lathe([[0, 0], [0.17, 0], [0.165, 0.08], [0.12, 0.18], [0.04, 0.24], [0, 0.25]], 10),
  blob: new THREE.CircleGeometry(0.26, 14).rotateX(-Math.PI / 2),
};

const dummy = new THREE.Object3D();
const black = new THREE.Color('#000000');

// a kind's colour, pushed a little brighter and more saturated so bodies pop off the cobbles
function vivid(hex) {
  const c = new THREE.Color(hex);
  const hsl = {};
  c.getHSL(hsl);
  return c.setHSL(hsl.h, Math.min(1, hsl.s * 1.25 + 0.1), Math.min(0.62, Math.max(0.42, hsl.l * 1.12)));
}

export function createVisitorsWalkTheLane(scene) {
  const mat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  const make = (geo, shadow, m2 = mat) => {
    const m = new THREE.InstancedMesh(geo, m2, MAX);
    m.count = 0;
    m.castShadow = shadow;
    m.receiveShadow = false;
    m.frustumCulled = false;
    m.setColorAt(0, black);
    scene.add(m);
    return m;
  };
  const blobMat = new THREE.MeshBasicMaterial({ color: '#3b2a18', transparent: true, opacity: 0.28, depthWrite: false });
  const blobs = make(GEO.blob, false, blobMat);
  blobs.renderOrder = 1;
  const bodies = make(GEO.body, true);
  const heads = make(GEO.head, false);
  const hats = { brim: make(GEO.brim, false), tall: make(GEO.tall, false), cap: make(GEO.cap, false), hood: make(GEO.hood, false) };
  const counts = { brim: 0, tall: 0, cap: 0, hood: 0 };
  const recs = new Map();
  let frame = 0;

  function recFor(v) {
    let r = recs.get(v.id);
    if (!r) {
      const look = KIND_LOOK[v.kind] || KIND_LOOK.villager;
      const n = typeof v.id === 'number' ? v.id : [...String(v.id)].reduce((a, c) => a + c.charCodeAt(0), 0);
      r = {
        x: v.x, z: v.z, heading: v.heading || 0, phase: (n * 1.37) % 6.28, sit: 0, hop: 0, big: 1,
        body: vivid(v.color || '#4f7cac'), skin: SKIN[n % SKIN.length], hat: look.hat,
        hatColor: new THREE.Color(look.color), scale: look.scale * (0.95 + (n % 7) * 0.02), wide: look.wide, seen: 0,
      };
      recs.set(v.id, r);
    }
    return r;
  }

  // the sim seats tea drinkers by number; we put them on our own chairs at the matching table
  const seat = { x: 0, z: 0, heading: 0 };
  function seatOf(state, v) {
    for (const lot of state.lots) {
      if (lot.b?.type !== 'tearoom' || Math.abs(v.x - lot.x) > 1.6 || Math.abs(v.z - lot.z) > 1.7) continue;
      const col = Math.max(0, Math.min(2, Math.round((v.x - lot.x + 1.1) / 1.1)));
      const row = Math.abs(v.z - lot.z) > 0.55 ? 0 : 1;
      const s = TEA_SEATS[col * 2 + row];
      seat.x = lot.x + s[0]; seat.z = lot.z + s[1]; seat.heading = s[2];
      return true;
    }
    return false;
  }

  // walkers are drawn chunkier the further out the camera is, so a crowd still reads at overview
  // zoom without turning into giants on the close shop-floor view
  function update(state, dt, t, viewHalf = 14) {
    frame++;
    const size = 1.0 + 0.45 * Math.max(0, Math.min(1, (viewHalf - 4) / 9));
    const list = state.visitors || [];
    let n = 0;
    counts.brim = counts.tall = counts.cap = counts.hood = 0;
    const k = 1 - Math.exp(-dt * 7);
    for (let i = 0; i < list.length && n < MAX; i++) {
      const v = list[i];
      const r = recFor(v);
      r.seen = frame;
      const sitting = v.state === 'sit' && seatOf(state, v);
      const queuing = v.state === 'queue' || v.state === 'buy';
      let tx = sitting ? seat.x : v.x, tz = sitting ? seat.z : v.z;
      // our south-row shops face the viewer, so their line forms along the front, not the lane side
      const shop = queuing && v.target ? lotById(v.target) : null;
      const flip = shop && shop.zone === 'street' && shop.z > LANE_Z;
      if (flip) tz = shop.z + (shop.z - v.z);
      const dx = tx - r.x, dz = tz - r.z;
      const far = dx * dx + dz * dz;
      if (far > 9) { r.x = tx; r.z = tz; } else { r.x += dx * k; r.z += dz * k; }
      const moving = Math.min(1, Math.sqrt(far) * 6);
      if (sitting) r.heading = seat.heading;
      else if (shop && moving < 0.3) {
        // waiting in line: face the counter
        const d = doorOf(shop);
        r.heading = Math.atan2(d.x - r.x, (flip ? 2 * shop.z - d.z : d.z) - r.z);
      } else if (moving > 0.08) r.heading = Math.atan2(dx, dz);
      r.phase += dt * (5 + moving * 9);
      r.sit += ((sitting ? 1 : 0) - r.sit) * k;
      r.hop = v.state === 'buy' ? Math.abs(Math.sin(t * 9 + r.phase)) * 0.12 : r.hop * 0.85;
      const bob = Math.abs(Math.sin(r.phase)) * 0.07 * moving * (1 - r.sit) + r.hop;
      const ground = groundHeight(r.x, r.z);
      const y = ground + bob + r.sit * 0.12;
      // people in a line stand a touch bigger so the queue at each counter reads
      r.big += ((queuing ? 1.12 : 1) - r.big) * k;
      const s = r.scale * size * r.big;

      dummy.position.set(r.x, ground + 0.025, r.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(s, 1, s);
      dummy.updateMatrix();
      blobs.setMatrixAt(n, dummy.matrix);

      dummy.position.set(r.x, y, r.z);
      dummy.rotation.set(0, r.heading, Math.sin(r.phase) * 0.06 * moving);
      dummy.scale.set(s, s * (1 - r.sit * 0.3), s);
      dummy.updateMatrix();
      bodies.setMatrixAt(n, dummy.matrix);
      bodies.setColorAt(n, r.body);

      dummy.position.set(r.x, y + (0.53 - r.sit * 0.14) * s, r.z);
      dummy.rotation.set(0, r.heading, 0);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      heads.setMatrixAt(n, dummy.matrix);
      heads.setColorAt(n, r.skin);

      const hat = hats[r.hat];
      const hi = counts[r.hat]++;
      dummy.position.y += (r.hat === 'hood' ? -0.07 : 0.085) * s;
      if (r.wide) dummy.scale.set(s * 1.3, s, s * 1.3);
      dummy.updateMatrix();
      hat.setMatrixAt(hi, dummy.matrix);
      hat.setColorAt(hi, r.hatColor);
      n++;
    }
    blobs.count = bodies.count = heads.count = n;
    for (const key of Object.keys(hats)) hats[key].count = counts[key];
    for (const m of [blobs, bodies, heads, ...Object.values(hats)]) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
    // forget walkers who have left
    if (frame % 60 === 0) for (const [id, r] of recs) if (r.seen !== frame) recs.delete(id);
  }

  return { update };
}
