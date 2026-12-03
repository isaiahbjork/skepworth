// Where things stand: the hill's height, the lane walkers follow, and distances between lots.

export const LANE_Z = 3.6;
export const GATE = { x: -16.5, z: LANE_Z };
export const LANE_END = { x: 16.5, z: LANE_Z };

// the meadow rises gently to the north of the street; the street itself is flat
export function groundHeight(x, z) {
  if (z >= -1.2) return 0;
  const t = Math.min(1, (-1.2 - z) / 11);
  return 0.95 * t * t * (3 - 2 * t) + 0.05 * Math.sin(x * 0.35) * t;
}

export function dist(a, b) {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

// the door of a lot faces the lane: north-row street lots open south, south-row open north
export function doorOf(lot) {
  if (lot.zone !== 'street') return { x: lot.x, z: lot.z + 1.6 };
  return { x: lot.x, z: lot.z < LANE_Z ? lot.z + 1.7 : lot.z - 1.7 };
}

// the point on the lane in front of a lot's door
export function laneSpotOf(lot) {
  return { x: lot.x, z: LANE_Z + (lot.z < LANE_Z ? -0.45 : 0.45) };
}
