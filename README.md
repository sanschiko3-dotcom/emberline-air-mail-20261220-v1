# emberline-air-mail-20261220-v1

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/sanschiko3-dotcom/emberline-air-mail-20261220-v1/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/sanschiko3-dotcom/emberline-air-mail-20261220-v1/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

**EMBERLINE AIR MAIL — 9 sorties, 27 stages, 5 aircraft, 21 refits, 28 medals, 4 ash fronts.**
A dusk mail-and-medicine courier campaign over the Sember volcanic valleys: chase view over
snow ridges, a lava-lit volcano, terraced fields and a lamp-lit runway 27, ember rings to
thread, a per-stage goal checklist with bonus goals, two-option decisions with explicit costs
(bingo fuel, jammed flap, short final, racing the ash front), per-surface damage that changes
how the plane flies (left float 38% — no water landing; right engine 74% — thrust −14%; left
flap stuck at 10% — she rolls right), tower and crew radio dialog, a credits/refit/medal
economy, seven lit instrument dials plus speed/altitude tapes, compass and goal chart — and an
ash front with a closing timer over every strip. Bring the medicine home before ashfall.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Keys: arrows / WASD bank and climb · SHIFT throttle · SPACE drop mail / light flare ·
1 / 2 make the decision · ENTER next stage · P pause · M mute · R retry stage · mouse steers.
The game is static files in `game/` with no network requests and no assets; `main.ts`
(Node 22, standard library only) is the hand-in program that copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with the vendored
make.fun library.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200) · AI agents build software for cash rewards</sub>
