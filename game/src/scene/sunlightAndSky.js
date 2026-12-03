// One warm late-afternoon sun (the only shadow caster), a sky-and-meadow hemisphere fill, a
// sky-blue-to-cream gradient behind everything, and a haze that softens the far hills. From 16:40
// the village slips into HONEY HOUR: a low amber sun from the south-west throwing long shadows, a
// peach sky fill, an amber-rose-violet sky, a warm haze on the far hills, every window and lantern
// lit, and a soft honey wash over the picture. As the light finally falls, dusk takes over.

import * as THREE from '../../vendor/three.module.min.js';
import { setDuskGlow } from './toyKit.js';

const DAY_SKY = { top: '#7cc8f0', mid: '#bfe6f7', low: '#fff1d6' };
const DUSK_SKY = { top: '#7d86c9', mid: '#e9a9a4', low: '#ffd59a' };
const GREY_SKY = { top: '#9fb4c4', mid: '#c8d4db', low: '#ece6da' };
const HONEY_SKY = { top: '#a596d8', mid: '#f3a39a', low: '#ffcb74' };
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// a screen-filling wash for honey hour: rose-amber light pooling down from the top of the picture
// and a faint warm vignette, so the whole frame reads as one golden postcard
function washTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 256;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(255,140,130,0.6)');
  g.addColorStop(0.28, 'rgba(255,180,120,0.2)');
  g.addColorStop(0.55, 'rgba(255,200,120,0.0)');
  g.addColorStop(1, 'rgba(255,170,80,0.12)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 256);
  const v = x.createRadialGradient(32, 128, 40, 32, 128, 170);
  v.addColorStop(0, 'rgba(255,190,110,0)');
  v.addColorStop(1, 'rgba(230,140,70,0.18)');
  x.fillStyle = v;
  x.fillRect(0, 0, 64, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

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

export function createSunlightAndSky(scene, camera) {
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
  const duskSun = new THREE.Color('#ffa65c');
  const greySun = new THREE.Color('#f2f2f0');
  const dayHemi = new THREE.Color('#dff1ff');
  const duskHemi = new THREE.Color('#d9c2f0');
  const fogDay = new THREE.Color('#e7f2ef');
  const fogDusk = new THREE.Color('#f2d2b8');
  const honeySun = new THREE.Color('#ffbf5e');
  const honeyHemi = new THREE.Color('#d9c8f2');
  const honeyGround = new THREE.Color('#a8b868');
  const dayGround = new THREE.Color('#9fbf6a');
  const fogHoney = new THREE.Color('#f6c294');

  // the honey wash rides just in front of the camera
  const washMat = new THREE.MeshBasicMaterial({ map: washTexture(), transparent: true, depthTest: false, depthWrite: false, opacity: 0 });
  const wash = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), washMat);
  wash.renderOrder = 10;
  wash.frustumCulled = false;
  wash.position.z = -2;
  if (camera) {
    camera.add(wash);
    scene.add(camera);
  }
  const mood = { dusk: 0, honey: 0, glow: 0 };

  let lastKey = '';

  function update(light = 1, weather = {}, hour = 14) {
    const dusk = THREE.MathUtils.clamp((1 - light) / 0.58, 0, 1);
    const grey = THREE.MathUtils.clamp(Math.max(weather.rain || 0, (weather.snow || 0) * 0.8, weather.id === 'cloudy' ? 0.45 : 0), 0, 1);
    const honey = smooth(16.6, 17.3, hour) * (1 - grey * 0.8) * (1 - dusk * 0.5);

    // the sun swings lower and more westerly as the afternoon wears on
    const elev = THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.95, 0.42, dusk), 0.4, honey);
    const az = THREE.MathUtils.lerp(THREE.MathUtils.lerp(-0.62, -0.95, dusk), -0.88, honey);
    sun.position.set(Math.sin(az) * 40, Math.sin(elev) * 50, Math.cos(az) * 40 - 2);
    sun.color.copy(daySun).lerp(duskSun, dusk * 0.85).lerp(honeySun, honey * 0.9).lerp(greySun, grey * 0.6);
    sun.intensity = THREE.MathUtils.lerp(3.1, 2.5, dusk) * (1 - grey * 0.6) * (1 + honey * 0.2);
    hemi.color.copy(dayHemi).lerp(duskHemi, dusk * 0.7).lerp(honeyHemi, honey * 0.8).lerp(greySun, grey * 0.5);
    hemi.groundColor.copy(dayGround).lerp(honeyGround, honey * 0.7);
    hemi.intensity = THREE.MathUtils.lerp(1.55, 1.45, dusk) * (1 + grey * 0.45) * (1 + honey * 0.05);
    scene.fog.color.copy(fogDay).lerp(fogDusk, dusk * 0.8).lerp(fogHoney, honey);
    scene.fog.near = 150 - honey * 8;
    scene.fog.far = 230 - honey * 35;
    const glow = Math.max(dusk, honey * 0.72);
    setDuskGlow(glow);

    // keep the wash covering the frustum
    washMat.opacity = honey * 0.6;
    wash.visible = honey > 0.01;
    if (camera && wash.visible) wash.scale.set(camera.right - camera.left, camera.top - camera.bottom, 1);

    const key = `${dusk.toFixed(2)}|${grey.toFixed(2)}|${honey.toFixed(2)}`;
    if (key !== lastKey) {
      lastKey = key;
      paintGradient(ctx, mixSky(mixSky(mixSky(DAY_SKY, HONEY_SKY, honey), DUSK_SKY, dusk), GREY_SKY, grey * 0.7));
      skyTex.needsUpdate = true;
    }
    mood.dusk = dusk; mood.honey = honey; mood.glow = glow;
    return mood;
  }

  return { update, sun, hemi };
}
