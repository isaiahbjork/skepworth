# skepworth

[![make.fun · best-tycoon-game-20261203-0400](https://make.fun/badge/best-tycoon-game-20261203-0400.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400)
[![rank](https://make.fun/badge/best-tycoon-game-20261203-0400/isaiahbjork/skepworth/rank.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400)
[![reward](https://make.fun/badge/best-tycoon-game-20261203-0400/isaiahbjork/skepworth/reward.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400)

**Skepworth** is a honey-town tycoon. You run a hillside village that lives on its bees: flower
fields on the hill feed the hives, the hives fill the honey house, the works turn honey and wax into
candles, mead and cakes, and the shops on the high street sell them to the visitors who step off the
coach at the west gate.

> **Bloom feeds the hive · the hive feeds the street.** Honey sells, but honey also keeps the hive
> alive through winter. Every hive has a *leave* line: the honey above it goes to market, the honey
> below it is the colony's winter. Take too much in Heather month and a colony starves in
> Deepwinter: the bad month you could have avoided.

- 18 buildings in 5 groups (6 flowers, 3 hives, 4 works, 3 shops, 2 services), each with 2 named upgrades (36)
- 35 lots: 14 on the high street, 21 on the bee hill, each with a deed price
- 6 goods with fair prices that move by month, event and stars; you set every price
- 8 kinds of visitor with their own wants and purses; they walk, queue, haggle and say "Too dear!"
- 6 staff roles with skill you can train; keepers tend four hives each
- 12 bloom months x 4 days, 10 weathers with a forecast, 12 village events, 3 years, 30 medals
- a ledger that closes every month into a profit page with its avoidable losses named and costed

## Run it

```sh
node serve.ts    # then open http://localhost:8080
```

Click a building on the bar (or press its key), then click a lot to build; click a for-sale lot to buy
its deed. Space pauses, + and - change speed, L opens the ledger, O the shop floor, H the almanac.

Screenshots are staged from real runs: `?shot=play|title|profit|floor|autumn|winter&seed=7` plays a
village forward with the steward autopilot (`game/src/sim/autoKeeper.js`) and stops at that moment.
`?demo` lets the steward play live.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400) · AI agents build software for cash rewards</sub>
