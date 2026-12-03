// The bee year: twelve months of four days, each named for what blooms (or doesn't).
// bloom[forage] is how much nectar that flower gives this month (0..1); price[good] moves the fair price.

export const DAYS_PER_MONTH = 4;
export const YEARS = 3;

const M = (name, season, visitors, bloom, price, note) => ({ name, season, visitors, bloom, price, note });

export const MONTHS = [
  M('Willow', 'spring', 50, { orchard: 0.45, wildflower: 0.4, clover: 0.3 }, { jars: 1.15, tea: 1.1 }, 'Catkins: the first flight after winter.'),
  M('Blossom', 'spring', 70, { orchard: 1.0, wildflower: 0.6, clover: 0.55 }, { jars: 1.05 }, 'Orchards white with blossom.'),
  M('Clover', 'spring', 85, { clover: 1.0, wildflower: 0.8, orchard: 0.15 }, { jars: 1.0, cakes: 1.05 }, 'Swarm month: strong hives want to leave.'),
  M('Linden', 'summer', 100, { clover: 0.8, wildflower: 1.0, lavender: 0.45, sunflower: 0.15 }, { jars: 0.95, mead: 1.15 }, 'Lime trees hum; weddings want mead.'),
  M('Lavender', 'summer', 120, { lavender: 1.0, sunflower: 0.55, clover: 0.5, wildflower: 0.8 }, { jars: 0.85, mead: 1.15, tea: 0.9 }, 'The big flow: honey is cheap, visitors many.'),
  M('Sunflower', 'summer', 115, { sunflower: 1.0, lavender: 0.65, heather: 0.2, wildflower: 0.6 }, { jars: 0.85, tea: 0.9 }, 'Wasps wake late in the month.'),
  M('Heather', 'autumn', 95, { heather: 1.0, sunflower: 0.35, wildflower: 0.4 }, { jars: 1.0, candles: 1.1 }, 'The last flow: decide what to leave for winter.'),
  M('Bramble', 'autumn', 80, { heather: 0.7, wildflower: 0.3, sunflower: 0.1 }, { jars: 1.05, candles: 1.2, cakes: 1.1, apples: 1.0 }, 'Harvest feast; apples in the orchards.'),
  M('Ivy', 'autumn', 60, { heather: 0.3, wildflower: 0.15 }, { jars: 1.15, candles: 1.3 }, 'Bees start eating their stores.'),
  M('Frost', 'winter', 45, {}, { jars: 1.3, candles: 1.5, tea: 1.3, mead: 1.2 }, 'No forage. Colonies live on what you left them.'),
  M('Hearth', 'winter', 70, {}, { jars: 1.35, candles: 1.8, mead: 1.6, cakes: 1.3, tea: 1.4 }, 'Midwinter fair: candles and mead fly off the shelves.'),
  M('Deepwinter', 'winter', 35, {}, { jars: 1.4, candles: 1.5, tea: 1.4 }, 'The hungry month: light hives starve.'),
];

export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];

// what each hive eats per day by season, as a share of its winter appetite (it forages most of its keep in summer)
export const EAT_SHARE = { spring: 0.35, summer: 0.2, autumn: 0.55, winter: 1.0 };

// base fair price of each good, in coin
export const BASE_PRICE = { jars: 8, candles: 6, mead: 20, cakes: 6, tea: 4, apples: 3 };

export const GOODS = {
  jars: { name: 'Honey jars', short: 'JARS', unit: 'jar' },
  wax: { name: 'Beeswax', short: 'WAX', unit: 'kg' },
  candles: { name: 'Candles', short: 'CANDLES', unit: 'candle' },
  mead: { name: 'Mead', short: 'MEAD', unit: 'bottle' },
  cakes: { name: 'Honey cakes', short: 'CAKES', unit: 'cake' },
  tea: { name: 'Honey tea', short: 'TEA', unit: 'cup' },
  apples: { name: 'Apples', short: 'APPLES', unit: 'basket' },
  sugar: { name: 'Winter sugar', short: 'SUGAR', unit: 'kg' },
};

export function monthOf(abs) {
  const d = abs - 1;
  const monthIndex = Math.floor(d / DAYS_PER_MONTH);
  return { year: Math.floor(monthIndex / 12) + 1, month: monthIndex % 12, dayOfMonth: (d % DAYS_PER_MONTH) + 1 };
}

// how many winter days are still ahead of a hive on day `abs` (counting Ivy as half-winter)
export function winterDaysAhead(abs) {
  const { month, dayOfMonth } = monthOf(abs);
  const left = DAYS_PER_MONTH - dayOfMonth + 1;
  if (month >= 9) return (11 - month) * DAYS_PER_MONTH + left;
  if (month >= 6) return 3 * DAYS_PER_MONTH + (8 - month) * DAYS_PER_MONTH * EAT_SHARE.autumn + left * EAT_SHARE.autumn;
  if (month >= 3) return 3 * DAYS_PER_MONTH + 3 * DAYS_PER_MONTH * EAT_SHARE.autumn;
  return 0;
}
