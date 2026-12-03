// The diorama of Skepworth: builds the renderer, the land, the lots and every living layer
// (buildings, walkers, bees, coins, smoke, weather), and gives the game five calls to drive it:
// update(state, dt), view(name, lotId, opts), pick(x, y), project(x, y, z) and resize().

import * as THREE from '../../vendor/three.module.min.js';
import { createSunlightAndSky } from './sunlightAndSky.js';
import { createCameraViews } from './cameraViews.js';
import { createHillsideAndLane } from './hillsideAndLane.js';
import { createLotPadsAndDeeds } from './lotPadsAndDeeds.js';
import { createBuildingsOnLots } from './buildingsOnLots.js';
import { createVillageWallsAndGate } from './villageWallsAndGate.js';
import { createEdgeTrees } from './edgeTrees.js';
import { createSeasonPainter } from './seasonsRepaintTheHill.js';
import { createVisitorsWalkTheLane } from './visitorsWalkTheLane.js';
import { createBeesFlyToBloom } from './beesFlyToBloom.js';
import { createCoinsPopAboveTills } from './coinsPopAboveTills.js';
import { createChimneySmoke } from './chimneySmoke.js';
import { createRainAndSnow } from './rainAndSnow.js';
import { createWildGrassAndFlowers } from './wildGrassAndFlowers.js';
import { createLandmarksOnTheHills } from './landmarksOnTheHills.js';
import { createCrowdGlowOnTheLane } from './crowdGlowOnTheLane.js';

export function createWorld(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-10, 10, 6, -6, 1, 400);
  const cameraViews = createCameraViews(camera);
  const sky = createSunlightAndSky(scene, camera);
  const land = createHillsideAndLane(scene);
  const walls = createVillageWallsAndGate(scene);
  const trees = createEdgeTrees(scene);
  const landmarks = createLandmarksOnTheHills(scene);
  const wildGrass = createWildGrassAndFlowers(scene);
  const seasons = createSeasonPainter({ terrain: land.terrain, trees, others: [walls, landmarks] });
  seasons.set('summer');
  const pads = createLotPadsAndDeeds(scene);
  const buildings = createBuildingsOnLots(scene);
  const visitors = createVisitorsWalkTheLane(scene);
  const crowdGlow = createCrowdGlowOnTheLane(scene);
  const bees = createBeesFlyToBloom(scene);
  const coins = createCoinsPopAboveTills(scene);
  const smoke = createChimneySmoke(scene);
  const weather = createRainAndSnow(scene);
  const hiveList = [];

  const raycaster = new THREE.Raycaster();
  const pickList = [];
  const ndc = new THREE.Vector2();
  const projected = new THREE.Vector3();
  let elapsed = 0;
  let width = 0, height = 0;

  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    if (w === width && h === height) return;
    width = w; height = h;
    renderer.setSize(w, h, false);
    cameraViews.setAspect(w / h);
  }

  function update(state, dt = 1 / 60) {
    resize();
    dt = Math.min(dt, 0.1);
    elapsed += dt;
    const mood = sky.update(state.time?.light ?? 1, state.weather || {}, state.time?.hour ?? 14);
    const dusk = mood.dusk;
    walls.update(mood.glow);
    seasons.set(state.time?.season || 'summer');
    landmarks.update(dt, state.weather?.wind ?? 0.3);
    wildGrass.sync(state);
    pads.sync(state);
    pads.animate(elapsed);
    buildings.sync(state);
    buildings.animate(state, elapsed, dt);
    visitors.update(state, dt, elapsed, cameraViews.half);
    crowdGlow.update(state, dt, mood.glow);
    bees.update(state, { hives: buildings.hives(state, hiveList), viewHalf: cameraViews.half, honey: mood.honey }, elapsed);
    coins.update(state, dt, cameraViews.half);
    smoke.update(buildings, state, dt);
    cameraViews.update(dt);
    weather.update(state, dt, elapsed, cameraViews.target);
    renderer.render(scene, camera);
  }

  function view(name, lotId, opts = {}) {
    resize();
    cameraViews.view(name, lotId, opts);
  }

  function pick(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    pickList.length = 0;
    pickList.push(...pads.pickables, ...buildings.models());
    const hits = raycaster.intersectObjects(pickList, true);
    for (const h of hits) {
      let o = h.object;
      while (o && !o.userData.lotId) o = o.parent;
      if (o) return o.userData.lotId;
    }
    return null;
  }

  function project(x, y, z) {
    projected.set(x, y, z).project(camera);
    const w = canvas.clientWidth || width, h = canvas.clientHeight || height;
    return {
      x: (projected.x * 0.5 + 0.5) * w,
      y: (-projected.y * 0.5 + 0.5) * h,
      visible: projected.x >= -1.05 && projected.x <= 1.05 && projected.y >= -1.05 && projected.y <= 1.05 && projected.z <= 1,
    };
  }

  resize();
  cameraViews.view('overview', null, { instant: true });

  return { update, view, pick, project, resize, renderer, scene, camera };
}
