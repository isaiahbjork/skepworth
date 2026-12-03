# SKEPWORTH — build contract (shared by every agent)

**The game:** a honey-town tycoon. You run Skepworth, a hillside village that lives on bees.
Flower fields (forage) feed hives; hives make honey; works turn honey and wax into goods
(candles, mead, cakes); shops on the high street sell them to visitors who walk in from the
coach gate. The one rule, printed on the cover:

> **BLOOM FEEDS THE HIVE · THE HIVE FEEDS THE STREET** — and the twist: **honey sells, but honey
> also keeps the hive alive through winter.** Take too much in autumn and the colony starves in
> Deepwinter: the bad month you could have avoided.

Plain static files, ES modules, no network, no build step. three.js r170 is vendored at
`game/vendor/three.module.min.js` (import it as `../../vendor/three.module.min.js` from
`game/src/<dir>/x.js`). Fonts in `game/vendor/fonts/`: `Fraunces-var.woff2` (display serif, use for
headlines/numbers), `BarlowCondensed-500/600/700.woff2` (UI labels).

The judge sees the game as **one 768x480 cover screenshot plus three small 253x158 thumbnails**.
Everything must read when shrunk: big type, high contrast, warm bright daylight palette (honey gold,
cream paper, meadow green, sky blue, terracotta roofs). Never dark/muddy. The diorama is the hero;
HUD is slim (top strip + bottom build bar + one right inspector card), cream-paper cards with
dark-brown ink.

## Files and owners

```
game/index.html               lead
game/src/main.js              lead   (boot, loop, input wiring, modes)
game/src/shots.js             lead   (?shot=... staged scenes; sets window.__shotReady = true)
game/src/data/*.js            lead   (catalogs: buildings, flowers, months, weathers, visitors, staff, events, upgrades, medals)
game/src/sim/*.js             lead   (the economy; pure JS, no DOM, deterministic from seed)
game/src/scene/*.js           WORLD agent (three.js diorama: terrain, lots, building meshes, walkers, bees, weather, camera)
game/src/ui/*.js + game/ui.css   HUD agent (DOM overlay: strip, build bar, inspector, tags, banners, screens)
```

Each file has one clear job and is named for what it does (the judge reads file names as evidence).
Keep each file < ~400 lines. No file may import from another agent's folder except through the APIs
below. Write every line yourself (no copying code from elsewhere).

## Coordinates and layout

World units: 1 unit ≈ 1 m. Ground is the x/z plane, y up. Village spans x ∈ [-15, 15], z ∈ [-12, 9].
- **High street lane**: a cobbled lane along z = 3.6 from x = -16 (the coach gate, west) to x = 16.
- **Street lots** (works, shops, service): 3x3 squares, north row centred at z = 0.6, south row at
  z = 6.6, x centres -11.2, -7.4, -3.6, 0.2, 4.0, 7.8, 11.6 (14 lots).
- **Meadow lots** (forage, hives): 3x3 squares on the hillside north of the street, rows centred at
  z = -3.6, -7.6, -11.6, x centres -11.2, -7.4, -3.6, 0.2, 4.0, 7.8, 11.6 (21 lots). The hill rises
  gently to the north (y = 0 at the street, y ≈ 0.9 at z = -12): use `groundHeight(x, z)` from
  `game/src/sim/hillAndHighStreetLayout.js`.
- Exact lot list: `import { LOTS } from '../data/lots.js'` → `[{ id: 'S1'..'S14' | 'M1'..'M21', x, z, zone: 'street'|'meadow', price }]`.

## Building types (ids are fixed; catalog in `game/src/data/eighteenBuildingsThreeLevels.js`)

`BUILDINGS[type] = { id, name, group, cost, upkeep, levels: [ {name, ...stats}, x3 ], color, roof, desc }`

| group  | id          | name              | silhouette (WORLD agent: make each instantly distinct) |
|--------|-------------|-------------------|--------------------------------------------------------|
| forage | clover      | Clover Patch      | low carpet of white/pink pom flowers on green |
| forage | lavender    | Lavender Rows     | parallel rounded purple rows |
| forage | heather     | Heather Bank      | mounded magenta-pink humps |
| forage | orchard     | Blossom Orchard   | 4 small trees, pink-white blossom balls (fruit in autumn, bare in winter) |
| forage | sunflower   | Sunflower Strip   | tall stalks with big yellow discs facing south |
| forage | wildflower  | Wildflower Meadow | mixed confetti of colours, tall grass |
| hive   | skep        | Straw Skep        | domed coiled-straw beehive (stacked tori) on a little bench, under a tiny thatched hood |
| hive   | boxhive     | Box Hive          | stacked painted boxes (pastel), flat lid, on a stand; level adds boxes |
| hive   | tallhive    | Tall Hive         | tall tower of 4-6 boxes with a pitched copper roof |
| works  | honeyhouse  | Honey House       | timber barn with big doors and a honey-drip sign, open extractor drum |
| works  | chandlery   | Chandlery         | narrow tall house, candle-shaped chimney, dipping rack outside |
| works  | meadery     | Mead Cellar       | half-sunk stone cellar mound with arched door, barrels stacked |
| works  | bakehouse   | Bakehouse         | round domed brick oven house with a smoking chimney |
| shop   | stall       | Honey Stall       | open market stall with striped gold/white awning and jar pyramid |
| shop   | tearoom     | Tea Room          | cottage with bay window, outdoor tables and parasols |
| shop   | markethall  | Market Hall       | big open-sided hall, clock gable, colourful bunting |
| service| wasptrap    | Wasp Warden Post  | little watchtower with a net and a red flag |
| service| coachstop   | Coach Stop        | shelter with a sign post and a parked coach |

