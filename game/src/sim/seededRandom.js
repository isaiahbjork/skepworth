// One seeded random stream per village, so a run replays exactly from its seed.

export function makeRng(seed) {
  let a = (seed * 2654435761) >>> 0;
  return function rng() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const pickOne = (rng, list) => list[Math.floor(rng() * list.length)];

export function pickWeighted(rng, weights) {
  let sum = 0;
  for (const k in weights) sum += weights[k];
  let x = rng() * sum;
  for (const k in weights) {
    x -= weights[k];
    if (x <= 0) return k;
  }
  return Object.keys(weights)[0];
}

export const between = (rng, lo, hi) => lo + rng() * (hi - lo);
