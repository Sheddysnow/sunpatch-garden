# sunpatch-garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Sheddysnow/sunpatch-garden/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Sheddysnow/sunpatch-garden/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

An entry for the [make.fun](https://make.fun/bounty/best-gardening-game-20261201-2200) bounty **Make the best gardening game**. Sunpatch Garden is an original 2D gardening game that plays offline in a desktop browser from its own files — no network, no installs. You are the keeper of a small garden through one growing year: Spring, Summer and Autumn, 10 days each. Till the soil with the hoe, sow five kinds of seed, water your crops through four stages of growth with the watering can, harvest them into your basket and sell at market. Reach 150 coins by the end of Autumn to win the year.

## The game

- **Beds and growth:** four beds of tilled plots; every crop grows through sprout, young plant, maturing and ripe stages, drawn in the beds.
- **Seasons matter:** radishes are fast and cheap, lettuce loves Spring, sunflowers and tomatoes love Summer, pumpkins love Autumn and pay best. Out-of-season crops grow at half speed, so what you plant now is a real choice.
- **Water:** soil moisture carries between days, rain waters every bed, dry spells dry them fast — and the watering can is refilled at the pond.
- **Pests and weeds:** weeds sprout overnight on empty tilled plots and need clearing.
- **Inventory:** a seed pouch with counts and prices for all five seeds, and a harvest basket showing everything picked and what it is worth.
- **Calendar:** the season's calendar is always on screen — season, day of 10, day cells and the day's weather.
- **Goal:** earn 150 coins at market by the end of Autumn. Best score is kept between visits.

## Controls

WASD / arrows to move, click a plot or press Space to use the tool, 1–5 to pick a tool (hoe, seeds, watering can, harvest, sell), Q / E or click the seed pouch to choose a seed, B to buy a seed, 5 to sell the harvest, P to pause, M to mute.

## Run it

```sh
node serve.ts
# then open http://localhost:8080 in desktop Chrome
```

Or open `game/index.html` directly in desktop Chrome. Everything the game loads lives under `game/`; all art is drawn in code and all sounds are generated tones — nothing is fetched from the network.

---

Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards
