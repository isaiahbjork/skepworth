// The 18 buildings of Skepworth, each with three levels. Level 1 is what you build; levels 2 and 3
// are the named upgrades (36 in all). Every number here is read by the sim; nothing is decoration.

const L = (name, cost, stats) => ({ name, cost, ...stats });

export const BUILDINGS = {
  // ---- forage: flowers feed every hive within reach (cap = hive-loads of nectar at full bloom)
  clover: { id: 'clover', name: 'Clover Patch', group: 'forage', cost: 60, upkeep: 1, color: '#f4eef0', key: '1',
    desc: 'Cheap, long bloom from Clover to Linden month.',
    levels: [L('Clover Patch', 0, { cap: 2.4 }), L('Red clover sown', 70, { cap: 3.3 }), L('Clover & vetch ley', 120, { cap: 4.35 })] },
  lavender: { id: 'lavender', name: 'Lavender Rows', group: 'forage', cost: 140, upkeep: 2, color: '#9b7fd1', key: '2',
    desc: 'High summer nectar; lavender honey sells dear.',
    levels: [L('Lavender Rows', 0, { cap: 3.6 }), L('Double rows', 110, { cap: 4.8 }), L('Grosso lavender', 170, { cap: 6.15 })] },
  heather: { id: 'heather', name: 'Heather Bank', group: 'forage', cost: 120, upkeep: 2, color: '#c9579a', key: '3',
    desc: 'The late flow: the last honey before winter.',
    levels: [L('Heather Bank', 0, { cap: 3.0 }), L('Ling heather', 90, { cap: 4.05 }), L('Bell & ling', 150, { cap: 5.25 })] },
  orchard: { id: 'orchard', name: 'Blossom Orchard', group: 'forage', cost: 180, upkeep: 3, color: '#f6c6d8', key: '4',
    desc: 'First nectar of spring, and apples sold in autumn.',
    levels: [L('Blossom Orchard', 0, { cap: 3.9, apples: 6 }), L('Grafted pears', 140, { cap: 4.95, apples: 9 }), L('Old cider trees', 200, { cap: 6.0, apples: 13 })] },
  sunflower: { id: 'sunflower', name: 'Sunflower Strip', group: 'forage', cost: 100, upkeep: 2, color: '#f3c22c', key: '5',
    desc: 'A fat late-summer flow; nothing in rain.',
    levels: [L('Sunflower Strip', 0, { cap: 4.2 }), L('Giant heads', 90, { cap: 5.4 }), L('Staggered sowing', 140, { cap: 6.6 })] },
  wildflower: { id: 'wildflower', name: 'Wildflower Meadow', group: 'forage', cost: 90, upkeep: 1, color: '#e98a5d', key: '6',
    desc: 'Thin but steady from spring to first frost; keeps colonies healthy.',
    levels: [L('Wildflower Meadow', 0, { cap: 1.8, health: 0.02 }), L('Cornflower & poppy', 80, { cap: 2.55, health: 0.03 }), L('Old hay meadow', 130, { cap: 3.3, health: 0.05 })] },

  // ---- hives: honey per day at full bloom and flight; need = kg it eats per winter day
  skep: { id: 'skep', name: 'Straw Skep', group: 'hive', cost: 110, upkeep: 1, color: '#d9a441', key: 'Q',
    desc: 'Cheap and small; comb is crushed, so it yields less.',
    levels: [L('Straw Skep', 0, { make: 3.2, eat: 0.7, load: 0.7 }), L('Hackle hood', 60, { make: 4.2, eat: 0.7, load: 0.8 }), L('Eke ring', 90, { make: 5.3, eat: 0.75, load: 0.9 })] },
  boxhive: { id: 'boxhive', name: 'Box Hive', group: 'hive', cost: 260, upkeep: 2, color: '#8cc7c0', key: 'W',
    desc: 'The workhorse: frames lift out whole, wax kept.',
    levels: [L('Box Hive', 0, { make: 6.9, eat: 1.2, load: 1.0 }), L('Second super', 160, { make: 8.8, eat: 1.25, load: 1.2 }), L('Queen excluder', 220, { make: 11.0, eat: 1.3, load: 1.35 })] },
  tallhive: { id: 'tallhive', name: 'Tall Hive', group: 'hive', cost: 520, upkeep: 4, color: '#c98a5a', key: 'E',
    desc: 'Huge colonies, huge flows, huge winter appetite.',
    levels: [L('Tall Hive', 0, { make: 11.5, eat: 2.0, load: 1.6 }), L('Copper roof', 260, { make: 14.4, eat: 2.1, load: 1.9 }), L('Six-storey tower', 380, { make: 18.4, eat: 2.3, load: 2.3 })] },

  // ---- works: turn honey and wax into goods (rate = units made per day with one worker)
  honeyhouse: { id: 'honeyhouse', name: 'Honey House', group: 'works', cost: 340, upkeep: 4, color: '#e0b05a', key: 'A', role: 'keeper',
    desc: 'Spins honey from the frames: full jars and wax. Without it comb is crushed (60% yield).',
    levels: [L('Honey House', 0, { spin: 30 }), L('Two-frame extractor', 200, { spin: 55 }), L('Steam uncapping', 300, { spin: 90 })] },
  chandlery: { id: 'chandlery', name: 'Chandlery', group: 'works', cost: 260, upkeep: 3, color: '#f2e3c2', key: 'S', role: 'chandler',
    desc: 'Dips beeswax into candles; the abbey and winter nights want them.',
    levels: [L('Chandlery', 0, { rate: 14, wax: 0.25 }), L('Dipping wheel', 170, { rate: 24, wax: 0.25 }), L('Moulded tapers', 240, { rate: 36, wax: 0.22 })] },
  meadery: { id: 'meadery', name: 'Mead Cellar', group: 'works', cost: 420, upkeep: 4, color: '#9a6b4a', key: 'D', role: 'brewer',
    desc: 'Honey into mead. Casks age a whole month, then sell for twice the honey.',
    levels: [L('Mead Cellar', 0, { rate: 10, honey: 0.5, age: 4 }), L('Oak casks', 230, { rate: 16, honey: 0.5, age: 4 }), L('Cellar door', 320, { rate: 24, honey: 0.45, age: 3 })] },
  bakehouse: { id: 'bakehouse', name: 'Bakehouse', group: 'works', cost: 300, upkeep: 3, color: '#d77a4a', key: 'F', role: 'baker', sells: ['cakes'],
    desc: 'Honey cakes, sold hot at the window; children queue for them.',
    levels: [L('Bakehouse', 0, { rate: 22, honey: 0.2, serve: 9, pull: 1.2 }), L('Second oven', 180, { rate: 36, honey: 0.2, serve: 12, pull: 1.4 }), L('Window counter', 260, { rate: 50, honey: 0.18, serve: 16, pull: 1.6 })] },

  // ---- shops: sell from the village stock; serve = visitors served per hour with one seller
  stall: { id: 'stall', name: 'Honey Stall', group: 'shop', cost: 120, upkeep: 2, color: '#f2b632', key: 'Z', role: 'seller', sells: ['jars'],
    desc: 'Jars by the gate. Cheap to run, first thing visitors see.',
    levels: [L('Honey Stall', 0, { serve: 10, pull: 1.0 }), L('Striped awning', 90, { serve: 13, pull: 1.15, sellsAlso: 'candles' }), L('Tasting spoons', 140, { serve: 16, pull: 1.35, sellsAlso: 'candles' })] },
  tearoom: { id: 'tearoom', name: 'Tea Room', group: 'shop', cost: 380, upkeep: 4, color: '#7fb6d9', key: 'X', role: 'seller', sells: ['tea', 'cakes'],
    desc: 'Honey tea and cake; visitors sit, stay longer and spend more.',
    levels: [L('Tea Room', 0, { serve: 9, pull: 1.1, linger: 1.3 }), L('Garden tables', 220, { serve: 13, pull: 1.25, linger: 1.45 }), L('Bay window', 300, { serve: 17, pull: 1.45, linger: 1.6 })] },
  markethall: { id: 'markethall', name: 'Market Hall', group: 'shop', cost: 640, upkeep: 7, color: '#c4513f', key: 'C', role: 'seller', sells: ['jars', 'candles', 'mead', 'cakes', 'apples'],
    desc: 'Sells everything the village makes, under one clock.',
    levels: [L('Market Hall', 0, { serve: 18, pull: 1.3 }), L('Bunting & bells', 300, { serve: 24, pull: 1.5 }), L('Clock gable', 420, { serve: 30, pull: 1.8 })] },

  // ---- service
  wasptrap: { id: 'wasptrap', name: 'Wasp Warden Post', group: 'service', cost: 150, upkeep: 2, color: '#d6453a', key: 'V', role: 'warden',
    desc: 'Guards every hive within reach from wasp raids.',
    levels: [L('Wasp Warden Post', 0, { guard: 9 }), L('Bottle traps', 90, { guard: 12 }), L('Hornet nets', 140, { guard: 15 })] },
  coachstop: { id: 'coachstop', name: 'Coach Stop', group: 'service', cost: 280, upkeep: 3, color: '#5c7f5a', key: 'B',
    desc: 'More visitors every day; the coach brings nobles.',
    levels: [L('Coach Stop', 0, { visitors: 0.18 }), L('Painted signpost', 150, { visitors: 0.28 }), L('Twice-daily coach', 260, { visitors: 0.42 })] },
};

export const BUILD_ORDER = ['clover', 'lavender', 'heather', 'orchard', 'sunflower', 'wildflower', 'skep', 'boxhive', 'tallhive',
  'honeyhouse', 'chandlery', 'meadery', 'bakehouse', 'stall', 'tearoom', 'markethall', 'wasptrap', 'coachstop'];

export const GROUPS = {
  forage: { name: 'Flowers', zone: 'meadow' },
  hive: { name: 'Hives', zone: 'meadow' },
  works: { name: 'Works', zone: 'street' },
  shop: { name: 'Shops', zone: 'street' },
  service: { name: 'Service', zone: 'any' },
};

// how far a hive's bees fly to forage, and how far a warden post guards
export const FLIGHT_RANGE = 9.5;
