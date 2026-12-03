// One warm late-afternoon sun (the only shadow caster), a sky-and-meadow hemisphere fill, a
// sky-blue-to-cream gradient behind everything, and a haze that softens the far hills. As the day's
// light falls the sun lowers and goes amber, the sky turns peach and lilac, and lamps take over.

import * as THREE from '../../vendor/three.module.min.js';
import { setDuskGlow } from './toyKit.js';

const DAY_SKY = { top: '#7cc8f0', mid: '#bfe6f7', low: '#fff1d6' };
const DUSK_SKY = { top: '#7d86c9', mid: '#e9a9a4', low: '#ffd59a' };
const GREY_SKY = { top: '#9fb4c4', mid: '#c8d4db', low: '#ece6da' };

function paintGradient(ctx, sky) {
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, sky.top);
  g.addColorStop(0.55, sky.mid);
  g.addColorStop(1, sky.low);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 4, 256);
}

function mixSky(a, b, t) {
  const out = {};
  for (const k of Object.keys(a)) out[k] = '#' + new THREE.Color(a[k]).lerp(new THREE.Color(b[k]), t).getHexString();
  return out;
}

export function createSunlightAndSky(scene) {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const skyTex = new THREE.CanvasTexture(canvas);
  skyTex.colorSpace = THREE.SRGBColorSpace;
  scene.background = skyTex;

  const haze = new THREE.Color('#e9f1ea');
  scene.fog = new THREE.Fog(haze, 150, 230);

  const hemi = new THREE.HemisphereLight('#dff1ff', '#9fbf6a', 1.55);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight('#fff0d4', 3.1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = -27; sc.right = 27; sc.top = 24; sc.bottom = -24; sc.near = 1; sc.far = 120;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 3;
  scene.add(sun);
  scene.add(sun.target);
  sun.target.position.set(0, 0, -2);

  const daySun = new THREE.Color('#fff0d4');
  const duskSun = new THREE.Color('#ffb36b');
  const greySun = new THREE.Color('#f2f2f0');
  const dayHemi = new THREE.Color('#dff1ff');
  const duskHemi = new THREE.Color('#c9b8e8');
  const fogDay = new THREE.Color('#e7f2ef');
  const fogDusk = new THREE.Color('#f2d2b8');

  let lastKey = '';

  function update(light = 1, weather = {}) {
    const dusk = THREE.MathUtils.clamp((1 - light) / 0.58, 0, 1);
    const grey = THREE.MathUtils.clamp(Math.max(weather.rain || 0, (weather.snow || 0) * 0.8, weather.id === 'cloudy' ? 0.45 : 0), 0, 1);

    // the sun swings lower and more westerly as the afternoon wears on
    const elev = THREE.MathUtils.lerp(0.95, 0.42, dusk);
    const az = THREE.MathUtils.lerp(-0.62, -0.95, dusk);
    sun.position.set(Math.sin(az) * 40, Math.sin(elev) * 50, Math.cos(az) * 40 - 2);
    sun.color.copy(daySun).lerp(duskSun, dusk * 0.85).lerp(greySun, grey * 0.6);
    sun.intensity = THREE.MathUtils.lerp(3.1, 2.0, dusk) * (1 - grey * 0.45);
    hemi.color.copy(dayHemi).lerp(duskHemi, dusk * 0.7);
    hemi.intensity = THREE.MathUtils.lerp(1.55, 1.2, dusk) * (1 + grey * 0.25);
    scene.fog.color.copy(fogDay).lerp(fogDusk, dusk * 0.8);
    setDuskGlow(dusk);

    const key = `${dusk.toFixed(2)}|${grey.toFixed(2)}`;
    if (key !== lastKey) {
      lastKey = key;
      paintGradient(ctx, mixSky(mixSky(DAY_SKY, DUSK_SKY, dusk), GREY_SKY, grey * 0.7));
      skyTex.needsUpdate = true;
    }
    return dusk;
  }

  // keep the shadow box centred on what the camera is looking at
  function follow(target) {
    sun.target.position.set(target.x, 0, target.z);
    sun.position.add(sun.target.position);
  }

  return { update, follow, sun, hemi };
}
