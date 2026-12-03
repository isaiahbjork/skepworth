// Every buildable lot in Skepworth: 14 on the high street, 21 on the meadow hill.
// A lot is a 3x3 square; its price is what the deed costs before you can build on it.

const XS = [-11.2, -7.4, -3.6, 0.2, 4.0, 7.8, 11.6];

function streetLots() {
  const lots = [];
  XS.forEach((x, i) => lots.push({ id: `S${i + 1}`, x, z: 0.6, zone: 'street', price: 0 }));
  XS.forEach((x, i) => lots.push({ id: `S${i + 8}`, x, z: 6.6, zone: 'street', price: 0 }));
  // deeds get dearer the further a lot sits from the coach gate's first stretch
  for (const lot of lots) {
    const far = (lot.x + 11.2) / 22.8;
    lot.price = Math.round((120 + far * 360) / 10) * 10;
  }
  return lots;
}

function meadowLots() {
  const lots = [];
  const rows = [-3.6, -7.6, -11.6];
  let n = 1;
  rows.forEach((z, r) => {
    XS.forEach((x) => {
      lots.push({ id: `M${n++}`, x, z, zone: 'meadow', price: 80 + r * 90 + Math.round(Math.abs(x) * 6) });
    });
  });
  return lots;
}

export const LOTS = [...streetLots(), ...meadowLots()];

// the lots a new run starts with: three on the street by the gate, four on the lower meadow
export const STARTING_LOTS = ['S1', 'S2', 'S8', 'S9', 'M1', 'M2', 'M3', 'M8'];

export const lotById = (id) => LOTS.find((l) => l.id === id);
