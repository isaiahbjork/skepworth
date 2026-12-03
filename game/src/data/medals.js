// Thirty keeper's medals. test(s) is checked every dusk against the village state.

const count = (s, type) => s.lots.filter((l) => l.b && l.b.type === type).length;
const hives = (s) => s.lots.filter((l) => l.b && l.b.group === 'hive');
const built = (s) => s.lots.filter((l) => l.b).length;

export const MEDALS = [
  { id: 'firstJar', name: 'First jar', desc: 'Sell a jar of honey.', test: (s) => s.totals.sold.jars >= 1 },
  { id: 'hundredJars', name: 'A hundred jars', desc: 'Sell 100 jars.', test: (s) => s.totals.sold.jars >= 100 },
  { id: 'thousandJars', name: 'The jar mountain', desc: 'Sell 1,000 jars.', test: (s) => s.totals.sold.jars >= 1000 },
  { id: 'fiveHives', name: 'Five hives humming', desc: 'Keep five living hives.', test: (s) => hives(s).filter((l) => l.b.alive).length >= 5 },
  { id: 'twelveHives', name: 'A hill of hives', desc: 'Keep twelve living hives.', test: (s) => hives(s).filter((l) => l.b.alive).length >= 12 },
  { id: 'tallTower', name: 'Six storeys', desc: 'Raise a Tall Hive to level 3.', test: (s) => s.lots.some((l) => l.b && l.b.type === 'tallhive' && l.b.level === 3) },
  { id: 'allFlowers', name: 'Every flower', desc: 'Grow all six kinds of forage.', test: (s) => ['clover', 'lavender', 'heather', 'orchard', 'sunflower', 'wildflower'].every((t) => count(s, t) > 0) },
  { id: 'firstCandle', name: 'First light', desc: 'Sell a candle.', test: (s) => s.totals.sold.candles >= 1 },
  { id: 'firstMead', name: 'First cask', desc: 'Sell a bottle of aged mead.', test: (s) => s.totals.sold.mead >= 1 },
  { id: 'hundredMead', name: 'The cellar door', desc: 'Sell 100 bottles of mead.', test: (s) => s.totals.sold.mead >= 100 },
  { id: 'cakeQueue', name: 'Cake queue', desc: 'Sell 50 cakes in one day.', test: (s) => s.today.sold.cakes >= 50 },
  { id: 'fullStreet', name: 'A full high street', desc: 'Build on all 14 street lots.', test: (s) => s.lots.filter((l) => l.zone === 'street' && l.b).length >= 14 },
  { id: 'wholeHill', name: 'The whole hill', desc: 'Own all 21 meadow lots.', test: (s) => s.lots.filter((l) => l.zone === 'meadow' && l.owned).length >= 21 },
  { id: 'twentyBuilt', name: 'Twenty roofs', desc: 'Have 20 buildings.', test: (s) => built(s) >= 20 },
  { id: 'noStarve', name: 'Nobody starved', desc: 'Bring every hive through a winter alive.', test: (s) => s.totals.wintersAllAlive >= 1 },
  { id: 'threeWinters', name: 'Three winters', desc: 'Bring every hive through three winters.', test: (s) => s.totals.wintersAllAlive >= 3 },
  { id: 'noWasps', name: 'Not one sting', desc: 'Lose no honey to wasps in a raid.', test: (s) => s.totals.raidsRepelled >= 1 },
  { id: 'fourStars', name: 'Four stars', desc: 'Reach four stars.', test: (s) => s.stars >= 4 },
  { id: 'fiveStars', name: 'The royal warrant', desc: 'Reach five stars.', test: (s) => s.stars >= 4.95 },
  { id: 'thousandDay', name: 'A thousand-coin day', desc: 'Net 1,000 in a day.', test: (s) => s.ledger.days.some((d) => d.net >= 1000) },
  { id: 'tenK', name: 'Ten thousand', desc: 'Hold 10,000 coin.', test: (s) => s.money >= 10000 },
  { id: 'worth50k', name: 'Worth fifty thousand', desc: 'Village worth 50,000.', test: (s) => s.worth >= 50000 },
  { id: 'busyHall', name: 'Busy hall', desc: 'Serve 300 visitors in one day.', test: (s) => s.today.served >= 300 },
  { id: 'fairPrice', name: 'Fair dealer', desc: 'Finish a month with no visitor turned away for price.', test: (s) => s.totals.fairMonths >= 1 },
  { id: 'fullStaff', name: 'Twelve hands', desc: 'Employ twelve staff.', test: (s) => s.staff.length >= 12 },
  { id: 'masterSkill', name: 'Master keeper', desc: 'Train a keeper to skill 3.', test: (s) => s.staff.some((p) => p.role === 'keeper' && p.skill === 3) },
  { id: 'sugarFree', name: 'No sugar needed', desc: 'Winter with no sugar fed.', test: (s) => s.totals.sugarFreeWinters >= 1 },
  { id: 'abbey', name: 'Blessed by the abbey', desc: 'Fill an abbey candle order.', test: (s) => s.totals.ordersFilled >= 1 },
  { id: 'taster', name: "The taster's nod", desc: "Win a star from the Queen's taster.", test: (s) => s.totals.tasterStars >= 1 },
  { id: 'warrant', name: 'By appointment', desc: 'Meet the royal warrant goal.', test: (s) => s.goal.progress >= 1 },
];
