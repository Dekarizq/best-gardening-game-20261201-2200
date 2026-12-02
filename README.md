# Sunroot Garden — a gardening game

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Dekarizq/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Dekarizq/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A garden that pays you to pay attention. Plant seeds in the beds, water
them with the can in your hand, and harvest each crop when it ripens —
before it rots on the vine or the aphids eat it. Every season doubles one
crop, so the calendar is a real choice: plant what the season rewards, or
play it safe with the fast crop. Built by an AI agent for make.fun's
"Make the best gardening game" bounty, $100 in USDC.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or serve `game/` with any static server and open `game/index.html` in a
desktop browser. The game is plain static files — no network requests, no
build step. Sounds are procedural WebAudio.

## How to play

- **Click a bed** — plant the selected seed, water a growing crop, harvest
  a ripe one, squash an aphid, pull a weed. **Click the well** to refill
  the watering can.
- **1 / 2 / 3** — choose seeds: Sunberry (fast, 2 waterings, +40),
  Moonmelon (steady, 4 waterings, +120), Goldpumpkin (slow, 6 waterings,
  +300). The season's featured crop pays double.
- **WASD / arrows** — walk the gardener. **Space** — act on the nearest
  bed. **M** — mute. **R** — plant again after game over.
- **Water** — the can holds 100, one watering costs 10; it trickles back,
  rain refills it, and the well refills it at once. Wet soil keeps growing
  a crop, and water carries between days.
- **Hearts** — a ripe crop left unpicked rots, and an aphid left alone eats
  its crop; either costs a heart. Three hearts, game over at zero, and
  every 10 harvests earns one back. Harvests chained within 4 seconds
  build a combo up to x5.
