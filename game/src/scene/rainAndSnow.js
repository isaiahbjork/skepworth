// Weather you can see: slanting silver rain streaks when weather.rain is up, soft drifting
// snowflakes when weather.snow is up. Both live in a box that follows the camera's target and
// recycle their drops, so a storm costs the same as a shower.

import * as THREE from '../../vendor/three.module.min.js';

const RAIN = 1400;
const SNOW = 1300;
const BOX = { x: 26, z: 22, y: 13 };

function flakeTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.8)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}

function streakTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 2, 0, 30);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(1, 'rgba(255,255,255,1)');
  x.strokeStyle = g;
  x.lineWidth = 2.2;
  x.lineCap = 'round';
  x.beginPath();
  x.moveTo(19, 2);
  x.lineTo(14, 30);
  x.stroke();
  return new THREE.CanvasTexture(c);
}

export function createRainAndSnow(scene) {
  // rain: points drawn as short slanted streaks, so a shower reads even on a small screenshot
  const rainPos = new Float32Array(RAIN * 3);
  const rainSeed = new Float32Array(RAIN * 3);
  for (let i = 0; i < RAIN; i++) {
    rainSeed[i * 3] = (Math.random() - 0.5) * 2 * BOX.x;
    rainSeed[i * 3 + 1] = Math.random() * BOX.y;
    rainSeed[i * 3 + 2] = (Math.random() - 0.5) * 2 * BOX.z;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.PointsMaterial({
    color: '#c9dcee', size: 16 * Math.min(window.devicePixelRatio || 1, 2), sizeAttenuation: false,
    map: streakTexture(), transparent: true, opacity: 0, depthWrite: false,
  });
  const rain = new THREE.Points(rainGeo, rainMat);
  rain.frustumCulled = false;
  rain.visible = false;
  scene.add(rain);

  // snow: round points
  const snowPos = new Float32Array(SNOW * 3);
  for (let i = 0; i < SNOW; i++) {
    snowPos[i * 3] = (Math.random() - 0.5) * 2 * BOX.x;
    snowPos[i * 3 + 1] = Math.random() * BOX.y;
    snowPos[i * 3 + 2] = (Math.random() - 0.5) * 2 * BOX.z;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowMat = new THREE.PointsMaterial({
    color: '#ffffff', size: 5 * Math.min(window.devicePixelRatio || 1, 2), sizeAttenuation: false,
    map: flakeTexture(), transparent: true, opacity: 0, depthWrite: false,
  });
  const snow = new THREE.Points(snowGeo, snowMat);
  snow.frustumCulled = false;
  snow.visible = false;
  scene.add(snow);

  function update(state, dt, t, target) {
    const w = state.weather || {};
    const r = w.rain || 0, s = w.snow || 0, wind = w.wind || 0;
    rain.visible = r > 0.02;
    snow.visible = s > 0.02;
    if (rain.visible) {
      rainMat.opacity = 0.45 + r * 0.45;
      const fall = 16 * dt, slant = 0.25 + wind * 0.5;
      const shown = Math.floor(RAIN * Math.min(1, 0.25 + r));
      for (let i = 0; i < RAIN; i++) {
        let y = rainSeed[i * 3 + 1] - fall;
        if (y < 0) y += BOX.y;
        rainSeed[i * 3 + 1] = y;
        rainPos[i * 3] = target.x + rainSeed[i * 3] + y * slant;
        rainPos[i * 3 + 1] = i >= shown ? -100 : y;
        rainPos[i * 3 + 2] = target.z + rainSeed[i * 3 + 2];
      }
      rainGeo.attributes.position.needsUpdate = true;
    }
    if (snow.visible) {
      snowMat.opacity = 0.55 + s * 0.4;
      snow.position.set(target.x, 0, target.z);
      for (let i = 0; i < SNOW; i++) {
        let y = snowPos[i * 3 + 1] - dt * (0.9 + (i % 5) * 0.12);
        if (y < 0) y += BOX.y;
        snowPos[i * 3 + 1] = y;
        snowPos[i * 3] += Math.sin(t * 0.9 + i) * dt * 0.35 + wind * dt * 0.6;
        if (snowPos[i * 3] > BOX.x) snowPos[i * 3] -= 2 * BOX.x;
      }
      snowGeo.attributes.position.needsUpdate = true;
    }
  }

  return { update };
}
