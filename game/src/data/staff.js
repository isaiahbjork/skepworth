// Six staff roles. Every building that needs hands names its role in buildings.js;
// keepers are shared: one keeper tends `tends` hives, and untended hives make less and swarm.

export const ROLES = {
  keeper: { id: 'keeper', name: 'Beekeeper', wage: 9, tends: 4, desc: 'Tends four hives and spins honey; untended hives make 40% less and swarm.' },
  seller: { id: 'seller', name: 'Seller', wage: 6, desc: 'Serves the queue; a second seller doubles the counter.' },
  baker: { id: 'baker', name: 'Baker', wage: 8, desc: 'Bakes honey cakes and sells them hot.' },
  brewer: { id: 'brewer', name: 'Brewer', wage: 9, desc: 'Starts mead casks and turns them.' },
  chandler: { id: 'chandler', name: 'Chandler', wage: 7, desc: 'Dips and moulds candles.' },
  warden: { id: 'warden', name: 'Wasp warden', wage: 5, desc: 'Keeps the wasp post manned in raid season.' },
};

export const STAFF_NAMES = ['Agnes Fairweather', 'Bartholomew Reed', 'Cicely Thatch', 'Dunstan Moss', 'Elowen Price', 'Fulke Ashby',
  'Gwen Hollis', 'Hamo Pike', 'Isolde Wren', 'Jago Penrose', 'Kezia Brook', 'Lowell Finch', 'Maud Tanner', 'Noll Gage', 'Osric Lane',
  'Petra Combe', 'Rosamund Hay', 'Silas Marsh', 'Tibby Cole', 'Wat Fletcher'];

// skill 1..3 multiplies the worker's rate: 1 = 0.85, 2 = 1.0, 3 = 1.25; training costs a day's wages x 6
export const SKILL_RATE = [0, 0.85, 1.0, 1.25];
