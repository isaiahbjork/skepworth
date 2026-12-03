// Twelve village events. months: when they can happen; days: how long they last;
// fx: what they change while they run (read by the sim each hour).

export const EVENTS = {
  springFair: { id: 'springFair', name: 'Blossom Fair', months: [1], days: 2, odds: 0.6, desc: 'Visitors x1.4 while the orchards are white.', fx: { visitors: 1.4 } },
  lateFrost: { id: 'lateFrost', name: 'Late frost', months: [0, 1], days: 2, odds: 0.35, desc: 'Blossom burnt: orchards give a fifth.', fx: { bloom: { orchard: 0.2 } } },
  swarmSeason: { id: 'swarmSeason', name: 'Swarm season', months: [2, 3], days: 4, odds: 0.7, desc: 'Untended strong hives may swarm and leave.', fx: { swarm: 2.2 } },
  weddings: { id: 'weddings', name: 'Wedding season', months: [3, 4], days: 3, odds: 0.55, desc: 'Mead wanted at 1.6x.', fx: { want: { mead: 1.6 }, price: { mead: 1.15 } } },
  heatwave: { id: 'heatwave', name: 'Heatwave', months: [4, 5], days: 3, odds: 0.4, desc: 'Bees fan at home; tea sells less.', fx: { fly: 0.8, want: { tea: 0.7 }, visitors: 0.9 } },
  waspRaid: { id: 'waspRaid', name: 'Wasp raid', months: [5, 6, 7], days: 3, odds: 0.75, desc: 'Unguarded hives lose 1.5 kg a day and bees.', fx: { wasps: 1.5 } },
  abbeyOrder: { id: 'abbeyOrder', name: 'Abbey candle order', months: [6, 7, 8, 9], days: 4, odds: 0.5, desc: 'The abbey buys 80 candles at 1.5x if you have them.', fx: { order: { good: 'candles', qty: 80, mult: 1.5 } } },
  harvestFeast: { id: 'harvestFeast', name: 'Harvest feast', months: [7], days: 2, odds: 0.7, desc: 'Visitors x1.3; cakes and mead wanted.', fx: { visitors: 1.3, want: { cakes: 1.4, mead: 1.3 } } },
  royalTaster: { id: 'royalTaster', name: "The Queen's taster", months: [4, 5, 6, 7], days: 1, odds: 0.35, desc: 'A taster visits the stall at the best price: +1 star if served under fair.', fx: { critic: true } },
  rainWeek: { id: 'rainWeek', name: 'Wet week', months: [0, 2, 6, 7, 8], days: 3, odds: 0.3, desc: 'Rain all week; bees stay home.', fx: { weather: 'rain' } },
  midwinterFair: { id: 'midwinterFair', name: 'Midwinter fair', months: [10], days: 2, odds: 1.0, desc: 'Visitors x1.8; candles and mead wanted.', fx: { visitors: 1.8, want: { candles: 1.5, mead: 1.5 } } },
  rivalApiary: { id: 'rivalApiary', name: 'Combe Hollow honey', months: [5, 8], days: 4, odds: 0.45, desc: 'A rival apiary floods the market: honey fair price x0.8.', fx: { price: { jars: 0.8 } } },
};
