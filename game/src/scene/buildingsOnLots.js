// Keeps one built model per lot in step with the sim: rebuilds a lot only when its type, level,
// life or the winter snow changes, pops new buildings up with a little bounce, turns extractor
// reels and candle wheels while a works is busy, flutters flags, and reports chimney tops.

import * as THREE from '../../vendor/three.module.min.js';
import { LOTS } from '../data/thirtyFiveHoneycombLots.js';
import { BUILDINGS } from '../data/eighteenBuildingsThreeLevels.js';
import { groundHeight, LANE_Z } from '../sim/hillAndHighStreetLayout.js';
import { Kit, hashOf, disposeGroup, seeded } from './toyKit.js';
import { buildSkep, buildBoxHive, buildTallHive } from './hiveBuildings.js';
import { buildHoneyHouse, buildChandlery, buildMeadery, buildBakehouse } from './worksBuildings.js';
import { buildStall, buildTearoom, buildMarketHall } from './shopBuildings.js';
import { buildWaspTrap, buildCoachStop } from './serviceBuildings.js';
import { buildForage } from './forageFields.js';

const BUILDERS = {
  skep: buildSkep, boxhive: buildBoxHive, tallhive: buildTallHive,
  honeyhouse: buildHoneyHouse, chandlery: buildChandlery, meadery: buildMeadery, bakehouse: buildBakehouse,
  stall: buildStall, tearoom: buildTearoom, markethall: buildMarketHall,
  wasptrap: buildWaspTrap, coachstop: buildCoachStop,
};

const tmp = new THREE.Vector3();

// stretch the feet of a model on the hill down (or up) to meet the slope
function conformToGround(group, hAt) {
  group.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.parent !== group || o.userData.keep) return;
    const p = o.geometry.attributes.position;
    if (!p) return;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      if (y < 0.04) p.setY(i, y + hAt(p.getX(i), p.getZ(i)));
    }
    p.needsUpdate = true;
    o.geometry.computeBoundingSphere();
  });
}

export function createBuildingsOnLots(scene) {
  const slots = new Map();
  let first = true;

  for (const lot of LOTS) {
    const holder = new THREE.Group();
    holder.position.set(lot.x, groundHeight(lot.x, lot.z), lot.z + (lot.zone === 'street' && lot.z > LANE_Z ? 0.3 : 0));
    // every model faces south, toward the viewer, so each silhouette reads from the camera; the
    // south row sits back a little so its roofs hide less of the crowd on the lane
    scene.add(holder);
    slots.set(lot.id, { lot, holder, key: '', model: null, extras: {}, forage: null, pop: 1, chimneys: [], entrances: [] });
  }

  function build(slot, b, winter) {
    const { lot, holder } = slot;
    if (slot.model) {
      holder.remove(slot.model);
      disposeGroup(slot.model);
      slot.model = null;
    }
    slot.forage = null;
    slot.extras = {};
    slot.chimneys = [];
    slot.entrances = [];
    if (!b) return;
    const base = holder.position.y;
    const hAt = (x, z) => groundHeight(lot.x + x, lot.z + z) - base;
    const seed = hashOf(lot.id + b.type);
    const kit = new Kit({ seed, winter, dead: b.alive === false });
    const ctx = { rand: seeded(seed + 1), h: hAt, winter, lot };
    const model = new THREE.Group();
    const group = BUILDINGS[b.type]?.group;
    if (group === 'forage') {
      const f = buildForage(b.type, b.level, ctx, kit);
      model.add(f.group);
      slot.forage = f;
      const dressing = kit.build(true);
      if (lot.zone === 'meadow') conformToGround(dressing, hAt);
      model.add(dressing);
    } else if (BUILDERS[b.type]) {
      slot.extras = BUILDERS[b.type](kit, b.level, ctx) || {};
      const body = kit.build(true);
      if (lot.zone === 'meadow') conformToGround(body, hAt);
      model.add(body);
    }
    model.userData.lotId = lot.id;
    holder.add(model);
    slot.model = model;
    holder.updateMatrixWorld(true);
    for (const c of slot.extras.chimneys || []) slot.chimneys.push(holder.localToWorld(tmp.set(c[0], c[1], c[2])).clone());
    for (const e of slot.extras.entrances || []) slot.entrances.push(holder.localToWorld(tmp.set(e[0], e[1], e[2])).clone());
    slot.pop = first ? 1 : 0;
  }

  function sync(state) {
    const winter = state.time?.season === 'winter';
    for (const lot of state.lots) {
      const slot = slots.get(lot.id);
      if (!slot) continue;
      const b = lot.owned ? lot.b : null;
      const key = b ? `${b.type}|${b.level}|${b.alive === false ? 0 : 1}|${winter ? 1 : 0}` : '';
      if (key !== slot.key) {
        const sameBuilding = slot.key && key && slot.key.split('|').slice(0, 2).join('|') === key.split('|').slice(0, 2).join('|');
        slot.key = key;
        build(slot, b, winter);
        if (sameBuilding) slot.pop = 1;
      }
      if (slot.forage && b) slot.forage.update(b.bloom ?? 0, !!b.inBloom, state.time?.season || 'summer');
    }
    first = false;
  }

  function animate(state, t, dt) {
    const wind = state.weather?.wind ?? 0.2;
    for (const lot of state.lots) {
      const slot = slots.get(lot.id);
      if (!slot || !slot.model) continue;
      if (slot.pop < 1) {
        slot.pop = Math.min(1, slot.pop + dt * 2.6);
        const p = slot.pop;
        const s = p < 1 ? 1 - Math.pow(1 - p, 3) * Math.cos(p * 9) : 1;
        const k = Math.max(0.01, s);
        slot.model.scale.set(k, k, k);
      }
      const busy = lot.b?.busy ?? 0.5;
      for (const sp of slot.extras.spinners || []) sp.rotation.y += dt * (0.6 + busy * 7);
      for (let i = 0; i < (slot.extras.flags || []).length; i++) {
        const f = slot.extras.flags[i];
        f.rotation.y = Math.sin(t * (2 + wind * 4) + i) * (0.15 + wind * 0.45);
        f.rotation.x = Math.sin(t * 5.3 + i) * 0.08;
      }
    }
  }

  // chimneys that should smoke right now, with how hard
  function smokers(state, out) {
    out.length = 0;
    for (const lot of state.lots) {
      const slot = slots.get(lot.id);
      if (!slot || !slot.chimneys.length || !lot.b) continue;
      const busy = lot.b.busy ?? 0.5;
      const rate = lot.b.type === 'bakehouse' ? 0.35 + busy : lot.b.type === 'chandlery' ? 0.15 + busy * 0.6 : busy * 0.8;
      for (const c of slot.chimneys) out.push({ pos: c, rate });
    }
    return out;
  }

  // hive mouths, for the bees that buzz about them
  function hives(state, out) {
    out.length = 0;
    for (const lot of state.lots) {
      const slot = slots.get(lot.id);
      if (!slot || !slot.entrances.length || !lot.b || lot.b.alive === false) continue;
      out.push({ lot: lot.id, entrances: slot.entrances, bees: lot.b.bees ?? 0.6 });
    }
    return out;
  }

  // built models, for picking a lot by clicking its building
  const modelList = [];
  function models() {
    modelList.length = 0;
    for (const slot of slots.values()) if (slot.model) modelList.push(slot.model);
    return modelList;
  }

  return { sync, animate, smokers, hives, models, slots };
}