Levels 1–3: each level visibly adds something (an extra box, a sign, lanterns, bunting, a second chimney...).

## Shared state (read-only for WORLD and HUD; the sim mutates it)

```js
state = {
  mode: 'title' | 'play' | 'profit' | 'floor' | 'almanac',
  time: { abs: 1..144 (day of run), year: 1..3, month: 0..11, monthName, dayOfMonth: 1..4,
          season: 'spring'|'summer'|'autumn'|'winter', hour: 6.0..20.0, speed: 0|1|2|4, light: 0..1 },
  money, worth, stars (0..5 float), goal: { label, target, progress 0..1 },
  stock: { jars, wax, candles, mead, cakes, sugar, meadAging },          // numbers (meadAging: casks still ageing)
  prices: { jars, candles, mead, cakes, tea }, fair: { jars, candles, mead, cakes, tea },
  weather: { id, name, icon, fly (0..1.3 bee flight factor), rain (0..1), snow (0..1), wind (0..1) },
  tomorrow: { id, name, icon }, event: null | { id, name, desc, daysLeft },
  lots: [{ id, x, z, zone, price, owned: bool, b: null | {
      type, level (1..3), name (e.g. 'Tall Hive 3'),
      // hive: stores (kg in hive), need (kg to winter), bees (0..1 colony strength), swarmRisk 0..1, alive
      // forage: bloom (0..1 now), inBloom: bool
      // works/shop: queue, servedToday, earnedToday, making (good id), busy (0..1)
      tags: [ { text, tone: 'good'|'warn'|'bad'|'info' } ],   // ≤2 short status tags for world labels
  } }],
  links: [{ hive: lotId, forage: lotId, w: 0..1 }],     // bee flight lines (WORLD draws bee streams along them)
  visitors: [{ id, kind, color, x, z, heading, state: 'walk'|'queue'|'buy'|'leave'|'sit', bubble: null|{text, tone} }],
  staff: [{ id, name, role, skill, wage, lot }],
  fx: [ { id, kind: 'coin'|'float', lot, x, z, text, tone, t0 } ],   // feel events; consumers keep their own 'seen' set
  ledger: { today: { income, costs, net, byLot: {lotId: coins} },
            days: [{ abs, income, costs, net }], months: [{ year, month, monthName, income, costs, net, lines: [...], avoidable: [...] }] },
  warnings: [ { text, cost, fix, lot } ],               // the "avoidable" banner, most urgent first
  rule: { headline, formula },                          // banner text, e.g. 'HONEY TODAY 42 kg = 9 HIVES x BLOOM 0.86 x FLIGHT 1.10'
  selected: null | lotId, hover: null | lotId, buildType: null | type,
}
```

## WORLD agent API (`game/src/scene/createWorld.js`)

```js
export function createWorld(canvas) -> {
  update(state, dtSeconds),          // sync meshes to state; animate walkers, bees, smoke, weather, day light
  view(name, lotId?),                // 'overview' (whole village) | 'street' (closer, street + lower meadow) | 'floor' (zoom on one lot) | 'title' (pretty angle)
  pick(clientX, clientY) -> lotId|null,
  project(x, y, z) -> { x, y, visible },   // CSS px in the canvas, for DOM labels and flying coins
  resize(),
}
```

Orthographic isometric camera, warm sunlit afternoon by default, soft shadows, sky gradient, hills
and trees around the village edge. Performance: instanced meshes for walkers/bees/flowers, one
shadow-casting light, target 60 fps at 1280x800 on a laptop. Must look gorgeous and readable at
768x480.

## HUD agent API (`game/src/ui/createHud.js`)

```js
export function createHud(root, actions) -> { update(state, world), show(screen) }
// actions: { build(type), selectLot(id), buyLot(id), upgrade(lotId), demolish(lotId), setPrice(good, delta),
//            hire(role, lotId), setLeave(lotId, kg), speed(n), openProfit(), openFloor(lotId), openAlmanac(), close(), newRun(), continueRun() }
```

Screens: title, play HUD (strip, build bar with costs, inspector, world tags, banners, avoidable
warning, mini-ledger), profit (month ledger), floor (customers & staff view), almanac (catalogue).
All sizes in rem with `html { font-size: calc(100vw / 76.8) }` style scaling so 768-wide = 10px rem.
